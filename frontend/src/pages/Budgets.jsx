import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useFinance } from "@/context/FinanceContext";
import { api, money, errMsg, monthLabel } from "@/lib/api";
import { BudgetBar } from "@/components/BudgetBar";
import { CategoryDialog } from "@/components/CategoryDialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";

const CategoryList = ({ title, items, onAdd, onEdit, onDelete, type }) => (
  <div className="card p-5 rise">
    <div className="flex items-center justify-between mb-3">
      <h3 className="font-display font-semibold text-lg">{title}</h3>
      <button data-testid={`add-category-${type}`} onClick={onAdd} className="text-xs text-emerald-400 hover:underline flex items-center gap-1"><Plus className="h-3 w-3" /> Adicionar</button>
    </div>
    <div className="divide-y divide-slate-800/60">
      {items.map((c) => (
        <div key={c.id} data-testid={`category-row-${c.id}`} className="group flex items-center gap-3 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.color }} />
          <span className="flex-1 text-sm">{c.name}</span>
          {type === "despesa" && <span className="font-num text-xs text-slate-500">{c.budget ? money(c.budget) : "sem limite"}</span>}
          <button data-testid={`category-edit-${c.id}`} onClick={() => onEdit(c)} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700"><Pencil className="h-3.5 w-3.5" /></button>
          <button data-testid={`category-delete-${c.id}`} onClick={() => onDelete(c)} className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-700"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      ))}
    </div>
  </div>
);

export default function Budgets() {
  const { month, version, categories, refresh } = useFinance();
  const [s, setS] = useState(null);
  const [dialog, setDialog] = useState({ open: false, category: null, type: "despesa" });
  const [toDelete, setToDelete] = useState(null);

  useEffect(() => { api.get("/summary", { params: { month } }).then((r) => setS(r.data)); }, [month, version]);

  const totalBudget = s?.budgets.reduce((a, b) => a + b.budget, 0) || 0;
  const totalSpent = s?.budgets.reduce((a, b) => a + b.spent, 0) || 0;

  const remove = async () => {
    try { await api.delete(`/categories/${toDelete.id}`); toast.success("Categoria excluída"); refresh(); }
    catch (e) { toast.error(errMsg(e)); }
    setToDelete(null);
  };
  const listProps = (type) => ({
    type, items: categories.filter((c) => c.type === type),
    onAdd: () => setDialog({ open: true, category: null, type }),
    onEdit: (c) => setDialog({ open: true, category: c, type }), onDelete: setToDelete,
  });

  return (
    <div className="space-y-6" data-testid="budgets-page">
      <div className="rise">
        <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-semibold capitalize">{monthLabel(month)}</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight mt-2">Orçamento mensal</h1>
      </div>
      <div className="card p-6 rise" data-testid="budgets-list">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <p className="text-sm text-slate-400">Gasto nas categorias com limite</p>
          <p className="font-num text-lg"><span data-testid="budget-total-spent" className={totalSpent > totalBudget ? "text-rose-400" : "text-slate-50"}>{money(totalSpent)}</span>
            <span className="text-slate-500"> / {money(totalBudget)}</span></p>
        </div>
        {s && s.budgets.length === 0 && <p className="text-sm text-slate-500">Defina um limite em uma categoria de despesa abaixo.</p>}
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-6">{s?.budgets.map((b) => <BudgetBar key={b.category_id} b={b} />)}</div>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <CategoryList title="Categorias de despesa" {...listProps("despesa")} />
        <CategoryList title="Categorias de receita" {...listProps("receita")} />
      </div>
      <CategoryDialog open={dialog.open} category={dialog.category} defaultType={dialog.type}
        onClose={() => setDialog((d) => ({ ...d, open: false }))} onSaved={() => { setDialog((d) => ({ ...d, open: false })); refresh(); }} />
      <ConfirmDelete open={!!toDelete} onCancel={() => setToDelete(null)} onConfirm={remove}
        title="Excluir categoria?" description="Só é possível excluir categorias sem transações." />
    </div>
  );
}
