import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, TrendingUp, TrendingDown, Scale, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import { useFinance } from "@/context/FinanceContext";
import { api, money, monthLabel } from "@/lib/api";
import { Kpi } from "@/components/Kpi";
import { BudgetBar } from "@/components/BudgetBar";
import { RecentTransactions } from "@/components/RecentTransactions";

const tooltipStyle = { background: "#0F172A", border: "1px solid #334155", borderRadius: 10, fontSize: 12 };

const CategoryDonut = ({ data, total }) => (
  <div className="card p-5 lg:col-span-2 rise" style={{ animationDelay: "200ms" }} data-testid="expenses-by-category-chart">
    <h3 className="font-display font-semibold text-lg">Despesas por categoria</h3>
    {data.length === 0 ? (
      <p className="text-sm text-slate-500 py-16 text-center">Nenhuma despesa neste mês.</p>
    ) : (
      <div className="flex flex-col sm:flex-row items-center gap-4 mt-2">
        <div className="relative h-52 w-52 shrink-0">
          <ResponsiveContainer>
            <PieChart>
              <Pie data={data} dataKey="total" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2} stroke="none">
                {data.map((d) => <Cell key={d.category_id} fill={d.color} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: "#E2E8F0" }} formatter={(v) => money(v)} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 grid place-items-center pointer-events-none text-center">
            <div><p className="text-[10px] uppercase tracking-widest text-slate-500">Total</p>
              <p className="font-num text-sm font-semibold">{money(total)}</p></div>
          </div>
        </div>
        <ul className="w-full space-y-2">
          {data.slice(0, 6).map((d) => (
            <li key={d.category_id} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-300"><span className="h-2 w-2 rounded-full" style={{ background: d.color }} />{d.name}</span>
              <span className="font-num text-slate-400">{((d.total / total) * 100).toFixed(0)}%</span>
            </li>
          ))}
        </ul>
      </div>
    )}
  </div>
);

const MonthlyBars = ({ data }) => (
  <div className="card p-5 lg:col-span-3 rise" style={{ animationDelay: "260ms" }} data-testid="monthly-income-expense-chart">
    <h3 className="font-display font-semibold text-lg">Receitas vs despesas</h3>
    <p className="text-xs text-slate-500">Últimos 6 meses</p>
    <div className="h-60 mt-4">
      <ResponsiveContainer>
        <BarChart data={data.map((d) => ({ ...d, label: monthLabel(d.month, true) }))} barGap={4}>
          <CartesianGrid stroke="#1E293B" vertical={false} />
          <XAxis dataKey="label" stroke="#64748B" fontSize={12} tickLine={false} axisLine={false} />
          <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} width={60}
            tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)} />
          <Tooltip cursor={{ fill: "#1E293B66" }} contentStyle={tooltipStyle} formatter={(v) => money(v)} />
          <Bar dataKey="receitas" name="Receitas" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={28} />
          <Bar dataKey="despesas" name="Despesas" fill="#F43F5E" radius={[6, 6, 0, 0]} maxBarSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  </div>
);

export default function Dashboard() {
  const { month, version } = useFinance();
  const [s, setS] = useState(null);

  useEffect(() => { api.get("/summary", { params: { month } }).then((r) => setS(r.data)); }, [month, version]);

  if (!s) return <p className="text-slate-500" data-testid="dashboard-loading">Carregando...</p>;

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <div className="rise">
        <p className="text-xs uppercase tracking-[0.2em] text-emerald-400 font-semibold">Visão geral</p>
        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight mt-2">Painel financeiro</h1>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi title="Saldo total" value={s.total_balance} icon={Wallet} testId="kpi-total-balance"
          hint={s.card_debt > 0 ? `Fatura de cartões: ${money(s.card_debt)}` : "Contas e dinheiro"} />
        <Kpi title="Receitas do mês" value={s.income} tone="text-emerald-400" icon={TrendingUp} testId="kpi-monthly-income" delay={60} />
        <Kpi title="Despesas do mês" value={s.expense} tone="text-rose-400" icon={TrendingDown} testId="kpi-monthly-expense" delay={120} />
        <Kpi title="Balanço do mês" value={s.net} tone={s.net >= 0 ? "text-sky-400" : "text-rose-400"} icon={Scale} testId="kpi-net-savings" delay={180} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <CategoryDonut data={s.expenses_by_category} total={s.expense} />
        <MonthlyBars data={s.monthly_series} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="card p-5 lg:col-span-3 rise" style={{ animationDelay: "320ms" }}>
          <RecentTransactions />
        </div>
        <div className="card p-5 lg:col-span-2 rise" style={{ animationDelay: "380ms" }} data-testid="dashboard-budgets">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display font-semibold text-lg">Orçamento do mês</h3>
            <Link to="/orcamento" className="text-xs text-emerald-400 hover:underline flex items-center gap-1" data-testid="dashboard-budgets-link">
              Gerenciar <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {s.budgets.length === 0
            ? <p className="text-sm text-slate-500">Nenhum orçamento definido.</p>
            : <div className="space-y-5">{s.budgets.map((b) => <BudgetBar key={b.category_id} b={b} />)}</div>}
        </div>
      </div>
    </div>
  );
}
