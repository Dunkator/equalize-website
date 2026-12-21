import { downloadCsv } from '/js/ui/csv.js';

const columns = [
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'task', label: 'Task', type: 'text' },
  { key: 'room', label: 'Room', type: 'text' },
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'owner', label: 'Assignee', type: 'text' },
  { key: 'minutes', label: 'Estimated minutes', type: 'integer' }
];

export function exportChart(model, filename, generic) {
  return downloadCsv(filename, columns, model.occurrences.map(item => ({
    task: item.title, date: item.date, room: model.roomNames.get(item.roomId), category: item.category,
    owner: model.people.get(item.assigneeId)[generic ? 'generic' : 'name'], minutes: item.estimatedMinutes
  })));
}
