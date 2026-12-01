import test from 'node:test';
import assert from 'node:assert/strict';
import { robotsDirective } from '../../server/app.ts';

test('pages are not indexable unless WAVES_INDEXABLE is explicitly true', () => {
  assert.equal(robotsDirective({}), 'noindex, nofollow');
  assert.equal(robotsDirective({ WAVES_INDEXABLE: 'false' }), 'noindex, nofollow');
  assert.equal(robotsDirective({ WAVES_INDEXABLE: 'yes' }), 'noindex, nofollow');
});

test('an approved public deployment can opt into indexing with WAVES_INDEXABLE=true', () => {
  assert.equal(robotsDirective({ WAVES_INDEXABLE: 'true' }), 'index, follow');
});
