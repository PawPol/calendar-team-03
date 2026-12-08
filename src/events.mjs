// The classroom sample: the same fictional events for every account, so friends in a room
// see the same list. The app pretends "now" is sampleClock, so the events stay upcoming.
import sample from '../data/classroom-events.json' with { type: 'json' };

export const sampleClock = sample.as_of;

export function words(value) {
  return String(value).toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function upcoming(event) {
  return Date.parse(event.start) >= Date.parse(sampleClock);
}

export function classroom() {
  return sample.events.map(event => ({ ...event, id: 'sample:' + event.id, source: 'sample', url: null }))
    .filter(upcoming);
}
