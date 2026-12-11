const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const PROJECT_ROOT = path.join(__dirname, "..");

function lineCount(relativePath) {
  const source = fs.readFileSync(path.join(PROJECT_ROOT, relativePath), "utf8");
  return source.split("\n").length;
}

test("i router backend separati rispettano il ratchet di dimensione", () => {
  // Ratchet bloccato al conteggio attuale: per crescere estrarre un modulo, non alzare il limite.
  const limits = new Map([
    ["src/routes/reports.js", 109],
    ["src/routes/database-maintenance.js", 262],
    ["src/routes/products.js", 228],
    ["src/routes/sessions.js", 207],
    ["src/routes/carts.js", 235],
    ["src/routes/sales.js", 191],
  ]);

  for (const [file, maximum] of limits) {
    const actual = lineCount(file);
    assert.ok(actual <= maximum, `${file}: ${actual} righe, massimo consentito ${maximum}`);
  }
});

test("i controller frontend rispettano il ratchet di dimensione", () => {
  const limits = new Map([
    ["public/app.js", 1216],
    ["public/cassa-controller.js", 1186],
    ["public/cart-model.js", 220],
    ["public/operation-attempts.js", 62],
    ["public/payment-model.js", 149],
    ["public/products-controller.js", 421],
  ]);

  for (const [file, maximum] of limits) {
    const actual = lineCount(file);
    assert.ok(actual <= maximum, `${file}: ${actual} righe, massimo consentito ${maximum}`);
  }
});

test("l'orchestratore database non cresce oltre il ratchet corrente", () => {
  assert.ok(lineCount("src/db.js") <= 783, "src/db.js supera il limite di 783 righe");
  assert.ok(
    lineCount("src/database-recovery.js") <= 160,
    "src/database-recovery.js supera il limite di 160 righe"
  );
});
