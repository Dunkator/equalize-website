import { allocate, equal } from './allocation.mjs';
import { household, incomeShares, period } from './household.mjs';
import { decimal, money } from './money.mjs';
import { choice, fail, ordered, run, selected } from './validation.mjs';

function byRoom(input, members, total) {
  const { commonPercent = 50 } = input;
  if (!Number.isInteger(commonPercent) || commonPercent < 0 || commonPercent > 100) {
    fail('INVALID_PERCENT', 'commonPercent', 'Use a whole percentage from 0 to 100.');
  }
  const roomUnit = choice(input.roomUnit, 'roomUnit', ['m2', 'ft2', 'custom']);
  const assigned = new Set();
  const rooms = ordered(input.rooms, 'rooms', 1, (room, at) => {
    const weightHundredths = decimal(room.weight, 2, at + '.weight');
    if (!weightHundredths) fail('NOT_POSITIVE', at + '.weight', 'Use a positive size or weight.');
    const occupants = selected(room.occupantIds, members, at + '.occupantIds');
    const occupantIds = occupants.map(({ id }) => {
      if (assigned.has(id)) fail('MULTIPLE_ROOMS', at + '.occupantIds', 'Assign each member to one room.');
      assigned.add(id);
      return id;
    });
    return { weightHundredths, occupantIds };
  });
  if (assigned.size !== members.length) fail('UNASSIGNED', 'rooms', 'Assign every member to a room.');

  // Round once, half up. Rounding the private pool independently could create a penny.
  const commonTotal = (total * BigInt(commonPercent) + 50n) / 100n;
  const privateTotal = total - commonTotal;
  const common = equal(commonTotal, members.length);
  const privateAmounts = allocate(privateTotal, rooms.map(room => room.weightHundredths));
  const byMember = new Map();
  rooms.forEach((room, i) => {
    room.privateTotal = privateAmounts[i];
    const shares = equal(room.privateTotal, room.occupantIds.length);
    room.occupantIds.forEach((id, j) => byMember.set(id, { roomId: room.id, private: shares[j] }));
  });
  const contributions = members.map(({ id }, i) => {
    const share = byMember.get(id);
    return { memberId: id, ...share, common: common[i], amount: common[i] + share.private };
  });
  return { roomUnit, commonPercent, commonTotal, privateTotal, rooms, contributions };
}

export const splitRent = input => run(() => {
  const { currency, members } = household(input);
  const total = money(input.amount, currency, 'amount', true);
  const method = choice(input.method, 'method', ['equal', 'income', 'room']);
  const base = { currency, members, total, method, period: period(input.period, 'period') };
  if (method === 'room') return { ...base, ...byRoom(input, members, total) };

  const details = method === 'income' ? incomeShares(input, members, 'individual') : {
    proportions: members.map(({ id }) => ({
      memberId: id, numerator: 1n, denominator: BigInt(members.length),
    })),
  };
  const amounts = allocate(total, details.proportions.map(p => p.numerator));
  const contributions = members.map(({ id }, i) => ({ memberId: id, amount: amounts[i] }));
  return { ...base, ...details, contributions };
});
