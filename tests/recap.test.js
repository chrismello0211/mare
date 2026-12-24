// Maré — testes da retrospectiva do ano (1.17.0): a época, as contas (contra uma segunda implementação, bem direta) e o ano em quadradinhos. A tela está em tests/e2e-recap.spec.js.
import { describe, it, expect } from 'vitest';
import { recapYear, recapInvite, recapReady, recap, RECAP_MIN, jugsText, JUG } from '../public/js/recap.js';
import { defaults, addDays, dayKey, keyToDate, isMet, dayWater, dayTotal, streak, setMix, INSIGNIAS, ACHIEVEMENTS } from '../public/js/core.js';

const t = (k, h, m) => { const d = keyToDate(k); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m || 0).getTime(); };
const day = (k, ml, o) => ({ goal: (o && o.goal) || 2000, entries: (Array.isArray(ml) ? ml : [[10, ml]]).map((e, i) => ({ id: k + i, t: t(k, e[0]), ml: e[1], d: e[2] || 'water' })) });
const state = (days, extra) => Object.assign(defaults(1), { days: days }, extra);
const line = (from, n, ml, into) => { const o = into || {}; for (let i = 0; i < n; i++) { const k = addDays(from, i); o[k] = day(k, ml); } return o; };

describe('a época', () => {
  it('do Natal ao fim de janeiro, sempre do ano que está acabando (ou que acabou)', () => {
    expect([['2026-12-24', 0], ['2026-12-25', 2026], ['2026-12-31', 2026], ['2027-01-01', 2026], ['2027-01-31', 2026], ['2027-02-01', 0], ['2027-07-10', 0], ['2027-12-25', 2027]].every(([k, y]) => recapYear(k) === y)).toBe(true);
  });
  it('o convite na Hoje sai mais cedo, em 10 de janeiro', () => {
    expect(['2026-12-24', '2026-12-25', '2027-01-10', '2027-01-11', '2027-01-31'].map(recapInvite)).toEqual([false, true, true, false, false]);
  });
  it('só com uma semana de água no ano, e os dias de outro ano não contam', () => {
    const six = state(line('2026-12-10', RECAP_MIN - 1, 1500)), seven = state(line('2026-12-10', RECAP_MIN, 1500));
    expect([recapReady(six, '2026-12-26'), recapReady(seven, '2026-12-26'), recapReady(seven, '2026-11-26')]).toEqual([0, 2026, 0]);
    expect(recap(six, 2026, '2026-12-26')).toBeNull();
    expect(recapReady(state(line('2025-12-01', 25, 2000)), '2026-12-26')).toBe(0);
    expect(recapReady(state(line('2026-12-28', 8, 2000)), '2027-01-04')).toBe(0); // 4 dias de um ano e 4 do outro
    expect(recapReady(state({}), '2026-12-26')).toBe(0);
    const only = {}; for (let i = 1; i < 20; i++) only[addDays('2026-12-01', i)] = day(addDays('2026-12-01', i), [[9, 300, 'coffee']]);
    expect(recapReady(state(only), '2026-12-26'), 'só café não é água').toBe(0);
  });
});

describe('as contas', () => {
  it('bate com uma conta direta, em históricos sorteados', () => {
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let n = 0; n < 60; n++) {
      const days = {}, today = addDays('2026-12-25', Math.floor(rnd() * 38)), y = recapYear(today);
      for (let k = addDays(today, -Math.floor(20 + rnd() * 480)); k <= addDays(today, 2); k = addDays(k, 1)) {
        if (rnd() < 0.15) continue;
        const es = []; for (let j = 0; j < Math.floor(rnd() * 7); j++) es.push([Math.floor(rnd() * 24), 50 * Math.ceil(rnd() * 12), rnd() < 0.2 ? 'coffee' : rnd() < 0.2 ? 'sparkling' : 'water']);
        days[k] = day(k, es, { goal: 1200 + 100 * Math.floor(rnd() * 8) });
      }
      const S = state(days), r = recap(S, y, today), keys = Object.keys(days).filter((k) => k.startsWith(y + '-') && k <= today).sort();
      const water = keys.filter((k) => dayWater(days[k]) > 0);
      if (water.length < RECAP_MIN) { expect(r).toBeNull(); continue; }
      expect(r.days).toBe(water.length);
      expect(r.ml).toBe(water.reduce((a, k) => a + dayWater(days[k]), 0));
      expect(r.met).toBe(water.filter((k) => isMet(days[k])).length);
      expect(r.top.ml).toBe(Math.max(...water.map((k) => dayWater(days[k]))));
      expect(dayWater(days[r.top.k])).toBe(r.top.ml);
      // a maior sequência, com a conta oficial do app (streak), dia a dia, só com os dias deste ano
      const own = {}; keys.forEach((k) => { own[k] = days[k]; });
      const run = keys.map((k) => (isMet(days[k]) ? streak(own, k) : 0)), best = Math.max(0, ...run);
      expect(r.best.n).toBe(best);
      if (best) { expect(r.best.to).toBe(keys[run.indexOf(best)]); expect(addDays(r.best.from, best - 1)).toBe(r.best.to); }
      const es = water.flatMap((k) => days[k].entries).filter((e) => e.d !== 'coffee'), hs = Array.from({ length: 24 }, (_, h) => es.filter((e) => new Date(e.t).getHours() === h).reduce((a, e) => a + e.ml, 0));
      expect(r.sips).toBe(es.length);
      expect(r.hour).toBe(es.length < 20 ? -1 : hs.indexOf(Math.max(...hs)));
      // o ano em quadradinhos: todo dia do período aparece uma vez, com o nível certo
      const end = today > y + '-12-31' ? y + '-12-31' : today, flat = r.grid.flat();
      r.grid.forEach((c) => expect(c.length).toBe(7));
      let i = (keyToDate(water[0]).getDay() + 6) % 7;
      expect(flat.slice(0, i).every((l) => l === -1)).toBe(true);
      for (let k = water[0]; k <= end; k = addDays(k, 1), i++) { const d = days[k], tot = dayTotal(d); expect(flat[i], k).toBe(!tot ? 0 : isMet(d) ? 3 : tot >= d.goal / 2 ? 2 : 1); }
      expect(flat.slice(i).every((l) => l === -1)).toBe(true);
      expect(flat.length - i).toBeLessThan(7);
    }
  });
  it('com "Somar outros líquidos na meta" ligado, um dia só de café continua fora: a retrospectiva é da água', () => {
    const d = line('2026-12-01', 8, 1500);
    ['2026-12-10', '2026-12-11', '2026-12-12'].forEach((k) => { d[k] = day(k, [[9, 900, 'coffee']]); });
    setMix(true);
    try { expect(dayTotal(d['2026-12-10'])).toBeGreaterThan(0); expect(recap(state(d), 2026, '2026-12-26')).toMatchObject({ days: 8, ml: 12000, sips: 8 }); } finally { setMix(false); }
  });
  it('"sua hora da água" precisa de 20 goles: com menos, seria palpite', () => {
    const two = (n) => { const o = {}; for (let i = 0; i < n; i++) { const k = addDays('2026-12-01', i); o[k] = day(k, [[8, 200], [15, 900]]); } return o; };
    expect([recap(state(two(9)), 2026, '2026-12-26').hour, recap(state(two(10)), 2026, '2026-12-26').hour]).toEqual([-1, 15]);
  });
  it('a sequência não atravessa a virada do ano: cada retrospectiva conta o seu', () => {
    const S = state(line('2026-12-20', 30, 2500));
    expect(recap(S, 2026, '2027-01-18').best).toEqual({ n: 12, from: '2026-12-20', to: '2026-12-31' });
    expect(recap(S, 2026, '2027-01-18').days).toBe(12);
  });
  it('o mês mais firme é o de mais dias na meta; no empate, o de mais água por dia; com um mês só, não há comparação', () => {
    const d = line('2026-10-01', 10, 2500); line('2026-11-01', 14, 2100, d); line('2026-12-01', 14, 2600, d);
    expect(recap(state(d), 2026, '2026-12-26').month).toMatchObject({ m: 11, met: 14, days: 14 });
    expect(recap(state(line('2026-12-01', 20, 2500)), 2026, '2026-12-26').month).toBeNull();
    const two = line('2026-11-29', 2, 2500); line('2026-12-01', 10, 2500, two); // 2 dias em novembro ainda não são um mês
    expect(recap(state(two), 2026, '2026-12-26').month).toBeNull();
    const none = line('2026-11-01', 8, 500); line('2026-12-01', 8, 500, none);
    expect(recap(state(none), 2026, '2026-12-26')).toMatchObject({ met: 0, month: null, best: { n: 0 } });
  });
  it('medalhas, missões, desafios e vitórias da turma: só os deste ano', () => {
    const S = state(line('2026-11-01', 40, 2500), {
      achievements: { first: t('2026-11-01', 9), s7: t('2026-11-08', 9), goal: t('2025-12-30', 9), s14: t('2027-01-02', 9), naoexiste: t('2026-11-08', 9), s3: 0 },
      missions: { '2026-11-02': 1, '2026-12-31': 1, '2025-12-31': 1, '2027-01-01': 1 }, extras: { '2026-11-02:e': 1, '2026-11-02:h': 1, '2027-01-01:e': 1 },
      challenges: { '2026-11-02': 1, '2026-11': 1, '2025-12-29': 1 }, crewWon: { '2026-11-16': 1, '2026-12-14': 1, '2026-12': 1, '2027-01': 1 },
    });
    expect(recap(S, 2026, '2027-01-05')).toMatchObject({ medals: 2, missions: 4, challenges: 2, crewWeeks: 2, crewMonths: 1 });
    expect(ACHIEVEMENTS.some((a) => a.id === 'first')).toBe(true);
  });
  it('o recife é o do fim do ano: quem chegou em janeiro fica para a próxima', () => {
    const S = state(line('2026-11-01', 40, 2500), { insignias: { concha: t('2026-11-01', 9), baiacu: t('2026-12-31', 23), estrela: t('2026-11-05', 9), tartaruga: t('2027-01-01', 8), inventada: t('2026-11-05', 9) } });
    expect(recap(S, 2026, '2027-01-05').reef).toEqual(['concha', 'estrela', 'baiacu']); // na ordem da coleção
    expect(recap(S, 2026, '2026-12-28').reef).toEqual(['concha', 'estrela']);
    expect(INSIGNIAS[0].id).toBe('concha');
  });
  it('não muda nada no que está guardado', () => {
    const S = state(line('2026-11-01', 40, 2500)), before = JSON.stringify(S);
    recap(S, 2026, '2026-12-26');
    expect(JSON.stringify(S)).toBe(before);
  });
  it('estado estranho (sem tabelas, dia sem registros) não quebra', () => {
    const S = { days: Object.assign(line('2026-11-01', 9, 2500), { '2026-11-20': { goal: 2000, entries: [] } }) };
    expect(recap(S, 2026, '2026-12-26')).toMatchObject({ days: 9, medals: 0, missions: 0, reef: [] });
    expect(recapReady({}, '2026-12-26')).toBe(0);
  });
});

describe('os galões', () => {
  it('a frase acompanha o tamanho do ano', () => {
    expect(jugsText(8.4 * JUG)).toBe('Dá para encher 8 galões de 20 litros.');
    expect(jugsText(2 * JUG)).toBe('Dá para encher 2 galões de 20 litros.');
    expect(jugsText(1.6 * JUG)).toBe('Dá para encher um galão de 20 litros, e ainda sobra.');
    expect(jugsText(0.38 * JUG)).toBe('É 38% de um galão de 20 litros. Foi só o começo.');
    expect(jugsText(10)).toContain('É 1%');
  });
});
