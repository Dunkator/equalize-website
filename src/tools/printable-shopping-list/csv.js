import { downloadCsv } from '/js/ui/csv.js';

const columns = [
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'item', label: 'Item', type: 'text' },
  { key: 'quantity', label: 'Quantity', type: 'text' },
  { key: 'completed', label: 'Completed', type: 'enum', values: ['Yes', 'No'] }
];

export function exportShopping(model, filename) {
  const rows = model.groups.flatMap(group => group.items.map(row => ({
    category: group.label, item: row.title, quantity: row.quantity, completed: row.completed ? 'Yes' : 'No'
  })));
  return downloadCsv(filename, columns, rows);
}
