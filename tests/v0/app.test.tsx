import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Breaks caught: wrong locale/route dispatch, live-looking booking action,
// editable staff controls, invented pass issuance, or collecting PII in v0.
let App: React.ComponentType<{ pathname: string }> | undefined;
let loadError: unknown;
try { ({ App } = await import('../../client/src/App.tsx')); }
catch (error) { loadError = error; }
function render(pathname: string) {
  assert.equal(typeof App, 'function', `v0 App is not implemented yet: ${String(loadError)}`);
  return renderToStaticMarkup(React.createElement(App!, { pathname }));
}

test('home provides equally identifiable Beach and Island booking entry points', () => {
  const html = render('/');
  assert.match(html, /href="\/book\?experience=beach"/);
  assert.match(html, /href="\/book\?experience=island"/);
  assert.match(html, /Waves Beach/);
  assert.match(html, /Waves Island/);
  assert.match(html, /Photo pending/);
});

test('Arabic booking renders the equivalent route in real RTL rather than English fallback', () => {
  const html = render('/ar/book');
  assert.match(html, /lang="ar"/);
  assert.match(html, /dir="rtl"/);
  assert.match(html, /href="\/book"/);
  assert.match(html, /اختار/);
});

test('booking v0 cannot submit a reservation or collect personal guest details', () => {
  const html = render('/book');
  assert.match(html, /No reservation is created/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>[^<]*Live bookings unavailable/);
  assert.doesNotMatch(html, /name="(email|phone|fullName)"/);
  assert.doesNotMatch(html, /Booking confirmed/);
});

test('staff v0 is locked and does not simulate staff authentication or QR validation', () => {
  const html = render('/staff');
  assert.match(html, /Staff access not configured/);
  assert.match(html, /<button[^>]*disabled=""[^>]*>[^<]*Scan QR/);
  assert.match(html, /<input[^>]*disabled=""/);
  assert.doesNotMatch(html, /Guest checked in|Signed in as/);
});

test('pass v0 refuses to show a QR without a real confirmed reservation', () => {
  const html = render('/pass');
  assert.match(html, /No guest pass issued/);
  assert.doesNotMatch(html, /data:image|<canvas|Booking confirmed/);
});

test('unknown routes render a safe not-found view rather than a booking page', () => {
  const html = render('/missing');
  assert.match(html, /Page not found/);
  assert.doesNotMatch(html, /name="date"/);
});
