// Rent printout (W04-P03 §4.1). Incomes only when ticked; 5+ people: breakdown on page 2. No calculation.

import { p, initials } from '/js/ui/print.js';
import { pb } from '/js/ui/print-blocks.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';
import { formatShare } from '/js/adapters/shares.js';
import { METHOD_PHRASE, BASIS, INCOME_PERIOD, UNITS, SIZE_LABEL, periodText, sizeText, joinNames, leftoverText } from './text.js';

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));

export function buildPrint(model, choices = { options: [] }) {
  const money = minor => formatMoney(minor, model.currency);
  const period = periodText(model.period);
  const n = model.people.length;
  const people = `${n} people`;
  const rentShare = person => formatShare(person.amount, model.total);
  const showIncomes = model.method === 'income' && (choices.options || []).includes('incomes');
  const nearest = `Amounts are to the nearest ${money(1n)}. Leftover amounts go to the largest remainders, and a tie goes to the person listed first, so the shares add up to ${money(model.total)} exactly.`;

  /* Summary card */
  let summary;
  if (model.method === 'room') {
    summary = p.summary({
      label: 'Total rent', figure: money(model.total), unit: period.per,
      note: `${people}, ${model.rooms.length} bedroom${model.rooms.length === 1 ? '' : 's'}`, factsLabel: 'How it\u2019s split',
      facts: [
        UNITS[model.roomUnit] ? { icon: 'ruler', lead: 'By room size:', text: 'bigger bedrooms pay more' } : { icon: 'ruler', lead: 'By agreed weight:', text: 'higher weights pay more' },
        { icon: 'home', lead: `${model.commonPercent}% shared space`, text: `(${money(model.commonTotal)}), split equally` },
        { icon: 'scale', lead: `${100 - model.commonPercent}% by bedroom`, text: `(${money(model.privateTotal)}), across ${UNITS[model.roomUnit] ? sizeText(model.totalSize, model.roomUnit, model.sizeDigits) : `a total weight of ${sizeText(model.totalSize, model.roomUnit, model.sizeDigits).replace(/^weight /, '')}`}` }
      ]
    });
  } else if (model.method === 'income') {
    summary = p.summary({
      label: 'Total rent', figure: money(model.total), unit: period.per, note: people, factsLabel: 'How it\u2019s split',
      facts: [
        { icon: 'money', lead: 'By income:', text: 'higher incomes pay more' },
        { icon: 'scale', lead: 'In proportion', text: `to each person's ${INCOME_PERIOD[model.incomePeriod].toLowerCase()} ${BASIS[model.incomeBasis]}` },
        'Shares add up to the rent exactly'
      ]
    });
  } else {
    summary = p.summary({
      label: 'Total rent', figure: money(model.total), unit: period.per, note: people, factsLabel: 'How it\u2019s split',
      facts: [{ icon: 'people', lead: 'Equally', text: `between ${people}` }, 'Shares add up to the rent exactly']
    });
  }

  /* Person cards and share bar */
  const noteFor = person => {
    const lines = [{ lead: rentShare(person), text: 'of the rent' }];
    if (model.method === 'equal') lines.push('Equal share');
    if (model.method === 'income') lines.push(showIncomes ? `Income ${money(person.incomeMinor)}` : `${formatShare(person.incomeMinor, model.incomeTotal)} of household income`);
    if (model.method === 'room') lines.push(`${person.roomName}, ${sizeText(person.roomSize, model.roomUnit, model.sizeDigits)}${person.sharesRoom ? ' (shared)' : ''}`);
    return lines;
  };
  const cards = p.people(model.people.map(person => p.person({ hue: person.hue, name: person.name, amount: money(person.amount), note: noteFor(person) })));
  const bar = pb.bar({
    label: 'Share of the rent by person',
    segments: model.people.map(person => ({ hue: person.hue, value: Number(person.amount), label: `${initials(person.name)} \u00b7 ${rentShare(person)}` }))
  });

  /* Breakdown table */
  let table;
  if (model.method === 'room') {
    table = p.table({
      columns: [{ label: 'Person' }, { label: 'Bedroom' }, { label: SIZE_LABEL(model.roomUnit), num: true }, { label: 'Shared space', num: true }, { label: 'Bedroom part', num: true }, { label: 'Pays', num: true }],
      rows: model.people.map(person => [p.who(person), person.roomName, sizeText(person.roomSize, model.roomUnit, model.sizeDigits), money(person.common), money(person.private), { lead: money(person.amount) }]),
      total: ['Total', '', '', money(model.commonTotal), money(model.privateTotal), money(model.total)]
    });
  } else if (model.method === 'income') {
    const columns = [{ label: 'Person' }, { label: 'Income share', num: true }];
    if (showIncomes) columns.push({ label: 'Income', num: true });
    columns.push({ label: 'Pays', num: true });
    table = p.table({
      columns,
      rows: model.people.map(person => [p.who(person), formatShare(person.incomeMinor, model.incomeTotal), ...(showIncomes ? [money(person.incomeMinor)] : []), { lead: money(person.amount) }]),
      total: ['Total', '', ...(showIncomes ? [money(model.incomeTotal)] : []), money(model.total)]
    });
  } else {
    table = p.table({
      columns: [{ label: 'Person' }, { label: 'Share of rent', num: true }, { label: 'Pays', num: true }],
      rows: model.people.map(person => [p.who(person), rentShare(person), { lead: money(person.amount) }]),
      total: ['Total', '', money(model.total)]
    });
  }

  /* How this was worked out */
  const method = [];
  if (model.method === 'equal') {
    method.push(`The rent is split equally between ${people}.`);
    method.push(leftoverText(model.people, x => x.amount, model.currency, 'The rent') || 'It divides exactly, with nothing left over.');
  } else if (model.method === 'income') {
    method.push(`Each person pays in proportion to their share of everyone's ${INCOME_PERIOD[model.incomePeriod].toLowerCase()} ${BASIS[model.incomeBasis]} added together.`);
    method.push('Percentages are rounded for display; the amounts are exact.');
  } else {
    method.push(`${model.commonPercent}% of the rent covers shared space and is split equally. The rest is split by bedroom ${UNITS[model.roomUnit] ? 'size' : 'agreed weight'}.`);
    const shared = model.rooms.filter(room => room.occupants.length > 1);
    if (shared.length) method.push(`People sharing a bedroom split its part equally (${shared.map(room => `${joinNames(room.occupants)} in ${room.name}`).join('; ')}).`);
    const left = leftoverText(model.people, x => x.common, model.currency, 'The shared-space part');
    if (left) method.push(left);
    for (const room of shared) {
      const inRoom = leftoverText(model.people.filter(person => person.roomId === room.id), x => x.private, model.currency, `${room.name}'s part`);
      if (inRoom) method.push(inRoom);
    }
  }
  method.push(nearest);

  const agreement = pb.box({ icon: 'pencil', heading: 'Our agreement' },
    pb.para('We agree to this split from ', pb.write()),
    pb.signatures(model.people.map(person => person.name)));

  return {
    running: 'Rent split',
    nodes: [p.doc({},
      p.mast({ title: 'Rent split', summary: `${money(model.total)} ${period.after} \u00b7 ${METHOD_PHRASE[model.method]} \u00b7 ${people}`, meta: [['Prepared', displayDate(today())]] }),
      summary,
      p.section({ icon: 'people', heading: 'Who pays what', aside: period.each }, cards, bar),
      p.section({ icon: 'list', heading: 'Breakdown', breakBefore: n >= 5 }, table),
      pb.duo(pb.box({ icon: 'info', heading: 'How this was worked out' }, pb.bullets(method)), agreement),
      p.endnote('Agreeing a split doesn\u2019t change anyone\u2019s obligations under your tenancy.'))]
  };
}
