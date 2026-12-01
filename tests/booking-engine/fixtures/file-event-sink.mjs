import { appendFile } from 'node:fs/promises';

// Test-only event sink: records each published event as one JSON line in the file named by
// BOOKING_TEST_SINK_FILE. The worker loads it through BOOKING_EVENT_SINK_MODULE.
export function createEventSink() {
  return {
    async publish(event) {
      await appendFile(process.env.BOOKING_TEST_SINK_FILE, `${JSON.stringify(event)}\n`);
    },
  };
}
