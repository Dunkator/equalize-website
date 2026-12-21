import { downloadCsv } from '/js/ui/csv.js';
import { frequency } from './text.js';

const columns = [
  { key: 'date', label: 'Date', type: 'date' },
  { key: 'title', label: 'Task', type: 'text' },
  { key: 'room', label: 'Room', type: 'text' },
  { key: 'recurrence', label: 'Recurrence', type: 'enum', values: Object.values(frequency) },
  { key: 'estimatedMinutes', label: 'Estimated minutes', type: 'integer' }
];

export function exportSchedule(model, filename) {
  return downloadCsv(filename, columns, model.jobs.map(job => ({ ...job, recurrence: frequency[job.frequency] })));
}
