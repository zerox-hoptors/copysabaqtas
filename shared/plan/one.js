// One grade of the programme at a time: a browser must not read all eleven to show a single lesson.
const LOAD = { 1: () => import('./g1.js'), 2: () => import('./g2.js'), 3: () => import('./g3.js'), 4: () => import('./g4.js'), 5: () => import('./g5.js'), 6: () => import('./g6.js'), 7: () => import('./g7.js'), 8: () => import('./g8.js'), 9: () => import('./g9.js'), 10: () => import('./g10.js'), 11: () => import('./g11.js') };
/** The book with the grade of this lesson id («8-13-1») or grade number; empty when there is no such grade. */
export const bookOf = async id => { const g = String(id).split('-')[0]; return Object.hasOwn(LOAD, g) ? { [g]: (await LOAD[g]()).default } : {} };
