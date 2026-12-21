import { issuesFrom } from '/js/adapters/run-core.js';

const messages = {
  INVALID_LIST: [[/^members/, 'Include 1 to 20 people.'], 'Include 1 to 100 responsibilities.'],
  INVALID_TEXT: [
    [/^members/, ({ subject }) => 'Enter a name of up to 40 characters for ' + subject + '.'],
    [/category$/, 'Enter a category of up to 60 characters.'],
    'Enter a responsibility of up to 100 characters.'
  ],
  DUPLICATE_TASK: 'That responsibility is already on the list. Use a different title.',
  DUPLICATE_SOURCE: 'That suggestion is already selected.',
  DUPLICATE_MEMBER_NAME: ({ subject }) => 'Choose a different name. “' + subject + '” is already on the list.'
};

export function memberIssues(result, members, duplicate) {
  return issuesFrom(result, messages, {
    mapPath: path => path === 'members' ? 'members[' + duplicate + '].name' : path,
    subjectFor(path) {
      const index = Number(path.match(/\d+/)?.[0] || 0);
      return result.errors[0].code === 'DUPLICATE_MEMBER_NAME'
        ? members[index].name.trim() : 'person ' + (index + 1);
    }
  });
}

export function taskIssues(result, target) {
  return issuesFrom(result, messages, {
    mapPath: path => target || (path.endsWith('.category') ? 'category' : 'title')
  });
}

export const limit = 'You can include up to 100 responsibilities. Remove one before adding another.';
export const problem = (path, message) => ({ ok: false, issues: [{ path, message }] });
export function stageProblem(task, stage, shared) {
  return problem(task.id + '-' + stage.toLowerCase(),
    (shared ? 'Choose at least two different people' : 'Choose one person') +
    ' for “' + task.title + '” (' + stage + ').');
}
