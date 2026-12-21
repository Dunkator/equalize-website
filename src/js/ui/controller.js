// Tool controller (v1, plan §8): the state machine empty → editing → result ⇄ stale.
//
// - Exports (print, CSV, copy) are enabled only in `result`.
// - Edits to fields marked data-affects-result turn a result `stale`: the banner
//   shows, the result dims but stays readable, exports are disabled.
// - Status-only changes (ticks, paid marks, display filters) call refresh(),
//   which re-renders the current result in place without making it stale.
// - After a result, focus moves to "Your result" and one polite announcement is
//   made. Errors move focus to the error summary. Entries are never cleared,
//   except by a confirmed Start over.

import { $, $$, focusElement } from './dom.js';
import { announce } from './announce.js';
import { showErrors, clearErrors } from './errors.js';
import { confirmAction } from './confirm.js';
import * as guard from './unsaved-guard.js';

export const STATES = Object.freeze(['empty', 'editing', 'result', 'stale']);

/** Pure transition table. Events: input, result, error, reset. */
export function transition(state, event) {
  switch (event) {
    case 'input': return state === 'empty' ? 'editing' : state === 'result' ? 'stale' : state;
    case 'result': return 'result';
    case 'error': return state === 'empty' ? 'editing' : state;
    case 'reset': return 'empty';
    default: return state;
  }
}

export const exportsEnabled = state => state === 'result';

/**
 * spec:
 *   calculate()  → { ok: true, model, status, announcement } | { ok: false, issues: [{ path, message }] }
 *   render(model)        fills the result containers (text only)
 *   reset()              restores the tool's defaults after a confirmed Start over
 *   hasWork()            true when leaving or resetting would lose meaningful entries (A10)
 *   exports: { print(model), csv(model), copy(model) }   wired to the export bar
 */
export function createController(spec) {
  const form = $('#workspace');
  const result = $('#result');
  const status = $('#result-status');
  const stale = $('#result-stale');
  const heading = $('#result-title');
  const buttons = $$('#result-export [data-action]');
  let state = 'empty';
  let model = null;

  const firstField = () => $('input:not([type=hidden]), select, textarea', form);

  function setState(next) {
    const previous = state;
    state = next;
    form.dataset.state = state;
    const isStale = state === 'stale';
    result.classList.toggle('is-stale', isStale);
    if (stale) stale.hidden = !isStale;
    for (const b of buttons) b.disabled = !exportsEnabled(state);
    if (isStale && previous === 'result') announce('Your entries have changed. Recalculate to update this result.');
    if (state === 'result' || (state === 'editing' && spec.hasWork && spec.hasWork())) guard.arm();
    if (state === 'empty') guard.disarm();
  }

  form.hidden = false;
  setState('empty');

  form.addEventListener('input', event => {
    if (!event.target.closest('[data-affects-result]')) return;
    setState(transition(state, 'input'));
  });
  form.addEventListener('change', event => {
    if (event.target.matches('select[data-affects-result], input[type=radio][data-affects-result], input[type=checkbox][data-affects-result]')) {
      setState(transition(state, 'input'));
    }
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    clearErrors(form);
    let outcome;
    try {
      outcome = spec.calculate();
    } catch (error) {
      // An unexpected failure never shows a partial result; entries are kept (plan §9).
      outcome = { ok: false, issues: [{ path: '', message: 'Something went wrong. Your entries are still here; please check them and try again.' }] };
      if (typeof console !== 'undefined') console.error(error);
    }
    if (!outcome.ok) {
      setState(transition(state, 'error'));
      showErrors(form, outcome.issues);
      return;
    }
    model = outcome.model;
    spec.render(model);
    result.hidden = false;
    if (status) status.textContent = outcome.status || '';
    setState(transition(state, 'result'));
    focusElement(heading);
    announce(outcome.announcement || ('Result ready. ' + (outcome.status || '')));
  });

  $('[data-action="reset"]', form)?.addEventListener('click', async () => {
    const work = state === 'result' || state === 'stale' || (spec.hasWork && spec.hasWork());
    if (work) {
      const ok = await confirmAction({
        title: 'Start over?',
        body: 'This clears your entries and any result on this page. It cannot be undone.',
        confirmLabel: 'Start over'
      });
      if (!ok) return;
    }
    clearErrors(form);
    form.reset();
    if (spec.reset) spec.reset();
    model = null;
    result.hidden = true;
    if (status) status.textContent = '';
    setState(transition(state, 'reset'));
    focusElement(firstField());
    announce('Entries cleared.');
  });

  $('[data-action="edit-entries"]', result)?.addEventListener('click', event => {
    event.preventDefault();
    focusElement(firstField());
  });

  for (const button of buttons) {
    const action = button.dataset.action;
    button.addEventListener('click', () => {
      if (!exportsEnabled(state) || !spec.exports || !spec.exports[action]) return;
      spec.exports[action](model);
    });
  }

  return Object.freeze({
    get state() { return state; },
    get model() { return model; },
    /** Status-only change: re-render the current result in place (no stale). */
    refresh(nextModel = model) {
      if (state !== 'result' || !nextModel) return;
      model = nextModel;
      spec.render(model);
    },
    /** Mark the current result stale from code (e.g. after a row is removed). */
    invalidate() { setState(transition(state, 'input')); }
  });
}
