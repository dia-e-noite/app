import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, currentMonth } from "@/lib/api";

const FinanceContext = createContext(null);

export const FinanceProvider = ({ children }) => {
  const [month, setMonth] = useState(currentMonth());
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [version, setVersion] = useState(0);
  const [txDialog, setTxDialog] = useState({ open: false, tx: null });

  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    api.get("/accounts").then((r) => setAccounts(r.data));
    api.get("/categories").then((r) => setCategories(r.data));
  }, [version]);

  const openTx = (tx = null) => setTxDialog({ open: true, tx });
  const closeTx = () => setTxDialog({ open: false, tx: null });

  return (
    <FinanceContext.Provider value={{ month, setMonth, accounts, categories, version, refresh, txDialog, openTx, closeTx }}>
      {children}
    </FinanceContext.Provider>
  );
};

export const useFinance = () => useContext(FinanceContext);
