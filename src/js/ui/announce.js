// Polite announcements (v1): one per action ("Result ready: …", "CSV
// downloaded"), never per keystroke, and never moving focus (plan §8).
// Writes to the layout's <div id="announcer" aria-live="polite">.

let timer = null;

export function announce(message, region = document.getElementById('announcer')) {
  if (!region) return;
  clearTimeout(timer);
  // Clear first, so repeating the same message is announced again.
  region.textContent = '';
  timer = setTimeout(() => { region.textContent = String(message); }, 60);
}
