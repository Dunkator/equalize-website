import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { splitRent, compareBills, settleExpenses } from '../../../src/js/core/money/index.mjs';

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0n);
const roster = n => Array.from({ length: n }, (_, i) => ({
  id: 'm' + (20 - i), name: 'Member ' + i, creationIndex: i * 2, income: String(i * 97),
}));
const roomsFor = members => {
  const rooms = [];
  members.forEach(({ id }, i) => {
    if (!(i % 3)) rooms.push({
      id: 'r' + i, creationIndex: i, weight: (i + 1) + '.01', occupantIds: [],
    });
    rooms.at(-1).occupantIds.unshift(id);
  });
  return rooms.reverse();
};

function valid(result) {
  assert.equal(result.ok, true, JSON.stringify(result.errors));
  return result.value;
}

function invalid(result, path) {
  assert.equal(result.ok, false);
  assert.equal('value' in result, false);
  assert.equal(result.errors.length, 1);
  assert.ok(result.errors[0].code && result.errors[0].message);
  if (path) assert.equal(result.errors[0].path, path);
}

test('Every common percentage reconciles for 2 to 20 people including shared rooms', () => {
  for (let size = 2; size <= 20; size++) {
    const members = roster(size);
    const rooms = roomsFor(members);
    for (let commonPercent = 0; commonPercent <= 100; commonPercent++) {
      const input = {
        currency: 'JPY', method: 'room', amount: String(1001 + size), commonPercent,
        members: members.toReversed(), rooms, roomUnit: 'ft2', period: 'weekly',
      };
      const result = valid(splitRent(input));
      const { total, commonTotal, privateTotal, contributions } = result;
      assert.equal(result.period, 'weekly');
      assert.equal(result.roomUnit, 'ft2');
      assert.equal(total, BigInt(input.amount));
      const roundingError = commonTotal * 100n - total * BigInt(commonPercent);
      assert.ok(roundingError > -50n && roundingError <= 50n);
      assert.equal(commonTotal + privateTotal, total);
      assert.equal(sum(contributions, 'amount'), total);
      assert.equal(sum(contributions, 'common'), commonTotal);
      assert.equal(sum(contributions, 'private'), privateTotal);
      assert.equal(sum(result.rooms, 'privateTotal'), privateTotal);
      assert.deepEqual(contributions.map(row => row.memberId), members.map(row => row.id));
      for (const row of contributions) assert.equal(row.amount, row.common + row.private);
      for (const room of result.rooms) {
        const occupants = contributions.filter(row => row.roomId === room.id);
        assert.deepEqual(occupants.map(row => row.memberId), room.occupantIds);
        assert.equal(sum(occupants, 'private'), room.privateTotal);
        assert.ok(occupants[0].private - occupants.at(-1).private <= 1n);
      }
    }
  }
});

test('One private unit goes to the earliest room, then the earliest occupant', () => {
  const members = roster(3);
  const rooms = [
    { id: 'a', creationIndex: 3, weight: '0.01', occupantIds: ['m20'] },
    { id: 'z', creationIndex: 1, weight: '0.01', occupantIds: ['m18', 'm19'] },
  ];
  const draft = { currency: 'KWD', amount: '0.001', members, rooms, method: 'room', commonPercent: 0 };
  const result = valid(splitRent(draft));
  assert.deepEqual(result.contributions.map(row => row.amount), [0n, 1n, 0n]);
  assert.deepEqual(result, valid(splitRent({ ...draft, rooms: rooms.toReversed(), members: members.toReversed() })));
});

test('Individual and combined modes agree and every line and column reconciles', () => {
  for (let count = 2; count <= 20; count++) {
    const members = roster(count);
    const bills = Array.from({ length: 100 }, (_, i) => ({ amount: i % 2 ? '999999999' : '0.001' }));
    const draft = { currency: 'KWD', incomeBasis: 'gross', period: 'quarter', members, bills };
    const original = structuredClone(draft);
    const result = valid(compareBills(draft));
    assert.deepEqual(draft, original);
    const combinedIncome = members.reduce((acc, m) => acc + BigInt(m.income), 0n).toString();
    const combinedMembers = members.toReversed();
    combinedMembers[0] = { ...combinedMembers[0], income: '' };
    const combined = valid(compareBills({
      ...draft, members: combinedMembers, incomeMode: 'combined', combinedIncome,
    }));
    assert.deepEqual(result, { ...combined, incomeMode: 'individual' });
    assert.equal(result.total, 49999999950050n);
    assert.equal(result.bills.length, 100);
    assert.equal(result.incomeBasis, 'gross');
    assert.equal(result.period, 'quarter');
    for (const line of [...result.bills, { ...result, amount: result.total }]) {
      assert.equal(sum(line.contributions, 'equal'), line.amount);
      assert.equal(sum(line.contributions, 'proportional'), line.amount);
      assert.equal(sum(line.contributions, 'difference'), 0n);
      for (const row of line.contributions) assert.equal(row.difference, row.proportional - row.equal);
    }
    result.contributions.forEach((row, i) => {
      const column = result.bills.map(bill => bill.contributions[i]);
      assert.equal(row.proportional, sum(column, 'proportional'));
      assert.equal(row.equal, sum(column, 'equal'));
    });
  }
});

const base = { currency: 'GBP', members: roster(2), amount: '1', bills: [{ amount: '1' }] };

test('F15: entry limits and sparse lists fail atomically', () => {
  invalid(splitRent({ ...base, members: Array(2) }), 'members[0]');
  for (const members of [roster(1), roster(21)]) invalid(splitRent({ ...base, members }), 'members');
  const members = roster(20);
  const rooms = members.map(({ id }, i) => ({ id: 'r' + i, creationIndex: i, weight: '1', occupantIds: [id] }));
  const draft = { ...base, method: 'room', members, rooms };
  assert.equal(valid(splitRent(draft)).rooms.length, 20);
  invalid(splitRent({ ...draft, rooms: [...rooms, rooms[0]] }), 'rooms');
  invalid(compareBills({ ...base, bills: Array(101).fill({ amount: '1' }) }), 'bills');
  invalid(compareBills({ ...base, bills: [{ amount: '1' }, , { amount: '3' }] }), 'bills[1]');
  invalid(settleExpenses({ ...base, expenses: [{ payerId: 'm20', amount: '1', participantIds: Array(2) }] }),
    'expenses[0].participantIds[0]');
});

test('F6/F7: trimmed literal text, no mutations, no hidden method dependencies', () => {
  const name = '<b>A</b>';
  const members = roster(2);
  members[0].name = '  ' + name;
  const draft = { ...base, members, bills: [{ amount: '1', label: ' =CMD() ' }] };
  const before = structuredClone(draft);
  const result = valid(compareBills(draft));
  assert.equal(result.members[0].name, name);
  assert.equal(result.bills[0].label, '=CMD()');
  assert.deepEqual(draft, before);
  const equal = valid(splitRent({
    ...base, members: members.toReversed().map(m => ({ ...m, income: 'invalid' })), rooms: [], commonPercent: -1,
  }));
  assert.deepEqual(equal.contributions, valid(splitRent(base)).contributions);
  assert.equal('income' in equal.members[0], false);
  assert.equal('rooms' in equal, false);
});

test('Validate only the active fields, with paths anchored to the submitted order', () => {
  for (const fn of [splitRent, compareBills, settleExpenses]) {
    for (const bad of [null, undefined, [], 'draft']) invalid(fn(bad), 'input');
    invalid(fn({ ...base, currency: 'BTC' }), 'currency');
    for (const name of [' ', 'member   0', 'a'.repeat(41)]) {
      invalid(fn({ ...base, members: [base.members[0], { ...base.members[1], name }] }), 'members[1].name');
    }
  }
  invalid(splitRent({ ...base, method: 'other' }), 'method');
  invalid(splitRent({ ...base, method: 'room', rooms: [], roomUnit: 'mixed' }), 'roomUnit');
  invalid(compareBills({ ...base, incomeBasis: 'mixed' }), 'incomeBasis');
  invalid(compareBills({ ...base, incomeMode: 'combined', combinedIncome: '98' }), 'members[1].income');
  invalid(compareBills({ ...base, bills: [{ amount: '1', currency: 'USD' }] }), 'bills[0].currency');
  const members = base.members.toReversed();
  members[0] = { ...members[0], income: '999999999.01' };
  invalid(compareBills({ ...base, members }), 'members[0].income');
  invalid(splitRent({ ...base, members, method: 'income' }), 'members[0].income');
  invalid(splitRent({ ...base, members: [{ ...members[0], currency: 'JPY' }, members[1]] }), 'members[0].currency');
});

test('F8/F9 source guard: local modules only, no browser state, network or telemetry', () => {
  const directory = new URL('../../../src/js/core/money/', import.meta.url);
  for (const file of readdirSync(directory)) {
    const source = readFileSync(new URL(file, directory), 'utf8');
    for (const [, specifier] of source.matchAll(/\b(?:from|import)\s*['"]([^'"]+)['"]/g)) {
      assert.match(specifier, /^\.\/[a-z]+\.mjs$/);
    }
    assert.doesNotMatch(source, /\b(?:window|document|navigator|globalThis|process|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|sendBeacon|analytics|console|Date)\b|Math\.random|import\s*\(/);
  }
});
