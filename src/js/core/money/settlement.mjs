import { equal, sum } from './allocation.mjs';
import { household, lines } from './household.mjs';
import { memberRef, run, selected } from './validation.mjs';

function matchBalances(balances) {
  const open = balances.map(({ memberId, balance }) => ({ memberId, balance }));
  const transfers = [];
  // Re-scan after every transfer. Strict comparisons preserve creation order on ties.
  // Each transfer clears at least one balance, and the last clears both.
  while (true) {
    let debtor = open[0];
    let creditor = open[0];
    for (const row of open) {
      if (row.balance < debtor.balance) debtor = row;
      if (row.balance > creditor.balance) creditor = row;
    }
    if (debtor.balance === 0n && creditor.balance === 0n) return transfers;
    if (debtor.balance >= 0n || creditor.balance <= 0n) throw new Error('Unreconciled ledger.');
    const amount = -debtor.balance < creditor.balance ? -debtor.balance : creditor.balance;
    debtor.balance += amount;
    creditor.balance -= amount;
    transfers.push({ fromId: debtor.memberId, toId: creditor.memberId, amount });
  }
}

export const settleExpenses = input => run(() => {
  const { currency, members } = household(input);
  const ledger = new Map(members.map(({ id }) => [id, { memberId: id, paid: 0n, share: 0n }]));
  const expenses = lines(input.expenses, 'expenses', 200, 'Expense', currency, (row, at, amount) => {
    const payerId = memberRef(row.payerId, members, at + '.payerId');
    const participants = selected(row.participantIds, members, at + '.participantIds');
    const shares = equal(amount, participants.length);
    ledger.get(payerId).paid += amount;
    const allocations = participants.map(({ id }, i) => {
      ledger.get(id).share += shares[i];
      return { memberId: id, amount: shares[i] };
    });
    return { payerId, allocations };
  });
  const balances = [...ledger.values()].map(row => ({ ...row, balance: row.paid - row.share }));
  const transfers = matchBalances(balances);
  return {
    currency, members, total: sum(expenses.map(row => row.amount)),
    expenses, balances, transfers, balanced: transfers.length === 0,
  };
});
