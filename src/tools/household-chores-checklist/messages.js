import { issuesFrom } from '/js/adapters/run-core.js';

const messages = {
  INVALID_LIST: [
    [/^rooms/, 'You can use up to 20 rooms. Choose an existing room.'],
    'Choose between 1 and 200 tasks. Remove some tasks before adding more.'
  ],
  INVALID_TEXT: [
    [/^rooms/, 'Enter a room name of up to 40 characters.'],
    [/\.title$/, 'Enter a task of up to 100 characters.'],
    [/\.category$/, 'Enter a category of up to 60 characters.'],
    [/\.note$/, 'Keep the note to 240 characters or fewer.']
  ],
  DUPLICATE_TASK: 'That task is already on your list for this room. Change the task or choose another room.',
  DUPLICATE_SOURCE: 'That suggestion is already in this room. Choose another room.',
  DUPLICATE_ROOM_NAME: 'That room already exists. Select it or use a different name.'
};

// The editor submits one change against an otherwise valid selection.
export function issues(result, editing = false) {
  return issuesFrom(result, messages).map(issue => {
    let path = 'search';
    if (editing) {
      if (issue.path.startsWith('rooms')) path = issue.code === 'INVALID_LIST' ? 'room' : 'roomName';
      else if (issue.code === 'DUPLICATE_SOURCE') path = 'room';
      else path = issue.path.split('.')[1] || 'title';
    }
    return { ...issue, path };
  });
}
