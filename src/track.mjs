// Plans with friends: the classroom events, my own calendar, and the friend counts
// that the Student workshop cards use.
import { classroom, upcoming, words } from './events.mjs';

export const trackId = 'calendar';
// Every account shows event times in this time zone.
export const timeZone = 'America/Los_Angeles';

export function initialState() {
  return { catalog: { source: 'sample', events: classroom() }, agenda: [] };
}

// The events everyone in the class sees. (Accounts made before this version may hold an
// old search or another event source. They get the classroom sample again.)
function events(state) {
  const catalog = state.catalog;
  return catalog?.source === 'sample' && !catalog.query && Array.isArray(catalog.events) ? catalog.events : classroom();
}

// Topic groups. Each card suggestion uses them to tell events apart.
const themes = [
  ['robot','robotics','robots','engineering','electronics','sensor'],
  ['coding','programming','code','computer','software','technology'],
  ['art','arts','design','drawing','visual'],
  ['music','musical','sound','audio'],
  ['science','research','space','astronomy','physics'],
  ['film','cinema','movie','movies'],
  ['talk','lecture','seminar','presentation'],
  ['workshop','making','build','maker'],
];
function tokensFor(event) { return words([event.title, ...event.topics].join(' ')); }

// Upcoming events that are not already in my calendar, ready for the workshop cards.
function candidates(state) {
  const mine = new Set((state.agenda ?? []).map(e => e.id));
  return events(state).flatMap(event => {
    if (mine.has(event.id) || !upcoming(event)) return [];
    const vocabulary = new Set(tokensFor(event));
    const tags = themes.map(theme => Number(theme.some(term => vocabulary.has(term))));
    // Equal-length vectors keep a longer list of tags from winning simply through uncertainty.
    const raw = [0.25, ...tags, Number(['online','hybrid'].includes(event.format)), 0];
    const norm = Math.hypot(...raw);
    return [{ id:event.id, event, features:raw.map(value => value / norm), prior:0 }];
  });
}

export function apply(state, action, input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw Error('An action needs an object.');
  state.agenda ??= [];
  switch (action) {
    case 'save': {
      if (state.agenda.some(e => e.id === input.id)) return;
      const event = events(state).find(e => e.id === input.id);
      if (!event || !upcoming(event)) throw Error('Pick an event from the list.');
      if (state.agenda.length >= 100) throw Error('Remove an event before adding another.');
      state.agenda.push(event);
      return {activity:'Saved an event.'};
    }
    case 'remove': {
      if (!state.agenda.some(e => e.id === input.id)) return;
      state.agenda = state.agenda.filter(e => e.id !== input.id);
      return {activity:'Removed a saved event.'};
    }
    default: throw Error('Unknown action.');
  }
}

const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);
export function view(state) {
  return { timeZone, events: events(state).filter(upcoming),
    agenda: (state.agenda ?? []).slice().sort(byStart) };
}

// Friends' saved events, compared with one event: same event, overlapping time, or a shared topic word.
function timeRange(event) {
  const start = Date.parse(event.start);
  const end = event.end ? Date.parse(event.end) : start;
  return [start, Math.max(end, start)];
}
function overlaps(a, b) {
  const [aStart, aEnd] = timeRange(a);
  const [bStart, bEnd] = timeRange(b);
  return aStart < bEnd && bStart < aEnd;
}
// Two events are on a similar topic when they share a topic word, such as robotics.
function sharesTopic(a, b) {
  const topics = new Set((b.topics ?? []).map(t => t.toLowerCase()));
  return (a.topics ?? []).some(t => topics.has(t.toLowerCase()));
}
export function friendCounts(event, friends = []) {
  let friendsSaved = 0, friendsBusy = 0, friendsSimilar = 0;
  for (const friend of friends) {
    const saved = friend.events ?? [];
    const others = saved.filter(e => e.id !== event.id);
    if (saved.some(e => e.id === event.id)) friendsSaved++;
    if (others.some(e => overlaps(e, event))) friendsBusy++;
    if (others.some(e => sharesTopic(e, event))) friendsSimilar++;
  }
  return { friendsSaved, friendsBusy, friendsSimilar };
}

// What each workshop card can choose from. friends = the other people in my room.
export function studentCandidates(state, friends = []) {
  return candidates(state).map(({id,event,features,prior}) => ({
    id, label:event.title, features, prior, online:['online','hybrid'].includes(event.format),
    durationMinutes:event.end && !event.allDay ? (Date.parse(event.end) - Date.parse(event.start)) / 60000 : null,
    ...friendCounts(event, friends),
  }));
}
