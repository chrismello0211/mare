// Maré — testes da matemática do movimento (1.16.0): o voo da gota, a superfície da água e a gotinha da aba Hoje. O que aparece na tela está em tests/e2e-motion.spec.js.
import { describe, it, expect } from 'vitest';
import { flight, ripple, RIPPLE_MS, powerOf, sizeOf, tabLevel, waterAngle, LEAN_MAX, spring, resting, poured, HOLD_MAX } from '../public/js/motion.js';

const A = { x: 300, y: 500 }, B = { x: 195, y: 200 }, TOP = 60, MS = 600;
const steps = (n, f) => Array.from({ length: n + 1 }, (_, i) => f((i * MS) / n));

describe('flight: a gota sai do copo, sobe freando e cai acelerando na água', () => {
  const at = flight(A, B, TOP, MS);
  it('começa no copo e termina na água; fora do tempo, fica parada nas pontas', () => {
    [[0, A], [-50, A], [MS, B], [MS + 90, B]].forEach(([t, p]) => { expect(at(t).x).toBeCloseTo(p.x, 5); expect(at(t).y).toBeCloseTo(p.y, 5); });
  });
  it('sobe até a altura pedida, nunca passa dela, e chega ao centro antes de cair (a queda é reta, pela ponta)', () => {
    const p = steps(600, at), hi = p.reduce((m, q) => (q.y < m.y ? q : m));
    expect(hi.y).toBeGreaterThanOrEqual(TOP - 1e-9);
    expect(hi.y).toBeLessThan(TOP + 0.5);
    p.slice(p.indexOf(hi) + 1).forEach((q) => { expect(q.x).toBeCloseTo(B.x, 5); });
  });
  it('só sobe e depois só desce, sem pular: nenhum passo de 1 ms anda mais de 4 px', () => {
    const p = steps(600, at), turn = p.findIndex((q, i) => i && q.y > p[i - 1].y);
    expect(turn).toBeGreaterThan(1);
    p.forEach((q, i) => {
      if (!i) return;
      if (i < turn) expect(q.y).toBeLessThanOrEqual(p[i - 1].y); else expect(q.y).toBeGreaterThanOrEqual(p[i - 1].y);
      expect(Math.hypot(q.x - p[i - 1].x, q.y - p[i - 1].y)).toBeLessThan(4);
    });
  });
  it('é um arremesso: a mesma gravidade na subida e na queda, então o tempo de cada parte é proporcional à raiz da altura', () => {
    const p = steps(6000, at), top = p.reduce((m, q, i) => (q.y < p[m].y ? i : m), 0) / 6000, up = Math.sqrt(A.y - TOP), down = Math.sqrt(B.y - TOP);
    expect(top).toBeCloseTo(up / (up + down), 2);
  });
  it('freia na subida e acelera na queda: na metade do tempo de cada parte, falta (ou andou) só um quarto da altura', () => {
    const q = flight({ x: 195, y: TOP }, B, TOP, 420), tu = MS * Math.sqrt(A.y - TOP) / (Math.sqrt(A.y - TOP) + Math.sqrt(B.y - TOP));
    expect(q(210).y).toBeCloseTo(TOP + (B.y - TOP) / 4, 6);
    expect(at(tu / 2).y).toBeCloseTo(TOP + (A.y - TOP) / 4, 6);
    expect(at((tu + MS) / 2).y).toBeCloseTo(TOP + (B.y - TOP) / 4, 6);
  });
  it('a velocidade vai de 0 (no alto) a 1, e a gota aponta para onde vai: para cima e de lado na subida, reta na queda', () => {
    const p = steps(600, at), hi = p.reduce((m, q, i) => (q.y < p[m].y ? i : m), 0);
    p.forEach((q) => { expect(q.s).toBeGreaterThanOrEqual(0); expect(q.s).toBeLessThanOrEqual(1 + 1e-9); });
    expect(p[0].s).toBeCloseTo(1, 5);
    expect(p[hi].s).toBeLessThan(0.02);
    expect(Math.abs(p[0].r)).toBeGreaterThan(90); // subindo
    expect(at(MS).r).toBe(0); // caindo
    expect(Math.sign(flight({ x: 100, y: 500 }, B, TOP, MS)(1).r)).toBe(-Math.sign(p[1].r)); // um copo de cada lado: inclina para lados opostos
  });
  it('sem copo (registro manual), é só a queda: começa no alto e desce reto', () => {
    const q = flight({ x: 195, y: TOP }, B, TOP, 420);
    [0, 100, 300, 420].forEach((t) => { expect(q(t).x).toBeCloseTo(195, 9); expect(q(t).r).toBe(0); expect(Number.isFinite(q(t).s)).toBe(true); });
    expect(q(0).y).toBeCloseTo(TOP, 9);
    expect(q(420).y).toBeCloseTo(B.y, 9);
  });
});

describe('ripple: a superfície cresce com a batida e se acalma', () => {
  it('sem batida, ou depois de RIPPLE_MS, a água está calma', () => {
    const calm = { a: 1, r: 0 };
    expect(ripple([], 1000)).toEqual(calm);
    expect(ripple([{ t: 0, p: 2, k: 9 }], RIPPLE_MS)).toEqual(calm);
    expect(ripple([{ t: 5000, p: 2, k: 9 }], 1000)).toEqual(calm); // relógio que voltou para trás não vira onda
  });
  it('começa do zero (sem pulo), cresce logo e vai acalmando; no fim o que resta não se vê', () => {
    const h = [{ t: 0, p: 1.7, k: 0 }];
    expect(ripple(h, 0).a).toBe(1);
    expect(ripple(h, 90).a).toBeGreaterThan(1.8);
    expect(ripple(h, 90).a).toBeGreaterThan(ripple(h, 800).a);
    expect(ripple(h, 800).a).toBeGreaterThan(ripple(h, 1800).a);
    expect(ripple(h, RIPPLE_MS - 1).a - 1).toBeLessThan(0.02);
    expect(Math.abs(ripple([{ t: 0, p: 1, k: 13 }], RIPPLE_MS - 1).r)).toBeLessThan(0.5);
  });
  it('duas batidas se somam, e a soma tem teto (tocar sem parar não vira tempestade)', () => {
    const one = ripple([{ t: 0, p: 0.6, k: 3 }], 150), two = ripple([{ t: 0, p: 0.6, k: 3 }, { t: 0, p: 0.6, k: 3 }], 150), many = ripple(Array.from({ length: 30 }, () => ({ t: 0, p: 2, k: 13 })), 150);
    expect(two.a - 1).toBeCloseTo(2 * (one.a - 1), 6);
    expect(two.r).toBeCloseTo(2 * one.r, 6);
    expect(many).toEqual({ a: 3.6, r: 12 });
  });
  it('a inclinação balança para os dois lados e respeita o sinal (o lado do toque)', () => {
    const r = (k, t) => ripple([{ t: 0, p: 1, k: k }], t).r, side = Array.from({ length: 100 }, (_, i) => r(10, i * 15));
    expect(Math.max(...side)).toBeGreaterThan(3);
    expect(Math.min(...side)).toBeLessThan(-2);
    expect(r(-10, 200)).toBeCloseTo(-r(10, 200), 9);
  });
});

describe('o tamanho do gole aparece na tela', () => {
  it('a força da batida e o tamanho da gota crescem com o volume, dentro dos limites', () => {
    const v = [0, 50, 150, 250, 350, 500, 800, 3000], p = v.map(powerOf), z = v.map(sizeOf);
    p.concat(z).forEach((n) => { expect(Number.isFinite(n)).toBe(true); });
    p.forEach((n, i) => { if (i) expect(n).toBeGreaterThanOrEqual(p[i - 1]); expect(n).toBeGreaterThanOrEqual(0.35); expect(n).toBeLessThanOrEqual(2.2); });
    z.forEach((n, i) => { if (i) expect(n).toBeGreaterThanOrEqual(z[i - 1]); expect(n).toBeGreaterThanOrEqual(11); expect(n).toBeLessThanOrEqual(20); });
    expect(powerOf(500)).toBeGreaterThan(1.5 * powerOf(150)); // dá para ver a diferença entre um copinho e uma garrafa
    [undefined, null, NaN, -5].forEach((x) => { expect(powerOf(x)).toBe(0.35); });
  });
});

describe('waterAngle: a água fica na horizontal de verdade (1.17.0)', () => {
  const R = Math.PI / 180;
  // a prova pela física: a direção da gravidade na tela, tirada da posição do celular (rotações Z-X-Y da norma), tem de ser perpendicular à superfície da água
  const down = (b, g) => ({ x: Math.cos(b * R) * Math.sin(g * R), y: Math.sin(b * R) }); // x para a direita da tela, y para baixo
  it('em pé, a superfície é perpendicular à gravidade, em qualquer posição de uso', () => {
    for (let b = 35; b <= 85; b += 10) for (let g = -35; g <= 35; g += 7) {
      const a = waterAngle(b, g, 0), d = down(b, g), dir = { x: Math.cos(a * R), y: Math.sin(a * R) }; // no SVG, ângulo positivo gira no sentido do relógio (y para baixo)
      if (Math.abs(a) < LEAN_MAX && Math.sqrt(d.x * d.x + d.y * d.y) >= 0.5) expect(dir.x * d.x + dir.y * d.y, b + ' ' + g).toBeCloseTo(0, 6);
    }
  });
  it('celular girado para a direita: a água sobe do lado direito (ângulo negativo), e o contrário para a esquerda', () => {
    expect(waterAngle(60, 20, 0)).toBeLessThan(-5);
    expect(waterAngle(60, -20, 0)).toBeCloseTo(-waterAngle(60, 20, 0), 9);
    expect(waterAngle(60, 0, 0)).toBe(0);
  });
  it('com a tela deitada, a conta é a partir da tela, e não do celular', () => {
    expect(waterAngle(0, -80, 90)).toBeCloseTo(0, 6); // virado para a esquerda, com a tela girada junto: reto
    expect(waterAngle(0, 80, -90)).toBeCloseTo(0, 6);
    expect(waterAngle(0, 80, 270)).toBeCloseTo(0, 6); // o mesmo giro, escrito do outro jeito
    expect(waterAngle(10, -80, 90)).toBeCloseTo(-waterAngle(-10, -80, 90), 6);
  });
  it('deitado na mesa a água fica parada, sem tremer; e ela nunca passa do limite', () => {
    [[0, 0], [2, 5], [-3, 4], [5, -6]].forEach(([b, g]) => expect(waterAngle(b, g, 0)).toBe(0));
    for (let b = -180; b <= 180; b += 15) for (let g = -90; g <= 90; g += 15) { const a = waterAngle(b, g, 0); expect(Number.isFinite(a)).toBe(true); expect(Math.abs(a)).toBeLessThanOrEqual(LEAN_MAX); }
  });
});

describe('spring: a água corre atrás do celular, passa um pouco e volta', () => {
  const run = (to, step, total) => { const s = { a: 0, v: 0 }, out = [0]; for (let t = 0; t < total; t += step) { spring(s, to, step); out.push(s.a); } return { s: s, out: out }; };
  it('chega ao ângulo, passando um pouco dele (como água, e não como uma régua), e para', () => {
    const r = run(-20, 16, 4000), low = Math.min(...r.out);
    expect(low).toBeLessThan(-22);
    expect(low).toBeGreaterThan(-30);
    expect(r.s.a).toBeCloseTo(-20, 1);
    expect(resting(r.s, -20)).toBe(true);
    expect(resting({ a: -19, v: 0 }, -20)).toBe(false);
    expect(resting({ a: -20, v: 9 }, -20)).toBe(false);
  });
  it('dá quase o mesmo resultado a 60, a 30 ou a 10 quadros por segundo, e um engasgo longo não a faz explodir', () => {
    const at = (step) => run(-20, step, 400).s.a;
    expect(Math.abs(at(16) - at(33))).toBeLessThan(1.5);
    expect(Math.abs(at(16) - at(100))).toBeLessThan(1.5);
    const s = { a: 0, v: 0 }; [5000, 3000, 9000, 16].forEach((ms) => { spring(s, 40, ms); expect(Math.abs(s.a)).toBeLessThan(80); });
    expect(spring({ a: 3, v: 2 }, 0, 0)).toEqual({ a: 3, v: 2 });
    expect(spring({ a: 3, v: 2 }, 0, -50)).toEqual({ a: 3, v: 2 });
  });
});

describe('poured: quanto cai enquanto a pessoa segura a gota', () => {
  it('250 ml em pouco mais de 1 segundo, meio litro em 2 e meio, e no máximo 1 litro de uma vez', () => {
    expect([0, 250, 1250, 2500].map(poured)).toEqual([0, 50, 250, 500]);
    expect(poured(1e6)).toBe(HOLD_MAX);
    expect(poured(-10)).toBe(0);
  });
  it('só cresce, sem pulo', () => { for (let t = 1; t < 5000; t++) { const d = poured(t) - poured(t - 1); expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThan(0.4); } });
});

describe('tabLevel: a gotinha da aba Hoje', () => {
  it('dia vazio, vazia; um gole já mostra um fiozinho; a meta batida enche até a ponta, e passar dela não transborda', () => {
    expect(tabLevel(0, 2800)).toBe(17);
    expect(tabLevel(50, 2800)).toBeLessThan(16);
    expect(tabLevel(2799, 2800)).toBeGreaterThanOrEqual(0);
    expect(tabLevel(2800, 2800)).toBe(0);
    expect(tabLevel(9000, 2800)).toBe(0);
    expect(tabLevel(1400, 2800)).toBeLessThan(tabLevel(700, 2800));
  });
  it('sem meta (estado estranho) não quebra', () => { [0, undefined, NaN, -1].forEach((g) => { expect(tabLevel(500, g)).toBe(17); }); });
});
