"use strict";

(function exposePlannerUtils(root) {
  function characterCount(value) {
    return Array.from(String(value)).length;
  }

  function csvCell(value) {
    let text = String(value ?? "");
    if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  }

  const api = Object.freeze({ characterCount, csvCell });
  root.EditorialPlannerUtils = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(globalThis);
