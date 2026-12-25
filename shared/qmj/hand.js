// Courses whose texts, questions, exercises and answers are written by hand. Each is loaded only when it is opened.
const of = f => async () => (await f()).default;
export const HAND = {
  '8-0': of(() => import('./8-0.js')),
  '8-5': of(() => import('./8-5.js')),
  '8-6': of(() => import('./8-6.js')),
  '8-7': of(() => import('./8-7.js')),
  '8-8': of(() => import('./8-8.js')),
  '8-9': of(() => import('./8-9.js')),
  '8-10': of(() => import('./8-10.js')),
  '8-11': of(() => import('./8-11.js')),
  '8-12': of(() => import('./8-12.js')),
  '8-13': of(() => import('./8-13.js')),
};
