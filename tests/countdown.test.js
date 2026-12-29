import test from "node:test";
import assert from "node:assert/strict";
import { startCountdown } from "../js/countdown.js";

test("expired target enters celebration once and never displays negative time", () => {
  const previousWindow = globalThis.window;
  const previousNow = Date.now;
  globalThis.window = {
    setInterval() { throw new Error("An expired countdown must not start an interval."); },
    clearInterval() {}
  };
  Date.now = () => 2_000;

  try {
    const states = [];
    let celebrations = 0;
    const timer = startCountdown({
      targetMs: 1_000,
      onTick: (state) => states.push(state),
      onCelebrate: () => { celebrations += 1; }
    });

    assert.deepEqual(states[0], {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      completed: true
    });
    assert.equal(celebrations, 1);
    assert.equal(timer.hasCelebrated, true);
    timer.stop();
  } finally {
    Date.now = previousNow;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});

test("future target calculates time and clears its interval on stop", () => {
  const previousWindow = globalThis.window;
  const previousNow = Date.now;
  let intervalDelay = 0;
  let clearedId = null;
  globalThis.window = {
    setInterval(callback, delay) {
      intervalDelay = delay;
      return 73;
    },
    clearInterval(id) {
      clearedId = id;
    }
  };
  Date.now = () => 100_000;

  try {
    let latestState = null;
    const timer = startCountdown({
      targetMs: 161_000,
      onTick: (state) => { latestState = state; }
    });

    assert.deepEqual(latestState, {
      days: 0,
      hours: 0,
      minutes: 1,
      seconds: 1,
      completed: false
    });
    assert.equal(intervalDelay, 1_000);
    timer.stop();
    assert.equal(clearedId, 73);
  } finally {
    Date.now = previousNow;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  }
});
