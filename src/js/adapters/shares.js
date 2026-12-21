// Display helpers for shares and sizes (v1, Wave 1). Opt-in: imported only by
// tools that show percentages or room sizes. BigInt arithmetic; display only.

/**
 * Display percentage of part/whole (v1.1, Wave 1): BigInt arithmetic, rounded half
 * up to `digits` places, e.g. (80000n, 120000n) → "66.7%". Display only: rounded
 * percentages are approximate and never drive amounts (W06-P01 "Money and
 * reconciliation"). plain: true returns the number without "%", for CSV.
 */
export function formatShare(part, whole, { digits = 1, plain = false } = {}) {
  const p = BigInt(part);
  const w = BigInt(whole);
  if (w <= 0n || p < 0n) throw new RangeError('formatShare: needs 0 ≤ part and whole > 0');
  const scale = 10n ** BigInt(digits);
  const scaled = (p * 100n * scale * 2n + w) / (2n * w);
  const whole_ = (scaled / scale).toString();
  const fraction = digits ? '.' + (scaled % scale).toString().padStart(digits, '0') : '';
  return whole_ + fraction + (plain ? '' : '%');
}

/** A decimal in hundredths for display: 1450n → "14.5", 1200n → "12", 1234n → "12.34".
    minDigits pads, never rounds (so a column can line up): (1200n, 1) → "12.0". */
export function formatHundredths(value, minDigits = 0) {
  const v = BigInt(value);
  const whole = (v / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = (v % 100n).toString().padStart(2, '0').replace(/0+$/, '').padEnd(minDigits, '0');
  return whole + (fraction ? '.' + fraction : '');
}

/** Decimal places a hundredths value needs: 1200n → 0, 1450n → 1, 1234n → 2. */
export const hundredthsDigits = value => (BigInt(value) % 100n === 0n ? 0 : BigInt(value) % 10n === 0n ? 1 : 2);
