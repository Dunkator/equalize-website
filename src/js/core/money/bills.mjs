import { allocate, equal, sum } from './allocation.mjs';
import { household, incomeShares, lines, period } from './household.mjs';
import { choice, run } from './validation.mjs';

function comparison(memberId, equal, proportional) {
  return { memberId, equal, proportional, difference: proportional - equal };
}

export const compareBills = input => run(() => {
  const { currency, members } = household(input);
  const mode = choice(input.incomeMode, 'incomeMode', ['individual', 'combined']);
  const income = incomeShares(input, members, mode);
  const weights = income.proportions.map(p => p.numerator);
  const bills = lines(input.bills, 'bills', 100, 'Bill', currency, (row, at, amount) => {
    const even = equal(amount, members.length);
    const weighted = allocate(amount, weights);
    return { contributions: members.map(({ id }, i) => comparison(id, even[i], weighted[i])) };
  });

  // Totals must reproduce the visible lines, including each line's tie decisions.
  const contributions = members.map(({ id }, i) => comparison(
    id,
    sum(bills.map(bill => bill.contributions[i].equal)),
    sum(bills.map(bill => bill.contributions[i].proportional)),
  ));
  return {
    currency, members, period: period(input.period, 'period'), ...income,
    bills, total: sum(bills.map(bill => bill.amount)), contributions,
  };
});
