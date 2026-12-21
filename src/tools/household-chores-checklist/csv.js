import { downloadCsv } from '/js/ui/csv.js';

const columns = [
  { key: 'category', label: 'Category', type: 'text' },
  { key: 'room', label: 'Room', type: 'text' },
  { key: 'task', label: 'Task', type: 'text' },
  { key: 'note', label: 'Note', type: 'text' },
  { key: 'completed', label: 'Completed', type: 'enum', values: ['Yes', 'No'] }
];

export function exportChecklist(model, filename) {
  const rooms = new Map(model.rooms.map(room => [room.id, room.name]));
  const rows = model.groups.flatMap(group => group.items.map(item => ({
    category: item.category, room: rooms.get(item.roomId), task: item.title,
    note: item.note, completed: item.completed ? 'Yes' : 'No'
  })));
  return downloadCsv(filename, columns, rows);
}
