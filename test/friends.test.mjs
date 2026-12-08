import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../src/service.mjs';
import { initialState } from '../src/track.mjs';
import { studentView } from '../src/student-feature.mjs';

const password = 'fictional-classroom-pass';
function request(service, body, cookie = '') {
  return service.handle({ method: body ? 'POST' : 'GET', body, headers: {
    'content-type': 'application/json', host: 'localhost', cookie,
  } });
}
async function account(service, alias, room) {
  const response = await request(service, { op: 'register', room, alias, password });
  assert.equal(response.status, 200, JSON.stringify(response.data));
  return response.headers['Set-Cookie'].split(';')[0];
}
const save = (id, event) => ({ op: 'act', requestId: id, action: 'save', input: { id: event } });
const counts = ({ friendsSaved, friendsBusy, friendsSimilar }) => ({ friendsSaved, friendsBusy, friendsSimilar });

test('friends in the same room see each other\'s saved events', async t => {
  const service = createService({ env: { CLASSROOM_DB: ':memory:' } });
  t.after(() => service.close());
  const maya = await account(service, 'maya', 'ROOM-FRIENDS');
  const sam = await account(service, 'sam', 'ROOM-FRIENDS');
  assert.equal((await request(service, save('friend-save-001', 'sample:open-bench'), maya)).status, 200);
  const view = (await request(service, undefined, sam)).data.view;
  assert.deepEqual(view.friends.map(f => f.alias), ['maya']);
  assert.deepEqual(view.friends[0].events.map(e => e.title), ['Robotics Open Bench']);
});

test('my own calendar is not listed as a friend', async t => {
  const service = createService({ env: { CLASSROOM_DB: ':memory:' } });
  t.after(() => service.close());
  const maya = await account(service, 'maya', 'ROOM-SELF');
  await request(service, save('self-save-0001', 'sample:art'), maya);
  const view = (await request(service, undefined, maya)).data.view;
  assert.deepEqual(view.friends, []);
  assert.equal(view.agenda.length, 1);
});

test('people in another room are not shown, and friends see only saved events', async t => {
  const service = createService({ env: { CLASSROOM_DB: ':memory:' } });
  t.after(() => service.close());
  const maya = await account(service, 'maya', 'ROOM-ONE');
  const jo = await account(service, 'jo', 'ROOM-TWO');
  await request(service, save('other-room-001', 'sample:art'), maya);
  await request(service, { op: 'act', requestId: 'private-suggest-1', action: 'student.suggest',
    input: { feature: 'first-choice' } }, maya);
  assert.deepEqual((await request(service, undefined, jo)).data.view.friends, []);
  const sam = await account(service, 'sam', 'ROOM-ONE');
  const shared = (await request(service, undefined, sam)).data;
  assert.deepEqual(Object.keys(shared.view.friends[0]), ['alias', 'events']);
  assert.equal(shared.view.friends[0].events.length, 1);
});

test('workshop cards know how many friends saved, are busy at, or share a topic word with each event', () => {
  const state = initialState();
  const bench = state.catalog.events.find(e => e.id === 'sample:open-bench');
  const option = id => studentView(state, [{ alias: 'maya', events: [bench] }])
    .cards[0].options.find(o => o.id === id);
  assert.ok(studentView(state).cards[0].options.every(o => o.friendsSaved === 0 && o.friendsBusy === 0 &&
    o.friendsSimilar === 0), 'All zero when I am alone.');
  assert.deepEqual(counts(option('sample:open-bench')), { friendsSaved: 1, friendsBusy: 0, friendsSimilar: 0 });
  assert.deepEqual(counts(option('sample:sensor')), { friendsSaved: 0, friendsBusy: 1, friendsSimilar: 1 });
  assert.deepEqual(counts(option('sample:art')), { friendsSaved: 0, friendsBusy: 0, friendsSimilar: 0 });
  assert.equal(option('sample:sound').friendsSimilar, 0, 'Sharing a theme is not enough: a topic word must match.');
  assert.equal(option('sample:robotics-film').friendsSimilar, 1);
  assert.equal(state.student, undefined, 'Friends are never saved into my account.');
});

test('a workshop action through the service uses friends without storing them', async t => {
  const service = createService({ env: { CLASSROOM_DB: ':memory:' } });
  t.after(() => service.close());
  const maya = await account(service, 'maya', 'ROOM-CARDS');
  const sam = await account(service, 'sam', 'ROOM-CARDS');
  await request(service, save('cards-save-001', 'sample:open-bench'), maya);
  const result = await request(service, { op: 'act', requestId: 'cards-suggest-01', action: 'student.suggest',
    input: { feature: 'first-choice' } }, sam);
  assert.equal(result.status, 200, JSON.stringify(result.data));
  const option = result.data.view.student.cards[0].options.find(o => o.id === 'sample:open-bench');
  assert.equal(option.friendsSaved, 1);
});

test('a saved card choice stays shown even when it no longer fits the card\'s list', () => {
  const state = initialState();
  state.student = { cards: { 'short-visit': { choice: 'sample:sound', observations: {}, offer: null, nextDecision: 1 } } };
  const card = studentView(state).cards.find(c => c.id === 'short-visit');
  // The starter short-visit card only lists events of 75 minutes or less. The 60-minute Sound Lab fits,
  // so try one that does not: Robot Film Club is 90 minutes.
  state.student.cards['short-visit'].choice = 'sample:robotics-film';
  const kept = studentView(state).cards.find(c => c.id === 'short-visit');
  assert.ok(card.options.some(o => o.id === 'sample:sound'));
  assert.equal(kept.choice, 'sample:robotics-film');
  assert.equal(kept.options.at(-1).id, 'sample:robotics-film');
});
