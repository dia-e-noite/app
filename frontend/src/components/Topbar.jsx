import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFinance } from "@/context/FinanceContext";
import { monthLabel, shiftMonth } from "@/lib/api";

export const Topbar = () => {
  const { month, setMonth, openTx } = useFinance();
  return (
    <header data-testid="header-navigation"
      className="sticky top-0 z-30 backdrop-blur-xl bg-[#0B0F17]/80 border-b border-slate-800/80 px-4 sm:px-8 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-full p-1" data-testid="month-filter-selector">
        <button data-testid="month-prev-button" onClick={() => setMonth(shiftMonth(month, -1))}
          className="h-8 w-8 grid place-items-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span data-testid="month-label" className="px-2 sm:px-3 text-sm font-semibold capitalize min-w-[120px] sm:min-w-[150px] text-center">
          {monthLabel(month)}
        </span>
        <button data-testid="month-next-button" onClick={() => setMonth(shiftMonth(month, 1))}
          className="h-8 w-8 grid place-items-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white transition-colors">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <Button data-testid="new-transaction-button" onClick={() => openTx()}
        className="rounded-full bg-emerald-500 hover:bg-emerald-400 text-[#0B0F17] font-semibold active:scale-95 transition-transform">
        <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Nova transação</span>
      </Button>
    </header>
  );
};
