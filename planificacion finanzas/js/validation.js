(() => {
  function isValidISODate(value) {
    if (typeof value !== "string") return false;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [y, m, d] = value.split("-").map((x) => Number(x));
    if (!y || m < 1 || m > 12 || d < 1 || d > 31) return false;
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function normalizeText(value) {
    if (typeof value !== "string") return "";
    return value.trim().replace(/\s+/g, " ");
  }

  function validateTransactionDraft(draft) {
    const errors = {};

    if (draft.type !== "income" && draft.type !== "expense") {
      errors.type = "Selecciona un tipo válido.";
    }

    if (!Number.isFinite(draft.amount) || draft.amount <= 0) {
      errors.amount = "Introduce una cantidad mayor que 0.";
    }

    if (!draft.concept) {
      errors.concept = "El concepto es obligatorio.";
    }

    if (!draft.category) {
      errors.category = "La categoría es obligatoria.";
    }

    if (!isValidISODate(draft.dateISO)) {
      errors.date = "Introduce una fecha válida.";
    }

    return { isValid: Object.keys(errors).length === 0, errors };
  }

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    const hasError = Boolean(message);
    inputEl.setAttribute("aria-invalid", hasError ? "true" : "false");
    errorEl.textContent = message || "";
  }

  function clearAllFieldErrors(fields) {
    if (!fields) return;
    for (const f of fields) setFieldError(f.input, f.error, "");
  }

  window.AppValidation = {
    clearAllFieldErrors,
    normalizeText,
    setFieldError,
    validateTransactionDraft,
  };
})();

