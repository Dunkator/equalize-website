// "Settling up" printout (W04-P03 §4.3, approved Direction B). No calculation:
// every figure is the core's, formatted.
//
// - Payments first: a tinted panel, one unbreakable row each (payer, "pays",
//   recipient, amount, a "Paid" box), or "Already balanced".
// - Where everyone stands: one card per person, "Receives" or "Pays", with
//   paid and fair share, labelled "before the payments above".
// - Every expense: a numbered ledger with a total row. Up to LEDGER_INLINE_MAX
//   expenses print on page 1; more go to an appendix from page 2, and page 1
//   says how many and their total. Unticking the ledger option prints the
//   summary only, and says what was left out. Nothing is dropped silently.
// - Option "shares": each person's share of every expense (the detailed ledger).
// - "A record only…" is printed on every settlement.
// Layout classes (p-pays, p-pay, p-bal) are in tool-print.css.

import { p, initials } from '/js/ui/print.js';
import { h } from '/js/ui/dom.js';
import { today } from '/js/ui/today.js';
import { formatMoney } from '/js/adapters/money.js';
import { POSITION, magnitude, count, paymentsHeading, sharedText, sharesText, leftoverText } from './text.js';

export const LEDGER_INLINE_MAX = 10;
const TOOL = 'expense-split';
const RECORD_ONLY = 'A record only. Equalize\u2019s free tools don\u2019t send, request or track payments.';

const displayDate = iso => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const hueClass = hue => `p-h${hue}`;
const badge = (hue, name) => h('span', { class: `p-who ${hueClass(hue)}` }, h('span', { class: 'p-badge', text: initials(name) }), h('span', { text: name }));

export function buildPrint(model, choices = { options: [] }) {
  const money = minor => formatMoney(minor, model.currency);
  const options = choices.options || [];
  const withLedger = options.includes('ledger');
  const withShares = options.includes('shares');
  const n = model.expenses.length;
  const totalText = `${money(model.total)} in total`;

  /* Payments */
  const payments = model.balanced
    ? p.note({ icon: 'check', lead: 'Already balanced.', text: 'Everyone paid exactly their fair share, so nobody needs to pay anyone.' })
    : h('ol', { class: 'p-pays' }, model.transfers.map(t => h('li', { class: 'p-pay' },
      badge(t.fromHue, t.from),
      h('span', { class: 'p-pay-verb' }, h('span', { text: 'pays' }), h('i', { class: 'p-pay-arrow' })),
      badge(t.toHue, t.to),
      h('b', { class: 'p-pay-amt', text: money(t.amount) }),
      h('span', { class: 'p-pay-tick' }, p.checkbox(), h('span', { text: 'Paid' })))));

  /* Where everyone stands */
  const cards = model.people.map(person => h('article', { class: `p-pcard p-bal ${hueClass(person.hue)}` },
    h('p', { class: 'p-pname' }, h('span', { class: 'p-badge', text: initials(person.name) }), h('span', { text: person.name })),
    h('p', { class: `p-bal-pos p-bal-pos--${person.position}`, text: POSITION[person.position] }),
    h('p', { class: 'p-pamount', text: money(magnitude(person.balance)) }),
    h('dl', { class: 'p-bal-facts' },
      h('div', {}, h('dt', { text: 'Paid' }), h('dd', { text: money(person.paid) })),
      h('div', {}, h('dt', { text: 'Fair share' }), h('dd', { text: money(person.share) })))));
  const cols = model.people.length <= 4 ? model.people.length : 3;

  /* Every expense */
  // With shares, the shares column names who shared each expense, so it replaces "Split between".
  const columns = [{ label: '#', num: true }, { label: 'Expense' }, { label: 'Paid by' }, { label: withShares ? 'Each share' : 'Split between' }, { label: 'Amount', num: true }];
  const ledger = () => p.table({
    compact: n > 5 || withShares,
    columns,
    rows: model.expenses.map(e => [String(e.n), { lead: e.label }, e.payer, withShares ? sharesText(e, model.currency) : sharedText(e), money(e.amount)]),
    total: ['', `Total of ${count(n, 'expense')}`, '', '', money(model.total)]
  });
  const inline = withLedger && n <= LEDGER_INLINE_MAX;
  const appendix = withLedger && n > LEDGER_INLINE_MAX;

  /* How this was worked out (short; the leftover detail when it fits) */
  const method = ['Each expense is split equally between the people it was for, in whole units of the currency. A balance is what someone paid minus their fair share.'];
  method.push(model.balanced ? 'Everyone paid exactly their fair share.' : 'Payments pair the largest amount owed with the largest amount due, so someone may pay a person who didn\u2019t buy a particular item; the totals still come out exactly.');
  const left = leftoverText(model, { max: 3 });
  if (left) method.push(left);

  const doc = p.doc({},
    p.mast({ title: 'Settling up', summary: `${count(n, 'expense')} \u00b7 ${totalText} \u00b7 ${count(model.people.length, 'person', 'people')}`, meta: [['Prepared', displayDate(today())]] }),
    p.section({ icon: 'swap', heading: paymentsHeading(model.transfers.length), aside: model.balanced ? '' : 'tick each one when it is paid' }, payments),
    p.section({ icon: 'scale', heading: 'Where everyone stands', aside: model.balanced ? '' : 'before the payments above' }, p.people(cards, cols)),
    inline ? p.section({ icon: 'receipt', heading: 'Every expense', aside: `${n} in total` }, ledger()) : null,
    appendix ? p.note({ icon: 'receipt', lead: 'Expense appendix.', text: `All ${n} expenses behind these figures (${totalText}) are listed in the appendix, starting on the next page.` }) : null,
    withLedger ? null : p.note({ icon: 'receipt', lead: 'Summary only.', text: `The ${count(n, 'expense')} behind these figures (${totalText}) are not printed. Tick \u201cThe list of expenses\u201d on the page to include them.` }),
    p.note({ icon: 'info', lead: 'How this was worked out.', text: method.join(' ') }),
    p.endnote(RECORD_ONLY),
    appendix ? p.section({ icon: 'receipt', heading: 'Appendix: every expense', aside: `${count(n, 'expense')} \u00b7 ${totalText}`, breakBefore: true }, ledger()) : null);
  doc.dataset.tool = TOOL;
  return { running: 'Settling up', nodes: [doc] };
}
