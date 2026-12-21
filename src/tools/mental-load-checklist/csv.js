import { downloadCsv } from '/js/ui/csv.js';
import { stages, statuses, personLabel } from './text.js';

const columns = [
  { key: 'responsibility', label: 'Responsibility', type: 'text' },
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'stage', label: 'Stage', type: 'enum', values: stages },
  { key: 'status', label: 'Status', type: 'enum', values: Object.values(statuses) },
  { key: 'assignee', label: 'Assignee', type: 'text' }
];

export function exportMap(model, named, filename) {
  const rows = [];
  for (const { title, category, cells } of model.rows) {
    for (const { stage, status, owners } of cells) {
      for (const person of owners.length ? owners : [null]) {
        rows.push({ responsibility: title, category, stage, status: statuses[status],
          assignee: person ? personLabel(person, named) : '' });
      }
    }
  }
  return downloadCsv(filename, columns, rows);
}
