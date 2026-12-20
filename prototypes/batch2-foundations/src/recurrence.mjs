import { coreValue, identity, record, sum } from './contract.mjs';
import { dateParts, dayIndex } from './dates.mjs';
import { currency, paymentCadences, readBills } from './money.mjs';

function occurrence(bill, date, clamped) {
  return {
    id: `${bill.id}@${date}`, billId: bill.id, label: bill.label,
    date, cadence: bill.cadence, amount: bill.amount, clamped,
  };
}

export function generateBillOccurrences(input, financial, household) {
  record(input, 'input');
  const dates = coreValue(household.datesInMonth(input.month), 'month', 'INVALID_MONTH');
  const monthStart = dateParts(dates[0], 'month', household);
  const startIndex = dayIndex(monthStart, household);
  const code = currency(input.currency, financial);
  const ids = new Set();
  const indices = new Set();
  const bills = readBills(input.bills, code, financial, (row, at) => ({
    ...identity(row, at, ids, indices),
    anchor: dateParts(row.firstDueDate, `${at}.firstDueDate`, household),
  }));
  bills.sort((a, b) => a.creationIndex - b.creationIndex);
  const order = new Map(bills.map(bill => [bill.id, bill.creationIndex]));
  const occurrences = [];
  for (const bill of bills) {
    const interval = paymentCadences[bill.cadence];
    if (interval.days) {
      const untilAnchor = dayIndex(bill.anchor, household) - startIndex;
      const steps = Math.max(0, Math.ceil(-untilAnchor / interval.days));
      for (let offset = untilAnchor + steps * interval.days; offset < dates.length; offset += interval.days) {
        occurrences.push(occurrence(bill, dates[offset], false));
      }
      continue;
    }

    const monthsSinceAnchor = (monthStart.year - bill.anchor.year) * 12 + monthStart.month - bill.anchor.month;
    if (monthsSinceAnchor < 0 || monthsSinceAnchor % interval.months !== 0) continue;
    const day = Math.min(bill.anchor.day, dates.length);
    occurrences.push(occurrence(bill, dates[day - 1], day !== bill.anchor.day));
  }

  occurrences.sort((a, b) => {
    if (a.date === b.date) return order.get(a.billId) - order.get(b.billId);
    return a.date < b.date ? -1 : 1;
  });
  return { month: input.month, currency: code, occurrences, total: sum(occurrences.map(row => row.amount)) };
}
