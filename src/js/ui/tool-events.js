// Tool events (W04 founder decisions §4): the only module tool code may call
// for future privacy-safe tool analytics. DISABLED: emit() returns without doing
// anything while ENABLED is false.
//
// Changing ENABLED needs founder approval and a Privacy Policy update first.
// Any future enabling: enumerated values only (never amounts, names, incomes,
// counts, free text, URLs with queries or device signals); at most two
// properties per event; the same opt-out, GPC and DNT guards as store events.
// No network, storage or analytics call exists in this file
// (tests/framework/ui.test.cjs).

const ENABLED = false;

export const TOOLS = Object.freeze([
  'rent-split', 'bill-split', 'expense-split', 'household-bills', 'bill-tracker', 'grocery-budget',
  'chores-checklist', 'cleaning-schedule', 'chore-chart', 'mental-load', 'shopping-list', 'first-apartment'
]);
export const EVENTS = Object.freeze(['tool_calculated', 'tool_printed', 'tool_csv_downloaded', 'tool_copied', 'tool_bridge_viewed']);

export function emit(tool, event) {
  if (!ENABLED) return;
  if (!TOOLS.includes(tool) || !EVENTS.includes(event)) return;
  // Future (separate approval): window.EqualizeAnalytics?.trackToolEvent(tool, event)
  // with the same isEnabled() / opt-out / GPC / DNT guards as store events.
}

export const isEnabled = () => ENABLED;
