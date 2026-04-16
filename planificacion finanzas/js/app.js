(() => {
  const { clearElement, formatCurrencyEUR, formatPercent, formatShortDate, getCurrentMonthValue, getTodayISODate } =
    window.AppUtils;
  const { loadTransactions, saveTransactions, clearAll } = window.AppStorage;
  const { clearAllFieldErrors, normalizeText, setFieldError, validateTransactionDraft } = window.AppValidation;

  function uuid() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
    return `id_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function byId(id) {
    return document.getElementById(id);
  }

  function buildFieldRefs() {
    return {
      type: { input: byId("type"), error: byId("typeError") },
      amount: { input: byId("amount"), error: byId("amountError") },
      concept: { input: byId("concept"), error: byId("conceptError") },
      category: { input: byId("category"), error: byId("categoryError") },
      date: { input: byId("date"), error: byId("dateError") },
    };
  }

  function setStatus(el, { message, kind }) {
    if (!el) return;
    el.classList.remove("is-success", "is-danger");
    if (kind === "success") el.classList.add("is-success");
    if (kind === "danger") el.classList.add("is-danger");
    el.textContent = message || "";
  }

  function parseAmount(value) {
    if (typeof value !== "string") return NaN;
    const normalized = value.replace(",", ".").trim();
    const num = Number(normalized);
    return Number.isFinite(num) ? num : NaN;
  }

  function getMonthKey(isoDate) {
    if (typeof isoDate !== "string") return "";
    return isoDate.slice(0, 7);
  }

  function draftFromForm(fields) {
    return {
      type: fields.type.input.value,
      amount: parseAmount(fields.amount.input.value),
      concept: normalizeText(fields.concept.input.value),
      category: normalizeText(fields.category.input.value),
      dateISO: fields.date.input.value,
    };
  }

  function createTransaction(draft) {
    return {
      id: uuid(),
      type: draft.type,
      amount: draft.amount,
      concept: draft.concept,
      category: draft.category,
      dateISO: draft.dateISO,
      createdAt: new Date().toISOString(),
    };
  }

  function computeSummary(filtered) {
    let income = 0;
    let expense = 0;
    for (const t of filtered) {
      if (t.type === "income") income += t.amount;
      if (t.type === "expense") expense += t.amount;
    }
    const balance = income - expense;
    const savings = balance;
    const savingsRate = income > 0 ? savings / income : 0;
    return { income, expense, balance, savings, savingsRate };
  }

  function setSummary(summaryEls, summary) {
    summaryEls.totalIncome.textContent = formatCurrencyEUR(summary.income);
    summaryEls.totalExpense.textContent = formatCurrencyEUR(summary.expense);
    summaryEls.totalBalance.textContent = formatCurrencyEUR(summary.balance);
    summaryEls.monthlySavings.textContent = formatCurrencyEUR(summary.savings);
    summaryEls.monthlySavingsRate.textContent = formatPercent(summary.savingsRate);

    const setSignClass = (el, value) => {
      if (!el) return;
      el.classList.remove("value-positive", "value-negative");
      if (value > 0) el.classList.add("value-positive");
      if (value < 0) el.classList.add("value-negative");
    };

    setSignClass(summaryEls.totalBalance, summary.balance);
    setSignClass(summaryEls.monthlySavings, summary.savings);
  }

  function renderList(listEl, emptyEl, filtered) {
    clearElement(listEl);
    if (!filtered.length) {
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;

    for (const t of filtered) {
      const li = document.createElement("li");
      li.className = "tx-item";
      li.dataset.type = t.type;
      li.dataset.transactionId = t.id;

      const stripe = document.createElement("div");
      stripe.className = "tx-item__stripe";
      stripe.setAttribute("aria-hidden", "true");

      const body = document.createElement("div");
      body.className = "tx-item__body";

      const concept = document.createElement("p");
      concept.className = "tx-item__concept";
      concept.textContent = t.concept;

      const meta = document.createElement("p");
      meta.className = "tx-item__meta";
      meta.textContent = `${t.category} · ${formatShortDate(t.dateISO)}`;

      body.appendChild(concept);
      body.appendChild(meta);

      const right = document.createElement("div");
      right.className = "tx-item__right";

      const amount = document.createElement("div");
      amount.className = "tx-item__amount";
      const sign = t.type === "expense" ? "−" : "+";
      amount.textContent = `${sign}${formatCurrencyEUR(t.amount)}`;

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn--delete";
      delBtn.dataset.action = "delete";
      delBtn.dataset.transactionId = t.id;
      delBtn.textContent = "Eliminar";

      right.appendChild(amount);
      right.appendChild(delBtn);

      li.appendChild(stripe);
      li.appendChild(body);
      li.appendChild(right);

      listEl.appendChild(li);
    }
  }

  function filterByMonth(transactions, monthValue) {
    return transactions
      .filter((t) => getMonthKey(t.dateISO) === monthValue)
      .slice()
      .sort((a, b) => (a.dateISO < b.dateISO ? 1 : a.dateISO > b.dateISO ? -1 : 0));
  }

  function ensureMonthInputValue(monthInput) {
    const nowMonth = getCurrentMonthValue();
    if (!monthInput.value) monthInput.value = nowMonth;
    return monthInput.value;
  }

  function main() {
    const form = byId("transactionForm");
    const monthFilter = byId("monthFilter");
    const resetButton = byId("resetButton");
    const statusArea = byId("statusArea");
    const listEl = byId("transactionList");
    const emptyEl = byId("emptyState");

    const fields = buildFieldRefs();
    const fieldList = Object.values(fields);

    const summaryEls = {
      totalIncome: byId("totalIncome"),
      totalExpense: byId("totalExpense"),
      totalBalance: byId("totalBalance"),
      monthlySavings: byId("monthlySavings"),
      monthlySavingsRate: byId("monthlySavingsRate"),
    };

    fields.date.input.value = getTodayISODate();
    const transactions = loadTransactions();

    function rerender({ status } = {}) {
      const monthValue = ensureMonthInputValue(monthFilter);
      const filtered = filterByMonth(transactions, monthValue);
      setSummary(summaryEls, computeSummary(filtered));
      renderList(listEl, emptyEl, filtered);
      if (status) setStatus(statusArea, status);
    }

    function showErrors(errors) {
      setFieldError(fields.type.input, fields.type.error, errors.type);
      setFieldError(fields.amount.input, fields.amount.error, errors.amount);
      setFieldError(fields.concept.input, fields.concept.error, errors.concept);
      setFieldError(fields.category.input, fields.category.error, errors.category);
      setFieldError(fields.date.input, fields.date.error, errors.date);
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      clearAllFieldErrors(fieldList);
      setStatus(statusArea, { message: "", kind: undefined });

      const draft = draftFromForm(fields);
      const result = validateTransactionDraft(draft);
      if (!result.isValid) {
        showErrors(result.errors);
        setStatus(statusArea, { message: "Revisa los campos marcados en rojo.", kind: "danger" });
        return;
      }

      const tx = createTransaction(draft);
      transactions.push(tx);
      saveTransactions(transactions);

      form.reset();
      fields.type.input.value = "income";
      fields.date.input.value = getTodayISODate();
      fields.amount.input.focus();

      rerender({ status: { message: "Movimiento guardado.", kind: "success" } });
    });

    monthFilter.addEventListener("change", () => {
      rerender();
    });

    listEl.addEventListener("click", (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.dataset.action !== "delete") return;
      const id = target.dataset.transactionId;
      if (!id) return;

      const idx = transactions.findIndex((t) => t.id === id);
      if (idx === -1) return;

      transactions.splice(idx, 1);
      saveTransactions(transactions);
      rerender({ status: { message: "Movimiento eliminado.", kind: "success" } });
    });

    resetButton.addEventListener("click", () => {
      clearAll();
      transactions.splice(0, transactions.length);
      clearAllFieldErrors(fieldList);
      form.reset();
      fields.type.input.value = "income";
      fields.date.input.value = getTodayISODate();
      monthFilter.value = getCurrentMonthValue();
      rerender({ status: { message: "Datos borrados. Empezamos de cero.", kind: "success" } });
    });

    rerender();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", main);
  } else {
    main();
  }
})();

