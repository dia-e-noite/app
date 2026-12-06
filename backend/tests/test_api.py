"""Exercita as rotas /api contra a app real, com MongoDB em memoria.

Nao e teste de unidade de funcao isolada: sobe o FastAPI de verdade por ASGI,
entao cobre roteamento, validacao do Pydantic e as queries do Motor.
"""


def test_cria_e_lista_conta(api):
    async def cenario(c):
        r = await c.post(
            "/api/accounts",
            json={"name": "Caixa JM", "type": "dinheiro", "initial_balance": 1000.0},
        )
        assert r.status_code == 200, r.text
        conta = r.json()
        assert conta["name"] == "Caixa JM"
        assert conta["id"]

        r = await c.get("/api/accounts")
        assert r.status_code == 200, r.text
        contas = r.json()
        assert len(contas) == 1
        # Sem lancamentos, o saldo e o saldo inicial.
        assert contas[0]["balance"] == 1000.0

    api(cenario)


def test_saldo_reflete_lancamentos(api):
    async def cenario(c):
        conta = (
            await c.post(
                "/api/accounts",
                json={"name": "Conta Corrente", "type": "corrente", "initial_balance": 500.0},
            )
        ).json()
        receita = (
            await c.post("/api/categories", json={"name": "Guincho", "type": "receita"})
        ).json()
        despesa = (
            await c.post("/api/categories", json={"name": "Combustivel", "type": "despesa"})
        ).json()

        r = await c.post(
            "/api/transactions",
            json={
                "description": "OS 1001 - remocao",
                "amount": 350.0,
                "date": "2026-12-05",
                "type": "receita",
                "account_id": conta["id"],
                "category_id": receita["id"],
            },
        )
        assert r.status_code == 200, r.text

        r = await c.post(
            "/api/transactions",
            json={
                "description": "Diesel",
                "amount": 120.0,
                "date": "2026-12-05",
                "type": "despesa",
                "account_id": conta["id"],
                "category_id": despesa["id"],
            },
        )
        assert r.status_code == 200, r.text

        contas = (await c.get("/api/accounts")).json()
        # 500 inicial + 350 receita - 120 despesa
        assert contas[0]["balance"] == 730.0

    api(cenario)


def test_lista_transacoes_e_filtra_por_mes(api):
    async def cenario(c):
        conta = (
            await c.post("/api/accounts", json={"name": "Caixa", "type": "dinheiro"})
        ).json()
        cat = (
            await c.post("/api/categories", json={"name": "Reboque", "type": "receita"})
        ).json()

        for data in ("2026-11-20", "2026-12-01", "2026-12-15"):
            r = await c.post(
                "/api/transactions",
                json={
                    "description": f"OS {data}",
                    "amount": 100.0,
                    "date": data,
                    "type": "receita",
                    "account_id": conta["id"],
                    "category_id": cat["id"],
                },
            )
            assert r.status_code == 200, r.text

        todas = (await c.get("/api/transactions")).json()
        assert len(todas) == 3

        r = await c.get("/api/transactions", params={"month": "2026-12"})
        assert r.status_code == 200, r.text
        assert len(r.json()) == 2

    api(cenario)


def test_atualiza_e_apaga_transacao(api):
    async def cenario(c):
        conta = (
            await c.post("/api/accounts", json={"name": "Caixa", "type": "dinheiro"})
        ).json()
        cat = (
            await c.post("/api/categories", json={"name": "Reboque", "type": "receita"})
        ).json()
        base = {
            "description": "OS 2002",
            "amount": 200.0,
            "date": "2026-12-05",
            "type": "receita",
            "account_id": conta["id"],
            "category_id": cat["id"],
        }
        tx = (await c.post("/api/transactions", json=base)).json()

        r = await c.put("/api/transactions/" + tx["id"], json={**base, "amount": 275.5})
        assert r.status_code == 200, r.text
        assert r.json()["amount"] == 275.5

        r = await c.delete("/api/transactions/" + tx["id"])
        assert r.status_code == 200, r.text
        assert (await c.get("/api/transactions")).json() == []

    api(cenario)


def test_rejeita_payload_invalido(api):
    """Protege as enums em portugues e a regra amount > 0."""

    async def cenario(c):
        # "income" nao existe: os tipos sao receita/despesa.
        r = await c.post("/api/categories", json={"name": "X", "type": "income"})
        assert r.status_code == 422, r.text

        # type de conta invalido.
        r = await c.post("/api/accounts", json={"name": "X", "type": "savings"})
        assert r.status_code == 422, r.text

        conta = (
            await c.post("/api/accounts", json={"name": "Caixa", "type": "dinheiro"})
        ).json()
        cat = (
            await c.post("/api/categories", json={"name": "Reboque", "type": "receita"})
        ).json()

        # amount tem Field(gt=0).
        r = await c.post(
            "/api/transactions",
            json={
                "description": "zerado",
                "amount": 0,
                "date": "2026-12-05",
                "type": "receita",
                "account_id": conta["id"],
                "category_id": cat["id"],
            },
        )
        assert r.status_code == 422, r.text

    api(cenario)


def test_transacao_com_conta_inexistente_falha(api):
    async def cenario(c):
        cat = (
            await c.post("/api/categories", json={"name": "Reboque", "type": "receita"})
        ).json()
        r = await c.post(
            "/api/transactions",
            json={
                "description": "orfa",
                "amount": 10.0,
                "date": "2026-12-05",
                "type": "receita",
                "account_id": "000000000000000000000000",
                "category_id": cat["id"],
            },
        )
        assert r.status_code >= 400, r.text

    api(cenario)


def test_summary_exige_mes_no_formato(api):
    async def cenario(c):
        r = await c.get("/api/summary")
        assert r.status_code == 422, r.text

        r = await c.get("/api/summary", params={"month": "dezembro"})
        assert r.status_code == 422, r.text

    api(cenario)


def test_summary_calcula_os_numeros_do_painel(api):
    """A rota que alimenta o painel. Se os numeros sairem errados aqui, o
    usuario toma decisao financeira com dado errado."""

    async def cenario(c):
        conta = (
            await c.post(
                "/api/accounts",
                json={"name": "Caixa", "type": "dinheiro", "initial_balance": 100.0},
            )
        ).json()
        receita = (
            await c.post("/api/categories", json={"name": "Guincho", "type": "receita"})
        ).json()
        despesa = (
            await c.post("/api/categories", json={"name": "Diesel", "type": "despesa"})
        ).json()

        await c.post(
            "/api/transactions",
            json={
                "description": "OS 3003",
                "amount": 300.0,
                "date": "2026-12-05",
                "type": "receita",
                "account_id": conta["id"],
                "category_id": receita["id"],
            },
        )
        await c.post(
            "/api/transactions",
            json={
                "description": "Posto",
                "amount": 80.0,
                "date": "2026-12-06",
                "type": "despesa",
                "account_id": conta["id"],
                "category_id": despesa["id"],
            },
        )
        # Lancamento de outro mes: nao pode entrar no total de dezembro.
        await c.post(
            "/api/transactions",
            json={
                "description": "OS de novembro",
                "amount": 999.0,
                "date": "2026-11-10",
                "type": "receita",
                "account_id": conta["id"],
                "category_id": receita["id"],
            },
        )

        r = await c.get("/api/summary", params={"month": "2026-12"})
        assert r.status_code == 200, r.text
        s = r.json()

        assert s["month"] == "2026-12"
        assert s["income"] == 300.0
        assert s["expense"] == 80.0
        assert s["net"] == 220.0
        # Saldo acumulado da conta: 100 inicial + 300 + 999 - 80, todos os meses.
        assert s["total_balance"] == 1319.0
        assert s["card_debt"] == 0

        por_cat = s["expenses_by_category"]
        assert len(por_cat) == 1
        assert por_cat[0]["name"] == "Diesel"
        assert por_cat[0]["total"] == 80.0

        serie = {x["month"]: x for x in s["monthly_series"]}
        assert serie["2026-12"]["receitas"] == 300.0
        assert serie["2026-12"]["despesas"] == 80.0
        assert serie["2026-11"]["receitas"] == 999.0

    api(cenario)


def test_cartao_nao_entra_no_saldo_e_vira_divida(api):
    """Cartao e passivo: o saldo negativo dele nao pode ser somado ao caixa,
    tem que aparecer separado em card_debt."""

    async def cenario(c):
        caixa = (
            await c.post(
                "/api/accounts",
                json={"name": "Caixa", "type": "dinheiro", "initial_balance": 1000.0},
            )
        ).json()
        cartao = (
            await c.post(
                "/api/accounts",
                json={"name": "Cartao JM", "type": "cartao", "initial_balance": 0.0},
            )
        ).json()
        despesa = (
            await c.post("/api/categories", json={"name": "Pecas", "type": "despesa"})
        ).json()

        # Compra no cartao: deixa o cartao em -450.
        await c.post(
            "/api/transactions",
            json={
                "description": "Jogo de pneus",
                "amount": 450.0,
                "date": "2026-12-07",
                "type": "despesa",
                "account_id": cartao["id"],
                "category_id": despesa["id"],
            },
        )

        contas = {a["name"]: a for a in (await c.get("/api/accounts")).json()}
        assert contas["Cartao JM"]["balance"] == -450.0
        assert contas["Caixa"]["balance"] == 1000.0

        s = (await c.get("/api/summary", params={"month": "2026-12"})).json()
        # O -450 do cartao NAO pode reduzir o saldo: ele e divida, nao caixa.
        assert s["total_balance"] == 1000.0, (
            "conta de cartao entrou no total_balance; deveria ser excluida"
        )
        assert s["card_debt"] == 450.0
        assert s["expense"] == 450.0

        assert caixa["id"] != cartao["id"]

    api(cenario)
