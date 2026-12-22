// Maré — avisos da turma (1.2.0), os dois que não nascem de uma amizade:
//   notifyHit    "um amigo bateu a meta de hoje": roda quando o perfil de alguém muda (gatilho onProfile). OPCIONAL: só avisa quem ligou
//                "Avisar quando um amigo bater a meta" em Ajustes (users/{uid}.social.hit = true). Por padrão ninguém recebe, de propósito.
//   sendWeekly   "Resumo da semana da turma": roda de hora em hora (weeklyCrew) e avisa quem está no domingo, entre 19:00 e 19:59 no relógio
//                dele, e não desligou o resumo (users/{uid}.social.week; sem o campo vale ligado). Desde a 1.13.0, quando a turma venceu o
//                desafio da semana, o mesmo aviso ganha UMA frase a mais (a conta é a do app: crewWonOf, abaixo; nunca é um push novo).
//                Desde a 1.14.0, no primeiro domingo depois de um mês fechar, a mesma frase também fala do desafio do MÊS que a turma venceu
//                (monthWonOf, abaixo; as duas viram uma frase só quando a turma venceu as duas coisas).
// Os dois passam por route() (friend-push.js): limite contra repetição, horário de silêncio e FCM. Só o texto e a conta saem daqui.
// A conta da semana é a mesma do app (weekOf em public/js/social.js; tests/crew.test.js compara as duas em milhares de perfis sorteados).
// O desafio da turma usa o MESMO motor do app: functions/core.js é uma cópia idêntica de public/js/core.js (npm run sync:functions; o teste reprova se divergirem).
import { tokensOf, wantsKind, messageOf, weekMessage } from './social-push.js';
import { crewInfo, crewMonthInfo, weekStart, addDays, monthEnd, MONTH_NAMES } from './core.js';
import { route } from './friend-push.js';
import { friendsOf } from './network.js';
import { local, isWeeklyHour } from './clock.js';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEK = 7;
const obj = (x) => (x && typeof x === 'object' ? x : null);
const unique = (l) => Array.from(new Set(l));

/* ---------- a parte pura ---------- */
// O perfil acabou de mostrar a meta batida? before/after = profiles/{uid} antes e depois (null = não existia/foi apagado). Só vale para quem mostra
// o progresso (sh), e só na primeira vez de cada dia (day): publicar o perfil de novo com a meta já batida não repete nada.
export function hitOf(before, after) {
  const A = obj(after), B = obj(before);
  if (!A || A.met !== true || A.sh !== true || typeof A.day !== 'string' || !DAY_RE.test(A.day)) return false;
  return !(B && B.met === true && B.sh === true && B.day === A.day);
}
// Dias entre dois dias 'AAAA-MM-DD' (nunca negativo; 99 se algum não for um dia): igual a daysBetween do app
function daysBetween(a, b) {
  if (!DAY_RE.test(String(a)) || !DAY_RE.test(String(b))) return 99;
  const n = Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  return isFinite(n) ? Math.max(0, n) : 99;
}
const int = (v, lo, hi) => { const n = Math.floor(+v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : lo; };
// Os últimos 7 dias de quem publicou o perfil p, vistos do dia de quem olha (today): quantos bateram a meta (n) e se dá para saber (known).
// Igual a weekOf de public/js/social.js: a máscara wm tem o bit i = o dia (p.day − i); com o perfil parado há alguns dias, a janela anda e os
// dias em que a pessoa não apareceu contam como não batidos. Sem a máscara, em pausa (sh = false) ou com um dia que ainda nem chegou: não conta.
export function weekOf(p, today) {
  const q = obj(p);
  if (!q || q.wm == null || q.sh === false || typeof q.day !== 'string' || !DAY_RE.test(q.day) || daysBetween(today, q.day) > 2) return { n: 0, known: false };
  const m = int(q.wm, 0, 127), shift = daysBetween(q.day, today);
  let n = 0;
  for (let i = shift; i < WEEK; i++) if ((m >> (i - shift)) & 1) n++;
  return { n: n, known: true };
}
// Os 7 dias de p vistos de today, um a um, como weekOf do app (public/js/social.js): days[i] = bateu a meta no dia (today − i). known como em weekOf acima; away = os dias desde o perfil (a conta do desafio da turma
// só inclui quem apareceu nos últimos 3 dias, como crewPeople do app). Fica à parte de weekOf para este continuar devolvendo só { n, known }.
export function weekDays(p, today) {
  const days = [false, false, false, false, false, false, false], q = obj(p);
  if (!q || q.wm == null || q.sh === false || typeof q.day !== 'string' || !DAY_RE.test(q.day) || daysBetween(today, q.day) > 2) return { known: false, days: days, away: 99 };
  const m = int(q.wm, 0, 127), shift = daysBetween(q.day, today);
  for (let i = shift; i < WEEK; i++) if ((m >> (i - shift)) & 1) days[i] = true;
  return { known: true, days: days, away: shift };
}
// O desafio da turma da semana de today, visto por me (1.13.0): o título dele se a turma venceu, senão ''. A conta é a de crewGoal (public/js/social.js): eu primeiro (sem a minha semana, ou seja,
// em pausa, fico de fora), mais os amigos que mostram a semana e apareceram nos últimos 3 dias; a grade é a da semana de segunda a domingo; a vitória pede a conta fechada e eu com a meta batida em algum dia.
// O servidor não vê S.crewWon (as vitórias já guardadas no aparelho): vale só o que os perfis dizem agora, então, no pior caso, a frase deixa de aparecer (nunca aparece uma vitória que o app não dá).
export function crewWonOf(profiles, me, ids, today) {
  const mon = weekStart(today), idx = daysBetween(mon, today), mine = weekDays(profiles.get(me), today);
  if (!mine.known) return '';
  const rows = [mine].concat(ids.filter((id) => id !== me).map((id) => weekDays(profiles.get(id), today)).filter((w) => w.known && w.away <= 3));
  const grid = rows.map((w) => { const r = []; for (let j = 0; j < WEEK; j++) { const rel = idx - j; r.push(rel >= 0 && rel < WEEK && w.days[rel] ? 1 : 0); } return r; });
  const g = crewInfo({}, grid, mon, today);
  return g && g.done ? g.c.t : '';
}
// Os meses (AAAA-MM) e as contas de dias, iguais às de public/js/social.js (1.14.0): o mês anterior ao de k, o seguinte a ym (o dia 1 mais 31 dias sempre cai no mês seguinte), quantos dias tem ym
const ymPrev = (k) => addDays(k.slice(0, 7) + '-01', -1).slice(0, 7);
const ymNext = (ym) => addDays(ym + '-01', 31).slice(0, 7);
const ymLen = (ym) => +monthEnd(ym + '-01').slice(8);
const dayCount = (v) => (typeof v === 'number' && isFinite(v) ? int(v, 0, 31) : null); // contas de dias do mês (mm, mp): de 0 a 31, ou null se não é um número, como o app
// Quantos dias do mês ym ('AAAA-MM') a pessoa p bateu a meta, vistos de today: a mesma conta de monthOf do app (public/js/social.js; tests/crew.test.js compara as duas em milhares de turmas sorteadas). mm conta o mês do dia
// do perfil e mp o mês anterior a esse; null quando não dá para saber (sem os campos, progresso em pausa, um dia que ainda nem chegou, um perfil de mais de um mês depois de ym); se o perfil é de um mês ANTES de ym, 0.
export function monthOf(p, ym, today) {
  const q = obj(p), mm = q ? dayCount(q.mm) : null;
  if (!q || mm == null || q.sh === false || typeof q.day !== 'string' || !DAY_RE.test(q.day) || daysBetween(today, q.day) > 2) return null;
  const pm = q.day.slice(0, 7);
  if (pm === ym) return Math.min(mm, ymLen(ym));
  if (pm === ymNext(ym)) { const mp = dayCount(q.mp); return mp == null ? null : Math.min(mp, ymLen(ym)); }
  return pm < ym ? 0 : null;
}
// O desafio da turma do MÊS que acabou de fechar, visto por me no primeiro domingo do mês novo (1.14.0): { t (o título), m (o nome do mês) } se a turma o venceu, senão null. É a conta de crewMonthDue do app para o mês
// anterior, que só existe nos 7 primeiros dias do mês (o único domingo desses dias é o primeiro: nos outros, null): eu primeiro (sem a minha conta, ou seja, em pausa ou com um app antigo, fico de fora), mais os amigos
// que mostram a conta do mês e apareceram nos últimos 3 dias; a vitória pede a conta fechada e eu com a meta batida em pelo menos CREW_MONTH_MINE dias do mês. O servidor não vê S.crewWon: vale só o que os perfis dizem
// agora, então, no pior caso, a frase deixa de aparecer (nunca aparece uma vitória que o app não dá).
export function monthWonOf(profiles, me, ids, today) {
  if (typeof today !== 'string' || !DAY_RE.test(today) || today.slice(8) > '07') return null;
  const ym = ymPrev(today), mine = monthOf(profiles.get(me), ym, today);
  if (mine == null) return null;
  const counts = [mine];
  ids.filter((id) => id !== me).forEach((id) => {
    const p = profiles.get(id), c = monthOf(p, ym, today);
    if (c != null && daysBetween(p.day, today) <= 3) counts.push(c);
  });
  const g = crewMonthInfo({}, counts, ym, today);
  return g && g.done ? { t: g.c.t, m: MONTH_NAMES[+ym.slice(5, 7) - 1] } : null;
}
// A semana da turma vista por uma pessoa: profiles = Map uid → perfil; ids = ela e os amigos; today = o dia dela. Devolve { hits, total, mine }
// (acertos da turma, de quantos possíveis, e os dela) ou null se não há o que contar: ninguém mais mostra os 7 dias, ou ninguém bateu a meta.
export function weekOfCrew(profiles, me, ids, today) {
  let hits = 0, known = 0, others = 0, mine = null;
  ids.forEach((id) => {
    const w = weekOf(profiles.get(id), today);
    if (!w.known) return;
    known++; hits += w.n;
    if (id === me) mine = w.n; else others++;
  });
  return others && hits ? { hits: hits, total: known * WEEK, mine: mine } : null;
}
// Os nomes de fuso (IANA) em que agora é domingo entre 19:00 e 19:59. A lista vem do próprio Node, mais alguns apelidos que os navegadores ainda
// mandam (o aplicativo grava o fuso que o aparelho informa, e alguns usam o nome antigo).
// O Node lista os nomes "canônicos" do CLDR (Asia/Calcutta, America/Indianapolis…); os navegadores mais novos mandam os nomes primários da IANA
// (Asia/Kolkata, America/Indiana/Indianapolis…) e os mais velhos, os do CLDR. Aqui entram os primários que a lista do Node não tem.
export const ZONES_EXTRA = ['UTC', 'Etc/UTC', 'Etc/GMT', 'GMT', 'Asia/Kolkata', 'Asia/Calcutta', 'Asia/Kathmandu', 'Asia/Katmandu', 'Asia/Ho_Chi_Minh', 'Asia/Saigon',
  'Asia/Yangon', 'Asia/Rangoon', 'Europe/Kyiv', 'Europe/Kiev', 'America/Argentina/Buenos_Aires', 'America/Buenos_Aires', 'Atlantic/Faroe', 'Atlantic/Faeroe',
  'America/Nuuk', 'America/Godthab', 'Pacific/Kanton', 'Pacific/Enderbury', 'America/Ciudad_Juarez', 'Africa/Asmara', 'America/Argentina/Catamarca',
  'America/Argentina/Cordoba', 'America/Argentina/Jujuy', 'America/Argentina/Mendoza', 'America/Atikokan', 'America/Indiana/Indianapolis',
  'America/Kentucky/Louisville', 'Pacific/Chuuk', 'Pacific/Pohnpei'];
export function zonesAt(now) {
  let all = [];
  try { all = Intl.supportedValuesOf('timeZone'); } catch (e) { all = []; }
  return unique(all.concat(ZONES_EXTRA)).filter((tz) => { try { return isWeeklyHour(now, tz); } catch (e) { return false; } });
}

/* ---------- o Firestore ---------- */
const chunks = (l, n) => { const o = []; for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n)); return o; };
async function docsOf(db, path, ids) {
  const out = new Map();
  for (const part of chunks(ids, 300)) {
    const snaps = await db.getAll(...part.map((u) => db.doc(path + '/' + u)));
    snaps.forEach((s, j) => { if (s.exists) out.set(part[j], s.data()); });
  }
  return out;
}
// Avisa quem quer que alguém da turma bateu a meta. ch = { uid, before, after }: o perfil de uid antes e depois. Devolve quantos pushes saíram.
export async function notifyHit(ch, d) {
  if (!hitOf(ch.before, ch.after)) return 0;
  const friends = await friendsOf(d.db, ch.uid);
  if (!friends.length) return 0;
  const users = await docsOf(d.db, 'users', friends); // só quem ligou o aviso e tem aparelho: o resto nem entra na fila de transações
  const to = friends.filter((f) => { const u = users.get(f); return !!u && wantsKind(u, 'hit') && tokensOf(u).length > 0; });
  const m = messageOf({ kind: 'hit', from: ch.uid }, ch.after.nm); // messageOf limpa o nome como o app e usa "Alguém" se não sobrar nada
  let sent = 0;
  for (const part of chunks(to, 6)) {
    const got = await Promise.all(part.map((t) => route({ kind: 'hit', from: ch.uid, to: t }, m, d)
      .catch((e) => { d.log.error('aviso de amigos falhou', { kind: 'hit', err: e && e.message }); return 0; })));
    sent += got.reduce((s, x) => s + x, 0);
  }
  return sent;
}
// O resumo da semana: para cada pessoa que está agora no domingo das 19h. Devolve { seen, sent }.
export async function sendWeekly(d) {
  // profiles: cópia desta rodada (uid → perfil ou null); asked: a leitura de cada perfil (a PROMESSA, e não só o resultado). Antes (até a 1.14.2) só a cópia pronta era consultada, então quem chegava junto, no mesmo grupo de 8,
  // abria a leitura de um perfil que outra pessoa já estava lendo (as pessoas de uma mesma turma recebem o aviso no mesmo domingo, e cada uma pedia os perfis da turma): a conta de leituras mudava de uma rodada para
  // outra. Agora quem chega depois espera a leitura em andamento: cada perfil é lido uma vez só por rodada, e o aviso é o mesmo.
  const now = d.now(), zones = zonesAt(now), out = { seen: 0, sent: 0 }, profiles = new Map(), asked = new Map();
  for (const part of chunks(zones, 30)) { // "in" aceita no máximo 30 valores
    // select: só o fuso, as escolhas de aviso e os aparelhos (o resto do documento da pessoa, que pode ser grande, nem sai do Firestore)
    const snap = await d.db.collection('users').where('tz', 'in', part).select('tz', 'social', 'fcm').get();
    const docs = snap.docs.filter((x) => wantsKind(x.data(), 'week') && tokensOf(x.data()).length > 0);
    out.seen += snap.size;
    for (const group of chunks(docs, 8)) {
      const got = await Promise.all(group.map(async (doc) => {
        try {
          const friends = await friendsOf(d.db, doc.id);
          if (!friends.length) return 0;
          const ids = [doc.id].concat(friends), need = ids.filter((u) => !asked.has(u)); // tudo isto, até o `await`, roda sem ninguém passar na frente: nenhum perfil é pedido por duas pessoas
          if (need.length) {
            const read = docsOf(d.db, 'profiles', need).then((have) => { need.forEach((u) => { profiles.set(u, have.get(u) || null); }); });
            need.forEach((u) => { asked.set(u, read); });
            read.catch(() => { need.forEach((u) => { if (asked.get(u) === read) asked.delete(u); }); }); // uma leitura que falhou não fica valendo: quem vier depois tenta de novo
          }
          await Promise.all(ids.map((u) => asked.get(u)));
          const day = local(now, doc.data().tz).day, w = weekOfCrew(profiles, doc.id, ids, day);
          if (!w) return 0;
          const mw = monthWonOf(profiles, doc.id, ids, day); // só no primeiro domingo do mês, e só se a turma venceu o mês que fechou
          return await route({ kind: 'week', from: 'crew', to: doc.id }, weekMessage(Object.assign({}, w, { won: crewWonOf(profiles, doc.id, ids, day), monthWon: mw ? mw.t : '', month: mw ? mw.m : '' })), d);
        } catch (e) { d.log.error('resumo da semana falhou', { err: e && e.message }); return 0; }
      }));
      out.sent += got.reduce((s, x) => s + x, 0);
    }
  }
  d.log.info('resumo da semana', Object.assign({ zones: zones.length }, out));
  return out;
}
