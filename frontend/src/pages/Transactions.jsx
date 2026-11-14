import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFinance } from "@/context/FinanceContext";
import { api, money, errMsg } from "@/lib/api";
import { TxRow } from "@/components/TxRow";
import { ConfirmDelete } from "@/components/ConfirmDelete";

const FilterSelect = ({ value, onChange, testId, placeholder, items }) => (
  <Select value={value} onValueChange={onChange}>
    <SelectTrigger data-testid={testId} className="w-full sm:w-44 bg-slate-900 border-slate-800"><SelectValue placeholder={placeholder} /></SelectTrigger>
    <SelectContent>
      {items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
    </SelectContent>
  </Select>
);

export default function Transactions() {
  const { month, version, categories, accounts, openTx, refresh } = useFinance();
  const [txs, setTxs] = useState([]);
  const [type, setType] = useState("all");
  const [account, setAccount] = useState("all");
  const [category, setCategory] = useState("all");
  const [q, setQ] = useState("");
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => {
    const params = { month };
    if (type !== "all") params.type = type;
    if (account !== "all") params.account_id = account;
    if (category !== "all") params.category_id = category;
    api.get("/transactions", { params }).then((r) => setTxs(r.data));
  }, [month, version, type, account, category]);

  const list = useMemo(() => txs.filter((t) => t.description.toLowerCase().includes(q.toLowerCase())), [txs, q]);
  const totals = list.reduce((acc, t) => ({ ...acc, [t.type]: acc[t.type] + t.amount }), { receita: 0, despesa: 0 });

  const remove = async () => {
    try {
      await api.delete(`/transactions/${toDelete.id}`);
      toast.success("Transação excluída");
      refresh();
    } catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  return (
    <div className="space-y-6" data-testid="transactions-page">
      <div className="rise">
        <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-semibold">Movimentações</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight mt-2">Transações</h1>
      </div>
      <div className="card p-4 flex flex-col sm:flex-row gap-3 rise">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <Input data-testid="transaction-search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar descrição..." className="pl-9 bg-slate-900 border-slate-800" />
        </div>
        <FilterSelect value={type} onChange={setType} testId="transaction-type-filter" items={[["all", "Todos os tipos"], ["receita", "Receitas"], ["despesa", "Despesas"]]} />
        <FilterSelect value={account} onChange={setAccount} testId="transaction-account-filter" items={[["all", "Todas as contas"], ...accounts.map((a) => [a.id, a.name])]} />
        <FilterSelect value={category} onChange={setCategory} testId="transaction-category-filter" items={[["all", "Todas categorias"], ...categories.map((c) => [c.id, c.name])]} />
      </div>
      <div className="flex flex-wrap gap-6 text-sm px-1">
        <span className="text-slate-400">Receitas: <b data-testid="filtered-income-total" className="font-num text-emerald-400">{money(totals.receita)}</b></span>
        <span className="text-slate-400">Despesas: <b data-testid="filtered-expense-total" className="font-num text-rose-400">{money(totals.despesa)}</b></span>
        <span className="text-slate-400">{list.length} transações</span>
      </div>
      <div className="card p-5 rise" data-testid="transactions-table">
        {list.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-slate-500 text-sm">Nada por aqui neste mês.</p>
            <button onClick={() => openTx()} data-testid="add-transaction-button" className="text-emerald-400 text-sm mt-2 hover:underline">Adicionar transação</button>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/60">
            {list.map((t) => (
              <TxRow key={t.id} tx={t} category={categories.find((c) => c.id === t.category_id)}
                account={accounts.find((a) => a.id === t.account_id)} onEdit={openTx} onDelete={setToDelete} />
            ))}
          </div>
        )}
      </div>
      <ConfirmDelete open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove}
        title="Excluir transação?" description={toDelete ? `"${toDelete.description}" será removida permanentemente.` : ""} />
    </div>
  );
}
