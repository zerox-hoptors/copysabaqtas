// Creates elements like React does, but in Russian passes the visible text through the dictionary first.
import { Children, createElement as create, isValidElement, type ElementType, type Key, type ReactNode } from 'react';
import * as React from 'react/jsx-runtime';
import { num } from '../../shared/translate.js';
import { t } from './index';

type Props = Record<string, unknown> & { children?: ReactNode };
const NAMES = ['title', 'aria-label', 'aria-roledescription', 'placeholder', 'alt', 'label'];
/** The number shown just before a word: «5» or «<b>5</b>». */
const count = (x: unknown): number | undefined => typeof x === 'number' ? x : typeof x === 'string' ? num(/(\d+)\s*$/.exec(x)?.[1]) : isValidElement<Props>(x) && typeof x.type === 'string' ? num(Children.toArray(x.props.children).join('')) : undefined;
const words = (c: unknown, before?: unknown): unknown => typeof c === 'string' ? t!(c, count(before)) : Array.isArray(c) ? c.map((x, i) => words(x, i ? typeof c[i - 1] === 'string' && !c[i - 1].trim() ? c[i - 2] : c[i - 1] : undefined)) : c;
function local(type: ElementType, p: Props): Props {
  if (!t || (typeof type !== 'string' && type !== React.Fragment)) return p;
  // A document that keeps its own language, whatever the language of the site.
  if (p['data-own']) return p;
  const q: Props = { ...p };
  // An option without a value sends its text, and the site must receive the Kazakh one.
  if (type === 'option' && q.value === undefined) q.value = Array.isArray(p.children) ? p.children.join('') : p.children;
  if (q.children !== undefined && type !== 'textarea' && type !== 'style') q.children = words(q.children) as ReactNode;
  for (const k of NAMES) if (typeof q[k] === 'string') q[k] = t(q[k] as string);
  return q;
}
export const Fragment = React.Fragment;
export const jsx = (type: ElementType, p: Props, key?: Key) => React.jsx(type, local(type, p), key);
export const jsxs = (type: ElementType, p: Props, key?: Key) => React.jsxs(type, local(type, p), key);
export const jsxDEV = (type: ElementType, p: Props, key?: Key, many?: boolean) => (many ? jsxs : jsx)(type, p, key);
/** The compiler calls this one when a key follows a spread. */
export const createElement = (type: ElementType, p: Props | null, ...c: ReactNode[]) => { const { children, ...q } = local(type, { ...p, ...(c.length ? { children: c.length > 1 ? c : c[0] } : {}) }); return Array.isArray(children) ? create(type, q, ...children) : create(type, q, children) };
