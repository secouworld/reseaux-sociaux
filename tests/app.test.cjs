"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const EditorialPlannerUtils = require("../examples/calendrier-editorial/planner.js");

const appSource = fs.readFileSync(
  path.join(__dirname, "../examples/calendrier-editorial/app.js"),
  "utf8"
);

class FakeElement {
  constructor() {
    this.handlers = {};
    this.children = [];
    this.value = "";
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
  }

  addEventListener(type, handler) {
    this.handlers[type] = handler;
  }

  append(...elements) {
    this.children.push(...elements);
  }

  replaceChildren(...elements) {
    this.children = elements;
  }

  setAttribute() {}

  focus() {
    this.focused = true;
  }

  remove() {}

  click() {
    this.handlers.click?.();
    if (this.download) downloads.push({ name: this.download, blob: createdBlob });
  }
}

let createdBlob;
let downloads;

function createPage() {
  downloads = [];
  const selectors = [
    "#draft-form",
    "#draft-date",
    "#draft-channel",
    "#draft-title",
    "#draft-copy",
    "#char-count",
    "#drafts",
    "#status",
    "#empty",
    "#draft-count",
    "#export",
    "#clear",
  ];
  const elements = new Map(selectors.map((selector) => [selector, new FakeElement()]));
  const document = {
    querySelector(selector) {
      return elements.get(selector);
    },
    createElement() {
      return new FakeElement();
    },
    body: new FakeElement(),
  };
  const context = {
    document,
    EditorialPlannerUtils,
    Blob,
    URL: {
      createObjectURL(blob) {
        createdBlob = blob;
        return "blob:test";
      },
      revokeObjectURL() {},
    },
    setTimeout() {},
  };
  vm.runInNewContext(appSource, context);
  return {
    ...Object.fromEntries(
      selectors.map((selector) => [selector.slice(1), elements.get(selector)])
    ),
    document,
  };
}

function submitDraft(page, { date, channel, title, text }) {
  page["draft-date"].value = date;
  page["draft-channel"].value = channel;
  page["draft-title"].value = title;
  page["draft-copy"].value = text;
  page["draft-form"].handlers.submit({ preventDefault() {} });
}

test("adds and date-sorts drafts locally, then removes them", () => {
  const page = createPage();
  submitDraft(page, {
    date: "2026-07-12",
    channel: "Carnet",
    title: "Deuxième",
    text: "Texte",
  });
  submitDraft(page, {
    date: "2026-07-10",
    channel: "Carnet",
    title: "Première",
    text: "Une idée",
  });

  assert.equal(page.drafts.children.length, 2);
  assert.equal(page.drafts.children[0].children[0].textContent, "2026-07-10");
  assert.equal(page["draft-count"].textContent, "2 brouillons");
  assert.equal(page.empty.hidden, true);
  page.drafts.children[0].children[3].children[0].click();
  assert.equal(page.drafts.children.length, 1);
  assert.equal(page["draft-count"].textContent, "1 brouillon");
});

test("counts draft text and exports CSV without posting", async () => {
  const page = createPage();
  page["draft-copy"].value = "été 😀";
  page["draft-copy"].handlers.input();
  assert.equal(page["char-count"].textContent, "5 caractères Unicode");
  submitDraft(page, {
    date: "2026-07-12",
    channel: "Carnet",
    title: "=Sommaire",
    text: 'été, "ouvert"',
  });
  page.export.click();

  const blob = downloads[0].blob;
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const csv = await blob.text();
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  assert.match(csv, /^"Date","Canal","Titre","Brouillon"/);
  assert.match(csv, /"'=Sommaire"/);
  assert.match(csv, /"été, ""ouvert"""/);
  assert.equal(downloads[0].name, "calendrier-editorial.csv");
});

test("requires complete drafts and clearing resets the list", () => {
  const page = createPage();
  submitDraft(page, {
    date: "",
    channel: "",
    title: "",
    text: "",
  });
  assert.equal(page.drafts.children.length, 0);
  assert.match(page.status.textContent, /Renseignez/);

  submitDraft(page, {
    date: "2026-07-12",
    channel: "Carnet",
    title: "Note",
    text: "Texte",
  });
  page.clear.click();
  assert.equal(page.drafts.children.length, 0);
  assert.equal(page.empty.hidden, false);
  assert.equal(page.export.disabled, true);
});
