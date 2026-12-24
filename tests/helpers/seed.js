// Maré — estado de partida dos testes de interface (usado por e2e.spec.js e e2e-friends.spec.js).
// Estado pronto, pulando o onboarding. É montado dentro do navegador para usar o fuso do aparelho emulado.
// Opções: todayMl, entries [[ml, bebida]], history [dias, ml por dia] (para ter litros acumulados), insignias { id: há quantos dias },
// rows [[dias atrás, [[hora, min, ml, bebida?], ...], meta?]] (dias com horários à escolha), profile, social, ui, last, medals (true = as 41 medalhas; ou uma lista
// de ids, como ['first', 's7']; ou { id: instante em ms } para escolher a data de cada uma), reminders, missions [dias atrás, ...] (as missões cumpridas nesses dias, às 20h),
// extras [[dias atrás, 'e' (leve) ou 'h' (ousada)], ...] (as missões extras cumpridas, às 20h), challenges [['w' (semana) ou 'm' (mês), quantas atrás], ...] (os desafios já vencidos: 0 = o desta semana ou deste mês),
// goal { mode, climate, ... } (como a meta é definida; sem ele, manual de 2800 ml),
// crewWon [quantas semanas atrás, ...] (os desafios da turma já vencidos: 0 = o desta semana, 1 = o da semana passada),
// crewWonMonths [quantos meses atrás, ...] (os desafios do MÊS da turma já vencidos, 1.13.0: 0 = o deste mês, 1 = o do mês passado; a chave é 'AAAA-MM').
// Atenção: todayMl e entries entram "há 1 minuto", na hora de verdade. De madrugada, 500 ml assim já valem a medalha de antes das 9h; os testes que contam medalhas usam todayMl: 0.
export async function seed(page, o) {
  await page.addInitScript((opt) => {
    if (sessionStorage.getItem('mare:seeded')) return; // só na 1ª carga: recarregar mantém o que o teste fez
    sessionStorage.setItem('mare:seeded', '1');
    const p2 = (n) => (n < 10 ? '0' : '') + n, now = new Date(), days = {};
    const k = now.getFullYear() + '-' + p2(now.getMonth() + 1) + '-' + p2(now.getDate());
    if (opt.todayMl) days[k] = { goal: 2800, entries: [{ id: 'seed', t: now.getTime() - 60000, ml: opt.todayMl, d: 'water' }] };
    if (opt.entries) days[k] = { goal: 2800, entries: opt.entries.map((e, i) => ({ id: 'seed' + i, t: now.getTime() - (opt.entries.length - i) * 60000, ml: e[0], d: e[1] })) };
    // history: [dias, ml por dia]: água dos dias anteriores, para ter litros acumulados (insígnias)
    if (opt.history) {
      for (let i = 1; i <= opt.history[0]; i++) {
        const d = new Date(now.getTime() - i * 864e5), dk = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
        days[dk] = { goal: 2800, entries: [{ id: 'h' + i, t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 10, 0).getTime(), ml: opt.history[1], d: 'water' }] };
      }
    }
    // rows: [[dias atrás, [[hora, minuto, ml, bebida?], ...], meta?], ...]: dias passados com registros em horários à escolha (padrões, medalhas); meta = 2800 se não vier
    (opt.rows || []).forEach((r, j) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - r[0]), dk = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
      days[dk] = { goal: r[2] || 2800, entries: r[1].map((e, i) => ({ id: 'r' + j + '-' + i, t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), e[0], e[1]).getTime(), ml: e[2], d: e[3] || 'water' })) };
    });
    const mis = {}; // missões cumpridas: a chave é o dia e o valor é a hora em que foram cumpridas (20h)
    (opt.missions || []).forEach((n) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - n, 20); mis[d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate())] = d.getTime(); });
    const ext = {}; // missões extras cumpridas: 'dia:e' (leve) e 'dia:h' (ousada)
    (opt.extras || []).forEach((x) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - x[0], 20); ext[d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ':' + x[1]] = d.getTime(); });
    const chl = {}; // desafios vencidos: a semana pela segunda-feira, o mês por 'AAAA-MM'
    (opt.challenges || []).forEach((x) => {
      if (x[0] === 'w') { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * x[1]); chl[t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate())] = now.getTime() - 60000 - 7 * 864e5 * x[1]; }
      else { const t = new Date(now.getFullYear(), now.getMonth() - x[1], 1); chl[t.getFullYear() + '-' + p2(t.getMonth() + 1)] = now.getTime() - 60000 - 30 * 864e5 * x[1]; }
    });
    const crw = {}; // desafios da turma vencidos: a semana pela segunda-feira, o mês por 'AAAA-MM'
    (opt.crewWon || []).forEach((n) => { const t = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - 7 * n); crw[t.getFullYear() + '-' + p2(t.getMonth() + 1) + '-' + p2(t.getDate())] = now.getTime() - 60000 - 7 * 864e5 * n; });
    (opt.crewWonMonths || []).forEach((n) => { const t = new Date(now.getFullYear(), now.getMonth() - n, 1); crw[t.getFullYear() + '-' + p2(t.getMonth() + 1)] = now.getTime() - 60000 - 30 * 864e5 * n; });
    const ins = {};
    Object.keys(opt.insignias || {}).forEach((id) => { ins[id] = now.getTime() - 864e5 * (1 + opt.insignias[id]); }); // valor = há quantos dias
    const ach = {}, every = ['first', 'goal', 's3', 's7', 's14', 's30', 'early', 'sunset', 'mission', 'm10', 'weekend', 'd10', 's60', 's100', 'd30', 'd100', 'm30', 'early7', 'sunset5', 'thirds7', 'win25', 'back', 'weekends4', 'wwd', 'm1', 'use100', 'summer', 'weekends12', 'oceans', 'crew', 'trio', 'trio7', 'wk1', 'wk4', 'wk12', 'mo1', 'mo3', 'cw1', 'cw4', 'cm1', 'cm3'];
    if (opt.medals && typeof opt.medals === 'object' && !Array.isArray(opt.medals)) Object.keys(opt.medals).forEach((id) => { ach[id] = opt.medals[id]; }); // { id: instante em ms }
    else (opt.medals === true ? every : Array.isArray(opt.medals) ? opt.medals : []).forEach((id) => { ach[id] = 1; });
    localStorage.setItem('mare:v1', JSON.stringify({
      v: 1, onboarded: true, createdAt: now.getTime() - 10 * 864e5,
      profile: Object.assign({ name: 'Ana', weight: 70, activity: 'moderate', wake: '07:00', sleep: '23:00', unit: 'ml', theme: 'light' }, opt.profile || {}),
      goal: Object.assign({ mode: 'manual', manual: 2800, climate: false, bonus: 0, temp: null, day: '' }, opt.goal || {}),
      cups: [150, 250, 350, 500], last: opt.last || 'water', reminders: Object.assign({ enabled: false, interval: 90, smart: true, nextAt: 0 }, opt.reminders || {}),
      days: days, achievements: ach, missions: mis, extras: ext, challenges: chl, crewWon: crw, insignias: ins, social: Object.assign({ on: false, nick: '', share: true, code: '' }, opt.social || {}),
      ui: Object.assign({ tip_install: 1, tip_climate: 1, tip_news12: 1, tip_news15: 1, tip_news16: 1, tip_news17: 1, tip_news18: 1, tip_news19: 1, tip_news20: 1, tip_account: 1, tip_hold: 1, ['tip_rc' + now.getFullYear()]: 1, ['tip_rc' + (now.getFullYear() - 1)]: 1 }, opt.ui || {}), // tip_hold e tip_rcAAAA: 1 = a dica de segurar a gota e o convite da retrospectiva (1.17.0) já foram dispensados; tip_account: 1 = a dica da conta (1.3.0) já foi dispensada; tip_news20: 1 = o cartão de novidades da 1.11.0 também (os testes do cartão passam tip_news20: 0; os de antes, 12 a 19, já não aparecem)
    }));
  }, o || {});
}
