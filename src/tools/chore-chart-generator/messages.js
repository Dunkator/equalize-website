import { issuesFrom } from '/js/adapters/run-core.js';

export const messages = {
  INVALID_TEXT: [
    [/^members/, ({ subject }) => 'Enter a name of up to 40 characters for ' + subject + '.'],
    [/^room/, 'Enter a room name of up to 40 characters.'],
    [/category$/, 'Enter a category of up to 60 characters.'],
    'Enter a chore of up to 100 characters.'
  ],
  INVALID_LIST: [
    [/^room/, 'Use up to 20 rooms. Choose an existing room or leave it blank.'],
    [/eligibleMemberIds/, ({ subject }) => 'Choose at least one person who can do “' + subject + '”.'],
    [/weekdays/, ({ subject }) => 'Choose at least one day for “' + subject + '”.'],
    [/members/, 'Include between 1 and 20 people.'],
    'Include between 1 and 100 chores.'
  ],
  INVALID_INTEGER: 'Enter 1 to 480 whole minutes or leave the estimate blank.',
  INVALID_CHOICE: 'Choose a listed option.',
  INVALID_DATE: 'Choose a valid date for the first week.',
  DATE_RANGE: 'Choose a date that keeps every week between years 1 and 9999.',
  START_NOT_WEEK_BOUNDARY: 'Choose the first day of your week.',
  DUPLICATE_TASK: 'This chore already appears in that room. Change the chore or room.',
  DUPLICATE_SOURCE: 'That suggestion is already in this room. Choose a different room.',
  DUPLICATE_ROOM_NAME: 'Use the existing room name or give this room a different name.',
  DUPLICATE_MEMBER_NAME: ({ subject }) => 'Give ' + subject + ' a different name. Each person needs a unique name.',
  UNKNOWN_ROOM: 'Choose a room on this chart.',
  UNKNOWN_MEMBER: 'Choose someone who is still on the chart.',
  INELIGIBLE_ASSIGNEE: ({ subject }) => 'Choose a fixed owner who can do “' + subject + '” or tick their name above.',
  INCOMPLETE_ESTIMATES: ({ missingDurationCount: n }) => jobsMissing(n) + ' Totals only include known minutes.'
};

const jobsMissing = n => n === 1 ? 'One job has no estimate.' : n + ' jobs have no estimate.';

export function issues(result, { editing, subject, members = [] } = {}) {
  return issuesFrom(result, messages, {
    mapPath(path) {
      if (editing) {
        if (path.startsWith('room')) return 'room';
        return path.split('.')[1] || 'title';
      }
      if (path === 'members') return 'members[' + Math.max(0, members.length - 1) + '].name';
      return path === 'date' ? 'startDate' : path;
    },
    subjectFor(path) {
      const i = path.match(/^members\[(\d+)\]/)?.[1];
      return i === undefined ? subject : 'person ' + (Number(i) + 1);
    }
  }).map(issue => issue.path ? issue : { ...issue, path: editing ? 'title' : 'startDate' });
}
