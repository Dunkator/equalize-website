import { issuesFrom } from '/js/adapters/run-core.js';

const messages = {
  INVALID_TEXT: [
    [/^rooms/, 'Enter a room name of up to 40 characters.'],
    'Enter a task of up to 100 characters.'
  ],
  INVALID_INTEGER: [
    [/\.day$/, 'Enter a whole day number from 1 to 31.'],
    [/^dailyLimitMinutes/, 'Enter a whole number of minutes from 1 to 1440 or leave the daily guide blank.'],
    [/^month/, 'Choose a month and year from 2000 to 2100.'],
    'Enter whole minutes from 1 to 480 or leave the estimate blank.'
  ],
  INVALID_MONTH: 'Choose a month and year from 2000 to 2100.',
  INVALID_LIST: [
    [/^preferredWeekdays/, 'Choose at least one day for weekly and monthly jobs, even for a daily-only plan.'],
    [/\.weekdays$/, 'Choose at least one weekday or use automatic scheduling.'],
    [/^rooms/, 'Use up to 20 rooms. Remove one before adding another.'],
    'Choose between 1 and 100 tasks. Add a task or remove some before continuing.'
  ],
  DUPLICATE_ROOM_NAME: 'That room already exists. Choose a different name.',
  DUPLICATE_TASK: 'That task is already in this room. Change the task or room.',
  DUPLICATE_SOURCE: 'This suggestion already belongs to that room. Choose another room.',
  UNKNOWN_ROOM: 'Choose an existing room.',
  ROOM_REQUIRED: 'Choose a room for each task.',
  INVALID_CHOICE: 'Choose a frequency for this task.',
  INVALID_RECURRENCE: 'Choose how often to repeat this task.',
  WEEKDAY_NOT_PREFERRED: 'Choose only preferred weekdays or change your preferred days first.'
};

// A dialog submits just one change against a previously validated draft.
// A later change to preferred days can conflict with an existing task.
export function issues(result, { roomEdit, tasks = [], rooms = [] } = {}) {
  return issuesFrom(result, messages).map(issue => {
    const { code, path } = issue;
    const task = tasks.find(t => path.startsWith('tasks.' + t.id + '.'));
    if (task) {
      const name = rooms.find(r => r.id === task.roomId).name;
      return { path: 'preferred', message: 'Restore the preferred days for “' + task.title +
        '” in ' + name + ' or edit its weekly days.' };
    }
    let field = 'title';
    if (roomEdit) field = path.startsWith('tasks') ? 'template' : 'name';
    else if (path === 'preferredWeekdays') field = 'preferred';
    else if (path.startsWith('month')) field = 'month';
    else if (path === 'dailyLimitMinutes') field = 'guide';
    else if (path === 'tasks') field = 'add';
    else if (path.endsWith('.estimatedMinutes')) field = 'minutes';
    else if (path.endsWith('.day')) field = 'day';
    else if (path.endsWith('.weekdays')) field = 'chosen';
    else if (path.includes('.recurrence')) field = 'frequency';
    else if (code === 'DUPLICATE_SOURCE' || code === 'UNKNOWN_ROOM') field = 'room';
    return { ...issue, path: field };
  });
}
