import test from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../js/storage.js";

function withStorage(initialValue, callback, shouldThrow = false) {
  const previousWindow = globalThis.window;
  const values = new Map();
  if (initialValue !== null) values.set("new-year-exe-2027:v1", initialValue);

  globalThis.window = {
    localStorage: {
      getItem(key) {
        if (shouldThrow) throw new Error("Storage unavailable");
        return values.has(key) ? values.get(key) : null;
      },
      setItem(key, value) {
        if (shouldThrow) throw new Error("Storage unavailable");
        values.set(key, value);
      },
      removeItem(key) {
        values.delete(key);
      }
    }
  };

  try {
    callback(values);
  } finally {
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
}

test("mission completion persists and can be reset", () => {
  withStorage(null, (values) => {
    const storage = createStorage();
    assert.deepEqual(storage.getCompletedMissions(), []);
    assert.equal(storage.setMissionComplete("growth", true), true);
    assert.deepEqual(storage.getCompletedMissions(), ["growth"]);
    assert.equal(storage.setMissionComplete("growth", false), true);
    assert.deepEqual(storage.getCompletedMissions(), []);
    storage.setMissionComplete("future", true);
    assert.equal(storage.resetMissions(), true);
    assert.deepEqual(JSON.parse(values.get("new-year-exe-2027:v1")), { completedMissions: [] });
  });
});

test("malformed local data is discarded safely", () => {
  withStorage("{not-json", (values) => {
    const storage = createStorage();
    assert.deepEqual(storage.getCompletedMissions(), []);
    assert.equal(values.has("new-year-exe-2027:v1"), false);
  });
});

test("unavailable browser storage does not break the site", () => {
  withStorage(null, () => {
    const storage = createStorage();
    assert.deepEqual(storage.getCompletedMissions(), []);
    assert.equal(storage.setMissionComplete("growth", true), false);
  }, true);
});
