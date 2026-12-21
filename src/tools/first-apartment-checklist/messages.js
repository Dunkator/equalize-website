import { issuesFrom } from '/js/adapters/run-core.js';

const messages = {
  INVALID_LIST: 'You can select up to 200 entries. Remove some before adding more.',
  INVALID_TEXT: [
    [/\.title$/, 'Enter a title of up to 100 characters.'],
    [/\.category$/, 'Enter a category of up to 60 characters.'],
    [/\.note$/, 'Keep the note to 240 characters or fewer.']
  ],
  INVALID_CHOICE: 'Check the type and priority for this entry.',
  DUPLICATE_TASK: 'That title is already on your list. Give each item or task a different title, even across categories.',
  DUPLICATE_SOURCE: 'That suggestion is already on your list.'
};

export function issues(result, editing) {
  return issuesFrom(result, messages).map(issue => ({
    ...issue, path: editing ? issue.path.split('.')[1] || 'title' : 'count'
  }));
}

export const emptyIssue = { path: 'count', message: 'Add at least one item or setup task before building your checklist.' };
