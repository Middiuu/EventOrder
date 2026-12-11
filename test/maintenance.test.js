const test = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");

const {
  acquireRestoreLock,
  getMaintenanceState,
  maintenanceMiddleware,
  releaseRestoreLock,
} = require("../src/maintenance");

test("la disconnessione HTTP non rilascia il lock mentre il restore continua", () => {
  const req = {};
  const res = new EventEmitter();
  let nextCalled = false;

  acquireRestoreLock(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(getMaintenanceState().restoreInProgress, true);

  res.emit("close");
  assert.equal(getMaintenanceState().restoreInProgress, true);

  releaseRestoreLock(req);
  assert.equal(getMaintenanceState().restoreInProgress, false);
});

test("il lock di restore viene rilasciato una sola volta a risposta conclusa", () => {
  const req = {};
  const res = new EventEmitter();

  acquireRestoreLock(req, res, () => {});
  res.emit("finish");
  releaseRestoreLock(req);

  assert.deepEqual(getMaintenanceState(), {
    backupInProgress: false,
    restoreInProgress: false,
  });
});

test("durante il restore ogni richiesta, anche una GET, e' bloccata con 503", () => {
  const req = {};
  const lockRes = new EventEmitter();
  acquireRestoreLock(req, lockRes, () => {});

  const headers = {};
  let nextCalled = false;
  const res = {
    setHeader: (k, v) => { headers[k] = v; },
    status: (code) => ({ json: (body) => ({ code, body }) }),
  };
  const result = maintenanceMiddleware({}, res, () => { nextCalled = true; });

  assert.equal(result.code, 503);
  assert.equal(headers["Retry-After"], "2");
  assert.match(result.body.error, /Ripristino del database in corso/);
  assert.equal(nextCalled, false);

  releaseRestoreLock(req);
  assert.equal(getMaintenanceState().restoreInProgress, false);
});

test("fuori dal restore il middleware lascia proseguire la richiesta", () => {
  let nextCalled = false;
  maintenanceMiddleware({}, {}, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
