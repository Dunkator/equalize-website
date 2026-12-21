import { h } from '/js/ui/dom.js';
import { p, printIcon } from '/js/ui/print.js';
import { today } from '/js/ui/today.js';
import { count } from './model.js';

// Fixed line art supplements headings. Colour identifies the category only.
const icons = new Map([
  ['produce', 'M12 8C4 3 1 13 7 20Q9 22 12 20Q16 22 18 19C23 11 19 5 12 8ZM12 8Q11 3 8 2M13 6Q14 2 19 2Q18 6 13 6Z'],
  ['bakery', 'M5 19C-3 12 14 -1 20 5C26 11 11 25 5 19ZM7 9L10 12M11 6L14 9M15 4L18 7'],
  ['meat-fish', 'M2 12Q8 2 17 10L22 6V18L17 14Q8 22 2 12ZM7 11H7.5M12 8Q9 12 12 16'],
  ['dairy-alternatives', 'M5 8L8 4V2H17V4L20 8V22H5ZM5 8H20M8 4H17M14 8V22M8 14H11'],
  ['chilled', 'M4 6H20L18 21H6ZM2 6V3H22V6ZM6 12H18M7 16H17'],
  ['pantry', 'M6 3H18V6H6ZM7 6L5 9V20Q5 22 7 22H17Q19 22 19 20V9L17 6M5 11H19M5 18H19'],
  ['frozen', 'M12 2V22M3 7L21 17M3 17L21 7M9 4L12 7L15 4M9 20L12 17L15 20M4 11L7 9L6 5M18 19L17 15L20 13M4 13L7 15L6 19M18 5L17 9L20 11'],
  ['drinks', 'M5 8H19L17 22H7ZM11 13L14 3L20 2M6 14H18'],
  ['snacks', 'M21 12A9 9 0 1 1 12 3Q11 8 16 8Q15 13 21 12ZM8 9H9M12 16H13M7 14H8']
]);

function header(group, caption) {
  const symbol = printIcon(group.id === 'household' ? 'home' : group.id === 'other' ? 'shopping' : 'pencil');
  if (icons.has(group.id)) {
    const path = document.createElementNS(symbol.namespaceURI, 'path');
    path.setAttribute('d', icons.get(group.id));
    symbol.replaceChildren(path);
  }
  return h('header', {}, h('span', { class: 'p-sec-ico' }, symbol),
    h('h2', { text: group.label }), h('small', { text: caption }));
}

function line() {
  return h('li', { class: 'shop-line' }, p.checkbox(), h('i'), h('i'));
}

function purchase(item, ticks) {
  return h('li', { class: 'shop-row' }, p.checkbox({ done: ticks && item.completed }),
    h('span', { text: item.title }), item.quantity && h('b', { text: item.quantity }));
}

// Balance chunks within dense categories to avoid a single dangling item.
// Wide, long names and quantities need extra depth on both paper sizes.
function parts(items) {
  const wide = items.some(item => item.title.length > 50 || item.quantity.length > 18);
  const size = Math.ceil(items.length / Math.ceil(items.length / (wide ? 4 : 10)));
  const chunks = [];
  for (let start = 0; start < items.length; start += size) chunks.push(items.slice(start, start + size));
  return chunks;
}

function card(group, caption, rows) {
  return h('section', { class: 'shop-card p-h' + group.hue },
    header(group, caption), h('ul', {}, rows));
}

function template(categories) {
  const slots = Math.min(16, Math.max(3, Math.floor(40 / categories.length) - 1));
  return categories.map((group, i) => {
    const extra = categories.length === 11 && i < 5 ? 1 : 0;
    return card(group, 'Qty', Array.from({ length: slots + extra }, line));
  });
}

function populated(model, ticks) {
  return model.groups.flatMap(group => {
    const chunks = parts(group.items);
    return chunks.map((chunk, i) => {
      const rows = chunk.map(item => purchase(item, ticks));
      if (model.counts.total <= 20 && i === chunks.length - 1) rows.push(line());
      return card(group, i ? 'continued' : count(group.items.length), rows);
    });
  });
}

export function buildPrint(model, { options }, categories) {
  const ticks = model && options.includes('ticks');
  const caption = !model ? 'Write each item on the left and its quantity on the right.' :
    count(model.counts.total) + ' by category' + (ticks ? ' · ' + model.counts.completed + ' in the basket' : ' · tick as you shop');
  const cards = model ? populated(model, ticks) : template(categories);
  const prepared = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(new Date(today() + 'T00:00:00Z'));
  const extra = model && model.counts.total > 30 ? 12 : 6;
  const doc = p.doc({},
    p.mast({ title: 'Shopping list', summary: caption, meta: model ? [['Prepared', prepared]] : [['Shopping date', null]] }),
    h('div', { class: 'shop-groups' }, cards),
    h('div', { class: 'p-keep' },
      model && model.counts.total < 200 && h('section', { class: 'shop-card shop-extra' },
        header({ label: 'Last-minute additions' }, 'Item · Qty'), h('ul', {}, Array.from({ length: extra }, line))),
      p.endnote(ticks ? 'Ticks show what was already in the basket.' : 'Tick each box when the item goes in your basket.')));
  doc.dataset.tool = 'shopping-list';
  return { nodes: [doc], running: 'Shopping list · tick when in basket' };
}
