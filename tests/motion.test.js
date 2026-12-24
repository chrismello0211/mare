// Maré — testes da matemática do movimento (1.16.0): o voo da gota, a superfície da água e a gotinha da aba Hoje. O que aparece na tela está em tests/e2e-motion.spec.js.
import { describe, it, expect } from 'vitest';
import { flight, ripple, RIPPLE_MS, powerOf, sizeOf, tabLevel } from '../public/js/motion.js';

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
