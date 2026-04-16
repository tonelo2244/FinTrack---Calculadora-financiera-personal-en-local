(() => {
  const STORAGE_KEY = "pf_transactions";

  function safeParseJSON(text) {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function loadTransactions() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = safeParseJSON(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  }

  function saveTransactions(transactions) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEY);
  }

  window.AppStorage = { loadTransactions, saveTransactions, clearAll, STORAGE_KEY };
})();

