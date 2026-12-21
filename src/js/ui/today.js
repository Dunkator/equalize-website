// The visitor's local calendar date as YYYY-MM-DD (v1, plan §9), with no UTC
// shift: just before midnight in London is still "today" there. Cores never read
// the clock; tools pass this value explicitly.

const pad = n => String(n).padStart(2, '0');

export function today(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** First day of the visitor's current month, YYYY-MM-01. */
export function thisMonth(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
}
