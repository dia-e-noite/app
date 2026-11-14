import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api, errMsg, ACCOUNT_TYPES, COLORS } from "@/lib/api";
import { ColorPicker } from "@/components/ColorPicker";

const empty = { name: "", type: "corrente", initial_balance: "0", credit_limit: "", color: COLORS[0] };
const num = (v) => (v === "" || v == null ? null : parseFloat(String(v).replace(",", ".")));

export const AccountDialog = ({ open, account, onClose, onSaved }) => {
  const [form, setForm] = useState(empty);
  useEffect(() => {
    if (open) setForm(account ? { ...account, initial_balance: String(account.initial_balance), credit_limit: account.credit_limit ?? "" } : empty);
  }, [open, account]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const body = { name: form.name, type: form.type, color: form.color, initial_balance: num(form.initial_balance) || 0,
      credit_limit: form.type === "cartao" ? num(form.credit_limit) : null };
    try {
      if (account) await api.put(`/accounts/${account.id}`, body);
      else await api.post("/accounts", body);
      toast.success(account ? "Conta atualizada" : "Conta criada");
      onSaved();
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-testid="account-form-dialog" className="bg-[#111827] border-slate-800 sm:max-w-md">
        <DialogHeader><DialogTitle className="font-display text-xl">{account ? "Editar conta" : "Nova conta ou cartão"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label>Nome</Label>
            <Input data-testid="account-name-input" required value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex: Nubank" /></div>
          <div className="space-y-1.5"><Label>Tipo</Label>
            <Select value={form.type} onValueChange={(v) => set("type", v)}>
              <SelectTrigger data-testid="account-type-select"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(ACCOUNT_TYPES).map(([v, l]) => <SelectItem key={v} value={v} data-testid={`account-type-option-${v}`}>{l}</SelectItem>)}</SelectContent>
            </Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5"><Label>{form.type === "cartao" ? "Fatura inicial (negativo)" : "Saldo inicial"}</Label>
              <Input data-testid="account-initial-balance-input" inputMode="decimal" className="font-num" value={form.initial_balance} onChange={(e) => set("initial_balance", e.target.value)} /></div>
            {form.type === "cartao" && (
              <div className="space-y-1.5"><Label>Limite</Label>
                <Input data-testid="account-credit-limit-input" inputMode="decimal" className="font-num" value={form.credit_limit} onChange={(e) => set("credit_limit", e.target.value)} /></div>
            )}
          </div>
          <div className="space-y-1.5"><Label>Cor</Label><ColorPicker value={form.color} onChange={(c) => set("color", c)} /></div>
          <Button data-testid="account-submit-button" type="submit" className="w-full rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B0F17] font-semibold">Salvar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
