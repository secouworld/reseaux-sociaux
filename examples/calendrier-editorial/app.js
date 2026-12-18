"use strict";

const form = document.querySelector("#draft-form");
const dateInput = document.querySelector("#draft-date");
const channelInput = document.querySelector("#draft-channel");
const titleInput = document.querySelector("#draft-title");
const textInput = document.querySelector("#draft-copy");
const charCount = document.querySelector("#char-count");
const tableBody = document.querySelector("#drafts");
const status = document.querySelector("#status");
const emptyState = document.querySelector("#empty");
const countOutput = document.querySelector("#draft-count");
const exportButton = document.querySelector("#export");
const clearButton = document.querySelector("#clear");
let drafts = [];

function render() {
  const sorted = drafts
    .map((draft, index) => ({ ...draft, originalIndex: index }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.originalIndex - b.originalIndex);

  tableBody.replaceChildren(...sorted.map((draft) => {
    const row = document.createElement("tr");
    const dateCell = document.createElement("td");
    dateCell.textContent = draft.date;
    const channelCell = document.createElement("td");
    channelCell.textContent = draft.channel;
    const contentCell = document.createElement("td");
    const title = document.createElement("strong");
    title.textContent = draft.title;
    const text = document.createElement("p");
    text.className = "draft-text";
    text.textContent = draft.text;
    contentCell.append(title, text);
    const actionCell = document.createElement("td");
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-button";
    removeButton.textContent = "Retirer";
    removeButton.setAttribute("aria-label", `Retirer le brouillon ${draft.title}`);
    removeButton.addEventListener("click", () => {
      drafts.splice(draft.originalIndex, 1);
      status.textContent = "";
      render();
    });
    actionCell.append(removeButton);
    row.append(dateCell, channelCell, contentCell, actionCell);
    return row;
  }));
  emptyState.hidden = drafts.length > 0;
  countOutput.textContent = `${drafts.length} brouillon${drafts.length === 1 ? "" : "s"}`;
  exportButton.disabled = drafts.length === 0;
  clearButton.disabled = drafts.length === 0;
}

textInput.addEventListener("input", () => {
  charCount.textContent = `${EditorialPlannerUtils.characterCount(textInput.value)} caractères Unicode`;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const draft = {
    date: dateInput.value,
    channel: channelInput.value.trim(),
    title: titleInput.value.trim(),
    text: textInput.value.trim(),
  };
  if (!draft.date || !draft.channel || !draft.title || !draft.text) {
    status.textContent = "Renseignez la date, le canal, le titre et le brouillon.";
    return;
  }
  drafts.push(draft);
  status.textContent = "";
  titleInput.value = "";
  textInput.value = "";
  charCount.textContent = "0 caractères Unicode";
  render();
  titleInput.focus();
});

clearButton.addEventListener("click", () => {
  drafts = [];
  status.textContent = "";
  render();
});

exportButton.addEventListener("click", () => {
  if (drafts.length === 0) return;
  const rows = [
    ["Date", "Canal", "Titre", "Brouillon"],
    ...drafts
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((draft) => [draft.date, draft.channel, draft.title, draft.text]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(EditorialPlannerUtils.csvCell).join(",")).join("\r\n")}\r\n`;
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "calendrier-editorial.csv";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

render();
