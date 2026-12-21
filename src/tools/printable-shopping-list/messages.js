import { issuesFrom } from '/js/adapters/run-core.js';

export const errors = {
  empty: 'Add at least one item to build a list, or print a blank template.',
  name: 'Enter a category name of up to 60 characters.',
  duplicate: 'That category already exists. Choose a different name.',
  quantity: 'Use up to 40 characters for the quantity.',
  categories: 'Keep up to 20 categories. Remove one before adding another.',
  category: 'Choose an existing category.',
  collision: title => 'Other already contains “' + title + '”. Cancel and edit one of the items before moving this group.'
};

const messages = {
  INVALID_LIST: 'You can select up to 200 items. Remove some items or add fewer at once.',
  INVALID_TEXT: 'Enter an item name of up to 100 characters.',
  DUPLICATE_TASK: 'That item is already in this category. Edit the existing item or choose a different category.',
  DUPLICATE_SOURCE: 'That suggestion is already on your list.',
  UNKNOWN_ROOM: errors.category,
  UNKNOWN_TASK: 'Build the list again before changing this tick.',
  INVALID_COMPLETION: 'Build the list again to update your ticks.'
};

export function issues(result, prefix = '') {
  return issuesFrom(result, messages, {
    mapPath: path => prefix + (path.endsWith('.roomId') ? 'category' : 'title')
  });
}
