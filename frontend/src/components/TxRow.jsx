import { Pencil, Trash2 } from "lucide-react";
import { money, dateLabel } from "@/lib/api";

export const TxRow = ({ tx, category, account, onEdit, onDelete }) => {
  const income = tx.type === "receita";
  return (
    <div data-testid={`transaction-row-${tx.id}`}
      className="group flex items-center gap-3 py-3 px-2 -mx-2 rounded-lg hover:bg-slate-800/40 transition-colors">
      <div className="h-9 w-9 rounded-lg grid place-items-center shrink-0 text-xs font-bold"
        style={{ background: `${category?.color || "#64748B"}22`, color: category?.color || "#94A3B8" }}>
        {(category?.name || "?").slice(0, 2).toUpperCase()}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium truncate">{tx.description}</p>
        <p className="text-xs text-slate-500 truncate">{dateLabel(tx.date)} · {category?.name || "—"} · {account?.name || "—"}</p>
      </div>
      <p data-testid={`transaction-amount-${tx.id}`} className={`font-num text-sm font-semibold whitespace-nowrap ${income ? "text-emerald-400" : "text-rose-400"}`}>
        {income ? "+" : "−"} {money(tx.amount)}
      </p>
      {onEdit && (
        <div className="flex gap-1 sm:opacity-0 group-hover:opacity-100 transition-opacity">
          <button data-testid={`transaction-edit-${tx.id}`} onClick={() => onEdit(tx)} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700">
            <Pencil className="h-3.5 w-3.5" /></button>
          <button data-testid={`transaction-delete-${tx.id}`} onClick={() => onDelete(tx)} className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-700">
            <Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      )}
    </div>
  );
};
