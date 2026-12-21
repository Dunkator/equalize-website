import test from 'node:test';
import assert from 'node:assert/strict';
import { settleExpenses } from '../../../src/js/core/money/index.mjs';

const roster = ids => ids.map((id, creationIndex) => ({ id, name: id, creationIndex }));
const abc = roster(['A', 'B', 'C']);
const row = (payerId, amount, participants) => ({ payerId, amount, participantIds: [...participants] });
const input = (expenses, members = abc, currency = 'GBP') => ({ currency, members, expenses });

function settle(draft) {
  const result = settleExpenses(draft);
  assert.equal(result.ok, true, result.errors?.[0]?.message);
  return result.value;
}

function rejected(draft) {
  const before = structuredClone(draft);
  const result = settleExpenses(draft);
  assert.equal(result.ok, false);
  assert.equal('value' in result, false);
  assert.ok(result.errors[0].code);
  assert.ok(result.errors[0].path.startsWith('expenses'));
  assert.deepEqual(draft, before);
}

test('S1: A pays 90 for ABC, C pays 30 for AB', () => {
  const result = settle(input([row('A', '90', 'ABC'), row('C', '30', 'AB')]));
  assert.equal(result.total, 12000n);
  assert.deepEqual(result.balances, [
    { memberId: 'A', paid: 9000n, share: 4500n, balance: 4500n },
    { memberId: 'B', paid: 0n, share: 4500n, balance: -4500n },
    { memberId: 'C', paid: 3000n, share: 3000n, balance: 0n },
  ]);
  assert.deepEqual(result.transfers, [{ fromId: 'B', toId: 'A', amount: 4500n }]);
  assert.equal(result.balanced, false);
  assert.equal(result.expenses[0].label, 'Expense 1');
});

test('S2: non-participating payer receives both payments in creation order', () => {
  const result = settle(input([row('A', '30', 'CB')], abc.toReversed()));
  assert.deepEqual(result.balances.map(x => x.balance), [3000n, -1500n, -1500n]);
  assert.deepEqual(result.transfers, [
    { fromId: 'B', toId: 'A', amount: 1500n },
    { fromId: 'C', toId: 'A', amount: 1500n },
  ]);
});

test('S3: an indivisible GBP 10 leaves the extra penny with A', () => {
  const result = settle(input([row('A', '10', 'CBA')]));
  assert.deepEqual(result.balances.map(x => x.share), [334n, 333n, 333n]);
  assert.deepEqual(result.transfers, [
    { fromId: 'B', toId: 'A', amount: 333n },
    { fromId: 'C', toId: 'A', amount: 333n },
  ]);
});

test('S4: reciprocal GBP 20 payments are already balanced', () => {
  const result = settle(input([row('A', '20', 'AB'), row('B', '20', 'AB')], abc.slice(0, 2)));
  assert.equal(result.balanced, true);
  assert.deepEqual(result.transfers, []);
  assert.deepEqual(result.balances.map(x => x.balance), [0n, 0n]);
});

test('S5: paying solely for oneself records both sides without any transfer', () => {
  const result = settle(input([row('A', '10', 'A')]));
  assert.deepEqual(result.balances[0], { memberId: 'A', paid: 1000n, share: 1000n, balance: 0n });
  assert.equal(result.balanced, true);
  assert.deepEqual(result.transfers, []);
});

test('S6: reject invalid rows without dropping them or returning a partial ledger', () => {
  for (const invalid of [
    row('A', '10', ''), row('A', '10', 'BB'), { amount: '10', payerId: 'A' },
    { amount: '10', participantIds: ['A'] }, row('A', '-1', 'AB'), row('A', '0', 'AB'),
  ]) {
    rejected(input([row('B', '1', 'AB'), invalid]));
  }
  rejected(input([]));
});

test('S7: removed payer or participant must be resolved explicitly', () => {
  for (const expense of [row('C', '10', 'AB'), row('A', '10', 'BC')]) {
    settle(input([expense]));
    rejected(input([expense], abc.slice(0, 2)));
  }
});

test('S8: re-rank after each transfer, including newly tied creditors and debtors', () => {
  // Credits 100, 90 and debts 70, 60, 60. Reverse the ledger to test the debtor side.
  const members = roster(['Z', 'Y', 'X', 'W', 'V']).reverse();
  const expenses = [row('Z', '70', 'X'), row('Z', '30', 'W'), row('Y', '30', 'W'), row('Y', '60', 'V')];
  const expected = [
    { fromId: 'X', toId: 'Z', amount: 7000n },
    { fromId: 'W', toId: 'Y', amount: 6000n },
    { fromId: 'V', toId: 'Z', amount: 3000n },
    { fromId: 'V', toId: 'Y', amount: 3000n },
  ];
  assert.deepEqual(settle(input(expenses, members)).transfers, expected);
  const reversed = expenses.map(x => row(x.participantIds[0], x.amount, x.payerId));
  assert.deepEqual(settle(input(reversed, members)).transfers,
    expected.map(({ fromId, toId, amount }) => ({ fromId: toId, toId: fromId, amount })));
});

test('round each payment separately even for two portions of one purchase', () => {
  const result = settle(input([row('B', '0.01', 'ABC'), row('C', '0.01', 'CBA')]));
  assert.deepEqual(result.balances.map(x => x.share), [2n, 0n, 0n]);
  assert.deepEqual(result.balances.map(x => x.balance), [-2n, 1n, 1n]);
});

test('F15: 200 maximum KWD expenses reconcile exactly, 201 fail as a whole', () => {
  const expenses = Array.from({ length: 200 }, () => row('B', '999,999,999.000', 'A'));
  const result = settle(input(expenses, abc, 'KWD'));
  assert.equal(result.total, 199999999800000n);
  assert.deepEqual(result.transfers, [{ fromId: 'A', toId: 'B', amount: 199999999800000n }]);
  rejected(input([...expenses, row('A', '1', 'B')], abc, 'KWD'));
});

const sum = values => values.reduce((a, b) => a + b, 0n);

function verifyTransfers({ balances, transfers, balanced }) {
  const remaining = new Map(balances.map(x => [x.memberId, x.balance]));
  const nonzero = balances.filter(x => x.balance !== 0n).length;
  assert.equal(sum([...remaining.values()]), 0n);
  assert.equal(balanced, nonzero === 0);
  assert.ok(transfers.length <= Math.max(0, nonzero - 1));
  for (const { fromId, toId, amount } of transfers) {
    const debt = remaining.get(fromId);
    const credit = remaining.get(toId);
    assert.ok(amount > 0n && amount <= -debt && amount <= credit);
    assert.ok(amount === -debt || amount === credit);
    // Check the chosen pair dominates every open balance and wins any ties.
    for (const balance of remaining.values()) assert.ok(debt <= balance && balance <= credit);
    const ordered = [...remaining];
    assert.equal(ordered.find(([, value]) => value === debt)[0], fromId);
    assert.equal(ordered.find(([, value]) => value === credit)[0], toId);
    remaining.set(fromId, debt + amount);
    remaining.set(toId, credit - amount);
  }
  for (const balance of remaining.values()) assert.equal(balance, 0n);
}

test('S8: generated ledgers reconcile and clear deterministically for 2 through 20 members', () => {
  for (let size = 2; size <= 20; size++) {
    const ids = Array.from({ length: size }, (_, i) => 'p' + (20 - i));
    const members = roster(ids);
    const expenses = Array.from({ length: 37 }, (_, i) => {
      const subset = ids.filter((_, j) => ((i + 1) * (j + 1) + size) % 7 < 3);
      const amount = String(1 + (i * 713 + size * 41) % 919);
      return row(ids[i % size], amount, subset.length ? subset : [ids[0]]);
    });
    const draft = input(expenses, members, 'JPY');
    const before = structuredClone(draft);
    const result = settle(draft);
    assert.deepEqual(draft, before);
    assert.deepEqual(result, settle(draft));
    const reordered = settle(input(expenses.map(x => row(x.payerId, x.amount, x.participantIds.toReversed())),
      members.toReversed().map(m => ({ ...m, name: 'New ' + m.id })), 'JPY'));
    assert.deepEqual(reordered.transfers, result.transfers);
    assert.deepEqual(reordered.balances, result.balances);
    assert.deepEqual(reordered.expenses, result.expenses);

    assert.equal(result.total, sum(expenses.map(x => BigInt(x.amount))));
    assert.equal(result.expenses.length, expenses.length);
    const shares = new Map(ids.map(id => [id, 0n]));
    result.expenses.forEach(({ amount, allocations, payerId }, i) => {
      assert.equal(amount, BigInt(expenses[i].amount));
      assert.equal(payerId, expenses[i].payerId);
      assert.deepEqual(allocations.map(x => x.memberId), expenses[i].participantIds);
      assert.equal(sum(allocations.map(x => x.amount)), amount);
      // Equal shares in creation order are non-increasing and differ by at most one.
      assert.ok(allocations[0].amount - allocations.at(-1).amount <= 1n);
      allocations.forEach((x, j) => {
        assert.ok(x.amount >= 0n && (!j || x.amount <= allocations[j - 1].amount));
        shares.set(x.memberId, shares.get(x.memberId) + x.amount);
      });
    });
    assert.deepEqual(result.balances.map(x => x.memberId), ids);
    for (const { memberId, paid, share, balance } of result.balances) {
      assert.equal(paid, sum(expenses.filter(x => x.payerId === memberId).map(x => BigInt(x.amount))));
      assert.equal(share, shares.get(memberId));
      assert.equal(balance, paid - share);
    }
    verifyTransfers(result);
  }
});
