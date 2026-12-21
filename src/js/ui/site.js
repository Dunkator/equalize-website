// Site shell for framework pages (v1). Marks JavaScript as available and runs
// the header menu with the W02 behaviour: the button ships `hidden` (no-JS
// visitors see every link), aria-expanded, Escape closes and returns focus,
// and the menu closes when focus leaves it. No storage, no network.

const root = document.documentElement;
root.classList.add('js');

const button = document.querySelector('.menu-toggle');
const menu = document.getElementById('site-nav');

if (button && menu) {
  button.hidden = false;
  const setOpen = open => {
    menu.classList.toggle('site-nav--open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';

  button.addEventListener('click', () => setOpen(!isOpen()));
  menu.addEventListener('click', event => {
    if (event.target.closest('a')) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      button.focus();
    }
  });
  menu.addEventListener('focusout', event => {
    const next = event.relatedTarget;
    if (isOpen() && next && !menu.contains(next) && next !== button) setOpen(false);
  });
}
