/** The season of the site. The administrator picks one, switches it off, or leaves it to the calendar. */
export const SEASONS = { winter: 'Қыс', spring: 'Көктем', summer: 'Жаз', autumn: 'Күз' };
export const USUAL = { mode: 'auto', move: true };
/** The season of the day in Kazakhstan. */
export const seasonOf = (t = Date.now()) => ['winter', 'spring', 'summer', 'autumn'][Math.floor((new Date(t + 5 * 3_600_000).getUTCMonth() + 1) % 12 / 3)];
/** A season that may be shown, or nothing. */
export const seasonNow = (s, t) => { const mode = s?.mode || USUAL.mode; return mode === 'auto' ? seasonOf(t) : Object.hasOwn(SEASONS, mode) ? mode : '' };
/** The choice as it came from the page; null when it is none of ours. */
export const choiceOf = b => typeof b?.mode === 'string' && (b.mode === 'auto' || b.mode === 'off' || Object.hasOwn(SEASONS, b.mode)) && typeof b.move === 'boolean' ? { mode: b.mode, move: b.move } : null;
