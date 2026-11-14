import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { api, errMsg, COLORS } from "@/lib/api";
import { ColorPicker } from "@/components/ColorPicker";

export const CategoryDialog = ({ open, category, defaultType, onClose, onSaved }) => {
  const [form, setForm] = useState({});
  useEffect(() => {
    if (open) setForm(category ? { ...category, budget: category.budget ?? "" } : { name: "", type: defaultType, color: COLORS[1], budget: "" });
  }, [open, category, defaultType]);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    const b = form.budget === "" ? null : parseFloat(String(form.budget).replace(",", "."));
    const body = { name: form.name, type: form.type, color: form.color, budget: form.type === "despesa" ? b : null };
    try {
      if (category) await api.put(`/categories/${category.id}`, body);
      else await api.post("/categories", body);
      toast.success("Categoria salva");
      onSaved();
    } catch (err) { toast.error(errMsg(err)); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-testid="category-form-dialog" className="bg-[#111827] border-slate-800 sm:max-w-md">
        <DialogHeader><DialogTitle className="font-display text-xl">{category ? "Editar categoria" : `Nova categoria de ${form.type === "receita" ? "receita" : "despesa"}`}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5"><Label>Nome</Label>
            <Input data-testid="category-name-input" required value={form.name || ""} onChange={(e) => set("name", e.target.value)} /></div>
          {form.type === "despesa" && (
            <div className="space-y-1.5"><Label>Orçamento mensal (R$) — deixe vazio para sem limite</Label>
              <Input data-testid="category-budget-input" inputMode="decimal" className="font-num" value={form.budget} onChange={(e) => set("budget", e.target.value)} placeholder="0,00" /></div>
          )}
          <div className="space-y-1.5"><Label>Cor</Label><ColorPicker value={form.color} onChange={(c) => set("color", c)} /></div>
          <Button data-testid="category-submit-button" type="submit" className="w-full rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B0F17] font-semibold">Salvar</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};
