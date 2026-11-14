import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useFinance } from "@/context/FinanceContext";
import { api, errMsg } from "@/lib/api";

const today = () => new Date().toLocaleDateString("en-CA");
const empty = () => ({ description: "", amount: "", type: "despesa", category_id: "", account_id: "", date: today() });

export const TransactionDialog = () => {
  const { txDialog, closeTx, accounts, categories, refresh } = useFinance();
  const [form, setForm] = useState(empty());
  const [saving, setSaving] = useState(false);
  const editing = txDialog.tx;

  useEffect(() => {
    if (!txDialog.open) return;
    setForm(editing ? { ...editing, amount: String(editing.amount) } : { ...empty(), account_id: accounts[0]?.id || "" });
  }, [txDialog.open]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const cats = categories.filter((c) => c.type === form.type);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.category_id || !form.account_id) return toast.error("Escolha categoria e conta");
    setSaving(true);
    const body = { ...form, amount: parseFloat(String(form.amount).replace(",", ".")) };
    try {
      if (editing) await api.put(`/transactions/${editing.id}`, body);
      else await api.post("/transactions", body);
      toast.success(editing ? "Transação atualizada" : "Transação adicionada");
      refresh();
      closeTx();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={txDialog.open} onOpenChange={(o) => !o && closeTx()}>
      <DialogContent data-testid="transaction-form-dialog" className="bg-[#111827] border-slate-800 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{editing ? "Editar transação" : "Nova transação"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
            {[["despesa", "Despesa", "bg-rose-500/15 text-rose-400"], ["receita", "Receita", "bg-emerald-500/15 text-emerald-400"]].map(([v, l, cls]) => (
              <button type="button" key={v} data-testid={`tx-type-${v}`}
                onClick={() => setForm((f) => ({ ...f, type: v, category_id: "" }))}
                className={`py-2 rounded-lg text-sm font-semibold transition-colors ${form.type === v ? cls : "text-slate-500 hover:text-slate-300"}`}>
                {l}
              </button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label>Descrição</Label>
            <Input data-testid="tx-description-input" required value={form.description}
              onChange={(e) => set("description", e.target.value)} placeholder="Ex: Supermercado" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Valor (R$)</Label>
              <Input data-testid="tx-amount-input" required inputMode="decimal" className="font-num" value={form.amount}
                onChange={(e) => set("amount", e.target.value)} placeholder="0,00" />
            </div>
            <div className="space-y-1.5">
              <Label>Data</Label>
              <Input data-testid="tx-date-input" type="date" required value={form.date} onChange={(e) => set("date", e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Categoria</Label>
            <Select value={form.category_id} onValueChange={(v) => set("category_id", v)}>
              <SelectTrigger data-testid="tx-category-select"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {cats.map((c) => <SelectItem key={c.id} value={c.id} data-testid={`tx-category-option-${c.id}`}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Conta / Cartão</Label>
            <Select value={form.account_id} onValueChange={(v) => set("account_id", v)}>
              <SelectTrigger data-testid="tx-account-select"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {accounts.map((a) => <SelectItem key={a.id} value={a.id} data-testid={`tx-account-option-${a.id}`}>{a.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button data-testid="tx-submit-button" type="submit" disabled={saving}
            className="w-full rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B0F17] font-semibold">
            {saving ? "Salvando..." : editing ? "Salvar alterações" : "Adicionar"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
