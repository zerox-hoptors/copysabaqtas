// The science of every experiment, apart from the picture, so that it can be tested. v holds the sliders; the answer holds the readings.
const { PI, sin, cos, tan, sqrt, min, max, abs, acos, asin, log10, round, floor } = Math, RAD = PI / 180;
export const G = [9.81, 1.62, 3.71, 24.79], FLUID = [1000, 1030, 900, 790, 13600], WORK = [2.14, 2.36, 4.33, 5.65];
export const ELEMENTS = 'Сутек H 1,Гелий He 4,Литий Li 7,Бериллий Be 9,Бор B 11,Көміртек C 12,Азот N 14,Оттек O 16,Фтор F 19,Неон Ne 20,Натрий Na 23,Магний Mg 24,Алюминий Al 27,Кремний Si 28,Фосфор P 31,Күкірт S 32,Хлор Cl 35,Аргон Ar 40,Калий K 39,Кальций Ca 40'.split(',').map(x => x.split(' '));
export const shells = z => { const out = []; for (const n of [2, 8, 8, 2]) { if (z <= 0) break; out.push(min(n, z)); z -= n } return out };
export const MOLS = [
  { f: 'H₂O', angle: 104.5, shape: 'бұрышты', polar: 'полюсті' }, { f: 'CO₂', angle: 180, shape: 'сызықты', polar: 'полюссіз' }, { f: 'NH₃', angle: 107, shape: 'пирамида', polar: 'полюсті' },
  { f: 'CH₄', angle: 109.5, shape: 'тетраэдр', polar: 'полюссіз' }, { f: 'BF₃', angle: 120, shape: 'жазық үшбұрыш', polar: 'полюссіз' }];
/** Letters of the first DNA strand: as many G and C as the slider asks for, spread evenly. */
export const strand = (n, gc) => Array.from({ length: n }, (_, i) => { const k = floor((i + 1) * gc / 100 + 1e-9) > floor(i * gc / 100 + 1e-9); return k ? 'GC'[i % 2] : 'AT'[i % 2] });
const PHASE = ['Жаңа ай', 'Өсіп келе жатқан орақ', 'Бірінші ширек', 'Толысып келе жатқан ай', 'Толған ай', 'Кеміп бара жатқан ай', 'Соңғы ширек', 'Кеміп бара жатқан орақ'];

export const CALC = {
  day: ({ h }) => { const alt = asin(cos(45 * RAD) * cos(15 * (h - 12) * RAD)) / RAD; return { alt, part: alt > 1 ? 'Күндіз' : alt < -1 ? 'Түн' : h < 12 ? 'Таң атты' : 'Күн батты' } },
  states: ({ T }) => ({ state: T < 0 ? 'Қатты (мұз)' : T < 100 ? 'Сұйық (су)' : 'Газ (бу)', speed: sqrt((T + 273) / 293) }),
  shadow: ({ H, h, d }) => ({ L: h * d / (H - h), k: d / (H - h) }),
  seasons: ({ m }) => { const dec = 23.44 * sin(2 * PI * (m - 3.7) / 12), c = max(-1, min(1, -tan(51.1 * RAD) * tan(dec * RAD))); return { len: 2 * acos(c) / RAD / 15, alt: 90 - 51.1 + dec, name: m < 3 || m >= 12 ? 'Қыс' : m < 6 ? 'Көктем' : m < 9 ? 'Жаз' : 'Күз' } },
  box: ({ a, b, c }) => ({ V: a * b * c, S: 2 * (a * b + b * c + a * c), base: a * b }),
  moon: ({ t }) => ({ lit: (1 - cos(2 * PI * t / 29.5)) * 50, phase: PHASE[round(t / 29.5 * 8) % 8] }),
  photo: ({ L, C, T }) => { const p = [L / 60, C / .1, max(0, 1 - ((T - 28) / 22) ** 2)], k = min(1, ...p); return { rate: 60 * k, limit: k > .97 ? 'Бәрі жеткілікті' : ['Жарық', 'Көмірқышқыл газы', 'Температура'][p.indexOf(min(...p))] } },
  float: ({ p, f }) => { const r = FLUID[f], part = min(1, p / r); return { m: p / 1000, Fa: r * part * .001 * 9.81, part: part * 100, state: p < r ? 'Жүзеді' : p === r ? 'Қалқып тұрады' : 'Батады' } },
  lever: ({ m1, l1, m2, l2 }) => { const M1 = m1 * 9.81 * l1, M2 = m2 * 9.81 * l2; return { M1, M2, d: M1 - M2, state: abs(M1 - M2) < .05 ? 'Тепе-теңдікте' : M1 > M2 ? 'Сол жағы басады' : 'Оң жағы басады' } },
  ohm: ({ U, R }) => ({ I: U / R, P: U * U / R }),
  lens: ({ F, d, h }) => { if (abs(d - F) < 1e-9) return { f: Infinity, k: Infinity, H: Infinity, kind: 'Кескін жоқ: сәулелер параллель' }; const f = F * d / (d - F), k = abs(f / d); return { f, k, H: h * k, kind: d < F ? 'Жорамал, тура, үлкейген' : abs(k - 1) < .01 ? 'Шын, төңкерілген, өзіндей' : k > 1 ? 'Шын, төңкерілген, үлкейген' : 'Шын, төңкерілген, кішірейген' } },
  atom: ({ Z }) => { const [name, s, A] = ELEMENTS[Z - 1], e = shells(Z); return { name: `${name} (${s})`, p: Z, n: A - Z, e: e.join(', '), last: e.at(-1) } },
  heart: ({ hr, sv }) => ({ Q: hr * sv / 1000, T: 60 / hr, day: hr * sv / 1000 * 1440 }),
  logic: ({ a, b, op }) => { const x = [a && b, a || b, !a, a !== b][op]; return { out: x ? 1 : 0, lamp: x ? 'Шам жанды' : 'Шам сөнді' } },
  throw: ({ v, a, g }) => { const k = G[g], s = sin(a * RAD); return { t: 2 * v * s / k, H: (v * s) ** 2 / 2 / k, L: v * v * sin(2 * a * RAD) / k } },
  pend: ({ l, g }) => { const T = 2 * PI * sqrt(l / G[g]); return { T, f: 1 / T } },
  // 25 ml of 0.1 M acid, 0.1 M alkali from the burette.
  titr: ({ V }) => { const x = (25 - V) * .1 / (25 + V), pH = abs(x) < 1e-9 ? 7 : x > 0 ? -log10(x) : 14 + log10(-x); return { pH, env: abs(pH - 7) < .05 ? 'Бейтарап' : pH < 7 ? 'Қышқылдық' : 'Сілтілік', color: pH < 8.2 ? 'Түссіз' : 'Таңқурай түсті' } },
  gas: ({ T, V }) => ({ P: 8.314 * (T + 273) / V, K: T + 273 }),
  mol: ({ m }) => MOLS[m],
  dna: ({ n, gc }) => { const g = strand(n, gc).filter(c => c === 'G' || c === 'C').length; return { H: 3 * g + 2 * (n - g), g, at: n - g, len: n * .34 } },
  circle: ({ a }) => { const s = sin(a * RAD), c = cos(a * RAD), z = x => abs(x) < 1e-9 ? 0 : x; return { sin: z(s), cos: z(c), tg: a % 180 === 90 ? 'анықталмаған' : z(s / c), q: a % 90 === 0 ? 'ось үстінде' : 'I,II,III,IV'.split(',')[floor(a / 90) % 4] } },
  photoeff: ({ l, m }) => { const E = 1240 / l, Ek = max(0, E - WORK[m]); return { E, A: WORK[m], Ek, red: 1240 / WORK[m], state: Ek > 0 ? 'Электрон ұшып шығады' : 'Фотоэффект жоқ' } },
  decay: ({ T, t }) => ({ N: 400 * .5 ** (t / T), part: 100 * .5 ** (t / T), n: t / T }),
  wave: ({ A, f, v }) => ({ l: v / f, T: 1 / f }),
  solid: ({ s, r, h }) => s === 0 ? { V: PI * r * r * h, S: 2 * PI * r * (r + h), from: 'Тіктөртбұрыш' } : s === 1 ? { V: PI * r * r * h / 3, S: PI * r * (r + sqrt(r * r + h * h)), from: 'Тікбұрышты үшбұрыш' } : { V: 4 / 3 * PI * r ** 3, S: 4 * PI * r * r, from: 'Жарты дөңгелек' },
};
