import { NavLink } from "react-router-dom";
import { LayoutDashboard, ArrowLeftRight, Wallet, PieChart } from "lucide-react";

const LINKS = [
  { to: "/", label: "Painel", icon: LayoutDashboard, id: "dashboard" },
  { to: "/transacoes", label: "Transações", icon: ArrowLeftRight, id: "transactions" },
  { to: "/contas", label: "Contas e Cartões", icon: Wallet, id: "accounts" },
  { to: "/orcamento", label: "Orçamento", icon: PieChart, id: "budgets" },
];

const linkCls = ({ isActive }) =>
  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
    isActive ? "bg-emerald-500/10 text-emerald-400" : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60"
  }`;

export const Sidebar = () => (
  <>
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0D121C] px-4 py-6 sticky top-0 h-screen z-20">
      <div className="flex items-center gap-2.5 px-2 mb-10">
        <div className="h-9 w-9 rounded-xl bg-emerald-500 grid place-items-center text-[#0B0F17] font-display font-extrabold">F</div>
        <div>
          <p className="font-display font-bold text-lg leading-none">FinFlux</p>
          <p className="text-[11px] text-slate-500 mt-1">Suas finanças, em ordem</p>
        </div>
      </div>
      <nav className="space-y-1">
        {LINKS.map(({ to, label, icon: Icon, id }) => (
          <NavLink key={to} to={to} end className={linkCls} data-testid={`nav-${id}`}>
            <Icon className="h-4 w-4" /> {label}
          </NavLink>
        ))}
      </nav>
    </aside>
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0D121C]/95 backdrop-blur-xl border-t border-slate-800 grid grid-cols-4">
      {LINKS.map(({ to, label, icon: Icon, id }) => (
        <NavLink key={to} to={to} end data-testid={`mobile-nav-${id}`}
          className={({ isActive }) => `flex flex-col items-center gap-1 py-3 text-[10px] ${isActive ? "text-emerald-400" : "text-slate-500"}`}>
          <Icon className="h-5 w-5" /> {label.split(" ")[0]}
        </NavLink>
      ))}
    </nav>
  </>
);
