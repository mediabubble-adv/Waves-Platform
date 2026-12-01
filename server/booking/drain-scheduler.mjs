// Runs the booking engine's drainPendingEvents on a fixed interval.
// Failures are reported through onError and never stop later ticks.
// Not wired into the server yet: it needs a real reservations adapter first.
export function createDrainScheduler({
  engine,
  intervalMs,
  setIntervalFn = setInterval,
  clearIntervalFn = clearInterval,
  onError = (error) => console.error('drainPendingEvents failed', error),
}) {
  let handle;

  async function tick() {
    try {
      await engine.drainPendingEvents();
    } catch (error) {
      onError(error);
    }
  }

  return {
    start() {
      handle = setIntervalFn(tick, intervalMs);
      return handle;
    },
    stop() {
      clearIntervalFn(handle);
      handle = undefined;
    },
  };
}
