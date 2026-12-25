// Ready 3D models in the same simple format that the AI answers with, so they work without a key.
export type V3 = [number, number, number];
export type Part = { shape: 'sphere' | 'box' | 'cylinder' | 'cone' | 'torus' | 'capsule' | 'stick' | 'disc' | 'pyramid'; at: V3; size?: V3; rot?: V3; to?: V3; r?: number; color: string; opacity?: number; orbit?: number; name?: string; note?: string };
export type Model = { title: string; about: string; parts: Part[]; facts: string[] };
const ball = (at: V3, d: number, color: string, name = '', note = '', o: Partial<Part> = {}): Part => ({ shape: 'sphere', at, size: [d, d, d], color, name, note, ...o });
const stick = (at: V3, to: V3, r: number, color: string): Part => ({ shape: 'stick', at, to, r, color });
/** Points spread evenly over a ball. */
const cloud = (n: number, r: number): V3[] => Array.from({ length: n }, (_, i) => { const y = n > 1 ? 1 - 2 * i / (n - 1) : 0, k = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * k * r, y * r, Math.sin(a) * k * r] });

const PLANETS: [string, number, number, string, string][] = [['Меркурий', 1.5, .2, '#a08c7a', 'Күнге ең жақын әрі ең кіші планета'], ['Шолпан', 2, .34, '#e0b060', 'Ең ыстық планета: беті шамамен 465 °C'], ['Жер', 2.6, .36, '#2f7fd0', 'Тіршілік бар жалғыз белгілі планета'], ['Марс', 3.2, .26, '#c8502c', 'Қызыл түсі топырағындағы темір тотығынан'], ['Юпитер', 4.2, .9, '#d0a070', 'Ең үлкен планета'], ['Сатурн', 5.4, .76, '#e6cc90', 'Мұз бен тас сақиналары бар'], ['Уран', 6.4, .52, '#9adbe0', 'Бүйірлеп айналады'], ['Нептун', 7.3, .5, '#3a5fd8', 'Күннен ең алыс планета']];
function solar(): Model {
  const parts: Part[] = [ball([0, 0, 0], 1.5, '#ffb21e', 'Күн', 'Жүйе массасының 99,8 пайызы Күнде')];
  PLANETS.forEach(([name, r, d, color, note], i) => { const a = i * 2.2, at: V3 = [Math.cos(a) * r, 0, Math.sin(a) * r], orbit = 1.3 / r ** 1.2; parts.push({ shape: 'torus', at: [0, 0, 0], size: [r * 2, r * 2, .02], rot: [90, 0, 0], color: '#b9a5ac', opacity: .6 }, ball(at, d, color, name, note, { orbit })); if (name === 'Сатурн') parts.push({ shape: 'torus', at, size: [1.5, 1.5, .05], rot: [75, 0, 0], color: '#c9b07a', orbit }) });
  return { title: 'Күн жүйесі', about: 'Күнді сегіз планета айналады. Модельде өлшемдер мен арақашықтық көрнекі болу үшін өзгертілген, масштабы дәл емес.', parts, facts: ['Жер Күнді шамамен 365,25 тәулікте бір айналады.', 'Планеталар Күнге жақын болған сайын жылдамырақ қозғалады.'] };
}
export const ELEMENTS = ['Сутек H', 'Гелий He', 'Литий Li', 'Бериллий Be', 'Бор B', 'Көміртек C', 'Азот N', 'Оттек O', 'Фтор F', 'Неон Ne', 'Натрий Na', 'Магний Mg', 'Алюминий Al', 'Кремний Si', 'Фосфор P', 'Күкірт S', 'Хлор Cl', 'Аргон Ar', 'Калий K', 'Кальций Ca'];
const NEUTRONS = [0, 2, 4, 5, 6, 6, 7, 8, 10, 10, 12, 12, 14, 14, 16, 16, 18, 22, 20, 20];
export function atom(z = 6): Model {
  const n = NEUTRONS[z - 1], shells: number[] = []; let left = z;
  for (const cap of [2, 8, 8, 2]) if (left > 0) { shells.push(Math.min(cap, left)); left -= cap }
  const core = cloud(z + n, z + n > 1 ? .2 * Math.cbrt(z + n) : 0);
  const parts: Part[] = core.map((at, i) => { const p = Math.floor((i + 1) * z / (z + n)) > Math.floor(i * z / (z + n)); return ball(at, .46, p ? '#d3303a' : '#8d8f98', i === core.length - 1 ? 'Ядро' : '', 'Протондар (қызыл) мен нейтрондар (сұр)') });
  shells.forEach((k, s) => { const r = 1.6 + s * .95; parts.push({ shape: 'torus', at: [0, 0, 0], size: [r * 2, r * 2, .025], rot: [90, 0, 0], color: '#7d1430', opacity: .6 }); for (let i = 0; i < k; i++) { const a = i / k * Math.PI * 2; parts.push(ball([Math.cos(a) * r, 0, Math.sin(a) * r], .24, '#1466b8', i ? '' : `${s + 1}-қабат: ${k} электрон`, 'Электрон теріс зарядталған', { orbit: 1.4 / (s + 1) })) } });
  return { title: `Атом: ${ELEMENTS[z - 1]}`, about: `Реттік нөмірі ${z}: ядросында ${z} протон мен ${n} нейтрон, айналасында ${z} электрон бар. Бұл Бор моделі, шын атомда электронның нақты орбитасы болмайды.`, parts, facts: [`Электрондардың қабаттарға бөлінуі: ${shells.join(', ')}.`, 'Атом массасының барлығы дерлік ядрода жиналған.'] };
}
function water(): Model {
  const a = 104.5 / 2 * Math.PI / 180, h: V3[] = [[-Math.sin(a) * 2.3, -Math.cos(a) * 2.3, 0], [Math.sin(a) * 2.3, -Math.cos(a) * 2.3, 0]];
  return { title: 'Су молекуласы H₂O', about: 'Бір оттек атомы екі сутек атомымен ковалентті байланысқан. Байланыс бұрышы 104,5°.', parts: [ball([0, 0, 0], 2, '#d3303a', 'Оттек O', 'Электрондарды өзіне күштірек тартады, сондықтан жартылай теріс'), ...h.flatMap((p, i) => [stick([0, 0, 0], p, .16, '#c9c4c6'), ball(p, 1.3, '#f3f3f5', i ? '' : 'Сутек H', 'Жартылай оң зарядталған')])], facts: ['Молекула полюсті, сондықтан су көп затты ерітеді.'] };
}
function methane(): Model {
  const k = 2.3 / Math.sqrt(3), p: V3[] = [[k, k, k], [-k, -k, k], [-k, k, -k], [k, -k, -k]];
  return { title: 'Метан молекуласы CH₄', about: 'Көміртек атомы тетраэдрдің ортасында, төрт сутек оның төбелерінде орналасқан. Бұрышы 109,5°.', parts: [ball([0, 0, 0], 1.9, '#3a3437', 'Көміртек C', 'Төрт байланыс түзеді'), ...p.flatMap((x, i) => [stick([0, 0, 0], x, .16, '#c9c4c6'), ball(x, 1.2, '#f3f3f5', i ? '' : 'Сутек H', 'Бір байланыс түзеді')])], facts: ['Метан — табиғи газдың негізгі құрамы.'] };
}
function salt(): Model {
  const parts: Part[] = [], at = (i: number) => (i - 1) * 1.8;
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) {
    const na = (x + y + z) % 2 === 1, p: V3 = [at(x), at(y), at(z)];
    parts.push(ball(p, na ? .75 : 1.15, na ? '#8a5bc4' : '#3f9a4d', x === 2 && y === 2 && z > 0 ? (na ? 'Na⁺ ионы' : 'Cl⁻ ионы') : '', na ? 'Оң зарядталған натрий ионы' : 'Теріс зарядталған хлор ионы'));
    if (x < 2) parts.push(stick(p, [at(x + 1), at(y), at(z)], .05, '#c9c4c6')); if (y < 2) parts.push(stick(p, [at(x), at(y + 1), at(z)], .05, '#c9c4c6')); if (z < 2) parts.push(stick(p, [at(x), at(y), at(z + 1)], .05, '#c9c4c6'));
  }
  return { title: 'Ас тұзының кристалы NaCl', about: 'Натрий мен хлор иондары кезектесіп, текше тор құрайды.', parts, facts: ['Әр ионды қарсы зарядты 6 ион қоршайды.'] };
}
function dna(): Model {
  const parts: Part[] = [], n = 20, P = [['#d3303a', '#1466b8', 'А', 'Т'], ['#2c7d3f', '#e08a00', 'Г', 'Ц'], ['#1466b8', '#d3303a', 'Т', 'А'], ['#e08a00', '#2c7d3f', 'Ц', 'Г']]; let old: V3[] | null = null;
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI / 5, y = (i - (n - 1) / 2) * .42, l: V3 = [Math.cos(a) * 1.5, y, Math.sin(a) * 1.5], r: V3 = [-l[0], y, -l[2]], c = P[i * 7 % 4];
    parts.push(ball(l, .5, '#7d1430', i === n - 1 ? 'Қант-фосфат тізбегі' : '', 'ДНҚ-ның сыртқы қаңқасы'), ball(r, .5, '#7d1430'), stick(l, [0, y, 0], .1, c[0]), stick(r, [0, y, 0], .1, c[1]));
    if (i === 12) parts.push(ball([0, y, 0], .2, '#ffffff', `Негіздер жұбы: ${c[2]}–${c[3]}`, 'А тек Т-мен, Г тек Ц-мен жұптасады'));
    if (old) parts.push(stick(old[0], l, .13, '#ffc12e'), stick(old[1], r, .13, '#ffc12e'));
    old = [l, r];
  }
  return { title: 'ДНҚ қос спиралі', about: 'Екі тізбек азотты негіздер жұбымен байланысып, оңға бұралады. Бір айналымда шамамен 10 жұп бар.', parts, facts: ['А–Т арасында 2, Г–Ц арасында 3 сутектік байланыс болады.'] };
}
function cell(): Model {
  return { title: 'Жануар жасушасы', about: 'Жасуша мембранамен қоршалған, ішінде цитоплазма мен органоидтар бар.', parts: [
    { shape: 'sphere', at: [0, 0, 0], size: [8, 6.4, 7], color: '#f0a8a0', opacity: .28, name: 'Мембрана', note: 'Заттардың кіруі мен шығуын реттейді' }, ball([-.6, .3, 0], 2.7, '#7a4a9c', 'Ядро', 'Тұқымқуалау ақпаратын сақтайды', { opacity: .75 }), ball([-.4, .5, .4], .95, '#4a1f6c', 'Ядрошық', 'Рибосома бөліктері түзіледі'),
    ...([[2.3, 1, .8, 30], [2, -1.4, 1, -40], [-2.6, -1.3, 1, 60], [-1.6, 1.9, -1.4, 15]] as const).map(([x, y, z, r], i): Part => ({ shape: 'capsule', at: [x, y, z], size: [.6, 1.4, .6], rot: [0, 0, r], color: '#e07a1e', name: i ? '' : 'Митохондрия', note: 'Жасушаны энергиямен қамтамасыз етеді' })),
    ...[0, 1, 2, 3].map((i): Part => ({ shape: 'box', at: [2.1, -.5 + i * .24, -1.3], size: [1.7 - Math.abs(i - 1.5) * .3, .11, .8], color: '#e6b422', name: i === 3 ? 'Гольджи жиынтығы' : '', note: 'Заттарды буып-түйіп, тасымалдайды' })),
    ...[0, 1, 2].map((i): Part => ({ shape: 'torus', at: [-.6, .3, 0], size: [3.2 + i * .45, 3.2 + i * .45, .16], rot: [70 + i * 12, i * 16, 0], color: '#3f8fc0', name: i === 2 ? 'Эндоплазмалық тор' : '', note: 'Ақуыз бен май түзіледі' })),
    ball([.6, -1.9, 1.5], .55, '#2c7d3f', 'Лизосома', 'Қажетсіз заттарды қорытады'), ball([-2.2, .7, 1.8], .5, '#2c7d3f'), ...cloud(22, 2.7).map((p, i): Part => ball([p[0] * 1.15, p[1] * .9, p[2]], .14, '#a01830', i === 9 ? 'Рибосома' : '', 'Ақуыз синтездейді'))], facts: ['Өсімдік жасушасында бұған қоса жасуша қабырғасы мен хлоропласт болады.'] };
}
function volcano(): Model {
  return { title: 'Жанартаудың құрылысы', about: 'Жер қойнауындағы магма жанартау өзегімен көтеріліп, кратерден лава болып ағады.', parts: [
    { shape: 'cylinder', at: [0, -2.9, 0], size: [9, 1.2, 9], color: '#6e4a36', opacity: .4, name: 'Жер қыртысы', note: 'Литосфераның жоғарғы қабаты' }, { shape: 'cone', at: [0, .2, 0], size: [7.4, 5, 7.4], color: '#7c5a48', opacity: .42, name: 'Конус', note: 'Қатқан лава мен күл қабаттары' }, { shape: 'sphere', at: [0, -3.1, 0], size: [3.6, 1.5, 3.6], color: '#ff5a1e', name: 'Магма ошағы', note: 'Балқыған тау жынысы жиналатын орын' }, { shape: 'cylinder', at: [0, -.4, 0], size: [.55, 5.2, .55], color: '#ff7a1e', name: 'Жанартау өзегі', note: 'Магма көтерілетін жол' },
    { shape: 'torus', at: [0, 2.2, 0], size: [1.3, 1.3, .3], rot: [90, 0, 0], color: '#4a3028', name: 'Кратер', note: 'Лава шығатын шұңқыр' }, stick([.4, 2.1, 0], [2.1, -.3, .7], .15, '#ff3d14'), stick([-.3, 2.1, .3], [-1.4, .2, 1.7], .13, '#ff3d14'), ball([0, 3.1, 0], 1.2, '#8d8488', 'Күл мен газ', 'Су буы, көмірқышқыл газы, күкірт қосылыстары', { opacity: .7 }), ball([.6, 3.8, .2], 1.5, '#a39a9e', '', '', { opacity: .6 }), ball([-.5, 4.3, -.2], 1.7, '#b5adb0', '', '', { opacity: .5 })], facts: ['Жер бетіне шыққан магма лава деп аталады.'] };
}
function earth(): Model {
  const L: [string, number, string, number, string][] = [['Жер қыртысы', 7, '#3f8f5a', .2, 'Қалыңдығы 5–70 км'], ['Мантия', 6.2, '#d86a2a', .3, 'Қалыңдығы шамамен 2900 км'], ['Сыртқы ядро', 3.8, '#ffb21e', .5, 'Сұйық темір мен никель'], ['Ішкі ядро', 1.7, '#fff0b0', 1, 'Қатты, температурасы 5000 °C-тан жоғары']];
  return { title: 'Жердің ішкі құрылысы', about: 'Жер қыртыстан, мантиядан және ядродан тұрады. Қыртысы көрінуі үшін қалыңдау көрсетілген.', parts: L.map(([name, d, color, opacity, note]) => ball([0, 0, 0], d, color, name, note, { opacity })), facts: ['Жердің орташа радиусы 6371 км.', 'Магнит өрісін сыртқы ядродағы ағындар тудырады.'] };
}
function solids(): Model {
  const R = (name: string, note: string, i: number, p: Partial<Part>): Part => ({ shape: 'box', at: [(i % 3 - 1) * 3, i < 3 ? 1.5 : -1.5, 0], size: [1.8, 1.8, 1.8], color: ['#d3303a', '#1466b8', '#2c7d3f', '#e08a00', '#7a4a9c', '#0f8a8a'][i], name, note, ...p });
  return { title: 'Геометриялық денелер', about: 'Негізгі кеңістік фигуралары мен олардың көлем формулалары.', parts: [R('Куб', 'V = a³', 0, {}), R('Шар', 'V = 4/3 · πR³', 1, { shape: 'sphere' }), R('Цилиндр', 'V = πR²h', 2, { shape: 'cylinder', size: [1.5, 2, 1.5] }), R('Конус', 'V = 1/3 · πR²h', 3, { shape: 'cone', size: [1.8, 2.1, 1.8] }), R('Пирамида', 'V = 1/3 · S·h', 4, { shape: 'pyramid', size: [1.9, 2, 1.9] }), R('Параллелепипед', 'V = abc', 5, { size: [2.2, 1.3, 1.1] })], facts: ['Конустың көлемі табаны мен биіктігі бірдей цилиндрдің үштен біріне тең.'] };
}
export const LIBRARY: { id: string; name: string; make: () => Model }[] = [{ id: 'solar', name: 'Күн жүйесі', make: solar }, { id: 'atom', name: 'Атом (20 элемент)', make: () => atom(6) }, { id: 'water', name: 'Су молекуласы', make: water }, { id: 'methane', name: 'Метан', make: methane }, { id: 'salt', name: 'Ас тұзы кристалы', make: salt }, { id: 'dna', name: 'ДНҚ', make: dna }, { id: 'cell', name: 'Жануар жасушасы', make: cell }, { id: 'earth', name: 'Жердің құрылысы', make: earth }, { id: 'volcano', name: 'Жанартау', make: volcano }, { id: 'solids', name: 'Геометриялық денелер', make: solids }];
