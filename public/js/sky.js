// Maré — o céu do alto da tela (1.17.0): a cor conforme a hora, o sol de dia e a lua à noite, na fase e na hora certas. Só contas, sem tela nem internet: quem desenha é o app.js.
// Tudo é discreto de propósito: o texto do alto continua fácil de ler em qualquer hora (tests/sky.test.js confere o contraste minuto a minuto, nos dois temas).

const RAD = Math.PI / 180, DAY = 864e5;
const sin = (d) => Math.sin(d * RAD), cos = (d) => Math.cos(d * RAD), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mod = (v, m) => ((v % m) + m) % m;

/* ---------- onde ---------- */
// A hora do sol depende do lugar. Com o clima ligado em Ajustes o app já sabe a região (geo); sem ele, o fuso do celular diz a cidade de referência, sem pedir localização nenhuma.
const PLACES = {
  'America/Noronha': [-3.9, -32.4], 'America/Recife': [-8.1, -34.9], 'America/Maceio': [-9.7, -35.7], 'America/Fortaleza': [-3.7, -38.5], 'America/Bahia': [-13, -38.5], 'America/Belem': [-1.5, -48.5],
  'America/Araguaina': [-7.2, -48.2], 'America/Santarem': [-2.4, -54.7], 'America/Sao_Paulo': [-22.5, -46.5], 'America/Campo_Grande': [-20.4, -54.6], 'America/Cuiaba': [-15.6, -56.1],
  'America/Manaus': [-3.1, -60], 'America/Porto_Velho': [-8.8, -63.9], 'America/Boa_Vista': [2.8, -60.7], 'America/Rio_Branco': [-10, -67.8], 'America/Eirunepe': [-6.7, -69.9],
  'Europe/Lisbon': [38.7, -9.1],
};
// tz = o nome do fuso; offset = Date.getTimezoneOffset() (minutos). Fuso fora da lista: a longitude sai da diferença para Londres, e a latitude fica no equador (o sol nasce e se põe perto das 6h e das 18h)
export function placeOf(tz, offset, geo) {
  if (geo && Math.abs(geo.lat) <= 66 && Math.abs(geo.lon) <= 180) return [+geo.lat, +geo.lon];
  return PLACES[tz] || [0, clamp(0 - (+offset || 0) / 4, -180, 180)];
}

/* ---------- o sol ---------- */
// Nascer e pôr do sol (ms) no dia que tem o meio-dia mais perto de ts, pela "equação do nascer do sol": erra poucos minutos
export function sunTimes(ts, lat, lon) {
  const j = ts / DAY + 2440587.5 - 2451545, n = Math.round(j + lon / 360), J = n - lon / 360;
  const M = mod(357.5291 + 0.98560028 * J, 360), C = 1.9148 * sin(M) + 0.02 * sin(2 * M) + 0.0003 * sin(3 * M), L = mod(M + C + 282.9372, 360);
  const noon = J + 0.0053 * sin(M) - 0.0069 * sin(2 * L), sd = sin(L) * sin(23.4397), cd = Math.sqrt(1 - sd * sd);
  const h = Math.acos(clamp((sin(-0.833) - sin(lat) * sd) / (cos(lat) * cd), -1, 1)) / RAD, ms = (x) => (x + 2451545 - 2440587.5) * DAY;
  return { rise: ms(noon - h / 360), noon: ms(noon), set: ms(noon + h / 360) };
}

/* ---------- a lua ---------- */
// el = quanto a lua está à frente do sol, em graus (0 = nova, 90 = crescente, 180 = cheia, 270 = minguante); lit = a parte iluminada, de 0 a 1. Com os seis termos principais, erra menos de um grau.
export function moonAt(ts) {
  const T = (ts / DAY + 2440587.5 - 2451545) / 36525, D = 297.8502 + 445267.1115 * T, M = 357.5291 + 35999.0503 * T, N = 134.9634 + 477198.8675 * T;
  const el = mod(D + 6.289 * sin(N) - 2.1 * sin(M) + 1.274 * sin(2 * D - N) + 0.658 * sin(2 * D) + 0.214 * sin(2 * N) + 0.11 * sin(D), 360);
  return { el: el, lit: (1 - cos(el)) / 2 };
}
const PHASES = ['nova', 'crescente', 'crescente', 'crescente', 'cheia', 'minguante', 'minguante', 'minguante'];
export const moonName = (el) => 'Lua ' + PHASES[Math.round(mod(el, 360) / 45) % 8];
// O desenho da parte iluminada num disco de raio r com centro em 0,0. No hemisfério sul a crescente se ilumina pela esquerda (o "C" de crescente); no norte, pela direita.
export function moonPath(el, r, south) {
  const wax = el < 180, left = wax === !!south, k = r * Math.abs(cos(el)), fat = cos(el) < 0; // fat = mais da metade iluminada
  return 'M0 ' + -r + 'A' + r + ' ' + r + ' 0 0 ' + (left ? 0 : 1) + ' 0 ' + r + 'A' + k.toFixed(2) + ' ' + r + ' 0 0 ' + (left === fat ? 0 : 1) + ' 0 ' + -r + 'Z';
}

/* ---------- a cor ---------- */
// [claro, escuro]: a noite, a aurora, o nascer, a manhã, o meio-dia, a tarde, o pôr do sol e o crepúsculo
const C = {
  night: ['#E4E8FB', '#151E55'], early: ['#ECE6F8', '#2B2456'], dawn: ['#FDE6DC', '#452B47'], morning: ['#DAEFFC', '#0E375A'],
  noon: ['#D3ECFD', '#0E3A5F'], late: ['#DEECF8', '#123553'], sunset: ['#FFE3CC', '#4D2B2E'], dusk: ['#F6E4F2', '#3B2552'],
};
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const blend = (a, b, k) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => ('0' + Math.round(v + (y[i] - v) * k).toString(16)).slice(-2)).join('').toUpperCase(); };
// a cor em cada momento, em minutos a partir do nascer (até o meio-dia) e do pôr do sol (depois dele); entre dois momentos ela muda aos poucos
const AM = [[-75, 'night'], [-25, 'early'], [12, 'dawn'], [80, 'morning']], PM = [[-100, 'late'], [-14, 'sunset'], [22, 'dusk'], [75, 'night']];
function colorAt(ts, s) {
  const am = ts < s.noon, base = am ? s.rise : s.set, keys = am ? AM.concat([[(s.noon - s.rise) / 6e4, 'noon']]) : [[(s.noon - s.set) / 6e4, 'noon']].concat(PM), m = (ts - base) / 6e4;
  let i = 0;
  while (i < keys.length - 1 && m >= keys[i + 1][0]) i++;
  if (m <= keys[0][0] || i === keys.length - 1) return C[keys[m <= keys[0][0] ? 0 : i][1]];
  const a = keys[i], b = keys[i + 1], k = (m - a[0]) / (b[0] - a[0]);
  return [0, 1].map((t) => blend(C[a[1]][t], C[b[1]][t], k));
}

/* ---------- o céu inteiro ---------- */
// place = placeOf(…). Devolve { glow: [claro, escuro], day: o sol está acima do horizonte?, sun: { p } de dia, moon: { p, el, south } à noite (só quando ela já nasceu), stars: 0 a 1 }.
// p vai de 0 (nascendo, à esquerda) a 1 (se pondo, à direita).
export function skyAt(ts, place) {
  const lat = place[0], lon = place[1], s = sunTimes(ts, lat, lon), day = ts >= s.rise && ts <= s.set, out = { glow: colorAt(ts, s), day: day, sun: null, moon: null, stars: 0 };
  if (day) { out.sun = { p: (ts - s.rise) / (s.set - s.rise) }; return out; }
  out.stars = clamp((ts > s.set ? ts - s.set : s.rise - ts) / 36e5, 0, 1); // aparecem aos poucos na primeira hora de noite e somem na última
  // a lua cruza o céu 12 horas depois do sol quando está cheia, 6 horas depois quando é crescente, e assim por diante: ela pode ainda não ter nascido, como no céu de verdade
  const m = moonAt(ts), hours = mod((ts - s.noon) / 36e5 - m.el / 15 + 12, 24) - 12, p = (hours + 6) / 12;
  if (p >= 0 && p <= 1 && m.lit > 0.015) out.moon = { p: p, el: m.el, south: lat < 0 };
  return out;
}
// Onde o astro fica dentro da faixa do céu (que começa 70 px acima da gota): x em % da largura e y em px, num arco que nasce à esquerda, passa atrás da ponta da gota e se põe à direita
export const arc = (p) => ({ x: +(7 + 86 * p).toFixed(1), y: Math.round(162 - 76 * Math.sin(Math.PI * p)) });
