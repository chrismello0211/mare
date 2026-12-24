// Maré — a retrospectiva do ano (1.17.0). Só contas, sem tela: tudo sai do que já está guardado no aparelho, e nada é enviado para lugar nenhum. Quem desenha é o recap-view.js.
import { dayWater, dayTotal, isMet, isWater, addDays, weekStart, dayKey, achievementById, INSIGNIAS } from './core.js';

// A época: do Natal até o fim de janeiro. Na Hoje o convite fica até 10 de janeiro (ou até a pessoa ver); depois disso ela ainda encontra a retrospectiva na Jornada.
export const recapYear = (k) => (k.slice(5) >= '12-25' ? +k.slice(0, 4) : k.slice(5) <= '01-31' ? +k.slice(0, 4) - 1 : 0);
export const recapInvite = (k) => recapYear(k) > 0 && (k.slice(5) >= '12-25' || k.slice(5) <= '01-10');
export const RECAP_MIN = 7; // com menos de uma semana de água registrada no ano ainda não há o que contar

const yearDays = (S, y, today) => Object.keys(S.days || {}).filter((k) => k.slice(0, 5) === y + '-' && k <= today && dayWater(S.days[k]) > 0).sort();
export const recapReady = (S, today) => { const y = recapYear(today); return y > 0 && yearDays(S, y, today).length >= RECAP_MIN ? y : 0; };

// Tudo o que a retrospectiva conta, ou null se ainda há pouco. y = o ano; today = a chave de hoje.
export function recap(S, y, today) {
  const keys = yearDays(S, y, today);
  if (keys.length < RECAP_MIN) return null;
  const mon = {}, hours = [];
  for (let h = 0; h < 24; h++) hours.push(0);
  let ml = 0, met = 0, sips = 0, run = 0, from = '', prev = '', best = { n: 0, from: '', to: '' }, top = { k: '', ml: 0 };
  keys.forEach((k) => {
    const d = S.days[k], w = dayWater(d), m = mon[k.slice(5, 7)] || (mon[k.slice(5, 7)] = { m: +k.slice(5, 7) - 1, met: 0, days: 0, ml: 0 });
    ml += w; m.ml += w; m.days++;
    if (w > top.ml) top = { k: k, ml: w };
    d.entries.forEach((e) => { if (isWater(e)) { sips++; hours[new Date(e.t).getHours()] += e.ml; } });
    if (!isMet(d)) return;
    met++; m.met++;
    if (prev && addDays(prev, 1) === k) run++; else { run = 1; from = k; }
    prev = k;
    if (run > best.n) best = { n: run, from: from, to: k };
  });
  // o mês mais firme: o de mais dias na meta (no empate, o de mais água por dia); só quando há dois meses de verdade para comparar
  const ms = Object.keys(mon).sort().map((m) => mon[m]).filter((m) => m.days >= 3), month = ms.length < 2 ? null : ms.reduce((a, b) => (b.met > a.met || (b.met === a.met && b.ml / b.days > a.ml / a.days) ? b : a));
  const inYear = (ts) => dayKey(new Date(+ts)).slice(0, 5) === y + '-', count = (o, len) => Object.keys(o || {}).filter((k) => k.slice(0, 5) === y + '-' && (!len || k.length === len)).length;
  const end = y + '-12-31' < today ? y + '-12-31' : today;
  return {
    year: y, days: keys.length, ml: ml, met: met, sips: sips, best: best, top: top, month: month && month.met ? month : null,
    hour: sips >= 20 ? hours.indexOf(Math.max.apply(null, hours)) : -1,
    medals: Object.keys(S.achievements || {}).filter((id) => achievementById(id) && inYear(S.achievements[id])).length,
    missions: count(S.missions) + count(S.extras), challenges: count(S.challenges), crewWeeks: count(S.crewWon, 10), crewMonths: count(S.crewWon, 7),
    reef: INSIGNIAS.filter((x) => (S.insignias || {})[x.id] && dayKey(new Date(+S.insignias[x.id])) <= end).map((x) => x.id),
    grid: gridOf(S, keys[0], end),
  };
}
// O ano em quadradinhos, uma coluna por semana (segunda a domingo), a partir da primeira semana com água: -1 = fora do período, 0 = sem água, 1 = começou, 2 = passou da metade, 3 = meta
function gridOf(S, first, end) {
  const cols = [];
  for (let c = weekStart(first); c <= end; c = addDays(c, 7)) {
    const col = [];
    for (let i = 0; i < 7; i++) {
      const k = addDays(c, i), d = S.days[k], t = dayTotal(d);
      col.push(k < first || k > end ? -1 : !t ? 0 : isMet(d) ? 3 : t >= (d.goal || 2000) / 2 ? 2 : 1);
    }
    cols.push(col);
  }
  return cols;
}
// "Dá para encher 8 galões de 20 litros": a água do ano numa medida que se enxerga
export const JUG = 20000;
export function jugsText(ml) {
  const n = Math.floor(ml / JUG);
  return n > 1 ? 'Dá para encher ' + n + ' galões de 20 litros.' : n === 1 ? 'Dá para encher um galão de 20 litros, e ainda sobra.' : 'É ' + Math.max(1, Math.round((ml / JUG) * 100)) + '% de um galão de 20 litros. Foi só o começo.';
}
