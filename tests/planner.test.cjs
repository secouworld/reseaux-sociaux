"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const {
  characterCount,
  csvCell,
} = require("../examples/calendrier-editorial/planner.js");

test("counts Unicode code points without claiming platform-specific lengths", () => {
  assert.equal(characterCount("Bonjour"), 7);
  assert.equal(characterCount("été"), 3);
  assert.equal(characterCount("😀"), 1);
  assert.equal(characterCount(""), 0);
});

test("escapes quotes and formula-like fields for CSV export", () => {
  assert.equal(csvCell('Bonjour, "été"'), '"Bonjour, ""été"""');
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell(null), '""');
});
