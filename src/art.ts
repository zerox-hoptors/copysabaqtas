import { SUBJECTS } from './api';

/** Our own 3D pictures (rendered in Blender by scripts/art), one for each subject and for the main tools. */
const files = import.meta.glob<string>('./assets/art/*.webp', { eager: true, import: 'default' });
export const art = (name: string) => files[`./assets/art/${name}.webp`];
const NAMES = ['kaz-til', 'kaz-ade', 'rus', 'eng', 'math', 'alg', 'geo', 'info', 'kz-hist', 'world', 'globe', 'bio', 'chem', 'phys', 'nature', 'art', 'dun', 'muz', 'law', 'biz', 'cons', 'order', 'graph', 'pe', 'paint', 'mil', 'safe'];
export const subjectArt = (s: string) => art(NAMES[SUBJECTS.indexOf(s)] || 'books');
