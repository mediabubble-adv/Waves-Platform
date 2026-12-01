import test from 'node:test';
import assert from 'node:assert/strict';
import { createDrainScheduler } from '../../server/booking/drain-scheduler.mjs';

// Fake interval timers so the tests run deterministically without waiting.
function fakeTimers() {
  const timers = new Map();
  let nextHandle = 1;
  return {
    setIntervalFn(callback) {
      const handle = nextHandle;
      nextHandle += 1;
      timers.set(handle, callback);
      return handle;
    },
    clearIntervalFn(handle) {
      timers.delete(handle);
    },
    fire(handle) {
      return timers.get(handle)?.();
    },
    activeCount() {
      return timers.size;
    },
  };
}

test('the scheduler drains once per tick and clears its timer when stopped', async () => {
  const timers = fakeTimers();
  let drains = 0;
  const engine = { drainPendingEvents: async () => { drains += 1; return 0; } };
  const scheduler = createDrainScheduler({
    engine,
    intervalMs: 30000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
    onError: () => {},
  });

  const handle = scheduler.start();
  await timers.fire(handle);
  await timers.fire(handle);
  assert.equal(drains, 2);

  scheduler.stop();
  assert.equal(timers.activeCount(), 0, 'stop must clear the timer so no further drains run');
});

test('a failed drain is reported and the next tick still drains', async () => {
  const timers = fakeTimers();
  const errors = [];
  let calls = 0;
  const engine = {
    drainPendingEvents: async () => {
      calls += 1;
      if (calls === 1) throw new Error('event bus unavailable');
      return 1;
    },
  };
  const scheduler = createDrainScheduler({
    engine,
    intervalMs: 30000,
    setIntervalFn: timers.setIntervalFn,
    clearIntervalFn: timers.clearIntervalFn,
    onError: (error) => errors.push(error.message),
  });

  const handle = scheduler.start();
  await timers.fire(handle);
  await timers.fire(handle);

  assert.deepEqual(errors, ['event bus unavailable']);
  assert.equal(calls, 2, 'a failed tick must not stop later ticks');
});
