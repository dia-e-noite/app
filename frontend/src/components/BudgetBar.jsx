import { AlertTriangle } from "lucide-react";
import { money } from "@/lib/api";

export const BudgetBar = ({ b }) => {
  const pct = b.budget ? (b.spent / b.budget) * 100 : 0;
  const over = pct > 100;
  const warn = pct >= 90 && !over;
  const bar = over ? "#F43F5E" : warn ? "#F59E0B" : b.color;
  return (
    <div data-testid={`budget-category-item-${b.category_id}`} className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="flex items-center gap-2 font-medium">
          <span className="h-2 w-2 rounded-full" style={{ background: b.color }} /> {b.name}
          {(over || warn) && (
            <span data-testid={`budget-overlimit-alert-${b.category_id}`}
              className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full ${over ? "bg-rose-500/15 text-rose-400" : "bg-amber-500/15 text-amber-400"}`}>
              <AlertTriangle className="h-3 w-3" /> {over ? "Limite excedido" : "Quase no limite"}
            </span>
          )}
        </span>
        <span className="font-num text-xs text-slate-400">
          <span className={over ? "text-rose-400" : "text-slate-200"}>{money(b.spent)}</span> / {money(b.budget)}
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-800 overflow-hidden" data-testid={`budget-progress-bar-${b.category_id}`}>
        <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.min(pct, 100)}%`, background: bar }} />
      </div>
    </div>
  );
};
