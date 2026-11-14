import { money } from "@/lib/api";

export const Kpi = ({ title, value, tone = "text-slate-50", icon: Icon, testId, delay = 0, hint }) => (
  <div className="card p-5 rise" style={{ animationDelay: `${delay}ms` }}>
    <div className="flex items-center justify-between">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{title}</p>
      {Icon && <Icon className={`h-4 w-4 ${tone}`} />}
    </div>
    <p data-testid={testId} className={`font-num text-2xl sm:text-[28px] font-semibold mt-3 ${tone}`}>{money(value)}</p>
    {hint && <p className="text-xs text-slate-500 mt-1.5">{hint}</p>}
  </div>
);
