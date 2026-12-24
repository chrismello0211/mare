// Maré — testes do céu (1.17.0): a hora do sol, a fase da lua, a cor do alto da tela e o contraste do texto em cima dela. O que aparece na tela está em tests/e2e-sky.spec.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { placeOf, sunTimes, moonAt, moonName, moonPath, blend, skyAt, arc } from '../public/js/sky.js';

const at = (iso) => Date.parse(iso), MIN = 6e4, H = 36e5;
const SP = [-22.5, -46.5], FOR = [-3.7, -38.5];

describe('sunTimes: a hora do sol', () => {
  // horários publicados (observatórios e agências do tempo), no fuso de cada lugar; a conta pode errar uns poucos minutos
  [['São Paulo, 21 de dezembro', '2026-12-21', -23.55, -46.63, '-03:00', '05:17', '18:52'], ['São Paulo, 21 de junho', '2026-06-21', -23.55, -46.63, '-03:00', '06:47', '17:28'],
    ['Lisboa, 21 de junho', '2026-06-21', 38.72, -9.14, '+01:00', '06:12', '21:05'], ['Lisboa, 21 de dezembro', '2026-12-21', 38.72, -9.14, '+00:00', '07:51', '17:18']].forEach(([n, d, lat, lon, z, rise, set]) => {
    it(n, () => {
      const s = sunTimes(at(d + 'T12:00:00' + z), lat, lon);
      expect(Math.abs(s.rise - at(d + 'T' + rise + ':00' + z)) / MIN).toBeLessThan(4);
      expect(Math.abs(s.set - at(d + 'T' + set + ':00' + z)) / MIN).toBeLessThan(4);
      expect(s.noon).toBeGreaterThan(s.rise);
      expect(s.noon).toBeLessThan(s.set);
    });
  });
  it('a qualquer hora do dia, responde o sol DAQUELE dia; e os dias se emendam (um nascer a cada 24 horas, mais ou menos um minuto)', () => {
    const noon = sunTimes(at('2026-12-23T12:00:00-03:00'), ...SP);
    for (let h = 1; h < 24; h++) expect(Math.abs(sunTimes(at('2026-12-23T00:00:00-03:00') + h * H, ...SP).noon - noon.noon)).toBeLessThan(MIN);
    for (let d = 0; d < 400; d++) {
      const a = sunTimes(at('2026-01-01T12:00:00-03:00') + d * 24 * H, ...FOR), b = sunTimes(at('2026-01-02T12:00:00-03:00') + d * 24 * H, ...FOR);
      expect(Math.abs(b.rise - a.rise - 24 * H)).toBeLessThan(2 * MIN);
    }
  });
  it('o meio-dia do sol adianta e atrasa ao longo do ano (a "equação do tempo"): em Greenwich, 16 minutos antes do meio-dia no começo de novembro e 14 depois em fevereiro', () => {
    [['2026-02-11', 14.2], ['2026-05-14', -3.7], ['2026-07-26', 6.5], ['2026-11-03', -16.4]].forEach(([d, min]) => { expect((sunTimes(at(d + 'T12:00:00Z'), 51.48, 0).noon - at(d + 'T12:00:00Z')) / MIN, d).toBeCloseTo(min, 0); });
  });
  it('perto dos polos (sol que não se põe) não quebra', () => { ['2026-06-21', '2026-12-21'].forEach((d) => { const s = sunTimes(at(d + 'T12:00:00Z'), 80, 10); [s.rise, s.noon, s.set].forEach((x) => expect(Number.isFinite(x)).toBe(true)); }); });
});

describe('moonAt: a fase da lua', () => {
  const off = (iso, want) => { let e = moonAt(at(iso)).el - want; if (e > 180) e -= 360; return Math.abs(e); };
  it('nos eclipses, em que a posição é exata, erra menos de meio grau', () => {
    // solar = lua nova; lunar = lua cheia
    [['2024-04-08T18:17:00Z', 0], ['2026-03-03T11:34:00Z', 180], ['2026-08-12T17:46:00Z', 0], ['2027-02-06T16:00:00Z', 0], ['2027-08-02T10:07:00Z', 0], ['2028-12-31T16:52:00Z', 180]].forEach(([d, w]) => { expect(off(d, w), d).toBeLessThan(0.5); });
  });
  it('a parte iluminada vai de 0 (nova) a 1 (cheia) e volta, uma vez por mês lunar de 29 dias e meio', () => {
    const t0 = at('2026-08-12T17:46:00Z');
    expect(moonAt(t0).lit).toBeLessThan(0.001);
    expect(moonAt(at('2026-03-03T11:34:00Z')).lit).toBeGreaterThan(0.999);
    let turns = 0, last = moonAt(t0 + 72 * H).el;
    for (let h = 73; h <= 24 * 365; h++) { const e = moonAt(t0 + h * H).el; if (e < last - 180) turns++; last = e; }
    expect(turns).toBe(12);
  });
  it('os nomes das fases', () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315, 359].map(moonName)).toEqual(['Lua nova', 'Lua crescente', 'Lua crescente', 'Lua crescente', 'Lua cheia', 'Lua minguante', 'Lua minguante', 'Lua minguante', 'Lua nova']);
  });
  it('o desenho: a largura iluminada é a da fase, e no sul a crescente se ilumina pela esquerda (o "C"); no norte, pela direita', () => {
    for (let el = 3; el < 360; el += 7) {
      [true, false].forEach((south) => {
        const m = /^M0 -14A14 14 0 0 ([01]) 0 14A([\d.]+) 14 0 0 ([01]) 0 -14Z$/.exec(moonPath(el, 14, south));
        expect(m, moonPath(el, 14, south)).not.toBeNull();
        const limb = m[1] === '1' ? 14 : -14, term = m[3] === '1' ? -+m[2] : +m[2]; // onde cada arco cruza o meio do disco
        expect(Math.abs(limb - term) / 28, 'fase ' + el).toBeCloseTo((1 - Math.cos((el * Math.PI) / 180)) / 2, 2);
        expect(Math.sign(limb), 'lado iluminado, fase ' + el).toBe((el < 180) === south ? -1 : 1);
      });
    }
  });
});

describe('placeOf: onde a pessoa está, sem perguntar', () => {
  it('a região do clima vem primeiro; depois o fuso do celular; depois a diferença para Londres', () => {
    expect(placeOf('America/Sao_Paulo', 180, { lat: -3.7, lon: -38.5 })).toEqual([-3.7, -38.5]);
    expect(placeOf('America/Fortaleza', 180)).toEqual([-3.7, -38.5]);
    expect(placeOf('America/Sao_Paulo', 180, null)).toEqual([-22.5, -46.5]);
    expect(placeOf('Asia/Tokyo', -540)).toEqual([0, 135]);
    expect(placeOf('-', 180)).toEqual([0, -45]);
    expect(placeOf(undefined, undefined)).toEqual([0, 0]);
    expect(placeOf('America/Fortaleza', 180, { lat: 78, lon: 15 })).toEqual([-3.7, -38.5]); // região polar ou estragada: não serve
    expect(placeOf('America/Fortaleza', 180, { lat: 'x' })).toEqual([-3.7, -38.5]);
  });
});

/* ---------- a cor ---------- */
const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4))); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const css = readFileSync(new URL('../public/css/app.css', import.meta.url), 'utf8'), dark = css.slice(css.indexOf('[data-theme="dark"]')), pick = (s, v) => new RegExp('--' + v + ': (#[0-9A-F]{6})').exec(s)[1];
const THEMES = [{ n: 'claro', ink: pick(css, 'ink'), muted: pick(css, 'muted'), old: pick(css, 'glow') }, { n: 'escuro', ink: pick(dark, 'ink'), muted: pick(dark, 'muted'), old: pick(dark, 'glow') }];
describe('a cor do alto da tela', () => {
  const day = (d, place) => Array.from({ length: 1440 }, (_, i) => skyAt(at(d + 'T00:00:00-03:00') + i * MIN, place).glow);
  THEMES.forEach((t, i) => {
    it('tema ' + t.n + ': o texto é fácil de ler em todos os minutos do dia' + (i ? '' : ', nunca menos do que já era'), () => {
      ['2026-06-21', '2026-12-23'].forEach((d) => [SP, FOR].forEach((p) => day(d, p).forEach((g) => {
        expect(contrast(t.ink, g[i])).toBeGreaterThan(10);
        expect(contrast(t.muted, g[i]), g[i]).toBeGreaterThan(i ? 4.7 : Math.min(4.5, contrast(t.muted, t.old)) - 0.03);
      })));
    });
  });
  it('muda aos poucos: de um minuto para o outro ninguém percebe', () => {
    const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
    ['2026-06-21', '2026-12-23'].forEach((d) => [SP, FOR, [38.7, -9.1]].forEach((p) => { const g = day(d, p); g.forEach((x, m) => { if (m) [0, 1].forEach((t) => rgb(x[t]).forEach((v, c) => expect(Math.abs(v - rgb(g[m - 1][t])[c])).toBeLessThan(5))); }); }));
  });
  it('e muda de verdade ao longo do dia: a noite, o nascer, o meio-dia e o pôr do sol têm cores diferentes', () => {
    const s = sunTimes(at('2026-12-23T12:00:00-03:00'), ...SP), g = [s.rise - 3 * H, s.rise + 12 * MIN, s.noon, s.set - 14 * MIN].map((x) => skyAt(x, SP).glow[0]);
    expect(new Set(g).size).toBe(4);
    const [r, , b] = [1, 3, 5].map((i) => parseInt(g[3].slice(i, i + 2), 16));
    expect(r, 'o pôr do sol é quente').toBeGreaterThan(b);
  });
  it('blend mistura duas cores', () => { expect([blend('#000000', '#FFFFFF', 0), blend('#000000', '#FFFFFF', 1), blend('#000000', '#FFFFFF', 0.5), blend('#102030', '#102030', 0.3)]).toEqual(['#000000', '#FFFFFF', '#808080', '#102030']); });
});

describe('skyAt: o que há no céu', () => {
  const s = sunTimes(at('2026-12-23T12:00:00-03:00'), ...SP);
  it('de dia, o sol anda da esquerda para a direita e é o único astro', () => {
    let last = -1;
    for (let t = s.rise + MIN; t < s.set; t += 15 * MIN) { const k = skyAt(t, SP); expect(k.day).toBe(true); expect(k.moon).toBeNull(); expect(k.stars).toBe(0); expect(k.sun.p).toBeGreaterThan(last); last = k.sun.p; }
    expect(skyAt(s.noon, SP).sun.p).toBeCloseTo(0.5, 2);
  });
  it('à noite não há sol, e as estrelas aparecem aos poucos', () => {
    expect(skyAt(s.set + 6 * MIN, SP).stars).toBeCloseTo(0.1, 1);
    expect(skyAt(s.set + 2 * H, SP).stars).toBe(1);
    expect(skyAt(s.rise - 6 * MIN, SP).stars).toBeCloseTo(0.1, 1);
    expect([skyAt(s.set + MIN, SP).sun, skyAt(s.rise - MIN, SP).sun]).toEqual([null, null]);
  });
  it('a lua está no lugar dela: a cheia fica no alto à meia-noite; a crescente, ao anoitecer; a minguante só nasce de madrugada; a nova não aparece', () => {
    expect(skyAt(at('2026-12-24T00:05:00-03:00'), SP).moon.p).toBeCloseTo(0.5, 1); // cheia em 23/12/2026, às 22h28 de Brasília
    expect(skyAt(at('2026-12-17T19:30:00-03:00'), SP).moon.p).toBeCloseTo(0.6, 1); // quarto crescente
    expect(skyAt(at('2026-12-30T20:30:00-03:00'), SP).moon).toBeNull(); // quarto minguante: às 20h30 ela ainda não nasceu
    expect(skyAt(at('2026-12-31T04:30:00-03:00'), SP).moon.p).toBeLessThan(0.5);
    for (let m = 0; m < 1440; m += 20) expect(skyAt(at('2026-12-08T12:00:00-03:00') + m * MIN, SP).moon).toBeNull(); // nova em 8/12/2026, às 21h52
  });
  it('a lua com menos de um dia não aparece, nem no anoitecer curto do inverno de Lisboa; na noite seguinte, já é um fio', () => {
    const LX = [38.7, -9.1];
    for (let m = 0; m < 180; m += 10) expect(skyAt(at('2026-12-09T17:20:00Z') + m * MIN, LX).moon).toBeNull();
    expect(moonAt(at('2026-12-10T18:00:00Z')).lit).toBeLessThan(0.05);
    expect(skyAt(at('2026-12-10T18:00:00Z'), LX).moon.p).toBeGreaterThan(0.8);
  });
  it('a lua vai para o sul do Equador como se vê no Brasil', () => { expect(skyAt(at('2026-12-24T00:05:00-03:00'), SP).moon.south).toBe(true); expect(skyAt(at('2026-12-24T00:05:00Z'), [38.7, -9.1]).moon.south).toBe(false); });
  it('em qualquer minuto de dois anos o céu tem uma cor válida e posições dentro da tela', () => {
    for (let i = 0; i < 2 * 365 * 24; i += 1) {
      const k = skyAt(at('2026-01-01T00:13:00-03:00') + i * H, i % 2 ? SP : FOR), a = k.sun || k.moon;
      k.glow.forEach((c) => expect(c).toMatch(/^#[0-9A-F]{6}$/));
      if (a) { const q = arc(a.p); expect(q.x).toBeGreaterThanOrEqual(7); expect(q.x).toBeLessThanOrEqual(93); expect(q.y).toBeGreaterThanOrEqual(86); expect(q.y).toBeLessThanOrEqual(162); }
    }
  });
  it('o arco: nas pontas o astro está baixo, no meio está no alto', () => { expect([arc(0).y, arc(0.5).y, arc(1).y]).toEqual([162, 86, 162]); expect([arc(0).x, arc(0.5).x, arc(1).x]).toEqual([7, 50, 93]); });
});
