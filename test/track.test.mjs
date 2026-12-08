import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, initialState, studentCandidates, view } from '../src/track.mjs';
import { classroom } from '../src/events.mjs';

test('every account starts with the same six classroom events', () => {
  const s = initialState();
  assert.deepEqual(view(s).events.map(e => e.title), ['Robotics Open Bench', 'Build a Sensor', 'Art After Hours',
    'Code a Constellation', 'Electronic Sound Lab', 'Robot Film Club']);
  assert.ok(!classroom().some(e => e.title.includes('Earlier')), 'Past events are left out.');
  assert.ok(studentCandidates(s).every(a => a.label && a.features.length));
});

test('adding and removing an event changes only my calendar', () => {
  const s = initialState();
  assert.equal(apply(s, 'save', { id: 'sample:open-bench' }).activity, 'Saved an event.');
  assert.equal(apply(s, 'save', { id: 'sample:open-bench' }), undefined, 'Adding twice does nothing.');
  assert.deepEqual(view(s).agenda.map(e => e.title), ['Robotics Open Bench']);
  assert.equal(view(s).events.length, 6, 'The event stays in the Events list.');
  assert.ok(!studentCandidates(s).some(e => e.id === 'sample:open-bench'), 'Cards skip events already in my calendar.');
  assert.throws(() => apply(s, 'save', { id: 'sample:past' }));
  assert.throws(() => apply(s, 'profile', {}), /Unknown/);
  assert.equal(apply(s, 'remove', { id: 'sample:open-bench' }).activity, 'Removed a saved event.');
  assert.equal(view(s).agenda.length, 0);
});

test('an older account with another event source or search gets the classroom events again', () => {
  const s = initialState();
  s.catalog = { source: 'mit', query: 'robotics', events: [] };
  assert.equal(view(s).events.length, 6);
  assert.equal(studentCandidates(s).length, 6);
});
