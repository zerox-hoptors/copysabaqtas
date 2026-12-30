import { useEffect, useState } from 'react';
import type { Course } from '../shared/plan.js';
import { SUBJECTS, call, useApp } from './api';
import { loadGrade } from './lang';
import type { Table } from '../shared/table.js';

const PLANS = import.meta.glob<Course[]>('../shared/plan/g*.js', { import: 'default' });
const kept: Record<number, Course[]> = {};
/** Topics of several grades at once; each grade is its own small file and is read only once. */
export function usePlans(grades: number[]) {
  const key = [...new Set(grades)].sort((a, b) => a - b).join(), [, again] = useState(0), list = key ? key.split(',').map(Number) : [];
  useEffect(() => { let on = true; for (const g of list) if (!kept[g]) Promise.all([PLANS[`../shared/plan/g${g}.js`]?.(), loadGrade(g)]).then(([x]) => { if (x) kept[g] = x; if (on) again(n => n + 1) }); return () => { on = false } }, [key]);
  return list.every(g => kept[g]) ? kept : null;
}
export const usePlan = (grade: number): Course[] | null => usePlans([grade])?.[grade] ?? null;
export const title = (c: Course) => c.name || SUBJECTS[c.s];

/** The teacher's own timetable, kept in the account. */
let mine: { user: string; table: Table } | null = null;
export function useTable() {
  const { user } = useApp(), [, again] = useState(0), id = user?.id || '', table = mine?.user === id ? mine.table : null, [error, setError] = useState('');
  useEffect(() => { if (!id || mine?.user === id) return; let on = true; call<{ table: Table }>('GET', 'table').then(x => { mine = { user: id, table: x.table }; if (on) again(n => n + 1) }, e => { if (on) setError(e.message) }); return () => { on = false } }, [id]);
  const save = async (t: Table) => { const x = await call<{ table: Table }>('POST', 'table', t); mine = { user: id, table: x.table }; again(n => n + 1) };
  return { table, error, save };
}
