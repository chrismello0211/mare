// Maré — os dois avisos opcionais da turma (1.2.0), de ponta a ponta no servidor:
//   notifyHit   "Fulano bateu a meta de hoje": só para quem ligou "Avisar quando um amigo bater a meta" (users/{uid}.social.hit = true).
//   sendWeekly  "Resumo da semana da turma": domingo, 19h no relógio de cada um, para quem não desligou (users/{uid}.social.week).
// Roda o código de verdade (functions/crew-push.js, friend-push.js e network.js) com o Admin SDK contra o emulador do Firestore, um FCM de mentira
// e um relógio nosso; a última parte usa o index.js que o firebase deploy publica. A conta pura (hitOf, weekOf, weekOfCrew, zonesAt) está em
// tests/crew.test.js. Rodar: npm run test:rules. Precisa do Admin SDK da pasta functions/ (cd functions && npm install); sem ele, são pulados.
import { test, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { serverEnv, U, T0, TODAY, MIN, HOUR, DAY } from '../helpers/server-env.js';
import { notifyHit, sendWeekly, zonesAt } from '../../functions/crew-push.js';
import { flushQueue } from '../../functions/friend-push.js';

const E = serverEnv('demo-mare-crewpush');
E.setup();
const NB = String.fromCharCode(160); // o espaço que não quebra, antes do emoji
const ANA = U('ana'), BIA = U('bia'), CAIO = U('caio'), DUDA = U('duda'), EDU = U('edu'), FABI = U('fabi'), GUI = U('gui'), HELO = U('helo');
const NAMES = { [ANA]: 'Ana', [BIA]: 'Bia', [CAIO]: 'Caio', [DUDA]: 'Duda', [EDU]: 'Edu', [FABI]: 'Fabi', [GUI]: 'Gui', [HELO]: 'Helô' };
const ON = (extra) => Object.assign({ social: { hit: true } }, E.AWAKE, extra || {}); // quem ligou o aviso de meta; nunca dorme (os testes de silêncio têm o seu)
const prof = (over) => Object.assign({ v: 1, nm: 'Ana', mc: 'concha', ins: ['concha'], pct: 100, met: true, st: 3, day: TODAY, sh: true, gl: 2000, wm: 1 }, over || {});
const wasNot = (over) => prof(Object.assign({ pct: 80, met: false }, over || {})); // o mesmo perfil, um instante antes de a meta ser batida
const hit = (uid, over, before) => notifyHit({ uid: uid, before: before === undefined ? wasNot() : before, after: prof(over) }, E.deps());
const team = async (list, over) => { const names = {}; list.forEach((u) => { names[u] = NAMES[u]; }); await E.crew(names, over); };
// O banco do Admin SDK contando as transações que se abrem: cada aviso entregue (ou barrado lá dentro) abre uma. Prova que quem não vai receber nem
// chega a pedir uma: a conta é feita antes, porque numa turma de 31 pessoas seriam 30 transações a cada meta batida só para ouvir "desligado".
function countTx() {
  const c = { n: 0 };
  c.db = new Proxy(E.adb, { get(t, k) {
    if (k === 'runTransaction') return (...a) => { c.n++; return t.runTransaction(...a); };
    const v = t[k];
    return typeof v === 'function' ? v.bind(t) : v;
  } });
  return c;
}
// Um objeto do Admin SDK (a coleção, a consulta, o resultado…) que anota as chamadas e os campos de cada documento lido, sem mudar nada do que ele faz
function trace(x, log, path) {
  if (!x || (typeof x !== 'object' && typeof x !== 'function')) return x;
  if (Array.isArray(x.docs)) log.snaps.push(x.docs.map((d) => Object.keys(d.data()).sort()));
  return new Proxy(x, { get(t, k) {
    const v = t[k];
    if (typeof v !== 'function') return v;
    return (...a) => {
      const p = path + '.' + String(k), r = v.apply(t, a);
      log.calls.push([p, a]);
      return r && typeof r.then === 'function' ? r.then((y) => trace(y, log, p)) : trace(r, log, p);
    };
  } });
}
// Carimbos do Firestore em milissegundos
const SUN = Date.UTC(2026, 9, 25, 22, 30, 0); // domingo, 25/10/2026, 22:30 em Greenwich = 19:30 em Fortaleza e em São Paulo
const SUNDAY = '2026-10-25';

/* ============================== meta batida ============================== */
E.suite('notifyHit: "um amigo bateu a meta de hoje" (opcional)', () => {
  test('só quem ligou o aviso, tem aparelho e não desligou os avisos recebe; quem bateu a meta e quem não é amigo, não', async () => {
    await team([ANA, BIA, CAIO, DUDA, EDU, FABI, GUI]);
    await E.phone(ANA, 1, ON()); // quem bateu a meta nunca é avisado de si
    await E.phone(BIA, 1, ON()); // ligou: recebe
    await E.phone(CAIO, 1, ON({ social: { hit: false } })); // desligou
    await E.phone(DUDA, 1, E.AWAKE); // nunca mexeu: por padrão ninguém recebe
    await E.phone(EDU, 1, ON({ social: { hit: true, push: false } })); // desligou TODOS os avisos dos amigos
    await E.phone(FABI, 0, ON()); // ligou, mas não tem aparelho
    // Gui é da turma e nem tem users/{uid}
    await E.profile(HELO, 'Helô'); await E.phone(HELO, 1, ON()); // Helô liga o aviso, mas não é da turma
    expect(await hit(ANA)).toBe(1);
    expect(E.fcm.calls).toHaveLength(1);
    expect(E.lastTo(BIA)).toMatchObject({ tokens: [E.tokenOf(BIA)], webpush: { headers: { Urgency: 'high', TTL: '10800' } },
      data: { kind: 'friend', ev: 'hit', tag: 'mare-turma-meta', url: './?tab=friends', title: 'Ana bateu a meta de hoje' + NB + '🎉', body: 'Que tal mandar um parabéns? Toque para ver a turma.' } });
  });

  test('só quem vai receber chega a abrir uma transação: sem o aviso ligado, com os avisos desligados ou sem aparelho, nem entra na fila de envios', async () => {
    await team([ANA, BIA, CAIO, DUDA, EDU, FABI, GUI]);
    await E.phone(BIA, 1, ON()); // a única que recebe
    await E.phone(CAIO, 1, ON({ social: { hit: false } }));
    await E.phone(DUDA, 1, E.AWAKE); // nunca mexeu
    await E.phone(EDU, 1, ON({ social: { hit: true, push: false } }));
    await E.phone(FABI, 0, ON()); // ligou, mas perdeu o aparelho
    // Gui nem tem users/{uid}
    const spy = countTx();
    expect(await notifyHit({ uid: ANA, before: wasNot(), after: prof() }, E.deps({ db: spy.db }))).toBe(1);
    expect(spy.n).toBe(1);
    expect(E.logOf('desligado')).toHaveLength(0);
    expect(E.logOf('sem aparelho')).toHaveLength(0);
  });

  test('o nome é o do perfil que acabou de ser publicado, limpo como o app limpa (e "Alguém" se não houver nome)', async () => {
    await team([ANA, BIA]); await E.phone(BIA, 1, ON());
    await hit(ANA, { nm: 'Ana<b>' + String.fromCharCode(0x200B) });
    expect(E.titles(BIA)).toEqual(['Anab bateu a meta de hoje' + NB + '🎉']);
    await E.adb.doc('pushlog/' + BIA).delete();
    await hit(ANA, { nm: undefined });
    expect(E.titles(BIA)[1]).toBe('Alguém bateu a meta de hoje' + NB + '🎉');
  });

  test('só avisa na primeira vez do dia em que a meta aparece batida, e só de quem mostra o progresso', async () => {
    await team([ANA, BIA]); await E.phone(BIA, 1, ON());
    const done = { met: true, pct: 100, sh: true, day: TODAY };
    expect(await hit(ANA, {}, prof(done))).toBe(0); // publicou de novo com a meta já batida hoje
    expect(await hit(ANA, { sh: false }, wasNot())).toBe(0); // pausou o compartilhamento
    expect(await hit(ANA, { met: false, pct: 90 }, wasNot())).toBe(0); // ainda não bateu
    expect(await hit(ANA, {}, null)).toBe(1); // primeiro perfil já com a meta batida
    expect(E.sentTo(BIA)).toHaveLength(1);
    await E.adb.doc('pushlog/' + BIA).delete();
    expect(await hit(ANA, { day: '2026-10-20' }, prof({ day: TODAY }))).toBe(1); // a meta batida de OUTRO dia conta como novidade
    expect(await hit(ANA, { day: 'ontem' }, wasNot())).toBe(0); // dia que não é um dia
  });

  test('a mesma pessoa bater a meta de novo em menos de 12 horas não avisa outra vez (o limite segura); passadas as 12 horas, avisa', async () => {
    await team([ANA, BIA]); await E.phone(BIA, 1, ON());
    expect(await hit(ANA)).toBe(1);
    E.clock.t = E.at(11, 59);
    expect(await hit(ANA)).toBe(0);
    expect(E.logOf('repetido')).toHaveLength(1);
    E.clock.t = E.at(12);
    expect(await hit(ANA)).toBe(1);
    expect(E.sentTo(BIA)).toHaveLength(2);
  });

  test('vários amigos batem a meta: um aviso para cada um, todos com o mesmo tag (o novo troca o anterior na tela)', async () => {
    await team([ANA, BIA, CAIO]); await E.phone(CAIO, 1, ON());
    await hit(ANA); await hit(BIA, { nm: 'Bia' });
    expect(E.titles(CAIO)).toEqual(['Ana bateu a meta de hoje' + NB + '🎉', 'Bia bateu a meta de hoje' + NB + '🎉']);
    expect(E.sentTo(CAIO).map((c) => c.data.tag)).toEqual(['mare-turma-meta', 'mare-turma-meta']);
  });

  test('quem está dormindo recebe ao acordar, se a meta ainda é de hoje (4 horas); se acordar tarde, o aviso já venceu', async () => {
    await team([ANA, BIA, CAIO]);
    await E.phone(BIA, 1, { social: { hit: true }, wake: '13:00', sleep: '23:00' }); // às 11h dela está dormindo; acorda às 13h (daqui a 2 h)
    await E.phone(CAIO, 1, { social: { hit: true }, wake: '20:00', sleep: '22:00' }); // acorda às 20h (daqui a 9 h)
    expect(await hit(ANA)).toBe(0);
    expect(E.sentTo(BIA)).toHaveLength(0);
    expect((await E.pushq(BIA)).items.map((x) => [x.k, x.tag])).toEqual([['hit', 'mare-turma-meta']]);
    expect((await E.pushq(BIA)).due).toBe(E.at(2));
    E.clock.t = E.at(2, 1);
    expect(await flushQueue(BIA, E.deps())).toBe(1);
    expect(E.lastTo(BIA).data).toMatchObject({ ev: 'hit', title: 'Ana bateu a meta de hoje' + NB + '🎉' });
    E.clock.t = E.at(9, 1);
    expect(await flushQueue(CAIO, E.deps())).toBe(0);
    expect(E.logOf('vencidos')).toHaveLength(1);
    expect(E.sentTo(CAIO)).toHaveLength(0);
    expect(await E.pushq(CAIO)).toBeNull();
  });

  test('o aviso de meta que esperou o silêncio vale 4 horas: quem acorda 3 h 59 min depois recebe; 4 h 01 min depois, já venceu', async () => {
    await team([ANA, BIA, CAIO]);
    await E.phone(BIA, 1, { social: { hit: true }, wake: '14:59', sleep: '23:00' }); // às 11h dela está dormindo
    await E.phone(CAIO, 1, { social: { hit: true }, wake: '15:01', sleep: '23:00' });
    expect(await hit(ANA)).toBe(0);
    expect((await E.pushq(BIA)).due).toBe(E.at(3, 59));
    expect((await E.pushq(CAIO)).due).toBe(E.at(4, 1));
    E.clock.t = E.at(3, 59);
    expect(await flushQueue(BIA, E.deps())).toBe(1);
    E.clock.t = E.at(4, 1);
    expect(await flushQueue(CAIO, E.deps())).toBe(0);
    expect(E.logOf('vencidos')).toHaveLength(1);
    expect(E.sentTo(CAIO)).toHaveLength(0);
  });

  test('um amigo que o FCM recusa não impede os outros; o erro vai para o registro', async () => {
    await team([ANA, BIA, CAIO, DUDA]);
    for (const u of [BIA, CAIO, DUDA]) await E.phone(u, 1, ON());
    E.fcm.failFor = (t) => t === E.tokenOf(CAIO);
    expect(await hit(ANA)).toBe(2);
    expect(E.titles(BIA)).toHaveLength(1); expect(E.titles(DUDA)).toHaveLength(1); expect(E.titles(CAIO)).toHaveLength(0);
    expect(E.errors().map((l) => [l.m, l.kind])).toEqual([['aviso de amigos falhou', 'hit']]);
  });

  test('sem amigos, ou com amigos que nem ligaram o aviso: nada é enviado', async () => {
    await team([ANA]);
    expect(await hit(ANA)).toBe(0);
    await team([BIA, CAIO]); await E.link(ANA, BIA); await E.phone(BIA, 1, E.AWAKE);
    expect(await hit(ANA)).toBe(0);
    expect(E.fcm.calls).toHaveLength(0);
  });

  test('a mesma pessoa com dois aparelhos recebe um envio só, com os dois', async () => {
    await team([ANA, BIA]); await E.phone(BIA, 2, ON());
    await hit(ANA);
    expect(E.sentTo(BIA)).toHaveLength(1);
    expect(E.sentTo(BIA)[0].tokens).toEqual([E.tokenOf(BIA, 1), E.tokenOf(BIA, 2)]);
  });

  test('uma turma cheia (31 pessoas): os 30 amigos que ligaram o aviso recebem, cada um o seu', async () => {
    const L = Array.from({ length: 31 }, (_, i) => U('t' + String(i + 1).padStart(2, '0')));
    const ops = [];
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const id = E.pid(L[i], L[j]), m = id.split('_'); ops.push(['friendships/' + id, E.activeDoc(m[0], m[1])]); }
    for (let i = 0; i < ops.length; i += 400) { const b = E.adb.batch(); ops.slice(i, i + 400).forEach((o) => { b.set(E.adb.doc(o[0]), o[1]); }); await b.commit(); }
    for (const u of L.slice(1)) await E.phone(u, 1, ON());
    expect(await hit(L[0])).toBe(30);
    expect(E.fcm.calls).toHaveLength(30);
    expect(new Set(E.fcm.calls.map((c) => c.tokens[0])).size).toBe(30);
  });

  test('de ponta a ponta com o app: o perfil que a pessoa publica com a meta batida avisa quem ligou o aviso', async () => {
    const A = E.person('Ana', ANA), B = E.person('Bia', BIA);
    await E.join(A); const code = await E.join(B);
    await E.phone(BIA, 1, ON());
    await A.sc.request(code); await B.sc.accept(ANA);
    const ref = E.adb.doc('profiles/' + ANA), was = (await ref.get()).data();
    await A.sc.publish(Object.assign(A.payload(), { pct: 100, met: true, st: 1 }), true); // a pessoa bateu a meta: o app publica o perfil (pelas regras de verdade)
    const now = (await ref.get()).data();
    expect(now).toMatchObject({ met: true, nm: 'Ana' });
    expect(await notifyHit({ uid: ANA, before: was, after: now }, E.deps())).toBe(1);
    expect(E.lastTo(BIA).data).toMatchObject({ ev: 'hit', title: 'Ana bateu a meta de hoje' + NB + '🎉' });
    // publicar o mesmo perfil de novo não avisa de novo
    expect(await notifyHit({ uid: ANA, before: now, after: now }, E.deps())).toBe(0);
  });
});

/* ============================== resumo da semana ============================== */
// Cada pessoa da lista com perfil (dia SUNDAY e a máscara dos 7 dias em wm[uid]) e aparelho (user[uid] = campos extras de users/{uid}: tz, social…)
async function weekCrew(list, wm, user) {
  const over = {};
  list.forEach((u) => { over[u] = { day: SUNDAY, wm: wm && wm[u] != null ? wm[u] : 0 }; });
  await team(list, over);
  for (const u of list) await E.phone(u, 1, Object.assign({}, user && user[u]));
}
// O mesmo, para o mês: cada pessoa com perfil do dia day (JAN3 se não disser), a máscara wm[uid] (só o domingo, 1, se não disser: a turma não vence a semana), mm = 1 e mp[uid] = os dias do mês anterior
async function monthCrew(list, mp, wm, user, day) {
  const over = {};
  list.forEach((u) => { over[u] = { day: day || JAN3, wm: wm && wm[u] != null ? wm[u] : 1, mm: 1, mp: mp && mp[u] != null ? mp[u] : 0 }; });
  await team(list, over);
  for (const u of list) await E.phone(u, 1, Object.assign({}, user && user[u]));
}
// Desde a 1.13.0, quando a turma venceu o desafio da semana, o aviso ganha UMA frase a mais (WON), logo depois da conta e antes do convite. A semana de 19/10/2026 é a do "Todos a bordo" (cada
// pessoa bate a meta em pelo menos 3 dias) e a de 26/10/2026, a da "Turma cheia"; quem sorteia o desafio é o motor do app (functions/core.js), e tests/crew-challenge.test.js trava essas escolhas.
const WON = (t) => ' A turma venceu o desafio da semana: ' + t + '.';
// Desde a 1.14.0, no primeiro domingo do mês o aviso também fala do desafio do MÊS que fechou (a mesma frase única: só o mês, ou a semana e o mês juntos). O primeiro é o de 3/1/2027 (domingo; 19h30 em Fortaleza = 22h30 em
// Greenwich), que fecha dezembro de 2026, o mês da "Turma firme" (17 dos 31 dias, a maior parte da turma). Cada perfil traz mm (os dias do mês do perfil até o dia dele) e mp (os do mês anterior: a conta que o servidor lê).
const JAN3 = '2027-01-03', JAN3_AT = Date.UTC(2027, 0, 3, 22, 30, 0);
const MONTH_WON = (t, m) => ' A turma venceu o desafio do mês de ' + m + ': ' + t + '.';
const BOTH_WON = (w, t, m) => ' A turma venceu o desafio da semana (' + w + ') e o do mês de ' + m + ' (' + t + ').';
const sentence = (won, monthWon, month) => (won && monthWon ? BOTH_WON(won, monthWon, month) : won ? WON(won) : monthWon ? MONTH_WON(monthWon, month) : '');
const BODY = (hits, mine, won, monthWon, month) => 'A turma bateu a meta ' + (hits === 1 ? '1 vez' : hits + ' vezes') + ' nos últimos 7 dias.' + (mine ? ' Você bateu em ' + (mine === 1 ? '1 dia' : mine + ' dias') + '.' : '') + sentence(won, monthWon, month) + ' Toque para ver a turma.';
const PERFECT = (won, monthWon, month) => 'Semana perfeita! Todo mundo bateu a meta todos os dias.' + sentence(won, monthWon, month);
const TITLE = 'Resumo da semana da turma' + NB + '🌊';

E.suite('sendWeekly: "resumo da semana da turma" (domingo, 19h, no relógio de cada um)', () => {
  test('só quem está no domingo, entre 19h e 19h59, no relógio dele, recebe: Fortaleza e São Paulo sim; Nova York, Lisboa e Tóquio, não', async () => {
    const all = [ANA, BIA, CAIO, DUDA, EDU];
    await weekCrew(all, { [ANA]: 7, [BIA]: 7, [CAIO]: 7, [DUDA]: 7, [EDU]: 7 }, {
      [ANA]: { tz: 'America/Fortaleza' }, [BIA]: { tz: 'America/Sao_Paulo' }, [CAIO]: { tz: 'America/New_York' }, [DUDA]: { tz: 'Europe/Lisbon' }, [EDU]: { tz: 'Asia/Tokyo' } });
    for (const u of all) await E.adb.doc('users/' + u).update(E.AWAKE);
    E.clock.t = SUN;
    expect(await sendWeekly(E.deps())).toEqual({ seen: 2, sent: 2 });
    expect(E.titles(ANA)).toEqual([TITLE]);
    expect(E.titles(BIA)).toEqual([TITLE]);
    expect([CAIO, DUDA, EDU].map((u) => E.sentTo(u).length)).toEqual([0, 0, 0]);
    expect(E.lastTo(ANA)).toMatchObject({ webpush: { headers: { Urgency: 'high', TTL: '43200' } },
      data: { kind: 'friend', ev: 'week', tag: 'mare-turma-semana', url: './?tab=friends', title: TITLE, body: BODY(15, 3, 'Todos a bordo') } }); // 5 pessoas × 3 dias; ela bateu 3; as 5 têm 3 dias: a turma venceu
    expect(E.logs.find((l) => l.m === 'resumo da semana')).toMatchObject({ seen: 2, sent: 2 });
  });

  test('a hora certa é do início (19:00:00) ao fim (19:59:59) do domingo; um segundo antes, um segundo depois, outro dia: nada', async () => {
    await weekCrew([ANA, BIA], { [ANA]: 7, [BIA]: 7 }, { [ANA]: E.AWAKE });
    const cases = [['domingo 18:59:59', Date.UTC(2026, 9, 25, 21, 59, 59), false], ['domingo 19:00:00', Date.UTC(2026, 9, 25, 22, 0, 0), true], ['domingo 19:59:59', Date.UTC(2026, 9, 25, 22, 59, 59), true],
      ['domingo 20:00:00', Date.UTC(2026, 9, 25, 23, 0, 0), false], ['sábado 19:30', Date.UTC(2026, 9, 24, 22, 30, 0), false], ['segunda 19:30', Date.UTC(2026, 9, 26, 22, 30, 0), false],
      ['domingo meio-dia', Date.UTC(2026, 9, 25, 15, 0, 0), false]];
    for (const c of cases) {
      await E.adb.doc('pushlog/' + ANA).delete();
      E.clock.t = c[1];
      const before = E.sentTo(ANA).length;
      await sendWeekly(E.deps());
      expect([c[0], E.sentTo(ANA).length - before]).toEqual([c[0], c[2] ? 1 : 0]);
    }
  });

  test('o texto conta só quem mostra os 7 dias: a turma bateu N vezes e você bateu M dias; perfil de alguns dias atrás ainda conta o que cabe na semana', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 7, [BIA]: 3, [CAIO]: 0 }, { [ANA]: E.AWAKE });
    await E.adb.doc('profiles/' + BIA).update({ day: '2026-10-23', wm: 3 }); // Bia não publica desde sexta: os dois dias dela (sex e qui) ainda estão na semana
    await E.adb.doc('profiles/' + CAIO).update({ sh: false, wm: null, pct: null }); // Caio não mostra o progresso: fora da conta
    E.clock.t = SUN;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(5, 3)); // Ana 3 + Bia 2; Caio não conta
  });

  test('semana perfeita: todo mundo bateu a meta todos os dias', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 127, [BIA]: 127, [CAIO]: 127 }, { [ANA]: E.AWAKE });
    E.clock.t = SUN;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe('Semana perfeita! Todo mundo bateu a meta todos os dias.' + WON('Todos a bordo')); // 7 dias por pessoa também fecha o "Todos a bordo"
  });

  test('a frase do desafio da turma (1.13.0): só quando a turma venceu a semana, no mesmo aviso e com o título do desafio; um dia a menos de uma pessoa e ela some', async () => {
    // a semana de 19/10/2026 é a do "Todos a bordo": cada pessoa da turma bate a meta em pelo menos 3 dias
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 7, [BIA]: 7, [CAIO]: 3 }, { [ANA]: E.AWAKE });
    E.clock.t = SUN;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(8, 3)); // Caio tem só 2 dias: a turma ainda não venceu, e o aviso é o de sempre
    await E.adb.doc('pushlog/' + ANA).delete();
    await E.adb.doc('profiles/' + CAIO).update({ wm: 7 }); // o terceiro dia de Caio
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(9, 3, 'Todos a bordo'));
    expect(E.sentTo(ANA)).toHaveLength(2); // um aviso por rodada: a vitória é só uma frase dentro do resumo, nunca um aviso à parte
    expect(E.sentTo(ANA).map((m) => m.data.tag)).toEqual(['mare-turma-semana', 'mare-turma-semana']);
  });

  test('a frase espera por mim: com os outros em dia e eu sem nenhum dia na meta, o aviso é o de sempre (o app diz "falta você"); com os meus 3 dias, ela sai', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 0, [BIA]: 127, [CAIO]: 127 }, { [ANA]: E.AWAKE });
    E.clock.t = SUN;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(14, 0)); // sem "você bateu" e sem a vitória
    await E.adb.doc('pushlog/' + ANA).delete();
    await E.adb.doc('profiles/' + ANA).update({ wm: 7 }); // três dias meus: agora cada pessoa tem 3 ou mais
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(17, 3, 'Todos a bordo'));
  });

  test('a frase do desafio não lê nada a mais do Firestore: só os perfis da turma que o resumo já lia (no máximo os da turma, uma vez por pessoa que recebe), e nenhum de fora dela', async () => {
    const four = [ANA, BIA, CAIO, DUDA];
    await weekCrew(four, { [ANA]: 7, [BIA]: 7, [CAIO]: 7, [DUDA]: 7 }, { [ANA]: E.AWAKE, [BIA]: E.AWAKE, [CAIO]: E.AWAKE, [DUDA]: E.AWAKE });
    E.clock.t = SUN;
    const paths = [];
    const db = new Proxy(E.adb, { get(t, k) {
      if (k === 'doc') return (path) => { paths.push(path); return t.doc(path); };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    } });
    expect(await sendWeekly(E.deps({ db: db }))).toMatchObject({ seen: 4, sent: 4 });
    four.forEach((u) => expect(E.lastTo(u).data.body).toBe(BODY(12, 3, 'Todos a bordo')));
    const reads = paths.filter((x) => x.indexOf('profiles/') === 0), crew = four.map((u) => 'profiles/' + u);
    expect(reads.slice().sort()).toEqual(crew.slice().sort()); // todo perfil da turma foi lido, e só eles, UMA vez cada (1.15.0): as quatro pessoas recebem juntas e esperam a mesma leitura (a conta da vitória usa os mesmos perfis, sem ler outra vez)
  });

  test('a frase do mês (1.14.0): no primeiro domingo do mês, só quando a turma venceu o mês que fechou, no mesmo aviso; um dia a menos de uma pessoa e ela some', async () => {
    // dezembro de 2026 é o da "Turma firme": a maior parte da turma bate a meta em 17 dos 31 dias (3 pessoas pedem 2 com 17 ou mais)
    await monthCrew([ANA, BIA, CAIO], { [ANA]: 31, [BIA]: 16, [CAIO]: 16 }, null, { [ANA]: E.AWAKE });
    E.clock.t = JAN3_AT;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(3, 1)); // só a Ana chega aos 17 dias: o aviso é o de sempre
    await E.adb.doc('pushlog/' + ANA).delete();
    await E.adb.doc('profiles/' + BIA).update({ mp: 17 }); // o 17º dia de Bia: 2 das 3 pessoas
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(3, 1, null, 'Turma firme', 'dezembro'));
    expect(E.lastTo(ANA).data.body).toBe('A turma bateu a meta 3 vezes nos últimos 7 dias. Você bateu em 1 dia. A turma venceu o desafio do mês de dezembro: Turma firme. Toque para ver a turma.');
    expect(E.sentTo(ANA)).toHaveLength(2); // um aviso por rodada: a vitória é só uma frase dentro do resumo, nunca um aviso à parte
    expect(E.sentTo(ANA).map((m) => m.data.tag)).toEqual(['mare-turma-semana', 'mare-turma-semana']);
    expect(E.sentTo(ANA).map((m) => m.data.title)).toEqual([TITLE, TITLE]);
  });

  test('a semana e o mês vencidos juntos: as duas viram uma frase só, no mesmo aviso (a semana de 28/12/2026 é a do "Todos a bordo", cada pessoa em pelo menos 3 dias)', async () => {
    await monthCrew([ANA, BIA, CAIO], { [ANA]: 31, [BIA]: 20, [CAIO]: 17 }, { [ANA]: 127, [BIA]: 127, [CAIO]: 127 }, { [ANA]: E.AWAKE });
    E.clock.t = JAN3_AT;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(PERFECT('Todos a bordo', 'Turma firme', 'dezembro'));
    expect(E.lastTo(ANA).data.body).toBe('Semana perfeita! Todo mundo bateu a meta todos os dias. A turma venceu o desafio da semana (Todos a bordo) e o do mês de dezembro (Turma firme).');
    await E.adb.doc('pushlog/' + ANA).delete();
    await E.adb.doc('profiles/' + BIA).update({ wm: 126 }); // Bia não bateu no domingo (6 dias, de segunda a sábado): a semana deixa de ser perfeita, mas as duas vitórias continuam
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(20, 7, 'Todos a bordo', 'Turma firme', 'dezembro'));
    expect(E.sentTo(ANA)).toHaveLength(2);
  });

  test('eu preciso ter batido a meta em pelo menos 4 dias de dezembro: com a conta fechada só pelos outros, o aviso é o de sempre (o app diz "falta você"); com os meus 4 dias, a frase sai', async () => {
    await monthCrew([ANA, BIA, CAIO], { [ANA]: 3, [BIA]: 31, [CAIO]: 31 }, null, { [ANA]: E.AWAKE });
    E.clock.t = JAN3_AT;
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(3, 1)); // os outros dois fecham a conta, e eu tenho 3 dias
    await E.adb.doc('pushlog/' + ANA).delete();
    await E.adb.doc('profiles/' + ANA).update({ mp: 4 });
    await sendWeekly(E.deps());
    expect(E.lastTo(ANA).data.body).toBe(BODY(3, 1, null, 'Turma firme', 'dezembro'));
  });

  test('só no primeiro domingo do mês (dias 1 a 7): nos outros domingos e antes da estreia o aviso é o de sempre, mesmo com o mês perfeito; no primeiro de fevereiro a frase é a de janeiro (outra regra, outro nome)', async () => {
    const run = async (day, at, mp) => {
      await E.adb.doc('pushlog/' + ANA).delete();
      await monthCrew([ANA, BIA, CAIO], mp, null, { [ANA]: E.AWAKE }, day);
      E.clock.t = at;
      await sendWeekly(E.deps());
      return E.lastTo(ANA).data.body;
    };
    const perfect = { [ANA]: 31, [BIA]: 31, [CAIO]: 31 };
    expect(await run('2027-01-10', Date.UTC(2027, 0, 10, 22, 30, 0), perfect)).toBe(BODY(3, 1)); // o segundo domingo de janeiro: a frase já passou
    expect(await run('2027-01-31', Date.UTC(2027, 0, 31, 22, 30, 0), perfect)).toBe(BODY(3, 1)); // o último
    expect(await run('2026-12-06', Date.UTC(2026, 11, 6, 22, 30, 0), perfect)).toBe(BODY(3, 1)); // o primeiro domingo de dezembro de 2026 fecha novembro, que não teve desafio da turma
    expect(await run(JAN3, JAN3_AT, perfect)).toBe(BODY(3, 1, null, 'Turma firme', 'dezembro')); // e este é o primeiro de verdade
    // 7/2/2027 fecha janeiro, o mês do "Quase todos a bordo": cada pessoa da turma bate a meta em pelo menos 14 dos 31 dias
    const FEB7 = Date.UTC(2027, 1, 7, 22, 30, 0);
    expect(await run('2027-02-07', FEB7, { [ANA]: 14, [BIA]: 14, [CAIO]: 14 })).toBe(BODY(3, 1, null, 'Quase todos a bordo', 'janeiro'));
    expect(await run('2027-02-07', FEB7, { [ANA]: 14, [BIA]: 14, [CAIO]: 13 })).toBe(BODY(3, 1)); // um dia a menos de uma pessoa
  });

  test('a frase do mês não lê nada a mais do Firestore: o mesmo resumo, no primeiro domingo do mês e no seguinte, abre exatamente os mesmos documentos, e só os perfis da turma', async () => {
    const four = [ANA, BIA, CAIO, DUDA], awake = {};
    four.forEach((u) => { awake[u] = E.AWAKE; });
    const pass = async (day, at) => {
      await monthCrew(four, { [ANA]: 31, [BIA]: 31, [CAIO]: 31, [DUDA]: 31 }, null, awake, day);
      await team([EDU], { [EDU]: { day: day, wm: 127, mm: 1, mp: 31 } }); // alguém de fora da turma, com perfil
      for (const u of four) await E.adb.doc('pushlog/' + u).delete();
      E.clock.t = at;
      const paths = [];
      const db = new Proxy(E.adb, { get(t, k) {
        if (k === 'doc') return (path) => { paths.push(path); return t.doc(path); };
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      } });
      expect(await sendWeekly(E.deps({ db: db }))).toMatchObject({ seen: 4, sent: 4 });
      return { paths: paths.slice().sort(), bodies: four.map((u) => E.lastTo(u).data.body) };
    };
    const first = await pass(JAN3, JAN3_AT), second = await pass('2027-01-10', Date.UTC(2027, 0, 10, 22, 30, 0));
    first.bodies.forEach((b) => expect(b).toBe(BODY(4, 1, null, 'Turma firme', 'dezembro')));
    second.bodies.forEach((b) => expect(b).toBe(BODY(4, 1))); // o segundo domingo: o mesmo aviso, sem a frase
    // Os mesmos documentos abertos, com ou sem a frase do mês. Até a 1.14.2 os perfis eram a exceção só na CONTAGEM (nos documentos, não): as quatro pessoas recebem ao mesmo tempo e cada uma pedia os perfis que a cópia da rodada ainda não tinha,
    // então quantas pediam antes de a cópia encher (3 ou 4) mudava de uma rodada para outra, com ou sem a frase (o teste chegou a falhar uma rodada em quatro; foi achado na verificação da 1.14.1, e a conta ficou com um teto). Desde a 1.15.0
    // a rodada guarda a leitura em andamento de cada perfil e quem chega junto espera por ela: a lista inteira é a mesma em toda rodada, um perfil da turma por documento
    const prof = (x) => x.indexOf('profiles/') === 0, rest = (r) => r.paths.filter((x) => !prof(x)), reads = (r) => r.paths.filter(prof), crew = four.map((u) => 'profiles/' + u).sort();
    expect(rest(first)).toEqual(rest(second)); // todos os outros documentos (avisos, usuários, amizades...): os mesmos, nas mesmas quantidades
    [first, second].forEach((r) => {
      expect(reads(r).slice().sort()).toEqual(crew); // todo perfil da turma foi lido, e só eles (o de fora, não), uma vez cada
    });
    expect(reads(first).slice().sort()).toEqual(reads(second).slice().sort()); // com ou sem a frase do mês, as mesmas leituras
  });

  // 1.15.0: cada perfil é lido uma vez só por rodada. A rodada guarda a leitura em andamento de cada perfil (e não só a cópia pronta): quem chega junto, no mesmo grupo de 8 pessoas, espera por ela em vez de abrir outra.
  test('cada perfil é lido uma vez só por rodada, mesmo com mais de 8 pessoas recebendo ao mesmo tempo (dois grupos): o aviso de cada uma é o de sempre', async () => {
    const ten = Array.from({ length: 10 }, (_, i) => U('rodada' + i)), names = {}, over = {};
    ten.forEach((u, i) => { names[u] = 'Pessoa ' + i; over[u] = { day: SUNDAY, wm: 7 }; });
    await E.crew(names, over);
    for (const u of ten) await E.phone(u, 1, E.AWAKE);
    E.clock.t = SUN;
    const paths = [];
    const db = new Proxy(E.adb, { get(t, k) {
      if (k === 'doc') return (path) => { paths.push(path); return t.doc(path); };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    } });
    expect(await sendWeekly(E.deps({ db: db }))).toMatchObject({ seen: 10, sent: 10 });
    ten.forEach((u) => expect(E.lastTo(u).data.body).toBe(BODY(30, 3, 'Todos a bordo')));
    expect(paths.filter((x) => x.indexOf('profiles/') === 0).sort()).toEqual(ten.map((u) => 'profiles/' + u).sort()); // dez perfis, dez leituras
  });

  test('turmas que se cruzam (duas de 3 pessoas com a Caio nas duas): cada perfil dos cinco é lido uma vez só, e o de quem está fora, nenhuma', async () => {
    await E.crew({ [ANA]: 'Ana', [BIA]: 'Bia', [CAIO]: 'Caio' }, { [ANA]: { day: SUNDAY, wm: 7 }, [BIA]: { day: SUNDAY, wm: 7 }, [CAIO]: { day: SUNDAY, wm: 7 } });
    await E.crew({ [CAIO]: 'Caio', [DUDA]: 'Duda', [EDU]: 'Edu' }, { [CAIO]: { day: SUNDAY, wm: 7 }, [DUDA]: { day: SUNDAY, wm: 7 }, [EDU]: { day: SUNDAY, wm: 7 } });
    await E.profile(FABI, 'Fabi', { day: SUNDAY, wm: 7 }); // alguém de fora das duas turmas, com perfil
    const five = [ANA, BIA, CAIO, DUDA, EDU];
    for (const u of five) await E.phone(u, 1, E.AWAKE);
    E.clock.t = SUN;
    const paths = [];
    const db = new Proxy(E.adb, { get(t, k) {
      if (k === 'doc') return (path) => { paths.push(path); return t.doc(path); };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    } });
    expect(await sendWeekly(E.deps({ db: db }))).toMatchObject({ seen: 5, sent: 5 });
    expect(paths.filter((x) => x.indexOf('profiles/') === 0).sort()).toEqual(five.map((u) => 'profiles/' + u).sort());
    expect(E.lastTo(ANA).data.body).toBe(BODY(9, 3, 'Todos a bordo')); // a turma da Ana são 3 pessoas × 3 dias
    expect(E.lastTo(CAIO).data.body).toBe(BODY(15, 3, 'Todos a bordo')); // a do Caio são as 5
  });

  test('uma leitura que falha não fica valendo: quem estava esperando por ela falha junto (e o erro vai para o registro), e quem vem depois tenta de novo e recebe o aviso', async () => {
    const ten = Array.from({ length: 10 }, (_, i) => U('falha' + i)), names = {}, over = {};
    ten.forEach((u, i) => { names[u] = 'Pessoa ' + i; over[u] = { day: SUNDAY, wm: 7 }; });
    await E.crew(names, over);
    for (const u of ten) await E.phone(u, 1, E.AWAKE);
    E.clock.t = SUN;
    let asked = 0;
    const db = new Proxy(E.adb, { get(t, k) {
      if (k === 'getAll') return (...refs) => {
        if (!refs.some((r) => r && typeof r.path === 'string' && r.path.indexOf('profiles/') === 0)) return t.getAll(...refs);
        asked++;
        // só a primeira leitura de perfis cai, e devagar (200 ms), para as pessoas do primeiro grupo chegarem e ficarem esperando por ela
        return asked === 1 ? new Promise((_, no) => { setTimeout(() => { no(new Error('falha de rede de mentira')); }, 200); }) : t.getAll(...refs);
      };
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    } });
    const out = await sendWeekly(E.deps({ db: db }));
    const fails = E.errors().filter((l) => l.m === 'resumo da semana falhou').length;
    expect(out.seen).toBe(10);
    expect(asked).toBeGreaterThanOrEqual(2); // a que caiu e, depois dela, a de quem chegou depois: ninguém herdou o erro de uma leitura que já tinha caído
    expect(fails).toBeGreaterThanOrEqual(1);
    expect(out.sent + fails).toBe(10); // cada pessoa recebeu o aviso ou deixou o erro no registro: ninguém ficou pendurada nem sumiu em silêncio
    expect(out.sent).toBeGreaterThanOrEqual(2); // o segundo grupo (as 2 que sobram depois das 8 primeiras) sempre chega depois da falha
    ten.filter((u) => E.sentTo(u).length).forEach((u) => { expect(E.sentTo(u)).toHaveLength(1); expect(E.lastTo(u).data.body).toBe(BODY(30, 3, 'Todos a bordo')); });
  });

  test('nada a contar, nada enviado: sem amigos, ninguém mais mostra os 7 dias, ou a turma não bateu a meta nenhuma vez', async () => {
    await weekCrew([ANA], { [ANA]: 7 }, { [ANA]: E.AWAKE }); // sozinha
    E.clock.t = SUN;
    expect(await sendWeekly(E.deps())).toEqual({ seen: 1, sent: 0 });
    await team([BIA], { [BIA]: { day: SUNDAY, wm: null, sh: false, pct: null } }); await E.link(ANA, BIA); // o único amigo não mostra o progresso
    expect((await sendWeekly(E.deps())).sent).toBe(0);
    await E.adb.doc('profiles/' + BIA).update({ sh: true, wm: 0, pct: 0 }); // agora mostra, mas a turma não bateu nada (e ela mesma bateu)
    await E.adb.doc('profiles/' + ANA).update({ wm: 0 });
    expect((await sendWeekly(E.deps())).sent).toBe(0);
    expect(E.fcm.calls).toHaveLength(0);
    await E.adb.doc('profiles/' + BIA).update({ wm: 1 }); // um acerto de um amigo basta
    expect((await sendWeekly(E.deps())).sent).toBe(1);
    expect(E.lastTo(ANA).data.body).toBe(BODY(1, 0)); // "1 vez", sem "você bateu"
  });

  test('quem desligou o resumo, desligou todos os avisos ou não tem aparelho não recebe; ligado explicitamente, recebe', async () => {
    const all = [ANA, BIA, CAIO, DUDA, EDU];
    await weekCrew(all, { [ANA]: 7, [BIA]: 7, [CAIO]: 7, [DUDA]: 7, [EDU]: 7 }, {
      [ANA]: E.AWAKE, [BIA]: Object.assign({ social: { week: false } }, E.AWAKE), [CAIO]: Object.assign({ social: { push: false } }, E.AWAKE),
      [DUDA]: Object.assign({ social: { week: true, hit: true } }, E.AWAKE), [EDU]: E.AWAKE });
    await E.phone(EDU, 0, E.AWAKE); // Edu perdeu o aparelho
    E.clock.t = SUN;
    const spy = countTx();
    expect(await sendWeekly(E.deps({ db: spy.db }))).toMatchObject({ sent: 2 });
    expect([ANA, BIA, CAIO, DUDA, EDU].map((u) => E.sentTo(u).length)).toEqual([1, 0, 0, 1, 0]);
    expect(spy.n).toBe(2); // só quem recebe abre uma transação: quem desligou o resumo, os avisos ou perdeu o aparelho nem entra
  });

  test('uma vez só por semana: o mesmo domingo repetido (outro disparo) não manda de novo; no domingo seguinte, manda', async () => {
    await weekCrew([ANA, BIA], { [ANA]: 7, [BIA]: 7 }, { [ANA]: E.AWAKE, [BIA]: E.AWAKE });
    E.clock.t = SUN;
    expect((await sendWeekly(E.deps())).sent).toBe(2); // Ana e Bia
    E.clock.t = SUN + 20 * MIN; // o mesmo domingo, 19h50
    expect((await sendWeekly(E.deps())).sent).toBe(0);
    expect(E.logOf('repetido')).toHaveLength(2);
    expect(E.sentTo(ANA)).toHaveLength(1);
    // uma semana depois: perfis atualizados para o novo domingo
    for (const u of [ANA, BIA]) await E.adb.doc('profiles/' + u).update({ day: '2026-11-01' });
    E.clock.t = SUN + 7 * DAY;
    expect((await sendWeekly(E.deps())).sent).toBe(2);
    expect(E.sentTo(ANA)).toHaveLength(2);
  });

  test('quem está dormindo às 19h (sleep às 18h) recebe ao acordar, de manhã; se acordar mais de 12 horas depois, o resumo já venceu', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 7, [BIA]: 7, [CAIO]: 7 }, { [ANA]: { wake: '07:00', sleep: '18:00' }, [BIA]: { wake: '08:00', sleep: '18:00' }, [CAIO]: E.AWAKE });
    E.clock.t = SUN;
    expect((await sendWeekly(E.deps())).sent).toBe(1); // só Caio (acordado)
    expect((await E.pushq(ANA)).items.map((x) => [x.k, x.tag])).toEqual([['week', 'mare-turma-semana']]);
    expect((await E.pushq(ANA)).due).toBe(Date.UTC(2026, 9, 26, 10, 0, 0)); // segunda 07:00 em Fortaleza
    E.clock.t = Date.UTC(2026, 9, 26, 10, 1, 0);
    expect(await flushQueue(ANA, E.deps())).toBe(1); // 11 h 31 min depois: ainda vale (12 h)
    expect(E.lastTo(ANA).data).toMatchObject({ ev: 'week', title: TITLE });
    E.clock.t = Date.UTC(2026, 9, 26, 11, 1, 0);
    expect(await flushQueue(BIA, E.deps())).toBe(0); // 12 h 31 min depois: venceu
    expect(E.logOf('vencidos')).toHaveLength(1);
  });

  test('o dia de quem recebe é o dia dele, não o de Greenwich: domingo 19h30 em Nova York (inverno) já é segunda em Greenwich', async () => {
    const NOV1 = '2026-11-01'; // o horário de verão dos EUA acabou nesta madrugada: Nova York está em UTC−5
    await team([ANA, BIA], { [ANA]: { day: NOV1, wm: 127 }, [BIA]: { day: NOV1, wm: 127 } });
    for (const u of [ANA, BIA]) await E.phone(u, 1, Object.assign({ tz: 'America/New_York' }, E.AWAKE));
    E.clock.t = Date.UTC(2026, 10, 2, 0, 30, 0); // segunda, 02/11, 00:30 em Greenwich = domingo, 01/11, 19:30 em Nova York
    expect((await sendWeekly(E.deps())).sent).toBe(2);
    // com o dia de Greenwich (02/11) seriam só 6 dos 7 dias; e a vitória é a do desafio da semana DELA (a de 26/10, a da "Turma cheia"), não a da segunda-feira de Greenwich, que nem fecha
    expect(E.lastTo(ANA).data.body).toBe('Semana perfeita! Todo mundo bateu a meta todos os dias.' + WON('Turma cheia'));
  });

  test('as zonas vão ao Firestore em grupos de no máximo 30 ("in" não aceita mais), e todas entram na conta', async () => {
    await weekCrew([ANA, BIA], { [ANA]: 7, [BIA]: 7 }, { [ANA]: E.AWAKE });
    E.clock.t = SUN;
    const groups = [];
    const db = new Proxy(E.adb, {
      get(t, k) {
        if (k === 'collection') {
          return (n) => {
            const c = t.collection(n);
            return new Proxy(c, { get(ct, ck) {
              if (ck === 'where') return (f, op, v) => { if (n === 'users' && f === 'tz') groups.push(v); return ct.where(f, op, v); };
              const x = ct[ck];
              return typeof x === 'function' ? x.bind(ct) : x;
            } });
          };
        }
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      },
    });
    await sendWeekly(E.deps({ db: db }));
    const zones = zonesAt(SUN);
    expect(zones.length).toBeGreaterThan(30); // a esta hora, mais de 30 nomes de fuso estão no domingo das 19h: o teste só vale com mais de um grupo
    expect(groups.length).toBe(Math.ceil(zones.length / 30));
    groups.forEach((g) => expect(g.length).toBeLessThanOrEqual(30));
    expect([].concat(...groups).sort()).toEqual(zones.slice().sort());
    expect(zones).toContain('America/Fortaleza');
  });

  test('a consulta dos usuários traz só o fuso, as escolhas de aviso e os aparelhos: o resto do documento (que pode ser grande) nem sai do Firestore', async () => {
    await weekCrew([ANA, BIA], { [ANA]: 7, [BIA]: 7 }, { [ANA]: E.AWAKE, [BIA]: E.AWAKE });
    await E.adb.doc('users/' + ANA).update({ today: { day: TODAY, ml: 1200, junk: 'x'.repeat(5000) }, stats: { streak: 4, best: 9 } }); // campos que o resumo não usa
    E.clock.t = SUN;
    const log = { calls: [], snaps: [] };
    const db = new Proxy(E.adb, { get(t, k) {
      if (k === 'collection') return (n) => (n === 'users' ? trace(t.collection(n), log, 'users') : t.collection(n));
      const v = t[k];
      return typeof v === 'function' ? v.bind(t) : v;
    } });
    expect(await sendWeekly(E.deps({ db: db }))).toMatchObject({ seen: 2, sent: 2 });
    const sel = log.calls.filter((c) => /\.select$/.test(c[0]));
    expect(sel.length).toBeGreaterThan(0);
    sel.forEach((c) => expect(c[1]).toEqual(['tz', 'social', 'fcm']));
    const docs = [].concat(...log.snaps);
    expect(docs).toHaveLength(2); // as duas pessoas estão no mesmo fuso
    docs.forEach((keys) => expect(keys.filter((f) => ['fcm', 'social', 'tz'].indexOf(f) < 0)).toEqual([]));
  });

  test('uma pessoa que dá erro não derruba as outras (o erro vai para o registro)', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 7, [BIA]: 7, [CAIO]: 7 }, { [ANA]: E.AWAKE, [BIA]: E.AWAKE, [CAIO]: E.AWAKE });
    E.clock.t = SUN;
    E.fcm.failFor = (t) => t === E.tokenOf(ANA);
    expect(await sendWeekly(E.deps())).toEqual({ seen: 3, sent: 2 });
    expect(E.errors().map((l) => l.m)).toEqual(['resumo da semana falhou']);
    expect([ANA, BIA, CAIO].map((u) => E.sentTo(u).length)).toEqual([0, 1, 1]);
  });

  test('um fuso que o servidor não conhece (ou nenhum) não quebra a rodada: a pessoa só não recebe', async () => {
    await weekCrew([ANA, BIA, CAIO], { [ANA]: 7, [BIA]: 7, [CAIO]: 7 }, { [ANA]: E.AWAKE, [BIA]: Object.assign({ tz: 'Marte/Olympus' }, E.AWAKE), [CAIO]: E.AWAKE });
    await E.adb.doc('users/' + CAIO).update({ tz: null });
    E.clock.t = SUN;
    expect(await sendWeekly(E.deps())).toMatchObject({ sent: 1 });
    expect(E.sentTo(ANA)).toHaveLength(1);
  });
});

/* ============================== o gatilho e o resumo de verdade (functions/index.js) ============================== */
// O mesmo arquivo que o firebase deploy publica, ligado ao emulador e ao Admin SDK de verdade, com o transporte do FCM trocado por um que só anota o envio.
const snapOf = (d) => ({ exists: d != null, data: () => d });
E.suite('o gatilho e o resumo de verdade (functions/index.js)', () => {
  let mod, sent;
  beforeAll(async () => {
    process.env.GCLOUD_PROJECT = E.project;
    mod = await import('../../functions/index.js'); // inicia o app padrão do Admin SDK, como na nuvem
  });
  afterAll(async () => { await E.A.app.deleteApp(E.A.app.getApp()).catch(() => {}); });
  beforeEach((ctx) => {
    const m = E.A.msg.getMessaging(); // o mesmo que o index.js usa (app padrão)
    if (typeof m.enableLegacyHttpTransport !== 'function' || !m.messagingRequestHandler || typeof m.messagingRequestHandler.invokeHttpRequestHandlerForSendResponse !== 'function') ctx.skip();
    m.enableLegacyHttpTransport();
    sent = [];
    m.messagingRequestHandler.invokeHttpRequestHandlerForSendResponse = async (host, p, request) => { sent.push(request.message); return { success: true, messageId: 'projects/demo/messages/' + sent.length }; };
  });
  const titlesTo = (uid) => sent.filter((x) => x.token === E.tokenOf(uid)).map((x) => x.data.title);
  const runProfile = (uid, before, after) => mod.onProfile.run({ data: { before: snapOf(before), after: snapOf(after) }, params: { uid: uid } });

  test('onProfile: a meta batida avisa quem ligou o aviso; qualquer outra mudança de perfil não faz nada', async () => {
    await team([ANA, BIA, CAIO]); await E.phone(BIA, 1, ON()); await E.phone(CAIO, 1, E.AWAKE);
    await runProfile(ANA, wasNot(), prof({ pct: 85, met: false })); // só andou
    await runProfile(ANA, null, wasNot()); // perfil novo, sem meta
    await runProfile(ANA, prof(), null); // perfil apagado
    expect(sent).toHaveLength(0);
    await runProfile(ANA, wasNot(), prof()); // bateu a meta
    expect(titlesTo(BIA)).toEqual(['Ana bateu a meta de hoje' + NB + '🎉']);
    expect(titlesTo(CAIO)).toEqual([]);
    await runProfile(ANA, wasNot(), prof()); // o mesmo evento entregue outra vez: o limite segura
    expect(sent).toHaveLength(1);
    await expect(mod.onProfile.run({ data: undefined, params: {} })).resolves.toBeUndefined();
  });

  test('weeklyCrew: o disparo agendado roda sem erro; no domingo das 19h (o relógio trocado por um nosso) o resumo sai, uma vez só', async () => {
    await expect(mod.weeklyCrew.run({})).resolves.toBeUndefined(); // sem ninguém no banco: só confere a ligação com o index.js
    await weekCrew([ANA, BIA], { [ANA]: 7, [BIA]: 7 }, { [ANA]: E.AWAKE, [BIA]: E.AWAKE });
    vi.useFakeTimers({ toFake: ['Date'], now: SUN });
    try { await mod.weeklyCrew.run({}); await mod.weeklyCrew.run({}); } finally { vi.useRealTimers(); }
    expect(titlesTo(ANA)).toEqual([TITLE]);
    expect(titlesTo(BIA)).toEqual([TITLE]);
  });

  test('weeklyCrew no primeiro domingo do mês (3/1/2027, 19h30 em Fortaleza): o mesmo aviso, com a frase do mês que fechou, uma vez só', async () => {
    await monthCrew([ANA, BIA], { [ANA]: 20, [BIA]: 20 }, null, { [ANA]: E.AWAKE, [BIA]: E.AWAKE }); // 2 pessoas pedem as duas com 17 dias ou mais
    vi.useFakeTimers({ toFake: ['Date'], now: JAN3_AT });
    try { await mod.weeklyCrew.run({}); await mod.weeklyCrew.run({}); } finally { vi.useRealTimers(); }
    const bodies = sent.filter((x) => x.token === E.tokenOf(ANA)).map((x) => x.data.body);
    expect(bodies).toEqual([BODY(2, 1, null, 'Turma firme', 'dezembro')]);
    expect(titlesTo(ANA)).toEqual([TITLE]);
  });
});
