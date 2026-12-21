// Money fields and the currency select (v1, plan §9; W04 §2.4).
//
// - The unit beside each amount shows the selected currency's symbol.
// - Changing currency asks for confirmation when any amount has been entered,
//   then clears the amounts (they were entered in the old currency) but keeps
//   the structure (people, bills, rows).
// - Parsing and formatting are the money core's job (js/adapters/money.js);
//   this module never interprets digits.

import { $, $$ } from './dom.js';
import { confirmAction } from './confirm.js';
import { announce } from './announce.js';

/**
 * options:
 *   select        the <select data-currency>
 *   symbolFor(code) → display unit, e.g. "£" (js/adapters/money.js currencyUnit)
 *   nameFor(code)   → readable name for messages (defaults to the option text)
 *   onCleared()     called after amounts are cleared (e.g. clear tracker marks)
 */
export function bindCurrency({ select, symbolFor, nameFor, onCleared, root = select.form }) {
  let current = select.value;
  const initial = current; // the locale default the tool chose before binding
  const amounts = () => $$('input[data-money]', root);
  // Row templates too, so rows added later show the current symbol (Wave 1).
  const units = () => [...$$('[data-currency-unit]', root), ...$$('template', root).flatMap(t => [...t.content.querySelectorAll('[data-currency-unit]')])];
  const name = code => (nameFor ? nameFor(code) : ([...select.options].find(o => o.value === code) || {}).textContent || code);

  const paint = () => { for (const u of units()) u.textContent = symbolFor(select.value); };
  paint();

  select.addEventListener('change', async () => {
    const next = select.value;
    if (next === current) return;
    const entered = amounts().filter(i => i.value.trim() !== '');
    if (entered.length) {
      select.value = current; // keep the old value visible while asking
      const ok = await confirmAction({
        title: 'Change currency?',
        body: `The amounts you entered are in ${name(current)}. Changing to ${name(next)} clears them; people and other entries stay.`,
        confirmLabel: 'Change currency'
      });
      if (!ok) { select.focus(); return; }
      select.value = next;
      for (const input of entered) input.value = '';
      if (onCleared) onCleared();
      announce(`Currency changed to ${name(next)}. Amounts cleared.`);
    }
    current = next;
    paint();
    select.dispatchEvent(new Event('input', { bubbles: true }));
  });

  return Object.freeze({
    get currency() { return select.value; },
    /** After Start over: form.reset() restores the HTML default, so put back
        the locale default chosen before binding (en-US keeps USD), and repaint. */
    reset() { select.value = current = initial; paint(); },
    repaint: paint
  });
}

/** Locale for the default currency (plan §9): the page language (en-GB → GBP),
    unless the browser's first language is en-US (→ USD). Never from IP. */
export function preferredLocale() {
  const browser = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  return /^en-US$/i.test(browser) ? 'en-US' : (document.documentElement.lang || 'en-GB');
}

export const firstAmount = root => $('input[data-money]', root);
