(() => {
  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function getCurrentMonthValue() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  }

  function getTodayISODate() {
    const now = new Date();
    return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
  }

  function formatCurrencyEUR(value) {
    const amount = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(amount);
  }

  function formatPercent(value) {
    const v = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("es-ES", { style: "percent", maximumFractionDigits: 1 }).format(v);
  }

  function formatShortDate(isoDate) {
    if (typeof isoDate !== "string" || !isoDate) return "";
    const [y, m, d] = isoDate.split("-").map((x) => Number(x));
    if (!y || !m || !d) return isoDate;
    return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" }).format(
      new Date(y, m - 1, d),
    );
  }

  function clearElement(el) {
    if (!el) return;
    while (el.firstChild) el.removeChild(el.firstChild);
  }

  window.AppUtils = {
    clearElement,
    formatCurrencyEUR,
    formatPercent,
    formatShortDate,
    getCurrentMonthValue,
    getTodayISODate,
  };
})();

