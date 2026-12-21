import { downloadCsv } from '/js/ui/csv.js';
import { priorities, kinds, statuses } from './model.js';

const columns = [
  { key: 'priority', label: 'Priority', type: 'enum', values: Object.values(priorities) },
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'item', label: 'Item', type: 'text' },
  { key: 'kind', label: 'Kind', type: 'enum', values: Object.values(kinds) },
  { key: 'note', label: 'Note', type: 'text' },
  { key: 'status', label: 'Status', type: 'enum', values: Object.values(statuses) }
];

export function exportChecklist(model, filename) {
  const rows = model.groups.flatMap(group => group.items.map(item => ({
    priority: priorities[item.priority], category: item.category, item: item.title,
    kind: kinds[item.kind], note: item.note, status: statuses[item.status]
  })));
  return downloadCsv(filename, columns, rows);
}
