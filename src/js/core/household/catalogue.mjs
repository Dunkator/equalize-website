import { run, choice, record, id, fail } from './result.mjs';

const definitions = [
  ['kitchen', 'Kitchen', ['Wash dishes', 'Wipe worktops', 'Clean hob', 'Clean sink', 'Clear expired food', 'Wipe cupboard fronts']],
  ['bathroom', 'Bathroom', ['Wipe basin', 'Clean toilet', 'Clean shower/bath', 'Clean mirror', 'Clean bathroom floor', 'Clean bathroom cabinet']],
  ['bedroom', 'Bedrooms', ['Change bedding', 'Make bed', 'Tidy bedroom', 'Dust bedroom surfaces', 'Organise clothes']],
  ['living', 'Living/shared spaces', ['Tidy living area', 'Vacuum floors', 'Mop hard floors', 'Dust shelves', 'Tidy shared storage']],
  ['laundry', 'Laundry', ['Sort laundry', 'Wash laundry', 'Dry laundry', 'Fold laundry', 'Put laundry away']],
  ['food', 'Food & shopping', ['Plan meals', 'Check food supplies', 'Write shopping list', 'Buy groceries', 'Put groceries away']],
  ['admin', 'Household administration', ['Review household bills', 'Track shared expenses', 'Organise household paperwork', 'Plan appointments', 'Arrange repairs', 'Review household supplies']],
  ['waste', 'Waste/outdoor', ['Take rubbish out', 'Sort recycling', 'Put collection bins out', 'Sweep entrance/outdoor area']],
  ['pets', 'Pets', ['Clean pet bowls', 'Clean pet resting area', 'Organise pet supplies']],
  ['coordination', 'Household coordination', ['Plan the coming week', 'Review shared responsibilities', 'Coordinate visitors', 'Organise household events']],
];
// IDs are deliberately enumerated through fixed category + position, not user-editable titles.
// Append new records; do not renumber these version-1 positions.
const base = definitions.flatMap(([prefix, category, titles]) => titles.map((title, i) => Object.freeze({
  id: 'catalogue-' + prefix + '-' + (i + 1), title, category,
})));
const supplement = Object.freeze({ id: 'suggestion-clean-bathroom', title: 'Clean bathroom', category: 'Bathroom' });
const all = [...base, supplement];
const byId = new Map(all.map(task => [task.id, task]));
const essentials = [
  'catalogue-kitchen-1', 'catalogue-kitchen-2', supplement.id, 'catalogue-bedroom-1',
  'catalogue-living-2', 'catalogue-laundry-2', 'catalogue-laundry-3', 'catalogue-laundry-5',
  'catalogue-food-1', 'catalogue-food-3', 'catalogue-waste-1', 'catalogue-admin-1',
];
export function catalogueTask(sourceId) {
  const source = byId.get(sourceId);
  if (!source) fail('UNKNOWN_CATALOGUE_TASK', 'sourceId', 'Unknown catalogue task.');
  return { id: source.id, sourceId: source.id, title: source.title, category: source.category, roomId: null, note: '', estimatedMinutes: null };
}
export function presetTasks(presetId) {
  choice(presetId, ['essentials', 'all'], 'presetId');
  return (presetId === 'essentials' ? essentials : base.map(task => task.id)).map(catalogueTask);
}
export const getCatalogue = () => run(() => ({ value: base.map(task => catalogueTask(task.id)) }));
export const getSupplementarySuggestions = () => run(() => ({ value: [catalogueTask(supplement.id)] }));
export const getPreset = presetId => run(() => ({ value: presetTasks(presetId) }));

const cleaning = {
  kitchen: [['catalogue-kitchen-2', 'daily', 5], ['catalogue-kitchen-3', 'weekly', 15], ['catalogue-kitchen-6', 'monthly', 20]],
  bathroom: [['catalogue-bathroom-1', 'daily', 3], [supplement.id, 'weekly', 20], ['catalogue-bathroom-6', 'monthly', 15]],
  living: [['catalogue-living-1', 'daily', 5], ['catalogue-living-2', 'weekly', 20], ['catalogue-living-4', 'monthly', 15]],
};
export const createCleaningTemplate = input => run(() => {
  record(input, 'input');
  choice(input.roomType, Object.keys(cleaning), 'roomType');
  id(input.roomId, 'roomId');
  const value = cleaning[input.roomType].map(([sourceId, frequency, estimatedMinutes]) => {
    const task = catalogueTask(sourceId);
    // The resulting ID is validated too: no silent truncation of long room IDs.
    return { ...task, id: id(input.roomId + '__' + sourceId, 'generatedTaskId'), roomId: input.roomId, estimatedMinutes,
      recurrence: frequency === 'monthly' ? { frequency, day: 1 } : { frequency } };
  });
  return { value };
});
export const createChoreStarterTasks = () => run(() => ({
  value: [
    ['catalogue-kitchen-1', [0, 1, 2, 3, 4, 5, 6], 10],
    ['catalogue-living-2', [5], 20],
    ['catalogue-waste-1', [1], 10],
  ].map(([sourceId, weekdays, estimatedMinutes], assignmentIndex) => ({ ...catalogueTask(sourceId), weekdays, estimatedMinutes, assignmentIndex })),
}));
