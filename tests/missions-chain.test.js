// Maré — testes da trava de repetição das missões leve e ousada (1.14.1): de segunda-feira 14/12/2026 em diante, a leve e a ousada de cada dia não repetem as dos 3 dias anteriores; antes disso o sorteio é o de sempre.
// Cobre a regra, a corrente (a conta dia a dia, que cada dia faz sobre os de antes), o plano B das listas pequenas, a entrada nova que só mexe a partir da estreia dela e a foto das escolhas da 1.14.1. Rodar: npm test
// As datas são fixas (2023 a 2040) e valem em qualquer fuso. A tela (a missão de hoje) é conferida em tests/e2e-challenges.spec.js.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as C from '../public/js/core.js';

const FROM = '2026-12-14', TO = '2029-12-31';
const range = (a, b) => { const out = []; for (let k = a; k <= b; k = C.addDays(k, 1)) out.push(k); return out; };
const DAYS = range(FROM, TO); // 1.114 dias
// O sorteio de antes (de 1.10.0 a 1.14.0), escrito de novo aqui só com C.hash e as listas: a data manda, e a família da missão do dia (e a da leve, na ousada) fica de fora. O core.js tem que dar o mesmo antes da estreia.
const mix32 = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
const rnd = (s) => mix32(C.hash(s));
const poolAt = (pool, k) => pool.filter((m) => !m.since || m.since <= k);
const pickOld = (pool, k, tag, taken) => { let ok = pool.filter((m) => taken.indexOf(m.f) < 0); if (!ok.length) ok = pool; return ok[rnd(k + ':' + tag) % ok.length]; };
const old = (k) => { const main = C.missionFor(k), easy = pickOld(poolAt(C.MISSIONS_EASY, k), k, 'e', [main.f]); return { main: main, easy: easy, hard: pickOld(poolAt(C.MISSIONS_HARD, k), k, 'h', [main.f, easy.f]) }; };
const ids = (ks, tier) => ks.map((k) => C.missionsOf(k)[tier].id);
const fake = (id, f, since) => Object.assign({ id: id, f: f, e: '•', t: id, p: () => 0 }, since ? { since: since } : {});
// troca o conteúdo de uma das listas por `entries` enquanto `run` roda e devolve o que havia (as listas exportadas são as mesmas que o sorteio usa)
const withList = (list, entries, run) => {
  const saved = list.splice(0);
  try { entries.forEach((m) => { list.push(m); }); return run(); } finally { list.splice(0); saved.forEach((m) => { list.push(m); }); }
};

describe('1.14.1: a leve e a ousada do dia não repetem as dos dias anteriores', () => {
  it('a trava estreia na segunda-feira 14/12/2026 (depois do dia em que a 1.14.1 foi feita, 10/12) e olha 3 dias para trás', () => {
    expect(C.NOREPEAT_FROM).toBe(FROM);
    expect(C.keyToDate(C.NOREPEAT_FROM).getDay()).toBe(1); // segunda-feira, como as outras estreias
    expect(C.NOREPEAT_FROM > '2026-12-10').toBe(true);
    expect(C.NOREPEAT_DAYS).toBe(3);
    expect(DAYS.length).toBe(1114);
  });

  it('antes da estreia o sorteio é o de sempre: de 1/1/2023 a 13/12/2026 (1.443 dias) sai igual à regra antiga, escrita aqui de novo', () => {
    const bad = [];
    let n = 0;
    for (let k = '2023-01-01'; k < FROM; k = C.addDays(k, 1), n++) {
      const t = C.missionsOf(k), o = old(k);
      if (t.main !== o.main || t.easy !== o.easy || t.hard !== o.hard) bad.push(k);
    }
    expect(n).toBe(1443);
    expect(bad).toEqual([]);
  });

  it('o que motivou: as leves de 12 e 13/12 ("Beba água em 3 horários diferentes") e as de 15 e 16/12 ("Beba água antes das 9h") se repetiam; de 14/12 em diante isso acaba, e o que já passou fica', () => {
    const days = range('2026-12-11', '2026-12-16');
    expect(days.map((k) => old(k).easy.id)).toEqual(['ewake', 'ehrs3', 'ehrs3', 'ehrs3', 'ewake', 'ewake']); // como seria sem a trava
    expect(ids(days, 'easy')).toEqual(['ewake', 'ehrs3', 'ehrs3', 'e2pm', 'esnack', 'ehalf']); // 11 a 13/12 não mudam (já passaram ou estão no ar); 14, 15 e 16/12 já não repetem
    expect(range('2026-12-11', '2026-12-20').map((k) => old(k).hard.id)).toEqual(['h23', 'h3x3', 'h23', 'hbook', 'hhours', 'hv17', 'hbook', 'h23', 'hhours', 'hhalf']);
    expect(ids(range('2026-12-11', '2026-12-20'), 'hard')).toEqual(['h23', 'h3x3', 'h23', 'h2x3', 'hhours', 'hbal', 'hblocks2', 'h23', 'hbook', 'hhours']);
  });

  it('de 14/12/2026 a 31/12/2029 (1.114 dias), nenhuma leve e nenhuma ousada repete a de nenhum dos 3 dias anteriores, contando os 3 dias de antes da estreia', () => {
    const all = range(C.addDays(FROM, -3), TO), easy = ids(all, 'easy'), hard = ids(all, 'hard'), bad = [];
    for (let i = 3; i < all.length; i++) {
      for (let j = 1; j <= 3; j++) {
        if (easy[i] === easy[i - j]) bad.push(all[i] + ' leve ' + easy[i] + ' = ' + j + ' dia(s) antes');
        if (hard[i] === hard[i - j]) bad.push(all[i] + ' ousada ' + hard[i] + ' = ' + j + ' dia(s) antes');
      }
    }
    expect(bad).toEqual([]);
    expect(all.length - 3).toBe(1114);
  });

  it('o trio segue com uma missão de cada família, a do dia continua a de sempre e nenhuma missão sai antes da estreia dela', () => {
    const bad = [];
    DAYS.forEach((k) => {
      const t = C.missionsOf(k);
      if (t.main !== C.missionFor(k)) bad.push(k + ' do dia');
      if ([t.main.f, t.easy.f, t.hard.f].sort().join() !== 'cnt,spr,vol') bad.push(k + ' famílias');
      if ((t.easy.since && t.easy.since > k) || (t.hard.since && t.hard.since > k)) bad.push(k + ' antes da estreia');
      if (C.MISSIONS_EASY.indexOf(t.easy) < 0 || C.MISSIONS_HARD.indexOf(t.hard) < 0) bad.push(k + ' fora da lista');
    });
    expect(bad).toEqual([]);
  });

  it('sempre sobra folga: com a família e os 3 dias de fora, o sorteio nunca ficou com menos de 3 opções (o plano B não chega a ser usado)', () => {
    let minE = 99, minH = 99;
    DAYS.forEach((k) => {
      const t = C.missionsOf(k), rec = [1, 2, 3].map((j) => C.missionsOf(C.addDays(k, -j)));
      const fe = poolAt(C.MISSIONS_EASY, k).filter((m) => m.f !== t.main.f && !rec.some((r) => r.easy.id === m.id));
      const fh = poolAt(C.MISSIONS_HARD, k).filter((m) => m.f !== t.main.f && m.f !== t.easy.f && !rec.some((r) => r.hard.id === m.id));
      minE = Math.min(minE, fe.length); minH = Math.min(minH, fh.length);
    });
    expect(minE).toBeGreaterThanOrEqual(3); // hoje: 6 (a ousada tem uma família só para escolher, e ali sobram 4)
    expect(minH).toBeGreaterThanOrEqual(3);
  });

  it('todas as leves e todas as ousadas continuam saindo, bem espalhadas (nenhuma some e nenhuma passa de um terço dos dias)', () => {
    const cnt = {};
    DAYS.forEach((k) => { const t = C.missionsOf(k); cnt['e' + t.easy.id] = (cnt['e' + t.easy.id] || 0) + 1; cnt['h' + t.hard.id] = (cnt['h' + t.hard.id] || 0) + 1; });
    C.MISSIONS_EASY.forEach((m) => { expect(cnt['e' + m.id], m.id).toBeGreaterThan(15); expect(cnt['e' + m.id], m.id).toBeLessThan(DAYS.length / 3 + 40); });
    C.MISSIONS_HARD.forEach((m) => { expect(cnt['h' + m.id], m.id).toBeGreaterThan(15); expect(cnt['h' + m.id], m.id).toBeLessThan(DAYS.length / 3 + 40); });
  });

  it('o sorteio continua misturado, sem virar um rodízio: depois de cada missão saem várias outras diferentes', () => {
    const next = {};
    for (let i = 1; i < DAYS.length; i++) {
      const a = C.missionsOf(DAYS[i - 1]), b = C.missionsOf(DAYS[i]);
      (next['e' + a.easy.id] = next['e' + a.easy.id] || {})[b.easy.id] = 1;
      (next['h' + a.hard.id] = next['h' + a.hard.id] || {})[b.hard.id] = 1;
    }
    expect(Object.keys(next).length).toBe(C.MISSIONS_EASY.length + C.MISSIONS_HARD.length);
    Object.keys(next).forEach((x) => { expect(Object.keys(next[x]).length, x).toBeGreaterThanOrEqual(6); }); // hoje, no mínimo 11
  });
});

describe('a corrente: a conta dia a dia que a trava faz', () => {
  it('a ordem das chamadas não muda nada: pedir primeiro um dia lá na frente, ou os dias de trás para a frente, dá as mesmas escolhas (módulos novos, cada um com a conta zerada)', async () => {
    const A = await import('../public/js/core.js?ordem=frente'), B = await import('../public/js/core.js?ordem=embaralhada');
    expect(A.MISSIONS_EASY).not.toBe(C.MISSIONS_EASY); // são instâncias separadas: nenhuma conta guardada é compartilhada
    const far = A.missionsOf(TO); // a corrente inteira, de 14/12/2026 até lá, numa chamada só
    const scrambled = {}; DAYS.forEach((k, i) => { const d = DAYS[(i * 389) % DAYS.length], t = B.missionsOf(d); scrambled[d] = t.easy.id + '/' + t.hard.id; }); // 389 não divide 1.114: passa por todos os dias, fora de ordem
    expect(Object.keys(scrambled).length).toBe(DAYS.length);
    const bad = [];
    DAYS.forEach((k) => { const t = C.missionsOf(k), a = A.missionsOf(k); if (t.easy.id !== a.easy.id || t.hard.id !== a.hard.id || t.easy.id + '/' + t.hard.id !== scrambled[k]) bad.push(k); });
    expect(bad).toEqual([]);
    expect([far.easy.id, far.hard.id]).toEqual([C.missionsOf(TO).easy.id, C.missionsOf(TO).hard.id]);
  });

  it('o mesmo dia pedido de novo dá a mesma leve e a mesma ousada (a conta guardada), e a missão do dia não entra na conta', () => {
    DAYS.slice(0, 120).forEach((k) => {
      const a = C.missionsOf(k), b = C.missionsOf(k);
      expect([a.main, a.easy, a.hard]).toEqual([b.main, b.easy, b.hard]);
      expect(a.main).toBe(C.missionFor(k));
    });
  });

  it('trocar o conteúdo da lista recomeça a conta (a guardada era da lista de antes), e devolver a lista traz as mesmas escolhas', () => {
    const days = range('2027-06-10', '2027-06-20'), before = ids(days, 'easy');
    const inside = withList(C.MISSIONS_EASY, [fake('a', 'cnt'), fake('b', 'cnt'), fake('c', 'spr'), fake('d', 'spr'), fake('e', 'vol'), fake('f', 'vol')], () => ids(days, 'easy'));
    expect(inside.length).toBe(11);
    inside.forEach((id) => { expect(id).toMatch(/^[a-f]$/); }); // com a lista trocada, só saem as de mentira (a conta guardada de antes não vazou)
    expect(ids(days, 'easy')).toEqual(before); // e, de volta, a conta recomeça e dá o que dava
  });

  it('com poucas opções a trava cede, mas nunca repete a de ontem: duas leves da mesma família se alternam', () => {
    const seq = withList(C.MISSIONS_EASY, [fake('u', 'cnt'), fake('v', 'cnt')], () => ids(range('2027-03-01', '2027-04-30'), 'easy'));
    expect(seq.length).toBe(61);
    seq.forEach((id, i) => { if (i) expect(id, 'dia ' + i).not.toBe(seq[i - 1]); });
    expect(seq.filter((id) => id === 'u').length).toBeGreaterThan(25);
    expect(seq.filter((id) => id === 'v').length).toBeGreaterThan(25);
  });

  it('com uma só leve na lista o app não trava nem quebra: sai a mesma todo dia (a trava não tem de onde tirar)', () => {
    const seq = withList(C.MISSIONS_EASY, [fake('solo', 'cnt')], () => ids(range('2027-03-01', '2027-03-20'), 'easy'));
    expect(seq).toEqual(Array(20).fill('solo'));
  });

  it('a família continua mandando: com poucas leves, a trava cede antes de a leve ser da família da missão do dia, e mesmo assim nenhuma repete a de ontem', () => {
    // quatro leves (duas de "vol", uma de "cnt" e uma de "spr"): nos dias em que a do dia é de "vol" sobram só duas, e a trava de 3 dias não cabe
    const seq = withList(C.MISSIONS_EASY, [fake('v1', 'vol'), fake('v2', 'vol'), fake('c1', 'cnt'), fake('s1', 'spr')], () => range('2027-03-01', '2027-05-30').map((k) => { const t = C.missionsOf(k); return { k: k, main: t.main.f, id: t.easy.id, f: t.easy.f }; }));
    expect(seq.length).toBe(91);
    seq.forEach((x, i) => { expect(x.f, x.k + ' família').not.toBe(x.main); if (i) expect(x.id, x.k + ' ontem').not.toBe(seq[i - 1].id); });
    expect(seq.some((x, i) => i >= 3 && (x.id === seq[i - 2].id || x.id === seq[i - 3].id)), 'a trava de 3 dias cedeu de verdade em algum dia').toBe(true);
  });

  it('uma entrada nova no fim da lista só mexe a partir da estreia dela, e só depois dela pode sair', () => {
    const DEBUT = '2027-06-07', before = range('2027-04-01', C.addDays(DEBUT, -1)), after = range(DEBUT, '2027-10-04');
    const e0 = ids(before, 'easy'), h0 = ids(before, 'hard'), a0 = ids(after, 'easy');
    C.MISSIONS_EASY.push(fake('enova', 'cnt', DEBUT));
    try {
      expect(ids(before, 'easy')).toEqual(e0); // até a véspera, tudo como estava: a missão nova ainda não existe
      expect(ids(before, 'hard')).toEqual(h0);
      const a1 = ids(after, 'easy');
      expect(a1.indexOf('enova')).toBeGreaterThanOrEqual(0); // depois, ela entra no sorteio
      expect(a1.filter((id) => id === 'enova').length).toBeGreaterThan(5);
      expect(a1).not.toEqual(a0);
      a1.forEach((id, i) => { if (i) expect(id, 'dia ' + i).not.toBe(a1[i - 1]); }); // e a trava vale também com ela
    } finally { C.MISSIONS_EASY.pop(); }
    expect(ids(after, 'easy')).toEqual(a0); // tirada a de mentira, a conta volta a ser a de antes
  });

  it('para além de uns 10 anos da estreia a conta não é feita: volta a regra antiga, e o primeiro dia longe sai logo (relógio de celular maluco não trava o app)', async () => {
    const F = await import('../public/js/core.js?longe=1');
    const t0 = Date.now();
    F.missionsOf('2036-12-01'); // um dia perto do fim do alcance: a conta de uns 3.640 dias de uma vez
    F.missionsOf('9999-12-31');
    expect(Date.now() - t0).toBeLessThan(3000); // hoje, uns 20 ms
    const bad = ['2040-01-01', '2050-06-15', '2099-01-01', '9999-12-31'].filter((k) => { const t = F.missionsOf(k), o = old(k); return t.easy.id !== o.easy.id || t.hard.id !== o.hard.id; });
    expect(bad).toEqual([]); // além do alcance, a regra antiga
    const seq = range('2036-11-20', '2036-12-01').map((k) => F.missionsOf(k).easy.id); // e perto do fim do alcance ainda vale a trava
    seq.forEach((id, i) => { for (let j = 1; j <= 3; j++) if (i >= j) expect(id, 'dia ' + i + ' / ' + j).not.toBe(seq[i - j]); });
  });
});

describe('a foto das escolhas da 1.14.1: a leve e a ousada de cada dia de 14/12/2026 a 31/12/2029', () => {
  // tests/fixtures/picks-1.14.1.json foi gerado com o core.js da 1.14.1 e conferido dia a dia com uma segunda implementação da regra, escrita à parte: as listas de então (id de cada missão) e, de cada dia, a posição (base 36)
  // da leve (e) e da ousada (h) na lista de então. Quem acrescentar entradas no fim das listas (com `since` no futuro, como sempre) não muda nenhum dia antes da estreia da primeira delas: a foto só vale até a véspera dessa data.
  const fx = JSON.parse(readFileSync(new URL('./fixtures/picks-1.14.1.json', import.meta.url), 'utf8')), at = (s, i) => parseInt(s.charAt(i), 36);
  it('as listas da foto são o começo das listas de hoje (entrada nova só entra no fim)', () => {
    expect(C.MISSIONS_EASY.slice(0, fx.easy.length).map((m) => m.id)).toEqual(fx.easy);
    expect(C.MISSIONS_HARD.slice(0, fx.hard.length).map((m) => m.id)).toEqual(fx.hard);
    expect([fx.easy.length, fx.hard.length, fx.days.e.length, fx.days.h.length]).toEqual([19, 20, 1114, 1114]);
    expect([fx.days.from, fx.days.to]).toEqual([FROM, TO]);
  });
  it('cada dia da foto sai como nela, até a véspera da primeira estreia que a foto não conhece (hoje, os 1.114 dias)', () => {
    const news = C.MISSIONS_EASY.slice(fx.easy.length).concat(C.MISSIONS_HARD.slice(fx.hard.length)).map((m) => m.since || fx.days.from).sort();
    const upto = news.length && C.addDays(news[0], -1) < fx.days.to ? C.addDays(news[0], -1) : fx.days.to;
    const bad = [];
    let i = 0, cmp = 0;
    for (let k = fx.days.from; k <= upto; k = C.addDays(k, 1), i++) {
      cmp++;
      const t = C.missionsOf(k);
      if (t.easy.id !== fx.easy[at(fx.days.e, i)] || t.hard.id !== fx.hard[at(fx.days.h, i)]) bad.push(k);
    }
    expect(bad).toEqual([]);
    expect(cmp).toBeGreaterThanOrEqual(7); // a foto não pode ficar vazia: uma entrada nova sem `since` (ou com estreia na primeira semana) tira o chão dela
    if (!news.length) expect(cmp).toBe(1114);
  });
});
