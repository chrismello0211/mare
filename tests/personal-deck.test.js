// Maré — testes do baralho com memória dos desafios PESSOAIS da semana e do mês (1.15.0): de segunda-feira 28/12/2026 em diante o desafio da semana não repete nenhum dos 8 anteriores, e o do mês,
// de fevereiro de 2027 em diante, nenhum dos 4 anteriores; antes disso o sorteio é o de sempre (o baralho de épocas, carta por carta: as fotos picks-1.10.0 a picks-1.13.0 continuam valendo em tests/challenges.test.js).
// É o mesmo motor do desafio da turma (1.14.2, tests/crew-deck.test.js), com outras listas, outra memória e sem carta queimada (ninguém viu a semana de 28/12 nem o mês de fevereiro ainda).
// Cobre a regra, a corrente (cada semana faz a conta sobre as de antes), as voltas (cada carta uma vez por volta), as cartas que estreiam no meio de uma volta, o plano B das listas pequenas, a ordem das
// perguntas, o que acontece muito antes e muito depois, e a foto das escolhas da 1.15.0 (tests/fixtures/picks-1.15.0.json). Rodar: npm test
// As datas são fixas (2026 a 2040) e valem em qualquer fuso. A tela (a linha Hoje) é conferida em tests/e2e-challenges.spec.js.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as C from '../public/js/core.js';

const FROM = '2026-12-28', MFROM = '2027-02', WKEEP = 8, MKEEP = 4, WSPAN = 520, MSPAN = 120;
const S0 = () => C.defaults(1);
const wk = (mon) => C.weekGoal(S0(), mon).c.id; // o desafio da semana que começa em mon
const mo = (ym) => C.monthGoal(S0(), ym + '-10').c.id; // o desafio do mês ym
const weeks = (from, n) => Array.from({ length: n }, (_, i) => C.addDays(from, i * 7));
const dn = (k) => Math.floor(Date.parse(k + 'T00:00:00Z') / 864e5);
const ymAt = (ym0, i) => { const n = +ym0.slice(0, 4) * 12 + (+ym0.slice(5, 7) - 1) + i; return Math.floor(n / 12) + '-' + String((n % 12) + 1).padStart(2, '0'); };
const months = (from, n) => Array.from({ length: n }, (_, i) => ymAt(from, i));
const ids = (l) => l.map((c) => c.id);
const sorted = (l) => l.slice().sort();
const valid = (list, k) => list.filter((c) => !c.since || c.since <= k).map((c) => c.id); // as cartas que já valem na semana k (ou no mês k)
// os números de tempo (a semana e o mês), refeitos aqui sem nada do core.js: a segunda-feira de 5/1/1970 é a semana 0
const wNo = (mon) => Math.floor((dn(mon) - 4) / 7);
const mNo = (ym) => +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1);
const mix32 = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
const rnd = (s) => mix32(C.hash(s));
const at36 = (s, i) => parseInt(s.charAt(i), 36);
// A regra, escrita de novo aqui só com C.hash e as listas (nada do que o core.js usa por dentro): a volta é um saquinho de ids; a primeira abre com a lista de então; a cada tempo, as cartas que estreiam entram
// no saquinho (ou, se ele acabou, abre outro com a lista toda); sai a de menor número no sorteio entre as que não são as `keep` últimas (hist = as `keep` do baralho de antes, da mais recente para a mais antiga).
function ref(list, tag, tNo, from, hist, keep, n) {
  const out = [];
  let bag = null, recent = hist.slice(0, keep);
  for (let t = from; t < from + n; t++) {
    const open = list.filter((c) => !c.since || tNo(c.since) <= t).map((c) => c.id);
    if (bag === null) bag = open.slice();
    else if (!bag.length) bag = open.slice();
    else list.forEach((c) => { if (c.since && tNo(c.since) === t) bag.push(c.id); });
    const fresh = bag.filter((id) => recent.indexOf(id) < 0), from2 = fresh.length ? fresh : bag;
    const id = from2.slice().sort((a, b) => rnd(tag + ':' + t + ':' + a) - rnd(tag + ':' + t + ':' + b) || (a < b ? -1 : 1))[0];
    bag.splice(bag.indexOf(id), 1);
    recent = [id].concat(recent).slice(0, keep);
    out.push(id);
  }
  return out;
}
// a foto das escolhas da 1.15.0: o que o baralho de antes mostrou nas 8 semanas e nos 4 meses antes da estreia (before) e a corrente de cada semana e mês depois dela
const fx = JSON.parse(readFileSync(new URL('./fixtures/picks-1.15.0.json', import.meta.url), 'utf8'));
const BEFORE_W = Array.from(fx.before.weeks).map((ch) => fx.weekly[parseInt(ch, 36)]); // de 2/11 a 21/12/2026, da mais antiga à mais nova
const BEFORE_M = Array.from(fx.before.months).map((ch) => fx.monthly[parseInt(ch, 36)]); // de outubro de 2026 a janeiro de 2027
const HIST_W = BEFORE_W.slice().reverse(), HIST_M = BEFORE_M.slice().reverse(); // da mais recente para a mais antiga
// as listas trocadas dos testes: troca o conteúdo de uma das listas por `entries` enquanto `run` roda (as listas exportadas são as mesmas que o sorteio usa; a corrente recomeça do zero quando o conteúdo muda)
const withList = (list, entries, run) => {
  const saved = list.splice(0);
  try { entries.forEach((m) => { list.push(m); }); return run(); } finally { list.splice(0); saved.forEach((m) => { list.push(m); }); }
};
const fake = (id, since) => Object.assign({ id: id, e: '•', t: id, d: id, need: 1, day: () => false }, since ? { since: since } : {});
const SEQ = weeks(FROM, WSPAN).map(wk); // as 520 semanas da corrente a partir de 28/12/2026
const MSEQ = months(MFROM, MSPAN).map(mo); // os 120 meses a partir de fevereiro de 2027

describe('1.15.0: o baralho com memória do desafio da semana', () => {
  it('a estreia é a segunda-feira 28/12/2026, olhando 8 semanas para trás; a do mês é fevereiro de 2027, olhando 4 meses; nenhuma semana nem mês em andamento muda', () => {
    expect([C.WEEK_DECK_FROM, C.WEEK_DECK_KEEP, C.MONTH_DECK_FROM, C.MONTH_DECK_KEEP]).toEqual([FROM, WKEEP, MFROM, MKEEP]);
    expect(C.keyToDate(C.WEEK_DECK_FROM).getDay()).toBe(1); // segunda-feira
    expect(C.weekStart(FROM)).toBe(C.WEEK_DECK_FROM);
    expect(C.MONTH_DECK_FROM > C.CREW_MONTH_DECK_FROM).toBe(true); // depois do começo do baralho do mês da turma (janeiro de 2027)
    expect(C.WEEK_DECK_FROM > C.CREW_DECK_FROM).toBe(true); // e depois do da semana da turma (14/12/2026)
  });
  it('as listas têm sempre mais cartas do que a memória pede (senão a volta ficaria sem o que sortear): 22 na estreia das semanas (25 depois) e 20 na dos meses (23 depois)', () => {
    expect(valid(C.WEEKLY, FROM).length).toBe(22);
    expect(valid(C.WEEKLY, '2027-01-04').length).toBe(25);
    expect(C.WEEKLY.length).toBe(25);
    expect(valid(C.MONTHLY, MFROM).length).toBe(20);
    expect(valid(C.MONTHLY, '2027-03').length).toBe(23);
    expect(C.MONTHLY.length).toBe(23);
    expect(valid(C.WEEKLY, FROM).length).toBeGreaterThan(WKEEP + 1);
    expect(valid(C.MONTHLY, MFROM).length).toBeGreaterThan(MKEEP + 1);
  });
  it('as semanas de antes da estreia são as de sempre (a foto: 2/11 a 21/12) e a de 28/12, que repetiria o "Oito goles" de 14/12 (A, B, A, o que o baralho de antes deixava passar), troca', () => {
    const fx13 = JSON.parse(readFileSync(new URL('./fixtures/picks-1.13.0.json', import.meta.url), 'utf8'));
    const old13 = (mon) => fx13.weekly[at36(fx13.weeks.w, wNo(mon) - wNo(fx13.weeks.from))]; // o que a 1.13.0 mostrou de 23/11 a 28/12
    expect(['2026-12-14', '2026-12-21', FROM].map(old13)).toEqual(['w8', 'wsun', 'w8']); // o sorteio de antes: w8, wsun e w8 de novo
    weeks('2026-11-02', 8).forEach((mon, i) => expect(wk(mon), mon).toBe(BEFORE_W[i]));
    ['2026-11-23', '2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21'].forEach((mon) => expect(wk(mon), mon).toBe(old13(mon)));
    expect(BEFORE_W.slice(-2)).toEqual(['w8', 'wsun']);
    expect(SEQ[0]).not.toBe('w8');
    BEFORE_W.forEach((id) => expect(SEQ[0], 'a semana de 28/12 repete uma das 8 anteriores: ' + id).not.toBe(id));
    expect(SEQ[0]).toBe('wlate'); // a escolha (a foto fixa o resto)
    expect(SEQ.indexOf('w8')).toBeGreaterThanOrEqual(8); // o "Oito goles" só volta depois de 8 semanas, na semana de 22/2/2027 em diante
    expect(C.addDays(FROM, 8 * 7)).toBe('2027-02-22');
  });
  it('de 28/12/2026 em diante (520 semanas, uns 10 anos): cada semana sai da lista que já valia nela, nenhuma repete as 8 anteriores (também na virada da estreia) e a conta é a da segunda implementação', () => {
    const want = ref(C.WEEKLY, 'w', wNo, wNo(FROM), HIST_W, WKEEP, WSPAN), all = BEFORE_W.concat(SEQ);
    expect(want.length).toBe(WSPAN);
    for (let i = 0; i < WSPAN; i++) {
      const mon = C.addDays(FROM, i * 7), got = SEQ[i];
      expect(valid(C.WEEKLY, mon).indexOf(got), 'semana ' + mon + ' (' + got + ') não valia ainda').toBeGreaterThanOrEqual(0);
      for (let g = 1; g <= WKEEP; g++) expect(got, 'semana ' + mon + ' repete a de ' + g + ' antes').not.toBe(all[8 + i - g]);
      expect(got, 'semana ' + mon).toBe(want[i]);
    }
  });
  it('as voltas: a primeira (28/12/2026 a 14/6/2027, 25 semanas) traz as 22 cartas de então e as 3 de 4/1/2027, que entram na volta em andamento, uma vez cada; as seguintes, as 25 de 25 em 25 semanas; em quaisquer 49 semanas saem as 25', () => {
    const all = sorted(ids(C.WEEKLY));
    expect(C.addDays(FROM, 24 * 7)).toBe('2027-06-14');
    for (let v = 0; v < 20; v++) expect(sorted(SEQ.slice(25 * v, 25 * (v + 1))), 'volta ' + v).toEqual(all);
    for (let i = 0; i + 49 <= SEQ.length; i++) expect(new Set(SEQ.slice(i, i + 49)).size, 'a partir da semana ' + i).toBe(25);
    C.WEEKLY.forEach((c) => { expect(SEQ.slice(0, 500).filter((x) => x === c.id).length, c.id).toBe(20); }); // cada carta saiu 20 vezes nas 20 voltas inteiras
  });
  it('as cartas novas da 1.14.0 (4/1/2027) estreiam na volta em andamento: nenhuma antes da data e todas dentro da primeira volta; a semana de 28/12 só conhece as 22 de antes', () => {
    ['wblocks4', 'w23', 'wmid'].forEach((id) => { const i = SEQ.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(1); expect(i, id).toBeLessThan(25); }); // 4/1/2027 é a semana 1
    expect(valid(C.WEEKLY, FROM).indexOf(SEQ[0])).toBeGreaterThanOrEqual(0);
    expect(SEQ[0]).not.toMatch(/^(wblocks4|w23|wmid)$/);
  });
  it('o desafio não muda com o dia da semana, o relógio nem o que a pessoa já fez: só a semana manda (a mesma carta em qualquer dia, com o progresso de quem for)', () => {
    const busy = C.defaults(1);
    weeks(FROM, 30).forEach((mon, i) => {
      for (let d = 0; d < 7; d++) expect(C.weekGoal(S0(), C.addDays(mon, d)).c.id, mon + ' ' + d).toBe(SEQ[i]);
      busy.days[mon] = { goal: 2000, entries: [{ id: 'a', t: 1, ml: 2000, d: 'water' }] };
      busy.challenges[mon] = 123;
      expect(C.weekGoal(busy, C.addDays(mon, 3)).c.id, mon).toBe(SEQ[i]);
    });
  });
  it('a ordem das perguntas não muda a resposta: o app pergunta a semana de agora, a tela de medalhas às vezes uma muito adiante; uma conta nova, perguntada de trás para a frente ou embaralhada, dá a mesma sequência', async () => {
    vi.resetModules();
    const D = await import('../public/js/core.js'); // outra cópia do motor, com a corrente vazia
    weeks(FROM, 200).map((m, i) => [m, i]).reverse().forEach((x) => { expect(D.weekGoal(D.defaults(1), x[0]).c.id, x[0]).toBe(SEQ[x[1]]); }); // a última primeiro: a corrente se calcula inteira de uma vez
    vi.resetModules();
    const E = await import('../public/js/core.js');
    weeks(FROM, 200).map((m, i) => [m, i]).sort((a, b) => ((a[1] * 7919) % 211) - ((b[1] * 7919) % 211)).forEach((x) => { expect(E.weekGoal(E.defaults(1), x[0]).c.id, x[0]).toBe(SEQ[x[1]]); });
    vi.resetModules();
    const F = await import('../public/js/core.js');
    months(MFROM, 60).map((m, i) => [m, i]).reverse().forEach((x) => { expect(F.monthGoal(F.defaults(1), x[0] + '-10').c.id, x[0]).toBe(MSEQ[x[1]]); });
  });
  it('para além de 520 semanas da estreia (um relógio de celular maluco) volta o baralho de antes: sempre uma carta da lista, sem travar, e a última semana da corrente ainda é a da corrente', () => {
    const t0 = Date.now();
    ['2037-01-04', '2100-01-04', '2999-01-06', '1999-01-04', '1970-01-05'].forEach((m) => { expect(ids(C.WEEKLY).indexOf(wk(m)), m).toBeGreaterThanOrEqual(0); });
    expect(wk(C.addDays(FROM, 519 * 7))).toBe(SEQ[519]);
    expect(Date.now() - t0).toBeLessThan(2000);
    // as semanas de antes da estreia, muito antes, também: o baralho de antes, sem repetir a da semana anterior
    weeks('2020-01-06', 120).forEach((m, i, l) => { if (i) expect(wk(m), m).not.toBe(wk(l[i - 1])); });
  });
});

describe('1.15.0: o baralho com memória do desafio do mês', () => {
  it('os meses de antes da estreia são os de sempre (a foto: outubro de 2026 a janeiro de 2027); de fevereiro de 2027 em diante nenhum mês repete os 4 anteriores (120 meses) e a conta é a da segunda implementação', () => {
    months('2026-10', 4).forEach((ym, i) => expect(mo(ym), ym).toBe(BEFORE_M[i]));
    const want = ref(C.MONTHLY, 'm', mNo, mNo(MFROM), HIST_M, MKEEP, MSPAN), all = BEFORE_M.concat(MSEQ);
    expect(want.length).toBe(MSPAN);
    for (let i = 0; i < MSPAN; i++) {
      const ym = ymAt(MFROM, i), got = MSEQ[i];
      expect(valid(C.MONTHLY, ym).indexOf(got), 'mês ' + ym + ' (' + got + ') não valia ainda').toBeGreaterThanOrEqual(0);
      for (let g = 1; g <= MKEEP; g++) expect(got, 'mês ' + ym + ' repete o de ' + g + ' antes').not.toBe(all[4 + i - g]);
      expect(got, 'mês ' + ym).toBe(want[i]);
    }
  });
  it('as voltas: a primeira (fevereiro de 2027 a dezembro de 2028, 23 meses) traz os 20 desafios de então e os 3 de março, que entram na volta em andamento, uma vez cada; as seguintes, os 23 de 23 em 23 meses; em quaisquer 45 meses saem os 23', () => {
    const all = sorted(ids(C.MONTHLY));
    expect(ymAt(MFROM, 22)).toBe('2028-12');
    for (let v = 0; v < 5; v++) expect(sorted(MSEQ.slice(23 * v, 23 * (v + 1))), 'volta ' + v).toEqual(all);
    for (let i = 0; i + 45 <= MSEQ.length; i++) expect(new Set(MSEQ.slice(i, i + 45)).size, 'a partir do mês ' + i).toBe(23);
    C.MONTHLY.forEach((c) => { expect(MSEQ.slice(0, 115).filter((x) => x === c.id).length, c.id).toBe(5); }); // cada um saiu 5 vezes nas 5 voltas inteiras
    ['mhalf13', 'msnack', 'mmid'].forEach((id) => { const i = MSEQ.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(1); expect(i, id).toBeLessThan(23); }); // março de 2027 é o mês 1
  });
  it('o desafio do mês é o mesmo o mês todo e não muda com o que a pessoa já fez; fevereiro de 2027 (28 dias) e os anos bissextos também', () => {
    const busy = C.defaults(1);
    months(MFROM, 40).forEach((ym, i) => {
      const D = new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
      for (let d = 1; d <= D; d++) expect(C.monthGoal(S0(), ym + '-' + String(d).padStart(2, '0')).c.id, ym + ' dia ' + d).toBe(MSEQ[i]);
      busy.days[ym + '-05'] = { goal: 2000, entries: [{ id: 'a', t: 1, ml: 2000, d: 'water' }] };
      busy.challenges[ym] = 123;
      expect(C.monthGoal(busy, ym + '-20').c.id, ym).toBe(MSEQ[i]);
    });
  });
  it('para além de 120 meses da estreia volta o baralho de antes: sempre uma carta da lista, sem travar, e o último mês da corrente ainda é o da corrente', () => {
    ['2037-02', '2100-01', '2999-12', '1999-01', '1970-01'].forEach((ym) => { expect(ids(C.MONTHLY).indexOf(mo(ym)), ym).toBeGreaterThanOrEqual(0); });
    expect(mo(ymAt(MFROM, 119))).toBe(MSEQ[119]);
    months('2020-01', 60).forEach((ym, i, l) => { if (i) expect(mo(ym), ym).not.toBe(mo(l[i - 1])); });
  });
});

describe('1.15.0: a corrente, a lista trocada e o plano B', () => {
  it('uma carta nova com data de estreia só mexe a partir dela: antes, tudo igual; depois, ela entra na volta em andamento (sai nas 26 semanas seguintes, sem esperar a volta que vem), volta de volta em volta e a memória de 8 semanas segue valendo', () => {
    ['2027-04-05', '2027-03-01', '2027-02-22', '2027-09-06'].forEach((since) => {
      withList(C.WEEKLY, C.WEEKLY.slice().concat([fake('wx', since)]), () => {
        const got = weeks(FROM, 120).map(wk), cut = wNo(since) - wNo(FROM), at = [];
        got.forEach((x, i) => { if (x === 'wx') at.push(i); });
        expect(got.slice(0, cut), since).toEqual(SEQ.slice(0, cut)); // o passado não muda
        expect(at.length, since).toBeGreaterThanOrEqual(3);
        expect(at[0], 'wx não sai antes da estreia (' + since + ')').toBeGreaterThanOrEqual(cut);
        expect(at[0], 'wx sai na volta em andamento (' + since + '): a volta tem no máximo 26 cartas').toBeLessThan(cut + 26);
        for (let k = 1; k < at.length; k++) { expect(at[k] - at[k - 1], since + ' wx ' + k).toBeGreaterThanOrEqual(9); expect(at[k] - at[k - 1], since + ' wx ' + k).toBeLessThanOrEqual(51); } // 8 semanas de memória no mínimo; 2n - 1 no máximo
        const all = BEFORE_W.concat(got);
        for (let i = 0; i < got.length; i++) for (let g = 1; g <= WKEEP; g++) expect(got[i], since + ' semana ' + i + ' x ' + g).not.toBe(all[8 + i - g]);
        expect(got, since).toEqual(ref(C.WEEKLY, 'w', wNo, wNo(FROM), HIST_W, WKEEP, 120));
      });
    });
    expect(weeks(FROM, 120).map(wk)).toEqual(SEQ.slice(0, 120)); // e, de volta à lista de sempre, a sequência de sempre
  });
  it('a corrente recomeça quando o conteúdo da lista muda (trocar uma carta, tirar uma, mudar a data de estreia) e volta ao normal quando a lista volta', () => {
    const real = weeks(FROM, 60).map(wk), realM = months(MFROM, 30).map(mo);
    const changed = C.WEEKLY.slice(0, 24); // sem a última
    const lastId = C.WEEKLY[24].id;
    withList(C.WEEKLY, changed, () => { const got = weeks(FROM, 60).map(wk); expect(got.indexOf(lastId)).toBe(-1); expect(got).not.toEqual(real); });
    const moved = C.MONTHLY.map((c) => (c.id === C.MONTHLY[22].id ? Object.assign({}, c, { since: '2028-06' }) : c));
    withList(C.MONTHLY, moved, () => { const got = months(MFROM, 30).map(mo); expect(got.slice(0, 16).indexOf(C.MONTHLY[22].id)).toBe(-1); });
    expect(weeks(FROM, 60).map(wk)).toEqual(real);
    expect(months(MFROM, 30).map(mo)).toEqual(realM);
  });
  it('as listas curtas (12 listas de ids diferentes de cada tamanho, para o sorteio não poupar nenhum caso): com mais cartas do que a memória pede a memória vale na corrente toda e cada volta traz todas; com menos, o plano B só garante que nenhuma sai duas vezes seguidas e que cada volta traz todas', () => {
    const run = (list, n, px, fn, from, count, back) => withList(list, Array.from({ length: n }, (_, i) => fake(px + i)), () => ({ pre: back.map(fn), got: from.slice(0, count).map(fn) }));
    const bad = [];
    'fghjkmpqrstu'.split('').forEach((px) => {
      // semanas: memória de 8; 9 cartas é uma a mais do que ela pede; 8, 5, 3 e 2 pedem o plano B
      [9, 8, 5, 3, 2].forEach((n) => {
        const r = run(C.WEEKLY, n, px, wk, weeks(FROM, 160), 160, weeks(C.addDays(FROM, -56), 8)), all = Array.from({ length: n }, (_, i) => px + i), seq = r.pre.concat(r.got), tag = 'semanas, n = ' + n + ' (' + px + ')';
        const voltas = Math.floor(160 / n);
        for (let v = 0; v < voltas; v++) if (sorted(r.got.slice(n * v, n * (v + 1))).join() !== all.join()) bad.push(tag + ' volta ' + v + ' não traz todas as cartas');
        // nenhuma duas vezes seguidas na corrente, também na virada da estreia (as semanas de antes da estreia ficam de fora: o baralho de antes, numa lista de 2 cartas, deixava repetir na virada de volta)
        for (let i = 9; i < seq.length; i++) if (seq[i] === seq[i - 1]) bad.push(tag + ' posição ' + i + ' repete a da semana anterior');
        if (n === 9) for (let i = 8; i < seq.length; i++) for (let g = 1; g <= 8; g++) if (seq[i] === seq[i - g]) bad.push(tag + ' posição ' + i + ' repete a de ' + g + ' antes');
      });
      // meses: memória de 4; 5 cartas é uma a mais do que ela pede; 4, 3 e 2 pedem o plano B
      [5, 4, 3, 2].forEach((n) => {
        const r = run(C.MONTHLY, n, px, mo, months(MFROM, 100), 100, months(ymAt(MFROM, -4), 4)), all = Array.from({ length: n }, (_, i) => px + i), seq = r.pre.concat(r.got), tag = 'meses, n = ' + n + ' (' + px + ')';
        const voltas = Math.floor(100 / n);
        for (let v = 0; v < voltas; v++) if (sorted(r.got.slice(n * v, n * (v + 1))).join() !== all.join()) bad.push(tag + ' volta ' + v + ' não traz todas as cartas');
        for (let i = 5; i < seq.length; i++) if (seq[i] === seq[i - 1]) bad.push(tag + ' posição ' + i + ' repete a do mês anterior');
        if (n === 5) for (let i = 4; i < seq.length; i++) for (let g = 1; g <= 4; g++) if (seq[i] === seq[i - g]) bad.push(tag + ' posição ' + i + ' repete a de ' + g + ' antes');
      });
    });
    expect(bad).toEqual([]);
  });
  it('listas sorteadas de formatos bem diferentes (semanas: 10 a 14 cartas e até 5 cartas novas em datas sorteadas; meses: 6 a 9 cartas e até 3 novas): a corrente é a da segunda implementação, só saem cartas que já valem e nenhuma repete a memória', () => {
    let seed = 20261228;
    const rr = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n; };
    const bad = [];
    for (let p = 0; p < 40; p++) {
      const wEntries = Array.from({ length: 10 + rr(5) }, (_, i) => fake('p' + p + 'b' + i)).concat(Array.from({ length: rr(6) }, (_, i) => fake('p' + p + 'n' + i, C.addDays(FROM, 7 * (1 + rr(70))))));
      withList(C.WEEKLY, wEntries, () => {
        const pre = weeks(C.addDays(FROM, -56), 8).map(wk), got = weeks(FROM, 160).map(wk), seq = pre.concat(got);
        const want = ref(C.WEEKLY, 'w', wNo, wNo(FROM), pre.slice().reverse(), WKEEP, 160);
        if (got.join() !== want.join()) bad.push('semanas, lista ' + p + ': a corrente não é a da segunda implementação');
        for (let i = 8; i < seq.length; i++) {
          if (valid(wEntries, C.addDays(FROM, (i - 8) * 7)).indexOf(seq[i]) < 0) bad.push('semanas, lista ' + p + ' posição ' + i + ': ' + seq[i] + ' ainda não valia');
          for (let g = 1; g <= WKEEP; g++) if (seq[i] === seq[i - g]) bad.push('semanas, lista ' + p + ' posição ' + i + ' repete a de ' + g + ' antes');
        }
      });
      const mEntries = Array.from({ length: 6 + rr(4) }, (_, i) => fake('q' + p + 'm' + i)).concat(Array.from({ length: rr(4) }, (_, i) => fake('q' + p + 'n' + i, ymAt(MFROM, 1 + rr(40)))));
      withList(C.MONTHLY, mEntries, () => {
        const pre = months(ymAt(MFROM, -4), 4).map(mo), got = months(MFROM, 100).map(mo), seq = pre.concat(got);
        const want = ref(C.MONTHLY, 'm', mNo, mNo(MFROM), pre.slice().reverse(), MKEEP, 100);
        if (got.join() !== want.join()) bad.push('meses, lista ' + p + ': a corrente não é a da segunda implementação');
        for (let i = 4; i < seq.length; i++) {
          if (valid(mEntries, ymAt(MFROM, i - 4)).indexOf(seq[i]) < 0) bad.push('meses, lista ' + p + ' posição ' + i + ': ' + seq[i] + ' ainda não valia');
          for (let g = 1; g <= MKEEP; g++) if (seq[i] === seq[i - g]) bad.push('meses, lista ' + p + ' posição ' + i + ' repete a de ' + g + ' antes');
        }
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('1.15.0: o servidor e as outras listas não mudam', () => {
  it('functions/core.js é a cópia exata de public/js/core.js (npm run sync:functions) e o servidor não usa os desafios pessoais (só os da turma)', () => {
    expect(readFileSync(new URL('../functions/core.js', import.meta.url), 'utf8')).toBe(readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8'));
    const push = readFileSync(new URL('../functions/crew-push.js', import.meta.url), 'utf8');
    expect(push).not.toMatch(/weekGoal|monthGoal/);
  });
  it('o desafio da turma e as missões do dia não mudaram com o baralho pessoal: as marcas de cada baralho ("w", "m", "c", "cm") não se misturam', () => {
    // o sorteio de cada lista usa o seu próprio rótulo: trocar uma lista não mexe em nenhuma das outras
    const crewBefore = weeks('2026-12-14', 30).map((m) => C.crewInfo(S0(), [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]], m, m).c.id);
    const monBefore = months('2027-01', 20).map((ym) => C.crewMonthInfo(S0(), [0, 0], ym, ym + '-10').c.id);
    withList(C.WEEKLY, C.WEEKLY.slice(0, 22), () => { weeks(FROM, 10).map(wk); });
    withList(C.MONTHLY, C.MONTHLY.slice(0, 20), () => { months(MFROM, 10).map(mo); });
    expect(weeks('2026-12-14', 30).map((m) => C.crewInfo(S0(), [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]], m, m).c.id)).toEqual(crewBefore);
    expect(months('2027-01', 20).map((ym) => C.crewMonthInfo(S0(), [0, 0], ym, ym + '-10').c.id)).toEqual(monBefore);
  });
});

describe('a foto das escolhas da 1.15.0: o desafio pessoal de cada semana de 28/12/2026 a 17/12/2029 e de cada mês de fevereiro de 2027 a dezembro de 2029', () => {
  // tests/fixtures/picks-1.15.0.json foi gerado com o core.js da 1.15.0 e conferido semana a semana (e mês a mês) com a segunda implementação da regra, escrita à parte, aqui em cima, e com o core.js da 1.14.2 para tudo
  // o que veio antes: as listas de então (id de cada carta, na ordem), o que o baralho de antes mostrou nas 8 semanas e nos 4 meses antes da estreia (before), o desafio de cada semana (weeks.w) e de cada mês (months.mo).
  // Cada letra é o índice (base 36) da carta na lista de então. Mudar o sorteio (a lista, a memória, a data de estreia, o hash) mudaria a carta de cada semana e de cada mês de todo mundo no meio do caminho: se um dia
  // for preciso, a regra nova entra com data de estreia e outra foto, e esta fica como está.
  it('as listas da foto são o começo das listas de hoje (cartas novas só entram no fim); a foto vai de 28/12/2026 a 17/12/2029 (156 semanas) e de fevereiro de 2027 a dezembro de 2029 (35 meses)', () => {
    expect(fx.version).toBe('1.15.0');
    expect(C.WEEKLY.slice(0, fx.weekly.length).map((c) => c.id)).toEqual(fx.weekly);
    expect(C.MONTHLY.slice(0, fx.monthly.length).map((c) => c.id)).toEqual(fx.monthly);
    expect(C.CREW_MONTHLY.slice(0, fx.crewMonthly.length).map((c) => c.id)).toEqual(fx.crewMonthly);
    expect([fx.weekly.length, fx.monthly.length, fx.crewMonthly.length]).toEqual([25, 23, 7]);
    expect([fx.weeks.from, fx.weeks.to, fx.weeks.w.length]).toEqual([FROM, '2029-12-17', 156]);
    expect(C.addDays(fx.weeks.from, 155 * 7)).toBe(fx.weeks.to);
    expect([fx.months.from, fx.months.to, fx.months.mo.length]).toEqual([MFROM, '2029-12', 35]);
    expect([fx.before.weeks.length, fx.before.months.length]).toEqual([8, 4]);
  });
  it('o desafio pessoal de cada uma das 156 semanas sai como na foto (e a segunda implementação diz o mesmo)', () => {
    const want = ref(C.WEEKLY, 'w', wNo, wNo(FROM), HIST_W, WKEEP, 156), bad = [];
    for (let i = 0; i < 156; i++) {
      const mon = C.addDays(fx.weeks.from, i * 7), id = fx.weekly[at36(fx.weeks.w, i)];
      if (wk(mon) !== id) bad.push('semana ' + mon + ': ' + wk(mon) + ' em vez de ' + id);
      if (want[i] !== id) bad.push('segunda implementação ' + mon);
    }
    expect(bad).toEqual([]);
  });
  it('o desafio pessoal de cada um dos 35 meses sai como na foto (e a segunda implementação diz o mesmo)', () => {
    const want = ref(C.MONTHLY, 'm', mNo, mNo(MFROM), HIST_M, MKEEP, 35), bad = [];
    for (let i = 0; i < 35; i++) {
      const ym = ymAt(fx.months.from, i), id = fx.monthly[at36(fx.months.mo, i)];
      if (mo(ym) !== id) bad.push('mês ' + ym + ': ' + mo(ym) + ' em vez de ' + id);
      if (want[i] !== id) bad.push('segunda implementação ' + ym);
    }
    expect(bad).toEqual([]);
  });
});
