import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { translator } from '../shared/translate.js';
import { SUBJECTS } from '../shared/plan.js';
import { LABS } from '../shared/lab/list.js';

const dict = JSON.parse(fs.readFileSync(new URL('../src/ru.json', import.meta.url), 'utf8')), t = translator(dict);

test('the dictionary uses only the values that the Kazakh text has', () => {
  for (const [k, v] of Object.entries(dict)) {
    assert.ok(k.trim() === k, k);
    for (const [, x] of v.matchAll(/\{([^{}]*)\}/g)) assert.ok(x.includes('|') ? x.split('|').length === 3 : k.includes(`{${x}}`), `${k} → ${v}`);
  }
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
