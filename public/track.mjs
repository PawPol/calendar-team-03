import { boot } from './classroom.mjs';
import { burst } from './fun.mjs';

const $ = id => document.getElementById(id);
const formats = { online:'Online', inperson:'In person', hybrid:'Hybrid' };
let state, busy = false;
let addedFrom = null; // where the last Add was clicked, for a little party

function element(tag, content, cls) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if (cls) node.className = cls;
  return node;
}
function button(label, handler, attrs = {}) {
  const btn = element('button', label);
  btn.type = 'button';
  Object.assign(btn, attrs);
  btn.addEventListener('click', handler);
  return btn;
}
function format(event, options) {
  return new Intl.DateTimeFormat('en-US', { ...options, timeZone: state.timeZone }).format(new Date(event.start));
}
function details(event) {
  const date = format(event, {weekday:'short', month:'short', day:'numeric'});
  const time = format(event, {hour:'numeric', minute:'2-digit'});
  return [date, time, formats[event.format], event.location].filter(Boolean).join(' · ');
}
function row(event, added) {
  const article = element('article', null, 'event');
  const stamp = element('div', null, 'stamp');
  stamp.setAttribute('aria-hidden', 'true');
  stamp.append(element('span', format(event, {month:'short'})), element('strong', format(event, {day:'numeric'})));
  const body = element('div', null, 'event-body');
  body.append(element('h3', event.title), element('p', details(event), 'meta'));
  if (event.topics?.length) body.append(element('p', event.topics.join(' · '), 'small'));
  const add = added
    ? button('Added ✓', () => {}, {disabled:true})
    : button('Add', (click) => { addedFrom = click.currentTarget.getBoundingClientRect(); act('save', {id:event.id}); });
  add.setAttribute('aria-label', (added ? 'Already in my calendar: ' : 'Add to my calendar: ') + event.title);
  article.append(stamp, body, add);
  return article;
}
function render(view) {
  state = view;
  const mine = new Set(view.agenda.map(e => e.id));
  $('catalog').replaceChildren(...view.events.map(e => row(e, mine.has(e.id))));
  $('agenda').replaceChildren(...(view.agenda.length ? view.agenda.map(e => {
    const box = element('article', null, 'mini');
    box.append(element('strong', e.title), element('p', details(e), 'meta'),
      button('Remove', () => act('remove', {id:e.id}), {ariaLabel:'Remove ' + e.title}));
    return box;
  }) : [element('p', 'Click Add on an event to put it here.', 'empty')]));
  const friends = view.friends ?? [];
  $('friends').replaceChildren(...(friends.length ? friends.map(friend => {
    const box = element('article', null, 'friend');
    box.append(element('strong', friend.alias));
    if (friend.events.length) {
      const list = element('ul');
      for (const e of friend.events) {
        const item = element('li');
        item.append(element('span', e.title), ' ', element('span', '· ' + details(e), 'meta'));
        list.append(item);
      }
      box.append(list);
    } else box.append(element('p', 'No saved events yet.', 'meta'));
    return box;
  }) : [element('p', 'Nobody else is in your room yet. Copy your room code and send it to a friend.', 'empty')]));
}
async function act(action, input, message) {
  if (busy) return;
  busy = true;
  $('track-status').textContent = '';
  try {
    await api.act(action, input);
    $('track-status').textContent = message ?? '';
    if (action === 'save') burst(addedFrom, ['🎉', '🥳', '✨', '🎈']);
  }
  catch (err) { $('track-status').textContent = err.message || 'That change could not be saved. Try again.'; }
  finally { busy = false; }
}
const api = boot({render});
document.addEventListener('classroom:signout', () => {
  state = undefined;
  for (const id of ['track-status', 'catalog', 'agenda', 'friends']) $(id).replaceChildren();
});
