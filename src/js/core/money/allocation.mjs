import { fail, ordered, run } from './validation.mjs';

export const sum = values => values.reduce((total, value) => total + value, 0n);

// Internal callers always supply nonnegative BigInts in stable creation order.
// The deficit is less than the row count. Zero remainders never need a bonus.
export function allocate(total, weights) {
  const divisor = sum(weights);
  if (divisor === 0n) fail('ZERO_WEIGHTS', 'recipients', 'At least one weight must be positive.');
  const residues = [];
  const shares = weights.map((weight, i) => {
    const product = total * weight;
    residues.push({ i, remainder: product % divisor });
    return product / divisor;
  });
  residues.sort((a, b) => {
    if (a.remainder === b.remainder) return a.i - b.i;
    return a.remainder > b.remainder ? -1 : 1;
  });
  let remaining = total - sum(shares);
  for (const { i } of residues) {
    if (remaining === 0n) break;
    shares[i]++;
    remaining--;
  }
  return shares;
}

export const equal = (total, count) => allocate(total, Array(count).fill(1n));

function distribute(total, recipients, weighted) {
  if (typeof total !== 'bigint' || total < 0n) {
    fail('INVALID_MINOR', 'total', 'Use nonnegative BigInt minor units.');
  }
  const rows = ordered(recipients, 'recipients', 1, (row, at) => {
    const weight = weighted ? row.weight : 1n;
    if (typeof weight !== 'bigint' || weight < 0n) {
      fail('INVALID_WEIGHT', at + '.weight', 'Use a nonnegative BigInt weight.');
    }
    return { weight };
  });
  const amounts = allocate(total, rows.map(row => row.weight));
  return rows.map(({ id }, i) => ({ id, amount: amounts[i] }));
}

export const allocateEqual = (total, recipients) => run(() => distribute(total, recipients, false));
export const allocateWeighted = (total, recipients) => run(() => distribute(total, recipients, true));
