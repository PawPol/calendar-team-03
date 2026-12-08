// Connect each learner's card to its own storage, its list of events and feedback.
import {studentCandidates} from './track.mjs';
import * as feature0 from './features/first-choice.mjs';
import * as feature1 from './features/online-plan.mjs';
import * as feature2 from './features/short-visit.mjs';

const registry = [
  {id: 'first-choice', module: feature0},
  {id: 'online-plan', module: feature1},
  {id: 'short-visit', module: feature2},
];

function freshProject() {
  return {choice: '', observations: {}, offer: null, nextDecision: 1};
}

function currentProject(state, id) {
  return state.student?.cards?.[id] ?? freshProject();
}

export function shortlist(module, candidates) {
  return module.eligibleOptions(candidates).slice(0, 8);
}

// What a card sends to the browser for each event.
const shown = ({id, label, friendsSaved, friendsBusy, friendsSimilar}) => ({id, label, friendsSaved, friendsBusy, friendsSimilar});

// friends are the other people in my room (alias and saved events). They are never saved into my state.
export function studentView(state, friends = []) {
  const candidates = studentCandidates(state, friends);
  const cards = registry.map(({id, module}) => {
    const project = currentProject(state, id);
    const options = shortlist(module, candidates).map(shown);
    // Keep showing my saved choice even if it no longer fits the card's list (for example a friend saved it).
    const saved = project.choice && !options.some(option => option.id === project.choice) &&
      candidates.find(option => option.id === project.choice);
    if (saved) options.push(shown(saved));
    const offer = project.offer;
    return {
      id, title: module.title, question: module.question, options,
      choice: project.choice, count: Object.keys(project.observations).length,
      offer: offer ? {
        decisionId: offer.decisionId, label: offer.label, id: offer.arm.id,
        learned: offer.arm.learned, score: offer.arm.score,
        reward: project.observations[offer.decisionId]?.reward ?? null,
      } : null,
    };
  });
  // The unqualified view and actions address the first card for small demos.
  return {...cards[0], cards};
}

const defaultActivity = {
  save: 'Saved a starting choice on a workshop event card.',
  rate: 'Rated a suggestion on a workshop event card.',
};

// Each feature file names the generic activity log messages for its own card.
// Clearing a choice (saving "Pick a plan") uses clear:, then save:.
export function activityMessage(module, kind) {
  for (const key of kind === 'clear' ? ['clear', 'save'] : [kind]) {
    const text = module.activity?.[key];
    if (typeof text === 'string' && text.trim()) return text.trim();
  }
  return defaultActivity[kind === 'clear' ? 'save' : kind];
}

export function applyStudent(state, action, input = {}, friends = []) {
  const featureId = input.feature ?? 'first-choice';
  const entry = registry.find(item => item.id === featureId);
  if (!entry) throw new Error('Pick a workshop feature from this app.');
  const project = currentProject(state, featureId);
  const options = shortlist(entry.module, studentCandidates(state, friends));
  let activity;
  switch (action) {
    case 'student.save': {
      if (input.choice !== '' && input.choice !== project.choice && !options.some(option => option.id === input.choice)) {
        throw new Error("Pick an event from your card's list, or clear your choice.");
      }
      entry.module.saveChoice(project, input.choice);
      activity = activityMessage(entry.module, input.choice === '' ? 'clear' : 'save');
      break;
    }
    case 'student.suggest': {
      const top = entry.module.scoreChoices(options, project)[0];
      if (!top) throw new Error('This card has no events to suggest right now.');
      const decisionId = featureId + '-' + project.nextDecision++;
      project.offer = {
        decisionId, label: top.label,
        arm: {id: top.id, features: [...top.features], prior: top.prior,
          learned: top.learned, score: top.score},
      };
      activity = activityMessage(entry.module, 'suggest');
      break;
    }
    case 'student.rate': {
      if (!project.offer || project.offer.decisionId !== input.decisionId) {
        throw new Error('Rate the suggestion currently displayed on this card.');
      }
      if (input.reward !== 1 && input.reward !== -1) throw new Error('Choose a positive or negative rating.');
      entry.module.recordVote(project, project.offer, input.reward);
      activity = activityMessage(entry.module, 'rate');
      break;
    }
    default:
      throw new Error('Unknown student card action.');
  }
  state.student ??= {cards: {}};
  state.student.cards[featureId] = project;
  return activity ? {activity} : {};
}
