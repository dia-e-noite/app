import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useFinance } from "@/context/FinanceContext";
import { api } from "@/lib/api";
import { TxRow } from "@/components/TxRow";

export const RecentTransactions = () => {
  const { month, version, categories, accounts, openTx } = useFinance();
  const [txs, setTxs] = useState([]);
  useEffect(() => { api.get("/transactions", { params: { month } }).then((r) => setTxs(r.data.slice(0, 6))); }, [month, version]);
  const cat = (id) => categories.find((c) => c.id === id);
  const acc = (id) => accounts.find((a) => a.id === id);

  return (
    <div data-testid="recent-transactions">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-display font-semibold text-lg">Últimas transações</h3>
        <Link to="/transacoes" className="text-xs text-emerald-400 hover:underline flex items-center gap-1" data-testid="recent-see-all-link">
          Ver todas <ArrowRight className="h-3 w-3" /></Link>
      </div>
      {txs.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-slate-500">Nenhuma transação neste mês.</p>
          <button onClick={() => openTx()} data-testid="recent-empty-add" className="text-sm text-emerald-400 mt-2 hover:underline">Adicionar a primeira</button>
        </div>
      ) : (
        <div className="divide-y divide-slate-800/60">
          {txs.map((t) => <TxRow key={t.id} tx={t} category={cat(t.category_id)} account={acc(t.account_id)} />)}
        </div>
      )}
    </div>
  );
};
