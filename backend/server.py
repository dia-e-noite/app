import asyncio
from contextlib import suppress
from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel
from bson import ObjectId
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, BeforeValidator
from typing import List, Optional, Literal, Annotated
from datetime import datetime, timezone, date

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

MONGO_URL = os.environ.get('MONGO_URL')
if not MONGO_URL:
    raise RuntimeError(
        "MONGO_URL nao definida. Configure a string de conexao do MongoDB "
        "nas variaveis de ambiente antes de iniciar a API."
    )

client = AsyncIOMotorClient(MONGO_URL)
db = client[os.environ.get('DB_NAME', 'jm_financeiro')]

INDEXES: dict[str, list[IndexModel]] = {
    "transactions": [
        IndexModel([("date", DESCENDING)], name="date_desc"),
        IndexModel([("account_id", ASCENDING)], name="account_id"),
        IndexModel([("category_id", ASCENDING)], name="category_id"),
    ],
    "categories": [IndexModel([("type", ASCENDING), ("name", ASCENDING)], name="type_name")],
    "accounts": [IndexModel([("name", ASCENDING)], name="name")],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logging.getLogger(__name__).error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


PyObjectId = Annotated[str, BeforeValidator(lambda v: str(v) if isinstance(v, ObjectId) else v)]


class BaseDocument(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: Optional[PyObjectId] = None

    @classmethod
    def from_mongo(cls, doc):
        data = dict(doc)
        data["id"] = data.pop("_id")
        return cls.model_validate(data)

    def to_mongo(self):
        data = self.model_dump(exclude={"id"})
        return data


AccountType = Literal["corrente", "poupanca", "cartao", "dinheiro"]
TxType = Literal["receita", "despesa"]


class AccountIn(BaseModel):
    name: str = Field(min_length=1)
    type: AccountType
    initial_balance: float = 0
    credit_limit: Optional[float] = None
    color: str = "#10B981"


class Account(BaseDocument, AccountIn):
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


class CategoryIn(BaseModel):
    name: str = Field(min_length=1)
    type: TxType
    color: str = "#3B82F6"
    budget: Optional[float] = None


class Category(BaseDocument, CategoryIn):
    pass


class TransactionIn(BaseModel):
    description: str = Field(min_length=1)
    amount: float = Field(gt=0)
    type: TxType
    category_id: str
    account_id: str
    date: date


class Transaction(BaseDocument):
    description: str
    amount: float
    type: TxType
    category_id: str
    account_id: str
    date: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())


app = FastAPI()
api = APIRouter(prefix="/api")


def oid(value: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(404, "Não encontrado")
    return ObjectId(value)


async def get_or_404(coll: str, id_: str):
    doc = await db[coll].find_one({"_id": oid(id_)})
    if not doc:
        raise HTTPException(404, "Não encontrado")
    return doc


async def account_balances() -> dict:
    pipeline = [{"$group": {"_id": {"a": "$account_id", "t": "$type"}, "total": {"$sum": "$amount"}}}]
    res: dict = {}
    async for row in db.transactions.aggregate(pipeline):
        sign = 1 if row["_id"]["t"] == "receita" else -1
        res[row["_id"]["a"]] = res.get(row["_id"]["a"], 0) + sign * row["total"]
    return res


# Accounts
@api.get("/accounts")
async def list_accounts():
    moves = await account_balances()
    out = []
    async for doc in db.accounts.find().sort("name", 1):
        acc = Account.from_mongo(doc).model_dump()
        acc["balance"] = round(acc["initial_balance"] + moves.get(acc["id"], 0), 2)
        out.append(acc)
    return out


@api.post("/accounts", response_model=Account)
async def create_account(body: AccountIn):
    acc = Account(**body.model_dump())
    res = await db.accounts.insert_one(acc.to_mongo())
    acc.id = str(res.inserted_id)
    return acc


@api.put("/accounts/{id_}", response_model=Account)
async def update_account(id_: str, body: AccountIn):
    await get_or_404("accounts", id_)
    await db.accounts.update_one({"_id": oid(id_)}, {"$set": body.model_dump()})
    return Account.from_mongo(await db.accounts.find_one({"_id": oid(id_)}))


@api.delete("/accounts/{id_}")
async def delete_account(id_: str):
    await get_or_404("accounts", id_)
    if await db.transactions.count_documents({"account_id": id_}):
        raise HTTPException(400, "Esta conta possui transações. Exclua-as antes.")
    await db.accounts.delete_one({"_id": oid(id_)})
    return {"ok": True}


# Categories
@api.get("/categories", response_model=List[Category])
async def list_categories():
    return [Category.from_mongo(d) async for d in db.categories.find().sort([("type", 1), ("name", 1)])]


@api.post("/categories", response_model=Category)
async def create_category(body: CategoryIn):
    cat = Category(**body.model_dump())
    res = await db.categories.insert_one(cat.to_mongo())
    cat.id = str(res.inserted_id)
    return cat


@api.put("/categories/{id_}", response_model=Category)
async def update_category(id_: str, body: CategoryIn):
    await get_or_404("categories", id_)
    await db.categories.update_one({"_id": oid(id_)}, {"$set": body.model_dump()})
    return Category.from_mongo(await db.categories.find_one({"_id": oid(id_)}))


@api.delete("/categories/{id_}")
async def delete_category(id_: str):
    await get_or_404("categories", id_)
    if await db.transactions.count_documents({"category_id": id_}):
        raise HTTPException(400, "Esta categoria possui transações. Exclua-as antes.")
    await db.categories.delete_one({"_id": oid(id_)})
    return {"ok": True}


# Transactions
async def validate_refs(body: TransactionIn):
    await get_or_404("accounts", body.account_id)
    cat = await get_or_404("categories", body.category_id)
    if cat["type"] != body.type:
        raise HTTPException(400, "Categoria não corresponde ao tipo da transação")


def tx_doc(body: TransactionIn) -> dict:
    data = body.model_dump()
    data["date"] = body.date.isoformat()
    return data


@api.get("/transactions", response_model=List[Transaction])
async def list_transactions(
    month: Optional[str] = Query(None, pattern=r"^\d{4}-\d{2}$"),
    account_id: Optional[str] = None,
    category_id: Optional[str] = None,
    type: Optional[TxType] = None,
):
    q: dict = {}
    if month:
        q["date"] = {"$regex": f"^{month}"}
    if account_id:
        q["account_id"] = account_id
    if category_id:
        q["category_id"] = category_id
    if type:
        q["type"] = type
    cursor = db.transactions.find(q).sort([("date", -1), ("created_at", -1)]).limit(2000)
    return [Transaction.from_mongo(d) async for d in cursor]


@api.post("/transactions", response_model=Transaction)
async def create_transaction(body: TransactionIn):
    await validate_refs(body)
    tx = Transaction(**tx_doc(body))
    res = await db.transactions.insert_one(tx.to_mongo())
    tx.id = str(res.inserted_id)
    return tx


@api.put("/transactions/{id_}", response_model=Transaction)
async def update_transaction(id_: str, body: TransactionIn):
    await get_or_404("transactions", id_)
    await validate_refs(body)
    await db.transactions.update_one({"_id": oid(id_)}, {"$set": tx_doc(body)})
    return Transaction.from_mongo(await db.transactions.find_one({"_id": oid(id_)}))


@api.delete("/transactions/{id_}")
async def delete_transaction(id_: str):
    await get_or_404("transactions", id_)
    await db.transactions.delete_one({"_id": oid(id_)})
    return {"ok": True}


def prev_months(month: str, n: int) -> List[str]:
    y, m = map(int, month.split("-"))
    out = []
    for _ in range(n):
        out.append(f"{y:04d}-{m:02d}")
        m -= 1
        if m == 0:
            m, y = 12, y - 1
    return list(reversed(out))


@api.get("/summary")
async def summary(month: str = Query(..., pattern=r"^\d{4}-\d{2}$")):
    accounts = await list_accounts()
    total_balance = sum(a["balance"] for a in accounts if a["type"] != "cartao")
    card_debt = sum(-a["balance"] for a in accounts if a["type"] == "cartao" and a["balance"] < 0)
    cats = {c.id: c for c in await list_categories()}

    months = prev_months(month, 6)
    series = {m: {"month": m, "receitas": 0.0, "despesas": 0.0} for m in months}
    by_cat: dict = {}
    pipeline = [
        {"$match": {"date": {"$gte": f"{months[0]}-01", "$lte": f"{month}-31"}}},
        {"$group": {"_id": {"m": {"$substr": ["$date", 0, 7]}, "t": "$type", "c": "$category_id"}, "total": {"$sum": "$amount"}}},
    ]
    async for row in db.transactions.aggregate(pipeline):
        m, t, c = row["_id"]["m"], row["_id"]["t"], row["_id"]["c"]
        if m in series:
            series[m]["receitas" if t == "receita" else "despesas"] += row["total"]
        if m == month and t == "despesa":
            by_cat[c] = by_cat.get(c, 0) + row["total"]

    expenses_by_category = sorted(
        [{"category_id": k, "name": cats[k].name if k in cats else "Sem categoria",
          "color": cats[k].color if k in cats else "#64748B", "total": round(v, 2)} for k, v in by_cat.items()],
        key=lambda x: -x["total"],
    )
    budgets = [
        {"category_id": c.id, "name": c.name, "color": c.color, "budget": c.budget,
         "spent": round(by_cat.get(c.id, 0), 2)}
        for c in cats.values() if c.type == "despesa" and c.budget
    ]
    cur = series[month]
    return {
        "month": month,
        "total_balance": round(total_balance, 2),
        "card_debt": round(card_debt, 2),
        "income": round(cur["receitas"], 2),
        "expense": round(cur["despesas"], 2),
        "net": round(cur["receitas"] - cur["despesas"], 2),
        "expenses_by_category": expenses_by_category,
        "monthly_series": [{**v, "receitas": round(v["receitas"], 2), "despesas": round(v["despesas"], 2)} for v in series.values()],
        "budgets": budgets,
    }


DEFAULT_CATEGORIES = [
    ("Salário", "receita", "#10B981", None), ("Freelance", "receita", "#06B6D4", None),
    ("Investimentos", "receita", "#3B82F6", None), ("Outras receitas", "receita", "#8B5CF6", None),
    ("Moradia", "despesa", "#F43F5E", 2000), ("Alimentação", "despesa", "#F59E0B", 1200),
    ("Transporte", "despesa", "#3B82F6", 500), ("Saúde", "despesa", "#EC4899", 400),
    ("Lazer", "despesa", "#8B5CF6", 300), ("Educação", "despesa", "#06B6D4", None),
    ("Compras", "despesa", "#F97316", None), ("Contas e serviços", "despesa", "#64748B", 600),
]


async def seed_defaults():
    if await db.categories.count_documents({}) == 0:
        await db.categories.insert_many([
            Category(name=n, type=t, color=c, budget=b).to_mongo() for n, t, c, b in DEFAULT_CATEGORIES
        ])
    if await db.accounts.count_documents({}) == 0:
        await db.accounts.insert_many([
            Account(name="Conta Corrente", type="corrente", initial_balance=0, color="#10B981").to_mongo(),
            Account(name="Carteira", type="dinheiro", initial_balance=0, color="#F59E0B").to_mongo(),
        ])


app.include_router(api)

# Frontend e API sao servidos na mesma origem, entao por padrao nenhuma origem
# externa e liberada. Defina CORS_ORIGINS (lista separada por virgula) somente se
# algum cliente de outro dominio precisar acessar a API.
_cors_origins = [o.strip() for o in os.environ.get('CORS_ORIGINS', '').split(',') if o.strip()]
if _cors_origins:
    app.add_middleware(
        CORSMiddleware,
        allow_credentials=True,
        allow_origins=_cors_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


@app.on_event("startup")
async def startup():
    app.state.index_task = asyncio.create_task(ensure_indexes())
    await seed_defaults()


@app.on_event("shutdown")
async def shutdown_db_client():
    app.state.index_task.cancel()
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()
