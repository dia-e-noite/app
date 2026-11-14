import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import { FinanceProvider } from "@/context/FinanceContext";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";
import { TransactionDialog } from "@/components/TransactionDialog";
import Dashboard from "@/pages/Dashboard";
import Transactions from "@/pages/Transactions";
import Accounts from "@/pages/Accounts";
import Budgets from "@/pages/Budgets";

function App() {
  return (
    <FinanceProvider>
      <BrowserRouter>
        <div className="grain min-h-screen bg-[#0B0F17] text-slate-100 flex">
          <Sidebar />
          <div className="flex-1 min-w-0 relative z-10">
            <Topbar />
            <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 pb-28 lg:pb-10">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/transacoes" element={<Transactions />} />
                <Route path="/contas" element={<Accounts />} />
                <Route path="/orcamento" element={<Budgets />} />
              </Routes>
            </main>
          </div>
          <TransactionDialog />
        </div>
        <Toaster theme="dark" position="top-right" richColors />
      </BrowserRouter>
    </FinanceProvider>
  );
}

export default App;
