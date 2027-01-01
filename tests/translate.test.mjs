import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { translator } from '../shared/translate.js';
import { find, lessonsOf, SUBJECTS } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { qmj } from '../shared/qmj/index.js';
import { textsOfPlan } from '../shared/qmj/plan.js';
import { written } from '../shared/deck/index.js';
import { LABS } from '../shared/lab/list.js';

const file = f => JSON.parse(fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')), dict = file('ru.json'), papers = file('ru/doc.json'), t = translator(dict), en = file('en.json'), enDoc = file('en/doc.json'), e = translator(en);
const docOf = (g, lang = 'ru') => { const d = translator(lang === 'en' ? { ...en, ...enDoc } : { ...dict, ...papers }); d.add(file(`${lang}/g${g}.json`)); return d }, KAZAKH = /[әғқңөұүһі]/i;

test('the dictionary uses only the values that the Kazakh text has', () => {
  for (const [k, v] of [...Object.entries(dict), ...Object.entries(papers)]) {
    assert.ok(k.trim() === k, k);
    for (const [, x] of v.matchAll(/\{([^{}]*)\}/g)) assert.ok(x.includes('|') ? x.split('|').length === 3 : k.includes(`{${x}}`), `${k} → ${v}`);
  }
});
test('English has every phrase that Russian has, with the same values and no Cyrillic', () => {
  for (const [ru, own] of [[dict, en], [papers, enDoc], ...Array.from({ length: 11 }, (_, i) => [file(`ru/g${i + 1}.json`), file(`en/g${i + 1}.json`)])]) for (const k in ru) {
    const v = own[k]; assert.ok(v?.trim(), 'No English: ' + k); assert.ok(!/[а-яёәғқңөұүһі]/i.test(v.replace(/Қазақша|Русский/g, '')) || /орыс|қазақ|Абай/i.test(k), `${k} → ${v}`);
    for (const [, x] of v.matchAll(/\{([^{}]*)\}/g)) assert.ok(x === 'th' || (x.includes('|') ? x.split('|').length === 2 : k.includes(`{${x}}`)), `${k} → ${v}`);
  }
  assert.deepEqual(Object.keys(file('en/maps.json').world), Object.keys(file('ru/maps.json').world));
  assert.equal(e('-сынып', 7), '7th grade'.slice(1)); assert.equal(e('-сынып', 1), 'st grade'); assert.equal(e('-сынып', 11), 'th grade'); assert.equal(e('-сынып', 2), 'nd grade'); assert.equal(e(' сұрақ', 1), ' question'); assert.equal(e(' сұрақ', 21), ' questions'); assert.equal(e('5-сынып'), 'Grade 5'); assert.equal(e('Физика, 7-сынып'), 'Physics, Grade 7');
});
test('words, numbers and dates turn into Russian', () => {
  assert.equal(t('Сабақтар'), 'Уроки'); assert.equal(t(' сұрақ', 1), ' вопрос'); assert.equal(t(' сұрақ', 3), ' вопроса'); assert.equal(t(' сұрақ', 11), ' вопросов'); assert.equal(t(' сұрақ', 25), ' вопросов');
  assert.equal(t('-сынып'), ' класс'); assert.equal(t('5-сынып'), '5 класс'); assert.equal(t('30 желтоқсан'), '30 декабря'); assert.equal(t('2026 ж. 30 желтоқсан'), '30 декабря 2026 г.');
  assert.equal(t('Демалыс. 3-тоқсан 11 қаңтар күні басталады'), 'Каникулы. 3 четверть начинается 11 января');
  assert.equal(t('Алгебра, Қазақ тілі'), 'Алгебра, Казахский язык'); assert.equal(t('Код қате. Тағы 2 рет теріп көруге болады.'), 'Неверный код. Осталось попыток: 2.');
});
test('lesson content and names stay as they are', () => {
  for (const s of ['Қиял әлемі: тыңдалым және айтылым', 'Соғыс 1945 жылға дейін', 'Айгүл Серікқызы', 'Абай Құнанбайұлының туы', 'x + 2 = 5', '']) assert.equal(t(s), s);
});
test('every subject and laboratory has a Russian name', () => {
  const same = new Set(['Математика', 'Алгебра', 'Геометрия', 'Информатика', 'География', 'Биология', 'Химия', 'Физика']);
  for (const s of [...SUBJECTS.filter(x => !same.has(x)), ...LABS.flatMap(l => [l.name, l.ask])]) assert.ok(s in dict, s);
});
test('every section, topic and goal of the programme has a Russian name', () => {
  for (const g in BOOK) { const known = file(`ru/g${g}.json`); for (const c of BOOK[g]) if (c.s !== 2) for (const x of c.sections) for (const s of [x[1], ...x[2].flatMap(l => [l[0], ...l[1].split('\n')])]) if (KAZAKH.test(s) && s.length > 3) assert.ok(s in known, `${g} ${SUBJECTS[c.s]}: ${s}`) }
});
test('every set phrase of a lesson plan has a Russian and an English translation, for all subjects and grades', async () => {
  const seen = new Set();
  for (const lang of ['ru', 'en']) for (const g in BOOK) { const d = docOf(g, lang); for (const c of BOOK[g]) for (const n of [0, 1, 2, 3, 4, 5, 7, 11]) {
    const id = `${g}-${c.s}-${n}`, l = find(BOOK, id), core = l && await written(id); if (!core) continue; seen.add(c.s);
    // The texts of the lesson itself become «x»: what is left in Kazakh is a phrase of the form.
    const bare = JSON.parse(JSON.stringify(core), (k, v) => typeof v === 'string' && !['level'].includes(k) ? '5' : v), left = textsOfPlan(qmj({ ...l, topic: '5', section: '5', course: '5', objective: '1.1.1.1 5' }, bare)).flatMap(s => d.rich(s).split('\n')).filter(s => (lang === 'en' && c.s !== 2 ? /[а-яәғқңөұүһі]/i : KAZAKH).test(s));
    assert.deepEqual(left, [], id + lang);
  } }
  assert.ok(seen.size > 24);
  const d = docOf(8); assert.equal(d.rich('Сынып 4 «сарапшылар» тобына бөлінеді: '), 'Класс делится на группы «экспертов» (4): '); assert.equal(d.rich('Слайд 4–10'), 'Слайд 4–10');
});
