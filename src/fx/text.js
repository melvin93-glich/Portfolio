/**
 * Lightweight DOM & HUD text helpers: IST clock formatting and 3D-aware cursor labels.
 */
export function formatISTTime(date = new Date()) {
  const utc = date.getTime() + date.getTimezoneOffset() * 60000;
  const ist = new Date(utc + 5.5 * 3600000);
  return ist.toLocaleTimeString('en-IN', { hour12: false });
}

export function setCursorContextLabel(text) {
  const label = document.querySelector('.cursor-label');
  const ring = document.querySelector('.cursor-ring');
  if (!label) return;
  if (text) {
    label.textContent = text.toUpperCase();
    label.classList.add('visible');
    if (ring) {
      ring.style.width = '0';
      ring.style.height = '0';
      ring.style.opacity = '0';
    }
  } else {
    label.classList.remove('visible');
    if (ring) {
      ring.style.width = '';
      ring.style.height = '';
      ring.style.opacity = '';
    }
  }
}
