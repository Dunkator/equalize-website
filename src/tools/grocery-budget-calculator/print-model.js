// Grocery budget printout (P04 C1.5). Summary, allocations, period equivalents with the
// approved estimate wording, spending and the daily amount where entered, and period
// dates where used. The planning note prints only when ticked; an optional blank
// spending log gives handwriting space. No calculation: every figure is the model's.

import { p } from '/js/ui/print.js';
import { pb } from '/js/ui/print-blocks.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';
import {
  ESTIMATE_NOTE, MODE_NAME, dailyRounding, percentText, periodWords, datesLine, equivalents, fromText,
  dailyText, rangeText, longDate, dayCount, people
} from './text.js';

const UNALLOCATED_HUE = 8;

export function buildPrint(model, choices = { options: [] }) {
  const options = choices.options || [];
  const money = minor => formatMoney(minor, model.currency);
  const words = periodWords(model);
  const n = model.categories.length;
  const pct = model.mode === 'percentage' && n > 0;
  const estimates = equivalents(model).filter(e => e.estimate);
  // The headline estimate: monthly, or weekly when the budget is already a calendar month.
  const headline = estimates.find(e => e.key === 'monthly') || estimates[0];
  const hasActual = model.actualSpent !== null;
  const over = hasActual && model.overage > 0n;

  /* Masthead and summary card */
  const meta = [['Prepared', longDate(today())]];
  if (model.dateRange) meta.unshift(['Period', rangeText(model.dateRange.startDate, model.dateRange.endDate)]);
  const own = model.period === 'custom' ? `for ${dayCount(model.dateRange.days)}` : words.after;
  const summaryLine = [
    `${money(model.budget)} ${own}`,
    n ? `${n} categor${n === 1 ? 'y' : 'ies'} ${MODE_NAME[model.mode]}` : 'no categories',
    model.householdSize !== null ? people(model.householdSize) : null
  ].filter(Boolean).join(' \u00b7 ');

  const facts = [{ icon: 'cart', lead: money(model.unallocated), text: n ? `unallocated, after ${money(model.allocated)} for categories` : 'unallocated: no categories added' }];
  facts.push({ icon: 'calendar', lead: `${headline.label}:`, text: money(headline.amount) });
  if (model.perPerson !== null) facts.push({ icon: 'people', lead: `${money(model.perPerson)} per person`, text: `${words.per}, an average for ${people(model.householdSize)}` });
  if (hasActual) facts.push(over
    ? { icon: 'receipt', lead: `${money(model.overage)} over budget`, text: `after spending ${money(model.actualSpent)}` }
    : { icon: 'receipt', lead: `${money(model.balance)} left`, text: `after spending ${money(model.actualSpent)}` });
  const summary = p.summary({
    label: model.period === 'custom' ? 'Grocery budget' : words.label, figure: money(model.budget), unit: words.per,
    note: datesLine(model) || `Covers ${{ monthly: 'a calendar month', weekly: 'a week', biweekly: 'a fortnight' }[model.period]}`, noteIcon: 'calendar',
    factsLabel: 'At a glance', facts
  });

  /* Allocations: table and a share bar (display only; exact amounts in the table).
     Past four categories the table goes compact and drops the initials badges, which
     set the row height; the share bar labels its own segments. */
  const compact = n > 4;
  const allocationRows = model.categories.map(c => [compact ? c.label : p.who({ hue: c.hue, name: c.label }), ...(pct ? [percentText(c.points, { trim: true })] : []), { lead: money(c.amount) }]);
  allocationRows.push(['Unallocated', ...(pct ? [''] : []), { lead: money(model.unallocated) }]);
  const allocation = p.table({
    columns: [{ label: 'Category' }, ...(pct ? [{ label: 'Share', num: true }] : []), { label: 'Amount', num: true }],
    rows: allocationRows,
    total: ['Total budget', ...(pct ? [''] : []), money(model.budget)],
    compact
  });
  const segments = [...model.categories.map(c => ({ hue: c.hue, value: Number(c.amount), label: c.label })),
    { hue: UNALLOCATED_HUE, value: Number(model.unallocated), label: 'Unallocated' }];
  // Eight hues: past seven categories a colour would mean two things, so the table stands alone.
  const shareBar = n && n < UNALLOCATED_HUE ? pb.bar({ label: 'The budget by category', segments }) : null;

  /* Budget used: the bar caps at the whole budget; the text gives the full value */
  const usedPct = percentText(model.usage.points);
  const usageBar = hasActual
    ? pb.bar({ label: `Budget used: ${usedPct}`, segments: over
      ? [{ hue: 1, value: 1, label: `Spent ${usedPct} \u00b7 over budget` }]
      : [{ hue: 1, value: Number(model.actualSpent), label: `Spent ${usedPct}` }, { hue: UNALLOCATED_HUE, value: Number(model.balance), label: 'Left' }] })
    : pb.bar({ label: `Budget allocated: ${usedPct}`, segments: [{ hue: 1, value: Number(model.allocated), label: `Allocated ${usedPct}` }, { hue: UNALLOCATED_HUE, value: Number(model.unallocated), label: 'Unallocated' }] });

  /* Weekly and monthly figures: the original amount beside every estimate, with the approved wording */
  const figures = [
    p.table({
      columns: [{ label: 'Figure' }, { label: 'Amount', num: true }],
      rows: [[model.period === 'custom' ? `Budget for ${dayCount(model.dateRange.days)}` : words.label, { lead: money(model.budget) }],
        ...estimates.map(e => [e.label, money(e.amount)])],
      compact: true
    }),
    pb.para(ESTIMATE_NOTE)
  ];

  const sections = [p.section({ icon: 'list', heading: 'How the budget is allocated', aside: n ? MODE_NAME[model.mode] : 'no categories' },
    allocation, shareBar, hasActual ? null : usageBar)];

  if (hasActual) {
    const rows = [['Spent so far', money(model.actualSpent)],
      [over ? 'Over budget' : 'Left to spend', { lead: money(over ? model.overage : model.balance) }],
      ['Budget used', usedPct]];
    if (model.daily && model.daily.amount !== null) rows.push([`Per day, ${dayCount(model.daily.remainingDays)} left`, { lead: money(model.daily.amount) }]);
    // The sentence repeats the per-day row in the ordinary case, so it prints only when it adds
    // something: the period has ended or not started, or nothing is left to spend.
    const plainDaily = model.daily && model.daily.amount !== null && model.balance > 0n && model.daily.asOfDate >= model.daily.startDate;
    const daily = plainDaily ? null : dailyText(model);
    sections.push(pb.duo(
      pb.box({ icon: 'calendar', heading: 'Weekly and monthly' }, ...figures),
      pb.box({ icon: 'receipt', heading: model.daily ? `Spent up to ${longDate(model.daily.asOfDate)}` : 'Spending so far' },
        p.table({ columns: [{ label: 'Figure' }, { label: 'Amount', num: true }], rows, compact: true }),
        usageBar,
        daily ? pb.para(daily) : null)));
  } else {
    sections.push(p.section({ icon: 'calendar', heading: 'Weekly and monthly figures', aside: model.period === 'custom' ? `from ${money(model.budget)} for ${dayCount(model.dateRange.days)}` : fromText(model).replace(/^From/, 'from') }, ...figures));
  }

  if (options.includes('note') && model.note) {
    sections.push(p.note({ icon: 'pencil', lead: 'Planning note:', text: model.note }));
  }
  if (options.includes('log')) {
    sections.push(p.section({ icon: 'pencil', heading: 'Spending log', aside: 'fill in as you shop' },
      p.table({ columns: [{ label: 'Date' }, { label: 'Where or what' }, { label: 'Spent', num: true }, { label: 'Left', num: true }],
        rows: Array.from({ length: 8 }, () => ['\u00a0', '', '', '']) })));
  }

  const rounding = model.daily && model.daily.amount !== null && model.balance > 0n ? ` ${dailyRounding(model)}` : '';
  return {
    running: 'Grocery budget',
    nodes: [p.doc({},
      p.mast({ title: 'Grocery budget', summary: summaryLine, meta }),
      summary,
      ...sections,
      p.endnote(`Amounts are to the nearest ${money(1n)} and add up to the budget exactly. Weekly and monthly estimates use 52 weeks a year.${rounding}`))]
  };
}
