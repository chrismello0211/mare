// Maré — testes do baralho com memória da turma (1.14.2): de segunda-feira 14/12/2026 em diante o desafio da semana da turma não repete nenhum dos 3 desafios das semanas anteriores, e o do mês da turma,
// de janeiro de 2027 em diante, nenhum dos 2 meses anteriores; antes disso o sorteio é o de sempre. Cobre a regra, a corrente (a conta semana a semana, que cada semana faz sobre as de antes), as voltas (cada carta
// uma vez por volta), as cartas que estreiam no meio de uma volta, o plano B das listas pequenas, a ordem das perguntas, o servidor igual ao app e a foto das escolhas da 1.14.2 (semanas e os meses de janeiro e fevereiro de 2027).
// 1.15.0: os meses de março de 2027 em diante têm três regras novas (entram na volta em andamento); a foto deles é tests/fixtures/picks-1.15.0.json (tests/personal-deck.test.js).
// As datas são fixas (2026 a 2040) e valem em qualquer fuso. A tela (a linha em Amigos e a festa) é conferida em tests/e2e-crew-challenge.spec.js.
import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import * as C from '../public/js/core.js';
import * as CP from '../functions/crew-push.js';

const FROM = '2026-12-14', MFROM = '2027-01';
const Z2 = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
const S0 = () => C.defaults(1);
const wk = (mon) => C.crewInfo(S0(), Z2, mon, mon).c.id; // o desafio da turma da semana que começa em mon
const mo = (ym) => C.crewMonthInfo(S0(), [0, 0], ym, ym + '-10').c.id; // o desafio da turma do mês ym
const weeks = (from, n) => Array.from({ length: n }, (_, i) => C.addDays(from, i * 7));
const ymAt = (ym0, i) => { const n = +ym0.slice(0, 4) * 12 + (+ym0.slice(5, 7) - 1) + i; return Math.floor(n / 12) + '-' + String((n % 12) + 1).padStart(2, '0'); };
const months = (from, n) => Array.from({ length: n }, (_, i) => ymAt(from, i));
const ids = (l) => l.map((c) => c.id);
const sorted = (l) => l.slice().sort();
const valid = (list, k) => list.filter((c) => !c.since || c.since <= k).map((c) => c.id); // as cartas que já valem na semana k (ou no mês k)
// os números de tempo (a semana e o mês), refeitos aqui sem nada do core.js: a segunda-feira de 5/1/1970 é a semana 0
const dn = (k) => Math.floor(Date.parse(k + 'T00:00:00Z') / 864e5);
const wNo = (mon) => Math.floor((dn(mon) - 4) / 7);
const mNo = (ym) => +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1);
const mix32 = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
const rnd = (s) => mix32(C.hash(s));
const at36 = (s, i) => parseInt(s.charAt(i), 36);
// O que o baralho de antes mostrou, tirado da foto da 1.13.0 (e não do core.js, que depois da estreia já não responde pelo baralho de antes): a semana de 14/12/2026 era o "Fim de semana da turma",
// o mesmo de 30/11 (A, B, A) e dezembro de 2026, a "Turma firme"
const fx13 = JSON.parse(readFileSync(new URL('./fixtures/picks-1.13.0.json', import.meta.url), 'utf8'));
const OLD_WEEK = (mon) => fx13.crewIds[at36(fx13.crew.c, wNo(mon) - wNo(fx13.crew.from))];
const OLD_MONTH = (ym) => fx13.crewMonthly[at36(fx13.crewMonths.cm, mNo(ym) - mNo(fx13.crewMonths.from))];
// A regra, escrita de novo aqui só com C.hash e as listas (nada do que o core.js usa por dentro): a volta é um saquinho de ids; a primeira abre com a lista menos a carta queimada (a que o baralho de antes
// mostrava no tempo da estreia); a cada tempo, as cartas que estreiam entram no saquinho (ou, se ele acabou, abre outro com a lista toda); sai a de menor número no sorteio entre as que não são as `keep` últimas.
function ref(list, tag, tNo, from, hist, keep, burn, n) {
  const out = [];
  let bag = null, recent = hist.slice(0, keep);
  for (let t = from; t < from + n; t++) {
    const open = list.filter((c) => !c.since || tNo(c.since) <= t).map((c) => c.id);
    if (bag === null) bag = open.filter((id) => id !== burn);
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
const refWeeks = (n) => ref(C.CREW_CHALLENGES, 'c', wNo, wNo(FROM), [-7, -14, -21].map((d) => OLD_WEEK(C.addDays(FROM, d))), 3, OLD_WEEK(FROM), n);
const refMonths = (n) => ref(C.CREW_MONTHLY, 'cm', mNo, mNo(MFROM), [OLD_MONTH('2026-12')], 2, '', n);
// troca o conteúdo de uma das listas por `entries` enquanto `run` roda e devolve o que ela dá (as listas exportadas são as mesmas que o sorteio usa; a corrente recomeça do zero quando o conteúdo muda)
const withList = (list, entries, run) => {
  const saved = list.splice(0);
  try { entries.forEach((m) => { list.push(m); }); return run(); } finally { list.splice(0); saved.forEach((m) => { list.push(m); }); }
};
const fake = (id, since) => Object.assign({ id: id, e: '•', t: id, unit: 'x', d: () => id, calc: () => ({ have: 0, need: 1 }) }, since ? { since: since } : {});
const SPAN = 520; // as semanas (e 120 meses) que a corrente cobre a partir da estreia
const SEQ = weeks(C.addDays(FROM, -21), 3 + SPAN).map(wk); // as 3 semanas de antes da estreia e as 520 seguintes
const CHAIN = SEQ.slice(3);
const MSEQ = months(ymAt(MFROM, -1), 1 + 120).map(mo); // dezembro de 2026 e os 120 meses seguintes
const MCHAIN = MSEQ.slice(1);

describe('1.14.2: o baralho com memória do desafio da turma (a semana)', () => {
  it('a estreia é a segunda-feira 14/12/2026 (a semana em andamento quando a regra foi feita), olhando 3 semanas para trás; a do mês da turma é janeiro de 2027, olhando 2 meses', () => {
    expect([C.CREW_DECK_FROM, C.CREW_DECK_KEEP, C.CREW_MONTH_DECK_FROM, C.CREW_MONTH_DECK_KEEP]).toEqual([FROM, 3, MFROM, 2]);
    expect(C.keyToDate(C.CREW_DECK_FROM).getDay()).toBe(1);
    expect(C.weekStart('2026-12-14')).toBe(C.CREW_DECK_FROM);
    expect(C.CREW_MONTH_DECK_FROM > C.CREW_MONTH_FROM).toBe(true); // depois do primeiro mês com desafio da turma: dezembro de 2026 já estava em andamento e fica como estava
  });
  it('as listas têm sempre mais cartas do que a memória pede (senão a volta ficaria sem o que sortear): 6 na estreia das semanas e 12 depois; 4 nos meses e 7 de março de 2027 em diante', () => {
    expect(valid(C.CREW_CHALLENGES, FROM).length).toBe(6);
    expect(valid(C.CREW_CHALLENGES, '2027-01-04').length).toBe(12);
    expect(C.CREW_CHALLENGES.length).toBe(12);
    expect(valid(C.CREW_MONTHLY, MFROM).length).toBe(4);
    expect(valid(C.CREW_MONTHLY, '2027-02').length).toBe(4);
    expect(valid(C.CREW_MONTHLY, '2027-03').length).toBe(7);
    expect(C.CREW_MONTHLY.length).toBe(7);
    expect(valid(C.CREW_CHALLENGES, FROM).length).toBeGreaterThan(C.CREW_DECK_KEEP + 1);
    expect(valid(C.CREW_MONTHLY, MFROM).length).toBeGreaterThan(C.CREW_MONTH_DECK_KEEP + 1);
  });
  it('as semanas de antes da estreia são as de sempre (a foto da 1.13.0); a de 14/12 troca o "Fim de semana da turma", que seria o terceiro A, B, A, e ele só volta na segunda volta (a partir de 1/3/2027)', () => {
    ['2026-11-23', '2026-11-30', '2026-12-07'].forEach((m) => expect(wk(m), m).toBe(OLD_WEEK(m)));
    expect(['2026-11-23', '2026-11-30', '2026-12-07', FROM].map(OLD_WEEK)).toEqual(['ctotal', 'cweek', 'cpairs', 'cweek']);
    expect(SEQ.slice(0, 3)).toEqual(['ctotal', 'cweek', 'cpairs']);
    expect(CHAIN[0]).not.toBe('cweek');
    expect(CHAIN[0]).toBe('cchain'); // a escolha (a foto fixa o resto)
    expect(CHAIN.indexOf('cweek')).toBeGreaterThanOrEqual(11);
    expect(C.addDays(FROM, 11 * 7)).toBe('2027-03-01');
  });
  it('de 14/12/2026 em diante (520 semanas, uns 10 anos): cada semana sai da lista que já valia nela, nenhuma repete as 3 anteriores (também na virada da estreia e nas das épocas) e a conta é a da segunda implementação', () => {
    const want = refWeeks(SPAN);
    expect(want.length).toBe(SPAN);
    for (let i = 0; i < SPAN; i++) {
      const mon = C.addDays(FROM, i * 7), got = CHAIN[i];
      expect(valid(C.CREW_CHALLENGES, mon).indexOf(got), 'semana ' + mon + ' (' + got + ') não valia ainda').toBeGreaterThanOrEqual(0);
      for (let g = 1; g <= 3; g++) expect(got, 'semana ' + mon + ' repete a de ' + g + ' antes').not.toBe(SEQ[3 + i - g]);
      expect(got, 'semana ' + mon).toBe(want[i]);
    }
  });
  it('as voltas: a primeira (14/12/2026 a 22/2/2027, 11 semanas) traz as 11 cartas que a semana de 14/12 não mostrava, uma vez cada; as seguintes, as doze uma vez cada, de 12 em 12 semanas; em quaisquer 23 semanas saem as doze', () => {
    expect(C.addDays(FROM, 10 * 7)).toBe('2027-02-22');
    expect(sorted(CHAIN.slice(0, 11))).toEqual(sorted(ids(C.CREW_CHALLENGES).filter((id) => id !== 'cweek')));
    const all = sorted(ids(C.CREW_CHALLENGES));
    for (let v = 0; v < 42; v++) expect(sorted(CHAIN.slice(11 + 12 * v, 23 + 12 * v)), 'volta ' + (v + 2)).toEqual(all);
    for (let i = 3; i + 23 <= CHAIN.length; i++) expect(new Set(CHAIN.slice(i, i + 23)).size, 'a partir da semana ' + i).toBe(12);
    // cada carta saiu exatamente 42 vezes nas 42 voltas cheias (a partir de 1/3/2027)
    C.CREW_CHALLENGES.forEach((c) => { expect(CHAIN.slice(11, 11 + 42 * 12).filter((x) => x === c.id).length, c.id).toBe(42); });
  });
  it('as cartas novas da 1.13.0 (21/12) e da 1.14.0 (4/1/2027) estreiam na volta em andamento: nenhuma antes da data e todas dentro da primeira volta', () => {
    ['cgrow', 'cnear', 'cmid', 'crun'].forEach((id) => { const i = CHAIN.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(1); expect(i, id).toBeLessThan(11); }); // 21/12 é a semana 1
    ['cstart', 'chalves'].forEach((id) => { const i = CHAIN.indexOf(id); expect(i, id).toBeGreaterThanOrEqual(3); expect(i, id).toBeLessThan(11); }); // 4/1/2027 é a semana 3
    expect(CHAIN.slice(0, 1).every((id) => valid(C.CREW_CHALLENGES, FROM).indexOf(id) >= 0)).toBe(true); // a semana de 14/12 só conhece as 6 de antes
  });
  it('o desafio não muda com a hora, o fuso, o tamanho da turma nem com quem pergunta: só a semana manda (a mesma carta para 2, 3 ou 12 pessoas e em qualquer dia da semana)', () => {
    [2, 3, 4, 12].forEach((n) => {
      const g = Array.from({ length: n }, () => [0, 0, 0, 0, 0, 0, 0]);
      weeks(FROM, 30).forEach((mon, i) => { for (let d = 0; d < 8; d++) expect(C.crewInfo(S0(), g, mon, C.addDays(mon, d)).c.id, mon + ' ' + n + ' ' + d).toBe(CHAIN[i]); });
    });
  });
  it('a ordem das perguntas não muda a resposta: o app pergunta a semana de agora, o servidor às vezes uma muito adiante; uma conta nova, perguntada de trás para a frente ou embaralhada, dá a mesma sequência', async () => {
    vi.resetModules();
    const D = await import('../public/js/core.js'); // outra cópia do motor, com a corrente vazia
    const back = weeks(FROM, 200).map((m, i) => [m, i]).reverse(); // a última primeiro: a corrente se calcula inteira de uma vez
    back.forEach((x) => { expect(D.crewInfo(D.defaults(1), Z2, x[0], x[0]).c.id, x[0]).toBe(CHAIN[x[1]]); });
    vi.resetModules();
    const E = await import('../public/js/core.js');
    const mixed = weeks(FROM, 200).map((m, i) => [m, i]).sort((a, b) => ((a[1] * 7919) % 211) - ((b[1] * 7919) % 211));
    mixed.forEach((x) => { expect(E.crewInfo(E.defaults(1), Z2, x[0], x[0]).c.id, x[0]).toBe(CHAIN[x[1]]); });
    // e o mês também: o último primeiro
    vi.resetModules();
    const F = await import('../public/js/core.js');
    months(MFROM, 40).map((m, i) => [m, i]).reverse().forEach((x) => { expect(F.crewMonthInfo(F.defaults(1), [0, 0], x[0], x[0] + '-10').c.id, x[0]).toBe(MCHAIN[x[1]]); });
  });
  it('para além de 520 semanas da estreia (um relógio de celular maluco) volta o baralho de antes: sempre uma carta da lista, sem travar, e a última semana da corrente ainda é a da corrente', () => {
    const t0 = Date.now();
    ['2037-01-04', '2100-01-04', '2999-01-06', '1999-01-04', '1970-01-05'].forEach((m) => { expect(ids(C.CREW_CHALLENGES).indexOf(wk(m)), m).toBeGreaterThanOrEqual(0); });
    expect(wk(C.addDays(FROM, 519 * 7))).toBe(CHAIN[519]);
    expect(Date.now() - t0).toBeLessThan(2000);
    // as semanas de antes da estreia, muito antes, também: o baralho de antes, sem repetir a da semana anterior
    weeks('2020-01-06', 120).forEach((m, i, l) => { if (i) expect(wk(m), m).not.toBe(wk(l[i - 1])); });
  });
});

describe('1.14.2: o baralho com memória do desafio do mês da turma', () => {
  it('dezembro de 2026 (já em andamento) fica como estava, "Turma firme"; de janeiro de 2027 em diante nenhum mês repete os 2 anteriores (120 meses) e a conta é a da segunda implementação', () => {
    expect(MSEQ[0]).toBe('mmost');
    expect(MSEQ[0]).toBe(OLD_MONTH('2026-12'));
    expect(MSEQ.length).toBe(121);
    const want = refMonths(120);
    for (let i = 0; i < 120; i++) {
      const ym = ymAt(MFROM, i), got = MCHAIN[i];
      expect(valid(C.CREW_MONTHLY, ym).indexOf(got), ym).toBeGreaterThanOrEqual(0);
      for (let g = 1; g <= 2; g++) expect(got, 'mês ' + ym + ' repete o de ' + g + ' antes').not.toBe(MSEQ[i + 1 - g]);
      expect(got, 'mês ' + ym).toBe(want[i]);
    }
  });
  it('as voltas (a primeira abre em janeiro de 2027): a primeira, com as 4 de antes e as 3 que entram em março, é de 7 meses (janeiro a julho) e traz as sete uma vez cada; as outras também, de 7 em 7 meses; em quaisquer 13 meses saem as sete; cada uma sai 17 vezes em 119 meses', () => {
    expect(MCHAIN.slice(0, 2).every((id) => ['mtotal', 'mmost', 'mnear', 'mhalf'].indexOf(id) >= 0)).toBe(true); // janeiro e fevereiro de 2027: só as quatro de antes
    for (let v = 0; v < 17; v++) expect(sorted(MCHAIN.slice(7 * v, 7 * v + 7)), 'volta ' + v).toEqual(sorted(ids(C.CREW_MONTHLY)));
    for (let i = 0; i + 13 <= MSEQ.length - 1; i++) expect(new Set(MCHAIN.slice(i, i + 13)).size, 'a partir do mês ' + i).toBe(7);
    C.CREW_MONTHLY.forEach((c) => { expect(MCHAIN.slice(0, 119).filter((x) => x === c.id).length, c.id).toBe(17); });
    // a primeira volta: as três novas só saem de março (a posição 2 da corrente) em diante, e a sexta carta da volta é a última do saquinho, sem memória que atrapalhe
    ['mrumo', 'mstars', 'mremo'].forEach((id) => expect(MCHAIN.indexOf(id), id).toBeGreaterThanOrEqual(2));
    expect(MCHAIN.slice(0, 7)).toEqual(['mnear', 'mhalf', 'mstars', 'mtotal', 'mmost', 'mrumo', 'mremo']);
  });
  it('o que o sorteio de antes deixava passar: "Turma firme" em dezembro, "Quase todos a bordo" em janeiro e "Turma firme" de novo em fevereiro (A, B, A) já não acontece', () => {
    expect([OLD_MONTH('2026-12'), OLD_MONTH('2027-01'), OLD_MONTH('2027-02')]).toEqual(['mmost', 'mnear', 'mmost']);
    expect(MSEQ.slice(0, 3)).toEqual(['mmost', 'mnear', 'mhalf']);
    // e na virada de cada volta o primeiro desafio da volta nova nunca é um dos dois últimos da anterior
    for (let v = 1; v < 17; v++) { const prev = MCHAIN.slice(7 * (v - 1), 7 * v); expect(prev.slice(5).indexOf(MCHAIN[7 * v]), 'volta ' + v).toBe(-1); expect([prev[6], MCHAIN[7 * v]].indexOf(MCHAIN[7 * v + 1]), 'volta ' + v).toBe(-1); }
  });
});

describe('1.14.2: a corrente, a lista trocada e o plano B', () => {
  it('uma carta nova com data de estreia só mexe a partir dela: antes, tudo igual; depois, ela entra na volta em andamento (sai nas 13 semanas seguintes, sem esperar a volta que vem), volta de volta em volta e a memória de 3 semanas segue valendo', () => {
    ['2027-04-05', '2027-03-01', '2027-02-22', '2027-05-24'].forEach((since) => {
      withList(C.CREW_CHALLENGES, C.CREW_CHALLENGES.slice().concat([fake('cx', since)]), () => {
        const got = weeks(FROM, 90).map(wk), cut = wNo(since) - wNo(FROM), at = [];
        got.forEach((x, i) => { if (x === 'cx') at.push(i); });
        expect(got.slice(0, cut), since).toEqual(CHAIN.slice(0, cut)); // o passado não muda
        expect(at.length, since).toBeGreaterThanOrEqual(4);
        expect(at[0], 'cx não sai antes da estreia (' + since + ')').toBeGreaterThanOrEqual(cut);
        expect(at[0], 'cx sai na volta em andamento (' + since + '): a volta tem no máximo 13 cartas').toBeLessThan(cut + 13);
        for (let k = 1; k < at.length; k++) { expect(at[k] - at[k - 1], since + ' cx ' + k).toBeGreaterThanOrEqual(4); expect(at[k] - at[k - 1], since + ' cx ' + k).toBeLessThanOrEqual(25); } // 3 semanas de memória no mínimo; 2n - 1 no máximo
        for (let i = 0; i < got.length; i++) for (let g = 1; g <= 3; g++) expect(got[i], since + ' semana ' + i + ' x ' + g).not.toBe(i - g >= 0 ? got[i - g] : SEQ[3 + i - g]);
        expect(got, since).toEqual(ref(C.CREW_CHALLENGES, 'c', wNo, wNo(FROM), [-7, -14, -21].map((d) => OLD_WEEK(C.addDays(FROM, d))), 3, OLD_WEEK(FROM), 90));
      });
    });
    expect(weeks(FROM, 90).map(wk)).toEqual(CHAIN.slice(0, 90)); // e, de volta à lista de sempre, a sequência de sempre
  });
  it('a corrente recomeça quando o conteúdo da lista muda (trocar uma carta, tirar uma, mudar a data de estreia) e volta ao normal quando a lista volta', () => {
    const real = weeks(FROM, 40).map(wk);
    const changed = C.CREW_CHALLENGES.slice(0, 11); // sem a última (chalves)
    withList(C.CREW_CHALLENGES, changed, () => { const got = weeks(FROM, 40).map(wk); expect(got.indexOf('chalves')).toBe(-1); expect(got).not.toEqual(real); });
    const moved = C.CREW_CHALLENGES.map((c) => (c.id === 'cstart' ? Object.assign({}, c, { since: '2027-06-07' }) : c));
    withList(C.CREW_CHALLENGES, moved, () => { const got = weeks(FROM, 40).map(wk); expect(got.slice(0, 25).indexOf('cstart')).toBe(-1); });
    expect(weeks(FROM, 40).map(wk)).toEqual(real);
  });
  it('as listas curtas (12 listas de ids diferentes de cada tamanho, para o sorteio não poupar nenhum caso): com 6, 5 e 4 cartas (mais do que a memória pede) a memória de 3 semanas vale na corrente toda e cada volta traz todas; com 3 e 2 cartas (menos do que ela pede) o plano B só garante que nenhuma sai duas vezes seguidas e que cada volta traz todas', () => {
    const run = (n, px) => withList(C.CREW_CHALLENGES, Array.from({ length: n }, (_, i) => fake(px + i)), () => ({ pre: weeks(C.addDays(FROM, -21), 3).map(wk), got: weeks(FROM, 120).map(wk) }));
    const bad = [];
    'fghjkmpqrstu'.split('').forEach((px) => {
      [6, 5, 4].forEach((n) => {
        const r = run(n, px), all = Array.from({ length: n }, (_, i) => px + i), seq = r.pre.concat(r.got), tag = 'n = ' + n + ' (' + px + ')';
        if (new Set(r.got.slice(0, n - 1)).size !== n - 1) bad.push(tag + ': a primeira volta deveria ter as n - 1 cartas que a semana da estreia não mostrava');
        const voltas = Math.floor((120 - (n - 1)) / n); // as voltas inteiras que cabem nas 120 semanas
        if (voltas < 15) bad.push(tag + ': poucas voltas');
        for (let v = 0; v < voltas; v++) if (sorted(r.got.slice(n - 1 + n * v, n - 1 + n * (v + 1))).join() !== all.join()) bad.push(tag + ' volta ' + (v + 2) + ' não traz todas as cartas');
        // a memória de 3 semanas: desde a estreia nas listas com folga (5 cartas ou mais) e, na de 4 (uma só carta de folga), da 4a semana em diante, quando a memória já é toda da corrente
        for (let i = n === 4 ? 6 : 3; i < seq.length; i++) for (let g = 1; g <= 3; g++) if (seq[i] === seq[i - g]) bad.push(tag + ' posição ' + i + ' repete a de ' + g + ' antes');
      });
      [3, 2].forEach((n) => {
        const r = run(n, px), seq = r.pre.concat(r.got), tag = 'n = ' + n + ' (' + px + ')';
        // nenhuma duas vezes seguidas na corrente, também na virada da estreia (com 2 cartas a da semana de 14/12 pode até ser a mesma que o baralho de antes mostrava: o plano B prefere não repetir a da semana anterior).
        // As 3 semanas de antes da estreia ficam de fora: o baralho de antes, numa lista de só 2 cartas, deixava repetir na virada de volta (nunca aconteceu com as listas de verdade, que têm 6 ou mais)
        for (let i = 3; i < seq.length; i++) if (seq[i] === seq[i - 1]) bad.push(tag + ' posição ' + i + ' repete a da semana anterior');
        if (n === 3) for (let v = 0; v < 30; v++) if (sorted(r.got.slice(2 + 3 * v, 5 + 3 * v)).join() !== [px + 0, px + 1, px + 2].join()) bad.push(tag + ' volta ' + (v + 2) + ' não traz as 3 cartas');
      });
    });
    expect(bad).toEqual([]);
  });
  it('listas sorteadas de formatos bem diferentes (semanas: 5 a 9 cartas e até 5 cartas novas em datas sorteadas; meses: 4 a 7 cartas e até 3 novas): a corrente é a da segunda implementação, só saem cartas que já valem e nenhuma repete a memória', () => {
    let seed = 20261214;
    const rr = (n) => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return (seed >>> 8) % n; };
    const bad = [];
    for (let p = 0; p < 40; p++) {
      // as semanas: a carta queimada (a que o baralho de antes mostrava em 14/12, e que o sorteio troca) é a única das cartas da estreia que não sai na primeira volta, então só ela, como queimada, reproduz a corrente
      const wEntries = Array.from({ length: 5 + rr(5) }, (_, i) => fake('p' + p + 'b' + i)).concat(Array.from({ length: rr(6) }, (_, i) => fake('p' + p + 'n' + i, C.addDays(FROM, 7 * (1 + rr(70))))));
      withList(C.CREW_CHALLENGES, wEntries, () => {
        const pre = weeks(C.addDays(FROM, -21), 3).map(wk), got = weeks(FROM, 160).map(wk), seq = pre.concat(got);
        const hits = wEntries.filter((c) => !c.since).map((c) => c.id).filter((b) => ref(C.CREW_CHALLENGES, 'c', wNo, wNo(FROM), pre.slice().reverse(), 3, b, 160).join() === got.join());
        if (hits.length !== 1) bad.push('semanas, lista ' + p + ': ' + hits.length + ' cartas queimadas reproduzem a corrente');
        for (let i = 3; i < seq.length; i++) {
          if (valid(wEntries, C.addDays(FROM, (i - 3) * 7)).indexOf(seq[i]) < 0) bad.push('semanas, lista ' + p + ' posição ' + i + ': ' + seq[i] + ' ainda não valia');
          for (let g = 1; g <= 3; g++) if (seq[i] === seq[i - g]) bad.push('semanas, lista ' + p + ' posição ' + i + ' repete a de ' + g + ' antes');
        }
      });
      // os meses: o baralho de antes de janeiro de 2027 se vê (dezembro de 2026 é o último mês antigo e nenhum mês é queimado), então a conta inteira se confere com a segunda implementação; só dezembro de 2026 entra na memória (novembro nunca teve desafio do mês da turma)
      const mEntries = Array.from({ length: 4 + rr(4) }, (_, i) => fake('q' + p + 'm' + i)).concat(Array.from({ length: rr(4) }, (_, i) => fake('q' + p + 'n' + i, ymAt(MFROM, 1 + rr(40)))));
      withList(C.CREW_MONTHLY, mEntries, () => {
        const dec = mo('2026-12'), got = months(MFROM, 90).map(mo), want = ref(C.CREW_MONTHLY, 'cm', mNo, mNo(MFROM), [dec], 2, '', 90), seq = [dec].concat(got);
        if (got.join() !== want.join()) bad.push('meses, lista ' + p + ': a corrente não é a da segunda implementação');
        for (let i = 1; i < seq.length; i++) {
          if (valid(mEntries, ymAt(MFROM, i - 1)).indexOf(seq[i]) < 0) bad.push('meses, lista ' + p + ' posição ' + i + ': ' + seq[i] + ' ainda não valia');
          for (let g = 1; g <= 2; g++) if (i - g >= 0 && seq[i] === seq[i - g]) bad.push('meses, lista ' + p + ' posição ' + i + ' repete a de ' + g + ' antes');
        }
      });
    }
    expect(bad).toEqual([]);
  });
});

describe('1.14.2: o servidor vê o mesmo que o app', () => {
  it('functions/core.js é a cópia exata de public/js/core.js (npm run sync:functions): o aviso de domingo da turma usa a mesma corrente', () => {
    expect(readFileSync(new URL('../functions/core.js', import.meta.url), 'utf8')).toBe(readFileSync(new URL('../public/js/core.js', import.meta.url), 'utf8'));
  });
  it('o aviso de domingo da turma diz o título do desafio de cada semana da corrente (a turma toda bateu a meta a semana inteira) e o do mês, no primeiro domingo do mês seguinte', () => {
    const U = (n) => n + 'x'.repeat(28 - n.length), me = U('eu'), f1 = U('ana'), f2 = U('bia');
    const prof = (day) => ({ nm: 'X', mc: 'concha', ins: [], pct: 0, met: false, st: 0, day: day, sh: true, wm: 127 });
    const map = (day) => new Map([[me, prof(day)], [f1, prof(day)], [f2, prof(day)]]);
    weeks(FROM, 60).forEach((mon, i) => {
      const sun = C.addDays(mon, 6);
      expect([mon, CP.crewWonOf(map(sun), me, [me, f1, f2], sun)]).toEqual([mon, C.crewInfo(S0(), Z2, mon, mon).c.t]);
      expect(C.crewInfo(S0(), Z2, mon, mon).c.id).toBe(CHAIN[i]);
    });
    expect(CP.crewWonOf(map('2026-12-20'), me, [me, f1, f2], '2026-12-20')).toBe('Corrente da turma'); // a semana de 14/12: o "Fim de semana da turma" saiu
    const mprof = (day) => ({ nm: 'X', mc: 'concha', ins: [], pct: 0, met: false, st: 0, day: day, sh: true, mm: 31, mp: 31 });
    // o mês que fechou, no primeiro domingo do mês seguinte: dezembro a fevereiro são as quatro regras de 2026, e de março em diante entram as três de 2027 (Craques da maré, Rumo certo e Todo remo conta)
    [['2027-01-03', 'Turma firme'], ['2027-02-07', 'Quase todos a bordo'], ['2027-03-07', 'Ritmo forte'], ['2027-04-04', 'Craques da maré'], ['2027-05-02', 'Maré do mês'], ['2027-06-06', 'Turma firme'],
      ['2027-07-04', 'Rumo certo'], ['2027-08-01', 'Todo remo conta']].forEach(([today, t]) => {
      const m = new Map([[me, mprof(today)], [f1, mprof(today)], [f2, mprof(today)]]);
      expect(CP.monthWonOf(m, me, [me, f1, f2], today).t, today).toBe(t);
    });
    // e o servidor diz o mesmo que o app em cada um dos 36 meses seguintes (a turma toda bateu a meta o mês inteiro)
    for (let i = 0; i < 36; i++) {
      const ym = ymAt('2027-03', i), next = ymAt('2027-03', i + 1);
      let today = next + '-01'; while (new Date(Date.parse(today + 'T00:00:00Z')).getUTCDay() !== 0) today = C.addDays(today, 1); // o primeiro domingo do mês seguinte
      const m = new Map([[me, mprof(today)], [f1, mprof(today)], [f2, mprof(today)]]);
      expect([today, CP.monthWonOf(m, me, [me, f1, f2], today).t], today).toEqual([today, C.crewMonthInfo(S0(), [0, 0, 0], ym, ym + '-10').c.t]);
    }
  });
});

describe('a foto das escolhas da 1.14.2: o desafio da turma de cada semana de 14/12/2026 a 3/12/2029 e de cada mês de janeiro de 2027 a dezembro de 2029', () => {
  // tests/fixtures/picks-1.14.2.json foi gerado com o core.js da 1.14.2 e conferido semana a semana (e mês a mês) com a segunda implementação da regra, escrita à parte, aqui em cima: as listas de então (id de cada carta,
  // na ordem), o desafio de cada semana (crew.c) e o de cada mês (crewMonths.cm); cada letra é o índice (base 36) da carta na lista de então. Mudar o sorteio (a lista, a memória, a data de estreia, o hash) mudaria a
  // carta de cada semana da turma de todo mundo no meio do caminho: se um dia for preciso, a regra nova entra com data de estreia e outra foto, e esta fica como está.
  const fx = JSON.parse(readFileSync(new URL('./fixtures/picks-1.14.2.json', import.meta.url), 'utf8'));
  it('as listas da foto são o começo das listas de hoje (cartas novas só entram no fim), e a foto vai de 14/12/2026 a 3/12/2029 (156 semanas) e de janeiro de 2027 a dezembro de 2029 (36 meses)', () => {
    expect(fx.version).toBe('1.14.2');
    expect(C.CREW_CHALLENGES.slice(0, fx.crewIds.length).map((c) => c.id)).toEqual(fx.crewIds);
    expect(C.CREW_MONTHLY.slice(0, fx.crewMonthly.length).map((c) => c.id)).toEqual(fx.crewMonthly);
    expect([fx.crewIds.length, fx.crewMonthly.length]).toEqual([12, 4]);
    expect([fx.crew.from, fx.crew.to, fx.crew.c.length]).toEqual([FROM, '2029-12-03', 156]);
    expect(C.addDays(fx.crew.from, 155 * 7)).toBe(fx.crew.to);
    expect([fx.crewMonths.from, fx.crewMonths.to, fx.crewMonths.cm.length]).toEqual([MFROM, '2029-12', 36]);
  });
  it('o desafio da turma de cada uma das 156 semanas saem como na foto (e a segunda implementação diz o mesmo)', () => {
    const want = refWeeks(156), bad = [];
    for (let i = 0; i < 156; i++) {
      const mon = C.addDays(fx.crew.from, i * 7), id = fx.crewIds[at36(fx.crew.c, i)];
      if (wk(mon) !== id) bad.push('turma ' + mon + ': ' + wk(mon) + ' em vez de ' + id);
      if (want[i] !== id) bad.push('segunda implementação ' + mon);
    }
    expect(bad).toEqual([]);
  });
  it('o desafio da turma de cada mês da foto até a véspera das regras novas (janeiro e fevereiro de 2027) sai como na foto, e a segunda implementação diz o mesmo; de março de 2027 em diante a foto é a da 1.15.0 (tests/personal-deck.test.js e picks-1.15.0.json)', () => {
    const want = refMonths(36), bad = [];
    let cmp = 0;
    for (let i = 0; i < 36; i++) {
      const ym = ymAt(fx.crewMonths.from, i), id = fx.crewMonthly[at36(fx.crewMonths.cm, i)];
      if (ym >= '2027-03') continue; // 1.15.0: três regras novas entram na volta em andamento, e a corrente muda daqui em diante (a leva da 1.15.0 tem foto própria)
      cmp++;
      if (mo(ym) !== id) bad.push('mês ' + ym + ': ' + mo(ym) + ' em vez de ' + id);
      if (want[i] !== id) bad.push('segunda implementação ' + ym);
    }
    expect(cmp).toBe(2); // janeiro e fevereiro de 2027
    expect(bad).toEqual([]);
    // as quatro cartas da foto são as quatro primeiras da lista de hoje, e as novas (as três últimas) só entram em março
    expect(C.CREW_MONTHLY.slice(4).map((c) => c.since)).toEqual(['2027-03', '2027-03', '2027-03']);
  });
});

describe('a foto das escolhas da 1.15.0: o desafio da turma de cada mês de março de 2027 a dezembro de 2029 (as três regras novas entram na volta em andamento)', () => {
  // tests/fixtures/picks-1.15.0.json foi gerado com o core.js da 1.15.0 e conferido mês a mês com a segunda implementação da regra (aqui em cima) e com o core.js da 1.14.2 para janeiro e fevereiro de 2027, que não mudam:
  // a lista de então (id de cada carta, na ordem) e o desafio da turma de cada mês (crewMonths.cm); cada letra é o índice (base 36) da carta na lista de então. Os desafios pessoais da semana e do mês da mesma foto
  // são conferidos em tests/personal-deck.test.js.
  const fx15 = JSON.parse(readFileSync(new URL('./fixtures/picks-1.15.0.json', import.meta.url), 'utf8'));
  it('a lista da foto é o começo da lista de hoje (carta nova só entra no fim), a foto vai de março de 2027 a dezembro de 2029 (34 meses) e a memória de dezembro de 2026 é a do baralho de antes', () => {
    expect(C.CREW_MONTHLY.slice(0, fx15.crewMonthly.length).map((c) => c.id)).toEqual(fx15.crewMonthly);
    expect(fx15.crewMonthly).toEqual(['mtotal', 'mmost', 'mnear', 'mhalf', 'mrumo', 'mstars', 'mremo']);
    expect([fx15.crewMonths.from, fx15.crewMonths.to, fx15.crewMonths.cm.length]).toEqual(['2027-03', '2029-12', 34]);
    expect(fx15.crewMonthly[at36(fx15.before.crewMonths, 0)]).toBe(OLD_MONTH('2026-12')); // dezembro de 2026: "Turma firme"
    expect(C.CREW_MONTHLY.filter((c) => c.since).map((c) => c.since)).toEqual(['2027-03', '2027-03', '2027-03']);
  });
  it('o desafio da turma de cada um dos 34 meses sai como na foto (e a segunda implementação diz o mesmo); janeiro e fevereiro de 2027, que vêm antes, seguem a foto da 1.14.2', () => {
    const want = refMonths(36), bad = [];
    for (let i = 0; i < 34; i++) {
      const ym = ymAt(fx15.crewMonths.from, i), id = fx15.crewMonthly[at36(fx15.crewMonths.cm, i)];
      if (mo(ym) !== id) bad.push('mês ' + ym + ': ' + mo(ym) + ' em vez de ' + id);
      if (want[i + 2] !== id) bad.push('segunda implementação ' + ym);
    }
    expect(bad).toEqual([]);
    expect(MCHAIN.slice(0, 2)).toEqual(['mnear', 'mhalf']); // janeiro e fevereiro de 2027, como na 1.14.2
    expect(fx15.crewMonthly[at36(fx15.crewMonths.cm, 0)]).toBe('mstars'); // e março de 2027 é a primeira carta nova
  });
});
