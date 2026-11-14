import { useState } from "react";
import { Plus, Pencil, Trash2, CreditCard, Landmark, PiggyBank, Banknote } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/context/FinanceContext";
import { api, money, errMsg, ACCOUNT_TYPES } from "@/lib/api";
import { AccountDialog } from "@/components/AccountDialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";

const ICONS = { corrente: Landmark, poupanca: PiggyBank, cartao: CreditCard, dinheiro: Banknote };

const AccountCard = ({ a, onEdit, onDelete, i }) => {
  const Icon = ICONS[a.type];
  const isCard = a.type === "cartao";
  const used = isCard ? Math.max(-a.balance, 0) : 0;
  const pct = isCard && a.credit_limit ? Math.min((used / a.credit_limit) * 100, 100) : 0;
  return (
    <div data-testid={`account-card-${a.id}`} className="relative overflow-hidden rounded-2xl p-5 border border-slate-800 rise group"
      style={{ animationDelay: `${i * 60}ms`, background: `linear-gradient(145deg, ${a.color}26 0%, #111827 55%)` }}>
      <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl opacity-30" style={{ background: a.color }} />
      <div className="relative flex items-start justify-between">
        <div className="h-10 w-10 rounded-xl grid place-items-center" style={{ background: `${a.color}33`, color: a.color }}><Icon className="h-5 w-5" /></div>
        <div className="flex gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          <button data-testid={`account-edit-${a.id}`} onClick={() => onEdit(a)} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700"><Pencil className="h-3.5 w-3.5" /></button>
          <button data-testid={`account-delete-${a.id}`} onClick={() => onDelete(a)} className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-700"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <p className="relative mt-6 font-semibold">{a.name}</p>
      <p className="relative text-xs text-slate-500">{ACCOUNT_TYPES[a.type]}</p>
      <p className="relative text-[11px] uppercase tracking-widest text-slate-500 mt-5">{isCard ? "Fatura atual" : "Saldo"}</p>
      <p data-testid={`account-balance-${a.id}`} className={`relative font-num text-2xl font-semibold ${isCard ? "text-rose-400" : a.balance < 0 ? "text-rose-400" : "text-slate-50"}`}>
        {money(isCard ? used : a.balance)}
      </p>
      {isCard && a.credit_limit > 0 && (
        <div className="relative mt-4 space-y-1.5">
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct > 90 ? "#F43F5E" : a.color }} /></div>
          <p className="text-xs text-slate-500 font-num">Disponível {money(a.credit_limit - used)} de {money(a.credit_limit)}</p>
        </div>
      )}
    </div>
  );
};

export default function Accounts() {
  const { accounts, refresh } = useFinance();
  const [dialog, setDialog] = useState({ open: false, account: null });
  const [toDelete, setToDelete] = useState(null);

  const remove = async () => {
    try { await api.delete(`/accounts/${toDelete.id}`); toast.success("Conta excluída"); refresh(); }
    catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };

  return (
    <div className="space-y-6" data-testid="accounts-cards-section">
      <div className="flex flex-wrap items-end justify-between gap-4 rise">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-semibold">Onde está seu dinheiro</p>
          <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight mt-2">Contas e cartões</h1>
        </div>
        <Button data-testid="add-account-button" onClick={() => setDialog({ open: true, account: null })} variant="outline" className="rounded-full border-slate-700 bg-transparent hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Nova conta</Button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {accounts.map((a, i) => <AccountCard key={a.id} a={a} i={i} onEdit={(acc) => setDialog({ open: true, account: acc })} onDelete={setToDelete} />)}
      </div>
      <AccountDialog open={dialog.open} account={dialog.account} onClose={() => setDialog({ open: false, account: null })}
        onSaved={() => { setDialog({ open: false, account: null }); refresh(); }} />
      <ConfirmDelete open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove}
        title="Excluir conta?" description="Só é possível excluir contas sem transações." />
    </div>
  );
}
