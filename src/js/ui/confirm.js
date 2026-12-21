// Confirm dialog (v1): the layout's native <dialog id="confirm-dialog">.
// Modal (focus is contained by the browser), Cancel is focused first for
// destructive actions, Escape cancels, and focus returns to the opener.

export function confirmAction({ title, body, confirmLabel = 'Confirm', cancelLabel = 'Cancel' }) {
  const dialog = document.getElementById('confirm-dialog');
  if (!dialog || typeof dialog.showModal !== 'function') {
    return Promise.resolve(window.confirm(`${title}\n\n${body}`));
  }
  const opener = document.activeElement;
  const yes = dialog.querySelector('[data-confirm="yes"]');
  const no = dialog.querySelector('[data-confirm="no"]');
  dialog.querySelector('#confirm-title').textContent = title;
  dialog.querySelector('#confirm-body').textContent = body;
  yes.textContent = confirmLabel;
  no.textContent = cancelLabel;

  return new Promise(resolve => {
    const finish = value => {
      yes.removeEventListener('click', onYes);
      no.removeEventListener('click', onNo);
      dialog.removeEventListener('cancel', onCancel);
      if (dialog.open) dialog.close();
      if (opener && typeof opener.focus === 'function' && opener.isConnected) opener.focus();
      resolve(value);
    };
    const onYes = () => finish(true);
    const onNo = () => finish(false);
    const onCancel = event => { event.preventDefault(); finish(false); };
    yes.addEventListener('click', onYes);
    no.addEventListener('click', onNo);
    dialog.addEventListener('cancel', onCancel);
    dialog.showModal();
    no.focus();
  });
}
