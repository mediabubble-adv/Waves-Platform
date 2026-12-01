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

test('home provides equally identifiable Beach and Island destination entry points', () => {
  const html = render('/');
  assert.match(html, /href="\/beach"/);
  assert.match(html, /href="\/island"/);
  assert.match(html, /Waves Beach/);
  assert.match(html, /Waves Island/);
  assert.match(html, /Photo pending/);
});

test('choosing either destination opens its own honest detail page and preserves the choice in booking preview', () => {
  const englishHome = render('/');
  assert.ok(englishHome.includes('href="/beach"'), 'Beach should lead to its destination details');
  assert.ok(englishHome.includes('href="/island"'), 'Island should lead to its destination details');
  const arabicHome = render('/ar');
  assert.ok(arabicHome.includes('href="/ar/beach"'), 'Arabic Beach should keep its localized route');
  assert.ok(arabicHome.includes('href="/ar/island"'), 'Arabic Island should keep its localized route');

  const destinations = [
    { path: '/beach', name: 'Waves Beach', booking: '/book?experience=beach', lang: 'en', dir: 'ltr', pending: 'Details to be confirmed' },
    { path: '/island', name: 'Waves Island', booking: '/book?experience=island', lang: 'en', dir: 'ltr', pending: 'Details to be confirmed' },
    { path: '/ar/beach', name: 'Waves Beach', booking: '/ar/book?experience=beach', lang: 'ar', dir: 'rtl', pending: 'التفاصيل محتاجة تأكيد' },
    { path: '/ar/island', name: 'Waves Island', booking: '/ar/book?experience=island', lang: 'ar', dir: 'rtl', pending: 'التفاصيل محتاجة تأكيد' },
  ];
  for (const destination of destinations) {
    const html = render(destination.path);
    assert.ok(html.includes(destination.name), `${destination.path} should identify the selected destination`);
    assert.ok(html.includes(`href="${destination.booking}"`), `${destination.path} should carry the selection into booking`);
    assert.ok(html.includes(`lang="${destination.lang}"`), `${destination.path} should expose its page language`);
    assert.ok(html.includes(`dir="${destination.dir}"`), `${destination.path} should expose its reading direction`);
    assert.ok(html.includes(destination.pending), `${destination.path} should not present unverified details as facts`);
  }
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
