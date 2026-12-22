// Maré — núcleo de lógica pura (sem DOM). Coberto por tests/core.test.js.
// Compatibilidade: sem ?. / ?? / structuredClone → roda em iOS 12.2+ e Chrome 70+.

/* ---------- catálogos ---------- */
// g = grupo. 'w': água e água com gás, que contam 100% na meta (a gota principal).
// 'o': outros líquidos, numa contagem à parte (a segunda gota) e fora da meta. Não há fator de hidratação:
// a controvérsia sobre quanto cada bebida "vale" fica de fora do app, e cada pessoa decide se quer acompanhar os outros.
// Refrigerante e bebida alcoólica saíram do app (RETIRED): registros antigos delas são descartados na migração.
export const DRINKS = [
  { id: 'water', n: 'Água', l: 'Água', e: '💧', g: 'w' },
  { id: 'sparkling', n: 'Com gás', l: 'Água com gás', e: '✨', g: 'w' },
  { id: 'coconut', n: 'Coco', l: 'Água de coco', e: '🥥', g: 'o' },
  { id: 'tea', n: 'Chá', l: 'Chá', e: '🍵', g: 'o' },
  { id: 'coffee', n: 'Café', l: 'Café', e: '☕', g: 'o' },
  { id: 'juice', n: 'Suco', l: 'Suco', e: '🍊', g: 'o' },
  { id: 'milk', n: 'Leite', l: 'Leite', e: '🥛', g: 'o' },
  { id: 'sport', n: 'Isotônico', l: 'Isotônico', e: '⚡', g: 'o' },
];
export const WATERS = DRINKS.filter((d) => d.g === 'w');
export const OTHERS = DRINKS.filter((d) => d.g === 'o');
const RETIRED = { soda: 1, alcohol: 1 };
export const retired = (id) => RETIRED[id] === 1;

export const ACTIVITY = {
  low: { l: 'Sedentário', d: 'Pouco ou nenhum exercício', add: 0, e: '🛋️' },
  moderate: { l: 'Moderado', d: 'Exercício 2–3x por semana', add: 350, e: '🚶' },
  high: { l: 'Ativo', d: 'Exercício quase todo dia', add: 700, e: '🏃' },
  athlete: { l: 'Atleta', d: 'Treino intenso diário', add: 1000, e: '🏋️' },
};

// Insígnias: um bichinho do mar para cada marco de ÁGUA acumulada (a soma de água e água com gás de todos os dias; os outros líquidos
// não entram). at = litros para desbloquear; a lista TEM que ficar em ordem crescente de at. A arte de cada uma está em art.js (mesmo id;
// o desenho vem de scripts/art/creatures.mjs, rode "npm run art"). e = emoji só para textos de compartilhar (nada do Unicode 12 em diante).
// O ritmo foi pensado para quem bebe cerca de 2,5 L de água por dia: a 2ª sai em ~4 dias, o cavalo-marinho (100 L) em ~6 semanas, o golfinho
// (400 L) em ~5 meses, o narval (1.000 L) em ~13 meses e a pérola (2.000 L) em ~2 anos. Até os 400 L os intervalos crescem aos poucos; dali até
// os 1.000 L há um bichinho a cada 150 L (~2 meses) e depois a cada 300 ou 400 L, para nunca haver um buraco longo sem novidade (1.4.0).
// Os ids são guardados no aparelho, na nuvem e no perfil dos amigos: nunca renomeie nem tire um; só acrescente (e mantenha o id com até 16
// letras, que é o limite do mascote nas regras do Firestore). Depois de mexer aqui, confira o limite de itens de "ins" em firestore.rules.
export const INSIGNIAS = [
  { id: 'concha', n: 'Concha', e: '🐚', at: 0, cheer: 'Todo grande recife começa com uma conchinha.',
    fact: 'Toda concha cresce uma camadinha de cada vez, igualzinho à sua constância.' },
  { id: 'estrela', n: 'Estrela-do-mar', e: '⭐', at: 10, cheer: 'Primeiro marco! Sua rotina já está ganhando forma.',
    fact: 'A estrela-do-mar não tem sangue: ela faz a água do mar circular pelo corpo para se mexer.' },
  { id: 'baiacu', n: 'Baiacu', e: '🐡', at: 30, cheer: 'Constância é isso: um golinho de cada vez.',
    fact: 'Para se defender, o baiacu engole água e fica redondo como um balão.' },
  { id: 'tartaruga', n: 'Tartaruga-marinha', e: '🐢', at: 60, cheer: 'Devagar e sempre! Você já tem uma bela rotina.',
    fact: 'Muitas tartarugas-marinhas voltam, anos depois, à mesma praia onde nasceram.' },
  { id: 'cavalo', n: 'Cavalo-marinho', e: '🌊', at: 100, cheer: 'Cem litros de cuidado com você. Que orgulho!',
    fact: 'No cavalo-marinho, é o papai quem carrega os filhotes na barriga. E eles nadam em pé!' },
  { id: 'polvo', n: 'Polvo', e: '🐙', at: 175, cheer: 'Três corações batendo por você, e uma rotina cada vez mais firme.',
    fact: 'O polvo tem três corações e sangue azul.' },
  { id: 'agua-viva', n: 'Água-viva', e: '💦', at: 275, cheer: 'Fluindo com leveza. Continue assim!',
    fact: 'Uma água-viva é feita de cerca de 95% de água. Quase como a gente!' },
  { id: 'golfinho', n: 'Golfinho', e: '🐬', at: 400, cheer: 'Que salto! Você virou referência de constância.',
    fact: 'Golfinhos dormem com metade do cérebro de cada vez, para continuar nadando e respirando.' },
  { id: 'arraia-manta', n: 'Arraia-manta', e: '🐟', at: 550, cheer: 'Planando! Você já passou da metade do caminho até os mil litros.',
    fact: 'A arraia-manta "voa" debaixo da água, batendo as nadadeiras como asas. Algumas chegam a 7 metros de ponta a ponta.' },
  { id: 'baleia', n: 'Baleia', e: '🐋', at: 700, cheer: 'Gigante! É muita água e muita dedicação.',
    fact: 'A baleia-azul é o maior animal que já existiu, maior até que qualquer dinossauro.' },
  { id: 'orca', n: 'Orca', e: '🐳', at: 850, cheer: 'Rainha dos mares! Força, esperteza e muita constância.',
    fact: 'A orca é o maior golfinho do mundo. Ela vive em família, em grupos geralmente liderados pela fêmea mais velha.' },
  { id: 'narval', n: 'Narval', e: '🦄', at: 1000, cheer: 'Mil litros! Você é lenda da hidratação.',
    fact: 'O "chifre" do narval é um dente que cresce em espiral e pode passar de 2 metros.' },
  { id: 'peixe-pescador', n: 'Peixe-pescador', e: '🎣', at: 1300, cheer: 'Até no fundo do mar você brilha. Falta pouco para fechar o recife!',
    fact: 'A luzinha na ponta da "vara de pescar" é acesa por bactérias que moram ali e vivem em parceria com o peixe.' },
  { id: 'lula-gigante', n: 'Lula-gigante', e: '🦑', at: 1600, cheer: 'Lenda das profundezas! Seu recife está quase completo.',
    fact: 'A lula-gigante tem olhos do tamanho de um prato, entre os maiores do reino animal. A lenda do Kraken pode ter nascido dela.' },
  { id: 'perola', n: 'Pérola', e: '💎', at: 2000, cheer: 'Recife completo! De uma conchinha a uma pérola: foi gole a gole.',
    fact: 'A pérola nasce quando um grãozinho entra na ostra e ela o cobre, camadinha por camadinha, durante anos. Paciência e constância, como as suas.' },
];

/* ---------- datas (fuso local do aparelho) ---------- */
const pad = (n) => (n < 10 ? '0' : '') + n;
export const dayKey = (d) => { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const keyToDate = (k) => { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
export const addDays = (k, n) => { const d = keyToDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const hm = (s) => { const p = String(s || '0:0').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); };
export const minOf = (ms) => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
export const fmtHM = (min) => { const m = Math.round(min); return pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60); };

/* ---------- bebidas e totais ---------- */
const byId = (id) => { for (let i = 0; i < DRINKS.length; i++) if (DRINKS[i].id === id) return DRINKS[i]; return null; };
export const drink = (id) => byId(id) || DRINKS[0]; // id desconhecido vira água
// Quem recebe um registro { id, t, ml, d }: isWater entra na meta; isOther fica na contagem à parte
export const isWater = (e) => drink(e.d).g === 'w';
export const isOther = (e) => drink(e.d).g === 'o';
export const eff = (e) => (isWater(e) ? Math.round(e.ml) : 0); // quanto do registro conta na meta (só água)
const otherMl = (e) => (isOther(e) ? Math.round(e.ml) : 0);
const sumOf = (es, f) => es.reduce((s, e) => s + f(e), 0);

// "Somar outros líquidos na meta" (Ajustes; vem DESLIGADO). Ligado, café, chá, suco etc. entram na meta, mas só até MIX_MAX dela:
// pelo menos metade da meta sempre precisa vir de água. Sem fator por bebida: os 6 outros líquidos valem 1:1, dentro do limite.
// É um interruptor global (vale para todos os dias, inclusive os anteriores); o store o liga e desliga com setMix,
// e só quando a segunda gota está ativa (senão registros escondidos entrariam na conta).
export const MIX_MAX = 0.5;
let MIX = false;
export const setMix = (on) => { MIX = !!on; };
export const mixOn = () => MIX;
const mixCap = (goal) => Math.round((goal || 2000) * MIX_MAX);
// O que conta na meta numa lista de registros: a água, mais (se ligado) os outros líquidos até o limite
export const counted = (es, goal) => (es && es.length ? sumOf(es, eff) + (MIX ? Math.min(sumOf(es, otherMl), mixCap(goal)) : 0) : 0);
export const dayTotal = (day) => (day ? counted(day.entries, day.goal) : 0); // total da meta: água (+ outros, se ligado)
export const dayWater = (day) => (day && day.entries ? sumOf(day.entries, eff) : 0); // sempre só água (níveis, "L de água")
export const dayOther = (day) => (day && day.entries ? sumOf(day.entries, otherMl) : 0); // outros líquidos registrados (2ª gota)
export const otherCounted = (day) => (MIX && day ? Math.min(dayOther(day), mixCap(day.goal)) : 0); // parte deles que entrou na meta
export const isMet = (day) => !!day && !!day.entries && day.entries.length > 0 && dayTotal(day) >= (day.goal || 2000);

/* ---------- meta ---------- */
export function calcGoal(p, bonus) {
  const base = Math.round((+p.weight || 70) * 35);
  const act = (ACTIVITY[p.activity] || ACTIVITY.moderate).add;
  const climate = bonus || 0;
  const total = Math.min(5000, Math.max(1200, Math.round((base + act + climate) / 50) * 50));
  return { base, act, climate, total };
}
export const climateBonus = (t) => (t >= 32 ? 750 : t >= 28 ? 500 : t >= 25 ? 250 : 0);
export function goalToday(S, k) {
  if (S.goal.mode === 'manual') return Math.max(500, +S.goal.manual || 2500);
  return calcGoal(S.profile, S.goal.climate && S.goal.day === k ? S.goal.bonus : 0).total;
}

/* ---------- ritmo e lembretes ---------- */
// Janela ativa: do acordar até 1h antes de dormir (aceita dormir depois da meia-noite).
export function dayWindow(wake, sleep) {
  const start = hm(wake);
  let end = hm(sleep);
  if (end <= start) end += 1440;
  end -= 60;
  if (end - start < 120) end = start + 120;
  return { start, end };
}
// Quanto deveria ter bebido até `ms`. Curva levemente adiantada (expoente 0,85).
export function expectedBy(ms, goal, wake, sleep) {
  const w = dayWindow(wake, sleep), m = minOf(ms);
  if (m < w.start) return 0;
  return Math.round(goal * Math.pow(Math.min(1, (m - w.start) / (w.end - w.start)), 0.85));
}
// Próximo lembrete a partir de `fromMs` (último gole ou último envio).
// o = { interval, smart, wake, sleep, total, goal, expected }
export function nextReminderAt(fromMs, o) {
  const w = dayWindow(o.wake, o.sleep), d = new Date(fromMs);
  const at = (off, min) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + off, 0, min).getTime();
  if (o.total >= o.goal) return at(1, w.start + 30);
  let gap = o.interval || 90;
  if (o.smart) {
    const diff = o.total - o.expected;
    if (diff < -0.15 * o.goal) gap = Math.round(gap * 0.66);
    else if (diff > 0.1 * o.goal) gap = Math.round(gap * 1.5);
  }
  const t = fromMs + gap * 60000;
  if (t < at(0, w.start)) return at(0, w.start + 30);
  if (t > at(0, w.end)) return at(1, w.start + 30);
  return t;
}

/* ---------- sequência ---------- */
export function streak(days, today) {
  let k = isMet(days[today]) ? today : addDays(today, -1), n = 0;
  while (isMet(days[k])) { n++; k = addDays(k, -1); }
  return n;
}
export function bestStreak(days) {
  const keys = Object.keys(days).filter((k) => isMet(days[k])).sort();
  let best = 0, run = 0, prev = null;
  keys.forEach((k) => { run = prev && addDays(prev, 1) === k ? run + 1 : 1; if (run > best) best = run; prev = k; });
  return best;
}

/* ---------- insígnias ---------- */
export const insigniaById = (id) => { for (let i = 0; i < INSIGNIAS.length; i++) if (INSIGNIAS[i].id === id) return INSIGNIAS[i]; return null; };
export const insigniaIndex = (id) => { for (let i = 0; i < INSIGNIAS.length; i++) if (INSIGNIAS[i].id === id) return i; return -1; };
// Insígnia atual (a mais alta já alcançada) e o caminho até a próxima. p vai de 0 a 1 entre as duas.
export function levelFor(totalMl) {
  const L = Math.max(0, totalMl) / 1000;
  let i = 0;
  while (i < INSIGNIAS.length - 1 && L >= INSIGNIAS[i + 1].at) i++;
  const cur = INSIGNIAS[i], next = INSIGNIAS[i + 1] || null;
  return { i, id: cur.id, n: cur.n, e: cur.e, at: cur.at, next, liters: L, p: next ? Math.min(1, Math.max(0, (L - cur.at) / (next.at - cur.at))) : 1 };
}
// Quando cada insígnia foi alcançada, pela história de registros (momento do gole em que a soma de água passou do marco).
// Serve para datar insígnias de quem já usava o app, de um backup ou de outro aparelho. { id: ms }
export function insigniaDates(S) {
  const es = [];
  Object.keys(S.days || {}).forEach((k) => {
    const d = S.days[k];
    ((d && d.entries) || []).forEach((e) => { const v = eff(e); if (v > 0 && isFinite(e.t)) es.push([e.t, v]); });
  });
  es.sort((a, b) => a[0] - b[0]);
  const out = {};
  let cum = 0, i = 0;
  es.forEach((x) => {
    cum += x[1];
    while (i < INSIGNIAS.length && cum >= INSIGNIAS[i].at * 1000) { out[INSIGNIAS[i].id] = x[0]; i++; }
  });
  return out;
}
// Situação do recife para a tela da Jornada: a insígnia mais alta JÁ conquistada (ela nunca sai, mesmo que registros sejam apagados),
// a próxima, quanto falta (em ml) e o progresso 0..1 até ela, pela água acumulada.
export function reefFor(S, totalMl) {
  const mine = unlockedInsignias(S), cur = mine[mine.length - 1] || INSIGNIAS[0], i = insigniaIndex(cur.id), next = INSIGNIAS[i + 1] || null;
  const L = Math.max(0, totalMl) / 1000;
  return { cur, i, next, have: mine.length, liters: L,
    p: next ? Math.min(1, Math.max(0, (L - cur.at) / (next.at - cur.at))) : 1,
    leftMl: next ? Math.max(0, Math.round(next.at * 1000 - Math.max(0, totalMl))) : 0 };
}
// Insígnias que a água acumulada já alcançou e que ainda não foram guardadas em S.insignias (como as medalhas: depois de
// conquistada, nunca é retirada, nem se a pessoa apagar registros). A primeira (0 L) já nasce com a pessoa.
export function newInsignias(S, totalMl) {
  const got = S.insignias || {}, L = Math.max(0, totalMl) / 1000;
  return INSIGNIAS.filter((x) => !got[x.id] && L >= x.at);
}
// As conquistadas, na ordem do recife (da mais antiga para a mais nova)
export const unlockedInsignias = (S) => INSIGNIAS.filter((x) => !!(S.insignias || {})[x.id]);
// Mascote do perfil: a escolhida, se já foi conquistada; senão, a mais alta conquistada
export function mascotOf(S) {
  const mine = unlockedInsignias(S), want = S.profile && S.profile.mascot;
  const pick = want ? mine.filter((x) => x.id === want)[0] : null;
  return pick || mine[mine.length - 1] || INSIGNIAS[0];
}

/* ---------- missões do dia (determinísticas pela data) ---------- */
// As missões de volume (500 ml, 1 L, a meta) seguem o total da meta: só água, ou também os outros líquidos (até o limite)
// se a pessoa ligou "Somar na meta". As de "beber água" (6 vezes; manhã, tarde e noite) contam só registros de água.
const sumBefore = (es, min, g) => counted(es.filter((e) => minOf(e.t) < min), g);
// f = a família da missão (1.10.0, ver MISSIONS_EASY): vol = quanto e até quando, cnt = quantas vezes, spr = em que parte do dia
export const MISSIONS = [
  { id: 'am500', f: 'vol', e: '🌅', t: 'Beba 500 ml antes das 10h', p: (es, g) => sumBefore(es, 600, g) / 500 },
  { id: 'six', f: 'cnt', e: '🔁', t: 'Beba água 6 vezes hoje', p: (es) => es.filter(isWater).length / 6 },
  { id: 'by19', f: 'vol', e: '⏱️', t: 'Bata a meta antes das 19h', p: (es, g) => sumBefore(es, 1140, g) / g },
  { id: 'thirds', f: 'spr', e: '🌗', t: 'Beba água de manhã, à tarde e à noite', p: (es) => {
    const s = {}; es.filter(isWater).forEach((e) => { const m = minOf(e.t); s[m < 720 ? 'a' : m < 1080 ? 'b' : 'c'] = 1; });
    return Object.keys(s).length / 3; } },
  { id: 'noon', f: 'vol', e: '☀️', t: 'Chegue a 1 L antes do meio-dia', p: (es, g) => sumBefore(es, 720, g) / Math.min(1000, g) },
];
export const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; };
export const missionFor = (k) => MISSIONS[hash(k) % MISSIONS.length];
export const missionProgress = (k, day, goal) => Math.min(1, missionFor(k).p((day && day.entries) || [], goal || 2000));

/* ---------- mais missões: a leve e a ousada do dia (1.10.0) ---------- */
// Cada dia passou a ter três missões: a do dia (MISSIONS, acima, escolhida como sempre), uma leve (MISSIONS_EASY) e uma ousada (MISSIONS_HARD). As duas novas
// também saem da data (o mesmo dia dá sempre as mesmas) e cada uma é de uma família diferente (f) da das outras duas, para o trio não repetir a mesma ideia:
// vol = quanto da meta e até que hora, cnt = quantas vezes (ou em quantos horários) e spr = em que parte do dia. Todas olham o ritmo e a constância, nunca um
// volume acima da meta: ninguém precisa beber mais do que o dia já pede para cumprir uma missão. Por isso os "1 L" e os "300 ml em cada parte do dia" valem, no máximo,
// a meta do dia (e um terço dela por parte): com uma meta manual abaixo de 1 L (Ajustes aceita de 500 ml), a missão fecha ao chegar na meta. Como na do dia, só a água
// conta nas de "beber água"; as de quantidade seguem o total da meta (inclusive os outros líquidos, se "Somar na meta" estiver ligado).
const nWater = (es) => es.filter(isWater).length;
const inWindow = (es, a, b) => (es.some((e) => isWater(e) && minOf(e.t) >= a && minOf(e.t) < b) ? 1 : 0); // 1 se houve água entre a e b (minutos do dia), senão 0
const hoursOf = (es, from, to) => { const s = {}, lo = from || 0, hi = to || 1440; es.forEach((e) => { if (isWater(e)) { const m = minOf(e.t); if (m >= lo && m < hi) s[Math.floor(m / 60)] = 1; } }); return Object.keys(s).length; }; // em quantas horas diferentes houve água (só a partir do minuto `from` do dia e antes de `to`, se dados; 1.14.0: o `to`)
const byPart = (es, f) => { const s = [0, 0, 0]; es.forEach((e) => { if (isWater(e)) { const m = minOf(e.t); s[m < 720 ? 0 : m < 1080 ? 1 : 2] += f(e); } }); return s; }; // manhã, tarde e noite
const waterIn = (es, a, b) => es.filter((e) => isWater(e) && minOf(e.t) >= a && minOf(e.t) < b).length; // quantos registros de água entre a e b (minutos do dia)
const spans = (es, from, width, n) => { let c = 0; for (let i = 0; i < n; i++) c += inWindow(es, from + i * width, from + (i + 1) * width); return c; }; // em quantas das n janelas seguidas (de `width` minutos, a primeira em `from`) houve água
// 1.11.0: as entradas novas das listas (MISSIONS_EASY, MISSIONS_HARD, WEEKLY, MONTHLY) levam `since`: a primeira data em que podem ser sorteadas (AAAA-MM-DD nas missões do dia, a segunda-feira nos
// desafios da semana, AAAA-MM nos do mês). Antes dela o sorteio é exatamente o da 1.10.0: poolAt devolve a lista sem as novas, e os baralhos só mudam de "época" na data (deckPick). Assim uma lista
// maior não troca a missão de hoje nem o desafio da semana ou do mês em andamento, e o que já passou continua igual. As datas ficam depois da publicação, para quem atualiza no meio do dia não ver a
// missão trocar. Entrada nova vai SEMPRE no fim da lista, com uma data de estreia no futuro; tests/challenges.test.js trava o passado com uma foto das escolhas da 1.10.0.
const SINCE_1_11 = { day: '2026-11-16', week: '2026-11-23', month: '2026-12' };
// 1.12.0: mais uma leva, com as mesmas regras (e o desafio da turma também ganha entradas novas, com a mesma data de estreia das do desafio da semana). Estreiam na segunda-feira 7/12/2026 (as do mês, em 1/1/2027),
// umas três semanas depois da publicação: quem demora a atualizar ainda vê, até lá, o mesmo desafio dos amigos. Quem publicar uma leva nova põe a data DEPOIS destas e depois do dia da publicação.
// tests/fixtures/picks-1.11.0.json trava as escolhas da 1.11.0 até a véspera destas datas (e picks-1.10.0.json, as de antes).
const SINCE_1_12 = { day: '2026-12-07', week: '2026-12-07', month: '2027-01', crew: '2026-12-07' };
// 1.13.0: mais uma leva, duas semanas depois da anterior (segunda-feira 21/12/2026; as do mês, em fevereiro de 2027): as 10 entradas novas das listas, mais quatro desafios novos da turma. Entre elas estão as versões
// que crescem com a turma de "Turma cheia" e "Todos a bordo" (decisão 13 da Parte 22), com outro `id` e a mesma data de estreia das outras. tests/fixtures/picks-1.12.0.json trava as escolhas da 1.12.0 até a véspera.
const SINCE_1_13 = { day: '2026-12-21', week: '2026-12-21', month: '2027-02', crew: '2026-12-21' };
// 1.14.0: mais uma leva, de novo duas semanas depois da anterior (segunda-feira 4/1/2027; as do mês, em março de 2027): 3 missões leves, 3 ousadas, 3 desafios da semana, 3 do mês e 2 desafios novos da turma.
// tests/fixtures/picks-1.13.0.json trava as escolhas da 1.13.0 até a véspera destas datas (e picks-1.12.0.json, picks-1.11.0.json e picks-1.10.0.json, as de antes).
const SINCE_1_14 = { day: '2027-01-04', week: '2027-01-04', month: '2027-03', crew: '2027-01-04' };
// 1.15.0: três regras novas do desafio do mês da turma (CREW_MONTHLY), a primeira vez que essa lista ganha entradas depois da estreia: valem do mês de março de 2027 em diante (os de janeiro e fevereiro seguem como estão),
// mais de dez semanas depois da publicação. tests/fixtures/picks-1.14.2.json trava as escolhas da 1.14.2 até a véspera desta data (janeiro e fevereiro de 2027) e picks-1.15.0.json as daqui em diante.
const SINCE_1_15 = { crewMonth: '2027-03' };
const poolAt = (pool, k) => pool.filter((m) => !m.since || m.since <= k); // as entradas que já valem no dia k (ou na semana, ou no mês: a chave de texto também compara)
export const MISSIONS_EASY = [
  { id: 'ehalf', f: 'vol', e: '🌓', t: 'Chegue à metade da meta', p: (es, g) => counted(es, g) / (g / 2) },
  { id: 'e1l', f: 'vol', e: '💧', t: 'Chegue a 1 L hoje', p: (es, g) => counted(es, g) / Math.min(1000, g) },
  { id: 'e3', f: 'cnt', e: '🥤', t: 'Beba água 3 vezes hoje', p: (es) => nWater(es) / 3 },
  { id: 'ehrs3', f: 'cnt', e: '🕒', t: 'Beba água em 3 horários diferentes', p: (es) => hoursOf(es) / 3 },
  { id: 'eaft', f: 'spr', e: '🌤️', t: 'Beba água à tarde', p: (es) => inWindow(es, 720, 1080) },
  { id: 'elunch', f: 'spr', e: '🍽️', t: 'Beba um copo de água no almoço', p: (es) => inWindow(es, 660, 900) },
  // 1.11.0 (a partir de SINCE_1_11.day)
  { id: 'e34', since: SINCE_1_11.day, f: 'vol', e: '🌊', t: 'Chegue a três quartos da meta antes das 20h', p: (es, g) => sumBefore(es, 1200, g) / (g * 0.75) },
  { id: 'e2am', since: SINCE_1_11.day, f: 'cnt', e: '🌞', t: 'Beba água 2 vezes antes do meio-dia', p: (es) => es.filter((e) => isWater(e) && minOf(e.t) < 720).length / 2 },
  { id: 'ewake', since: SINCE_1_11.day, f: 'spr', e: '🌄', t: 'Beba água antes das 9h', p: (es) => inWindow(es, 0, 540) },
  { id: 'eeve', since: SINCE_1_11.day, f: 'spr', e: '🌙', t: 'Beba água à noite, depois das 18h', p: (es) => inWindow(es, 1080, 1440) },
  // 1.12.0 (a partir de SINCE_1_12.day)
  { id: 'e13', since: SINCE_1_12.day, f: 'vol', e: '🕛', t: 'Chegue a um terço da meta antes do meio-dia', p: (es, g) => sumBefore(es, 720, g) / (g / 3) },
  { id: 'e2pm', since: SINCE_1_12.day, f: 'cnt', e: '⛅', t: 'Beba água 2 vezes à tarde', p: (es) => waterIn(es, 720, 1080) / 2 },
  { id: 'esnack', since: SINCE_1_12.day, f: 'spr', e: '🍪', t: 'Beba água no lanche da tarde, entre 15h e 17h', p: (es) => inWindow(es, 900, 1020) },
  // 1.13.0 (a partir de SINCE_1_13.day)
  { id: 'ehalf16', since: SINCE_1_13.day, f: 'vol', e: '🕓', t: 'Chegue à metade da meta antes das 16h', p: (es, g) => sumBefore(es, 960, g) / (g / 2) },
  { id: 'e2eve', since: SINCE_1_13.day, f: 'cnt', e: '🌉', t: 'Beba água 2 vezes à noite, depois das 18h', p: (es) => waterIn(es, 1080, 1440) / 2 },
  { id: 'emid', since: SINCE_1_13.day, f: 'spr', e: '🌻', t: 'Beba água no meio da manhã, entre 9h e 11h', p: (es) => inWindow(es, 540, 660) },
  // 1.14.0 (a partir de SINCE_1_14.day)
  { id: 'e23', since: SINCE_1_14.day, f: 'vol', e: '🏊', t: 'Chegue a dois terços da meta antes das 18h', p: (es, g) => sumBefore(es, 1080, g) / ((g * 2) / 3) },
  { id: 'eblocks4', since: SINCE_1_14.day, f: 'cnt', e: '⏲️', t: 'Beba água a cada 4 horas, das 8h às 20h', p: (es) => spans(es, 480, 240, 3) / 3 },
  { id: 'emorneve', since: SINCE_1_14.day, f: 'spr', e: '🌅', t: 'Beba água antes das 12h e depois das 18h', p: (es) => (inWindow(es, 0, 720) + inWindow(es, 1080, 1440)) / 2 },
];
export const MISSIONS_HARD = [
  { id: 'hv17', f: 'vol', e: '🏁', t: 'Bata a meta antes das 17h', p: (es, g) => sumBefore(es, 1020, g) / g },
  { id: 'hhalf', f: 'vol', e: '⏰', t: 'Chegue à metade da meta antes das 13h', p: (es, g) => sumBefore(es, 780, g) / (g / 2) },
  { id: 'h8', f: 'cnt', e: '🔢', t: 'Beba água 8 vezes hoje', p: (es) => nWater(es) / 8 },
  { id: 'hhours', f: 'cnt', e: '🕘', t: 'Beba água em 6 horários diferentes', p: (es) => hoursOf(es) / 6 },
  { id: 'hblocks', f: 'cnt', e: '⌚', t: 'Beba água a cada 3 horas, das 8h às 20h', p: (es) => spans(es, 480, 180, 4) / 4 },
  { id: 'hbal', f: 'spr', e: '⚖️', t: 'Beba 300 ml em cada parte do dia: manhã, tarde e noite', p: (es, g) => byPart(es, eff).reduce((a, v) => a + Math.min(1, v / Math.min(300, g / 3)), 0) / 3 },
  { id: 'h2x3', f: 'spr', e: '🌈', t: 'Beba água 2 vezes de manhã, 2 à tarde e 2 à noite', p: (es) => byPart(es, () => 1).reduce((a, v) => a + Math.min(1, v / 2), 0) / 3 },
  // 1.11.0 (a partir de SINCE_1_11.day)
  { id: 'h1l11', since: SINCE_1_11.day, f: 'vol', e: '🚰', t: 'Chegue a 1 L antes das 11h', p: (es, g) => sumBefore(es, 660, g) / Math.min(1000, g) },
  { id: 'h10', since: SINCE_1_11.day, f: 'cnt', e: '🔟', t: 'Beba água 10 vezes hoje', p: (es) => nWater(es) / 10 },
  { id: 'hbook', since: SINCE_1_11.day, f: 'spr', e: '🌃', t: 'Beba água antes das 8h e depois das 20h', p: (es) => (inWindow(es, 0, 480) + inWindow(es, 1200, 1440)) / 2 },
  { id: 'h3x3', since: SINCE_1_11.day, f: 'spr', e: '🔆', t: 'Beba água 3 vezes de manhã, 3 à tarde e 3 à noite', p: (es) => byPart(es, () => 1).reduce((a, v) => a + Math.min(1, v / 3), 0) / 3 },
  // 1.12.0 (a partir de SINCE_1_12.day)
  { id: 'h23', since: SINCE_1_12.day, f: 'vol', e: '🏃', t: 'Chegue a dois terços da meta antes das 15h', p: (es, g) => sumBefore(es, 900, g) / ((g * 2) / 3) },
  { id: 'hblocks2', since: SINCE_1_12.day, f: 'cnt', e: '🔔', t: 'Beba água a cada 2 horas, das 8h às 20h', p: (es) => spans(es, 480, 120, 6) / 6 },
  { id: 'hnight2', since: SINCE_1_12.day, f: 'spr', e: '🌌', t: 'Beba água em 2 horários diferentes à noite, depois das 18h', p: (es) => hoursOf(es, 1080) / 2 },
  // 1.13.0 (a partir de SINCE_1_13.day)
  { id: 'h13a', since: SINCE_1_13.day, f: 'vol', e: '⚡', t: 'Chegue a um terço da meta antes das 10h', p: (es, g) => sumBefore(es, 600, g) / (g / 3) },
  { id: 'hhours8', since: SINCE_1_13.day, f: 'cnt', e: '🕗', t: 'Beba água em 8 horários diferentes', p: (es) => hoursOf(es) / 8 },
  { id: 'hthree', since: SINCE_1_13.day, f: 'spr', e: '🍴', t: 'Beba água antes das 10h, no almoço e depois das 18h', p: (es) => (inWindow(es, 0, 600) + inWindow(es, 660, 900) + inWindow(es, 1080, 1440)) / 3 },
  // 1.14.0 (a partir de SINCE_1_14.day)
  { id: 'h34', since: SINCE_1_14.day, f: 'vol', e: '🚵', t: 'Chegue a três quartos da meta antes das 17h', p: (es, g) => sumBefore(es, 1020, g) / ((g * 3) / 4) },
  { id: 'h4am', since: SINCE_1_14.day, f: 'cnt', e: '☀️', t: 'Beba água 4 vezes antes do meio-dia', p: (es) => waterIn(es, 0, 720) / 4 },
  { id: 'hafter4', since: SINCE_1_14.day, f: 'spr', e: '🌴', t: 'Beba água em 4 horários diferentes à tarde, entre 12h e 18h', p: (es) => hoursOf(es, 720, 1080) / 4 },
];
// O hash acima é linear: datas seguidas (e baralhos de ids parecidos) dão números parecidos, e o sorteio sairia em sequência. Este misturador (o final do MurmurHash3) espalha.
const mix32 = (h) => { h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0; };
const rnd = (s) => mix32(hash(s));
// Sorteio pela data, sem repetir a família das missões já escolhidas (se um dia nada sobrar, vale qualquer uma).
// 1.14.1: `recent` = os ids que esta mesma missão (a leve ou a ousada) teve nos últimos dias (o de ontem primeiro); eles saem do sorteio. A família manda: se ela deixar só repetidas, vale
// qualquer uma menos a de ontem, e só em último caso (nunca acontece com as listas de hoje: tests/missions-chain.test.js confere os três anos seguintes) a de ontem.
const tierPick = (pool, k, tag, taken, recent) => {
  let ok = pool.filter((m) => taken.indexOf(m.f) < 0);
  if (!ok.length) ok = pool;
  if (recent) {
    const fresh = ok.filter((m) => recent.indexOf(m.id) < 0), other = ok.filter((m) => m.id !== recent[0]);
    ok = fresh.length ? fresh : other.length ? other : ok;
  }
  return ok[rnd(k + ':' + tag) % ok.length];
};
// A leve e a ousada de um dia como sempre foram (a regra da 1.10.0 à 1.14.0): só a data e a família da missão do dia. Vale antes da estreia da trava (NOREPEAT_FROM) e para além do alcance dela (CHAIN_DAYS).
const legacyTiers = (k, main) => {
  const easy = tierPick(poolAt(MISSIONS_EASY, k), k, 'e', [main.f]);
  return { easy: easy, hard: tierPick(poolAt(MISSIONS_HARD, k), k, 'h', [main.f, easy.f]) };
};
// 1.14.1: a leve e a ousada de hoje não repetem as dos 3 dias anteriores (até aqui o sorteio só olhava a data e, uns 5 dias em cada 100 na leve e 3 em 100 na ousada, o dia seguinte caía na mesma de ontem).
// Como cada dia depende dos anteriores, o sorteio virou uma corrente: do dia da estreia (NOREPEAT_FROM) para a frente, cada dia sai do sorteio de sempre (a mesma data, a mesma família), só que sem as
// missões dos NOREPEAT_DAYS dias de antes. Os dias de antes da estreia (inclusive os 3 que a corrente consulta) seguem a regra antiga, então nada do que já passou muda (tests/fixtures + tests/missions-chain.test.js).
// A missão do dia (`main`) não muda: são só 5 e a regra dela é outra. Quem tiver a versão antiga ainda vê o sorteio antigo; os dois lados batem de novo assim que o celular atualiza.
// Como a corrente é uma conta de dia a dia, ela guarda o que já calculou (o próximo dia custa uma conta só). A guarda vale para a lista de entradas de agora: se alguém trocar o conteúdo das listas
// (um teste faz isso), ela recomeça do zero. Para além de CHAIN_DAYS dias da estreia (cerca de 10 anos, um relógio de celular maluco) volta a regra antiga: o custo da conta fica sempre pequeno.
// Entrada nova das listas segue a regra de sempre (só no fim, com `since` no futuro): ela só muda a corrente a partir da estreia dela.
export const NOREPEAT_FROM = '2026-12-14'; // segunda-feira, 4 dias depois da publicação
export const NOREPEAT_DAYS = 3;
const CHAIN_DAYS = 3660, CHAIN_END = addDays(NOREPEAT_FROM, CHAIN_DAYS);
let CHAIN = { sig: '', at: {} };
const poolSig = () => MISSIONS_EASY.concat(MISSIONS_HARD).map((m) => m.id + ':' + m.f + ':' + (m.since || '')).join();
function chainDay(d, at) {
  const main = missionFor(d), re = [], rh = [];
  for (let j = 1; j <= NOREPEAT_DAYS; j++) { const p = addDays(d, -j), t = p >= NOREPEAT_FROM ? at[p] : legacyTiers(p, missionFor(p)); re.push(t.easy.id); rh.push(t.hard.id); }
  const easy = tierPick(poolAt(MISSIONS_EASY, d), d, 'e', [main.f], re);
  return { easy: easy, hard: tierPick(poolAt(MISSIONS_HARD, d), d, 'h', [main.f, easy.f], rh) };
}
function chainOf(k) {
  const sig = poolSig();
  if (CHAIN.sig !== sig) CHAIN = { sig: sig, at: {} };
  const at = CHAIN.at, todo = [];
  for (let d = k; d >= NOREPEAT_FROM && !at[d]; d = addDays(d, -1)) todo.push(d); // de k para trás até um dia que já está guardado (ou a estreia)
  for (let i = todo.length - 1; i >= 0; i--) at[todo[i]] = chainDay(todo[i], at); // e de lá para a frente, um dia de cada vez
  return at[k];
}
// As três missões do dia k: { main: a de sempre, easy: a leve, hard: a ousada }
export function missionsOf(k) {
  const main = missionFor(k), t = k >= NOREPEAT_FROM && k <= CHAIN_END ? chainOf(k) : legacyTiers(k, main);
  return { main: main, easy: t.easy, hard: t.hard };
}
// Quanto da missão m (a leve ou a ousada) o dia já cumpriu: 0 a 1
export const tierProgress = (m, day, goal) => Math.min(1, m.p((day && day.entries) || [], goal || 2000));
// As leves e as ousadas cumpridas ficam em S.extras: { 'AAAA-MM-DD:e' (leve) ou ':h' (ousada): instante }. As do dia seguem em S.missions, como sempre.
export const extraKey = (k, t) => k + ':' + t;
// "Dia cheio": as três missões do dia k cumpridas (a do dia, a leve e a ousada)
export const isTrio = (S, k) => !!((S.missions || {})[k] && (S.extras || {})[k + ':e'] && (S.extras || {})[k + ':h']);

/* ---------- conquistas ---------- */
// A ORDEM desta lista é um contrato (ver medalMask): cada medalha é um bit do perfil que a turma vê, e medalha nova entra só NO FIM (as 12 primeiras
// são da 1.0 a 1.5; as de 1.6.0 em diante vêm depois). A Jornada mostra por grupo (MEDAL_GROUPS), então a ordem da tela não segue a do bit.
// p (opcional) = o andamento de quem ainda não a tem: [quanto já fez, quanto precisa, unidade]; sem p, a medalha é "tudo ou nada" e a
// Jornada não mostra quanto falta. test e p olham o contexto de context(): as duas contas têm que concordar (tests/core.test.js confere).
export const ACHIEVEMENTS = [
  { id: 'first', e: '💧', t: 'Primeira gota', d: 'Fez o primeiro registro', test: (c) => c.entries >= 1 },
  { id: 'goal', e: '🎯', t: 'Na mosca', d: 'Bateu a meta pela 1ª vez', test: (c) => c.daysMet >= 1 },
  { id: 's3', e: '🔥', t: 'Pegando o ritmo', d: '3 dias seguidos na meta', p: (c) => [c.best, 3, 'dias'], test: (c) => c.best >= 3 },
  { id: 's7', e: '🌊', t: 'Semana fluida', d: '7 dias seguidos na meta', p: (c) => [c.best, 7, 'dias'], test: (c) => c.best >= 7 },
  { id: 's14', e: '💎', t: 'Quinzena firme', d: '14 dias seguidos na meta', p: (c) => [c.best, 14, 'dias'], test: (c) => c.best >= 14 },
  { id: 's30', e: '🏆', t: 'Maré alta', d: '30 dias seguidos na meta', p: (c) => [c.best, 30, 'dias'], test: (c) => c.best >= 30 },
  { id: 'early', e: '🌅', t: 'Madrugador', d: '500 ml de água antes das 9h', test: (c) => c.early },
  { id: 'sunset', e: '🌇', t: 'Antes do pôr do sol', d: 'Meta batida antes das 18h', test: (c) => c.sunset },
  { id: 'mission', e: '🧭', t: 'Missão cumprida', d: 'Completou uma missão do dia', test: (c) => c.missions >= 1 },
  { id: 'm10', e: '🗺️', t: 'Explorador', d: '10 missões completas', p: (c) => [c.missions, 10, 'missões'], test: (c) => c.missions >= 10 },
  { id: 'weekend', e: '🏖️', t: 'Fim de semana em dia', d: 'Meta no sábado e no domingo', test: (c) => c.weekend },
  { id: 'd10', e: '🎖️', t: 'Dez na meta', d: 'Meta batida em 10 dias, seguidos ou não', p: (c) => [c.daysMet, 10, 'dias'], test: (c) => c.daysMet >= 10 },
  // 1.6.0: os bits 12 a 23
  { id: 's60', e: '🌕', t: 'Maré viva', d: '60 dias seguidos na meta', p: (c) => [c.best, 60, 'dias'], test: (c) => c.best >= 60 },
  { id: 's100', e: '🔱', t: 'Lenda da maré', d: '100 dias seguidos na meta', p: (c) => [c.best, 100, 'dias'], test: (c) => c.best >= 100 },
  { id: 'd30', e: '🏅', t: 'Trinta na meta', d: 'Meta batida em 30 dias, seguidos ou não', p: (c) => [c.daysMet, 30, 'dias'], test: (c) => c.daysMet >= 30 },
  { id: 'd100', e: '💯', t: 'Cem na meta', d: 'Meta batida em 100 dias, seguidos ou não', p: (c) => [c.daysMet, 100, 'dias'], test: (c) => c.daysMet >= 100 },
  { id: 'm30', e: '⛵', t: 'Navegador', d: '30 missões completas', p: (c) => [c.missions, 30, 'missões'], test: (c) => c.missions >= 30 },
  { id: 'early7', e: '🌄', t: 'Alvorada', d: '500 ml de água antes das 9h, em 7 dias', p: (c) => [c.earlyDays, 7, 'dias'], test: (c) => c.earlyDays >= 7 },
  { id: 'sunset5', e: '⏳', t: 'Relógio da maré', d: 'Meta batida antes das 18h, em 5 dias', p: (c) => [c.sunsetDays, 5, 'dias'], test: (c) => c.sunsetDays >= 5 },
  { id: 'thirds7', e: '🌗', t: 'Dia redondo', d: 'Água de manhã, tarde e noite, em 7 dias', p: (c) => [c.thirdsDays, 7, 'dias'], test: (c) => c.thirdsDays >= 7 },
  { id: 'win25', e: '🥇', t: 'Mês de ouro', d: 'Meta batida em 25 de 30 dias corridos', p: (c) => [c.win30, 25, 'dias'], test: (c) => c.win30 >= 25 },
  { id: 'back', e: '🏄', t: 'Volta por cima', d: 'Bateu a meta depois de 3 dias sem bater', test: (c) => c.back },
  { id: 'weekends4', e: '🏝️', t: 'Fins de semana firmes', d: 'Sábado e domingo na meta, 4 vezes', p: (c) => [c.weekends, 4, 'fins de semana'], test: (c) => c.weekends >= 4 },
  { id: 'wwd', e: '🌍', t: 'Dia Mundial da Água', d: 'Água registrada em 22 de março', test: (c) => c.wwd },
  // 1.7.0: os bits 24 a 29, que vão na SEGUNDA palavra da máscara (md2; ver medalMask2). live = não sai do histórico: é dada na hora em que acontece
  // (a turma só existe ao vivo) e fica guardada em S.achievements, por isso é a data guardada que vale e ela vai no backup da conta.
  { id: 'm1', e: '📆', t: 'Um mês de Maré', d: 'Água registrada em 30 dias diferentes', p: (c) => [c.daysUsed, 30, 'dias'], test: (c) => c.daysUsed >= 30 },
  { id: 'use100', e: '🏵️', t: 'Cem dias de Maré', d: 'Água registrada em 100 dias diferentes', p: (c) => [c.daysUsed, 100, 'dias'], test: (c) => c.daysUsed >= 100 },
  { id: 'summer', e: '🌞', t: 'Verão em dia', d: 'Meta batida em 30 dias entre 21 de dezembro e 20 de março', test: (c) => c.summer >= 30 },
  { id: 'weekends12', e: '🌴', t: 'Fins de semana de ouro', d: 'Sábado e domingo na meta, 12 vezes', p: (c) => [c.weekends, 12, 'fins de semana'], test: (c) => c.weekends >= 12 },
  { id: 'oceans', e: '⚓', t: 'Dia dos Oceanos', d: 'Água registrada em 8 de junho', test: (c) => c.oceans },
  { id: 'crew', e: '🤝', t: 'Turma completa', d: 'Você e pelo menos 2 amigos bateram a meta no mesmo dia', live: true, test: () => false },
  // 1.10.0: os bits 30 a 36 (os bits 6 a 12 de md2). Vêm das missões extras e dos desafios da semana e do mês, que ficam guardados em S.extras e S.challenges (como as
  // missões do dia, em S.missions); a data de cada medalha, no histórico, é a do dia em que a conta fechou (medalDates).
  { id: 'trio', e: '🍀', t: 'Trio de missões', d: 'Cumpriu as 3 missões do mesmo dia', test: (c) => c.trios >= 1 },
  { id: 'trio7', e: '🌟', t: 'Sete trios', d: 'As 3 missões do dia cumpridas em 7 dias', p: (c) => [c.trios, 7, 'dias'], test: (c) => c.trios >= 7 },
  { id: 'wk1', e: '📅', t: 'Semana vencida', d: 'Completou o desafio da semana', test: (c) => c.weeksWon >= 1 },
  { id: 'wk4', e: '🎉', t: 'Quatro semanas vencidas', d: 'Completou o desafio da semana, 4 vezes', p: (c) => [c.weeksWon, 4, 'desafios'], test: (c) => c.weeksWon >= 4 },
  { id: 'wk12', e: '🏔️', t: 'Trimestre de desafios', d: 'Completou o desafio da semana, 12 vezes', p: (c) => [c.weeksWon, 12, 'desafios'], test: (c) => c.weeksWon >= 12 },
  { id: 'mo1', e: '🌙', t: 'Mês vencido', d: 'Completou o desafio do mês', test: (c) => c.monthsWon >= 1 },
  { id: 'mo3', e: '🌌', t: 'Três meses vencidos', d: 'Completou o desafio do mês, 3 vezes', p: (c) => [c.monthsWon, 3, 'desafios'], test: (c) => c.monthsWon >= 3 },
  // 1.11.0: os bits 37 e 38 (os bits 13 e 14 de md2). Vêm do desafio da turma, que fica guardado em S.crewWon (como os desafios da semana e do mês, em S.challenges): a data
  // de cada medalha, no histórico, é a do dia em que a turma venceu (medalDates).
  { id: 'cw1', e: '🚣', t: 'Remando juntos', d: 'A turma venceu o desafio da semana', test: (c) => c.crewWins >= 1 },
  { id: 'cw4', e: '🛶', t: 'Time da maré', d: 'A turma venceu o desafio da semana, 4 vezes', p: (c) => [c.crewWins, 4, 'desafios'], test: (c) => c.crewWins >= 4 },
  // 1.14.0: os bits 39 e 40 (os bits 15 e 16 de md2). Vêm do desafio do mês da turma, que fica na mesma tabela S.crewWon, com a chave AAAA-MM (as chaves de 10 caracteres, as das semanas, seguem nas duas medalhas de cima): a data
  // de cada medalha, no histórico, é a do dia em que a turma venceu o mês (medalDates). Ainda cabem no limite da nuvem: o md2 vai até 2147483647 (31 bits), e estas ficam nos bits 15 e 16.
  { id: 'cm1', e: '🛳️', t: 'Navegando juntos', d: 'A turma venceu o desafio do mês', test: (c) => c.crewMonths >= 1 },
  { id: 'cm3', e: '🐳', t: 'Frota da maré', d: 'A turma venceu o desafio do mês, 3 vezes', p: (c) => [c.crewMonths, 3, 'desafios'], test: (c) => c.crewMonths >= 3 },
];
export const MEDALS_1_5 = 12; // quantas medalhas já existiam até a 1.5.x: as do índice 12 em diante chegaram na 1.6.0
export const MEDALS_1_6 = 24; // até a 1.6.x: as do índice 24 em diante chegaram na 1.7.0 (e vão na segunda palavra da máscara)
export const MEDALS_1_9 = 30; // até a 1.9.x: as do índice 30 em diante chegaram na 1.10.0 (também na segunda palavra: nada a publicar no Firebase)
export const MEDALS_1_10 = 37; // até a 1.10.x: as do índice 37 em diante chegaram na 1.11.0 (também na segunda palavra)
export const MEDALS_1_13 = 39; // até a 1.13.x (a 1.11.0 trouxe as de índice 37 e 38; a 1.12.0 e a 1.13.0 não trouxeram nenhuma): as do índice 39 em diante chegaram na 1.14.0 (também na segunda palavra)
export const CREW_MIN = 3; // a medalha "Turma completa" pede você e pelo menos 2 amigos (3 pessoas) na meta no mesmo dia
export const achievementById = (id) => { for (let i = 0; i < ACHIEVEMENTS.length; i++) if (ACHIEVEMENTS[i].id === id) return ACHIEVEMENTS[i]; return null; };
// Como a Jornada agrupa as medalhas (do mais simples ao mais difícil dentro de cada grupo). Só a tela usa isto: o bit de cada medalha segue a ordem de ACHIEVEMENTS.
// tests/core.test.js confere que toda medalha aparece em exatamente um grupo.
export const MEDAL_GROUPS = [
  { t: 'Começos e missões', ids: ['first', 'goal', 'mission', 'm10', 'm1', 'm30', 'use100'] },
  { t: 'Sequências', ids: ['s3', 's7', 's14', 's30', 's60', 's100'] },
  { t: 'Metas batidas', ids: ['d10', 'd30', 'd100', 'win25', 'back'] },
  { t: 'Rotina do dia', ids: ['early', 'early7', 'sunset', 'sunset5', 'thirds7'] },
  { t: 'Fins de semana e datas', ids: ['weekend', 'weekends4', 'weekends12', 'summer', 'wwd', 'oceans'] },
  { t: 'Desafios', ids: ['trio', 'trio7', 'wk1', 'wk4', 'wk12', 'mo1', 'mo3'] },
  { t: 'Com a turma', ids: ['crew', 'cw1', 'cw4', 'cm1', 'cm3'] },
];

/* Fatos de um dia para as medalhas. goal = day.goal || 2000; hit = o minuto do dia em que a meta foi batida (-1 = não bateu), com a mesma regra de
   isMet (água, mais os outros líquidos até o limite, se "somar na meta" estiver ligado). first = minuto do primeiro registro de água (-1 = nenhum);
   morning / m10 = água antes das 9h / das 10h; parts = em quantos terços do dia (manhã, tarde, noite) houve água. */
function dayFact(day, k) {
  const g = day.goal || 2000, cap = mixCap(g), es = (day.entries || []).slice().sort((a, b) => a.t - b.t), seen = {};
  let cum = 0, oth = 0, morning = 0, m10 = 0, hit = -1, first = -1, n = 0, parts = 0;
  es.forEach((e) => {
    const v = eff(e), m = minOf(e.t);
    if (v) {
      cum += v; n++;
      if (m < 540) morning += v;
      if (m < 600) m10 += v;
      if (first < 0 || m < first) first = m;
      const part = m < 720 ? 0 : m < 1080 ? 1 : 2;
      if (!seen[part]) { seen[part] = 1; parts++; }
    } else oth += otherMl(e);
    if (hit < 0 && cum + (MIX ? Math.min(oth, cap) : 0) >= g) hit = m;
  });
  return { k: k, cum: cum, n: n, morning: morning, m10: m10, hit: hit, first: first, parts: parts };
}
const dayFacts = (S) => Object.keys(S.days).sort().map((k) => dayFact(S.days[k], k));
const dnum = (k) => { const p = k.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5); }; // o dia como um número inteiro (sem fuso nem horário de verão)
// O verão (de 21 de dezembro a 20 de março) a que um dia pertence: o ano em que ele começou (dezembro de 2026 e fevereiro de 2027 são o verão 2026), ou 0 se não é verão
const summerOf = (k) => { const y = +k.slice(0, 4), md = k.slice(5); return md >= '12-21' ? y : md <= '03-20' ? y - 1 : 0; };

/* ---------- desafios da semana e do mês (1.10.0) ---------- */
// A semana (de segunda a domingo, como o ranking da turma) e o mês de calendário têm, cada um, UM desafio, sorteado pela data (o mesmo para todo mundo). Todos são contas
// de DIAS: quantos dias da semana (ou do mês) cumprem uma regra, e cada regra olha só o ritmo e a constância, como as missões. day(f, d, S, k) diz se o dia k conta:
// f = os fatos do dia (dayFact; EMPTY_FACT se não há registro), d = o dia guardado (ou undefined) e S = o estado (para as missões já cumpridas). need = quantos dias fecham.
// Quem fecha um desafio o guarda em S.challenges: { 'AAAA-MM-DD' (a segunda-feira da semana) ou 'AAAA-MM' (o mês): instante }. Depois de guardado, apagar registros não o desfaz.
const EMPTY_FACT = { k: '', cum: 0, n: 0, morning: 0, m10: 0, hit: -1, first: -1, parts: 0 };
const hitBy = (f, min) => f.hit >= 0 && f.hit < min; // a meta foi batida antes do minuto min
const wasDone = (m, k) => !!(m && m[k]);
const halfBy = (d, min) => !!d && sumBefore(d.entries || [], min, d.goal || 2000) * 2 >= (d.goal || 2000); // o dia chegou à metade da meta antes do minuto min
const fracBy = (d, min, num, den) => !!d && sumBefore(d.entries || [], min, d.goal || 2000) * den >= (d.goal || 2000) * num; // o dia chegou a num/den da meta antes do minuto min (1.14.0; halfBy é o caso 1/2)
const waterBetween = (d, a, b) => !!d && inWindow(d.entries || [], a, b) === 1; // houve água entre a e b (minutos do dia)
export const WEEKLY = [
  { id: 'wgoal', e: '🎯', t: 'Meta em 5 dias', d: 'Bata a meta em 5 dias desta semana', need: 5, day: (f) => f.hit >= 0 },
  { id: 'wmorn', e: '🌅', t: 'Manhãs de água', d: 'Beba 500 ml de água antes das 10h em 4 dias desta semana', need: 4, day: (f) => f.m10 >= 500 },
  { id: 'wsun', e: '🌇', t: 'Antes do pôr do sol', d: 'Bata a meta antes das 18h em 3 dias desta semana', need: 3, day: (f) => hitBy(f, 1080) },
  { id: 'wthirds', e: '🌗', t: 'Dias redondos', d: 'Beba água de manhã, à tarde e à noite em 4 dias desta semana', need: 4, day: (f) => f.parts === 3 },
  { id: 'wsix', e: '🔁', t: 'Seis goles por dia', d: 'Beba água pelo menos 6 vezes em 5 dias desta semana', need: 5, day: (f) => f.n >= 6 },
  { id: 'wused', e: '📅', t: 'Sem dia em branco', d: 'Registre água em 6 dias desta semana', need: 6, day: (f) => f.n >= 1 },
  { id: 'wmis', e: '🧭', t: 'Missões da semana', d: 'Cumpra a missão do dia em 4 dias desta semana', need: 4, day: (f, d, S, k) => wasDone(S.missions, k) },
  { id: 'whalf', e: '⏰', t: 'Metade até as 15h', d: 'Chegue à metade da meta antes das 15h em 4 dias desta semana', need: 4, day: (f, d) => halfBy(d, 900) },
  { id: 'wtrio', e: '🍀', t: 'Trios de missões', d: 'Cumpra as 3 missões do dia em 2 dias desta semana', need: 2, day: (f, d, S, k) => isTrio(S, k) },
  // 1.11.0 (a partir de SINCE_1_11.week, uma segunda-feira)
  { id: 'wearly', since: SINCE_1_11.week, e: '🐓', t: 'Água ao amanhecer', d: 'Beba 500 ml de água antes das 9h em 3 dias desta semana', need: 3, day: (f) => f.morning >= 500 },
  { id: 'wfirst', since: SINCE_1_11.week, e: '⏱️', t: 'Começo cedo', d: 'Faça o primeiro registro de água antes das 10h em 5 dias desta semana', need: 5, day: (f) => f.first >= 0 && f.first < 600 },
  { id: 'wspread', since: SINCE_1_11.week, e: '🕒', t: 'Água bem espalhada', d: 'Beba água em 5 horários diferentes em 4 dias desta semana', need: 4, day: (f, d) => !!d && hoursOf(d.entries || []) >= 5 },
  { id: 'wlight', since: SINCE_1_11.week, e: '🍃', t: 'Missões leves', d: 'Cumpra a missão leve em 4 dias desta semana', need: 4, day: (f, d, S, k) => wasDone(S.extras, extraKey(k, 'e')) },
  { id: 'wbold', since: SINCE_1_11.week, e: '🚀', t: 'Missões ousadas', d: 'Cumpra a missão ousada em 2 dias desta semana', need: 2, day: (f, d, S, k) => wasDone(S.extras, extraKey(k, 'h')) },
  // 1.12.0 (a partir de SINCE_1_12.week, uma segunda-feira)
  { id: 'wblocks', since: SINCE_1_12.week, e: '🔔', t: 'Água a cada 3 horas', d: 'Beba água a cada 3 horas, das 8h às 20h, em 3 dias desta semana', need: 3, day: (f, d) => !!d && spans(d.entries || [], 480, 180, 4) === 4 },
  { id: 'weve', since: SINCE_1_12.week, e: '🌛', t: 'Ritual da noite', d: 'Beba água à noite, depois das 18h, em 5 dias desta semana', need: 5, day: (f, d) => waterBetween(d, 1080, 1440) },
  { id: 'wlunch', since: SINCE_1_12.week, e: '🍽️', t: 'Água no almoço', d: 'Beba água na hora do almoço, entre 11h e 15h, em 5 dias desta semana', need: 5, day: (f, d) => waterBetween(d, 660, 900) },
  { id: 'w8', since: SINCE_1_12.week, e: '💦', t: 'Oito goles por dia', d: 'Beba água pelo menos 8 vezes em 3 dias desta semana', need: 3, day: (f) => f.n >= 8 },
  // 1.13.0 (a partir de SINCE_1_13.week, uma segunda-feira)
  { id: 'wlate', since: SINCE_1_13.week, e: '🌆', t: 'Meta antes das 20h', d: 'Bata a meta antes das 20h em 5 dias desta semana', need: 5, day: (f) => hitBy(f, 1200) },
  { id: 'whalf13', since: SINCE_1_13.week, e: '🕐', t: 'Metade até as 13h', d: 'Chegue à metade da meta antes das 13h em 3 dias desta semana', need: 3, day: (f, d) => halfBy(d, 780) },
  { id: 'wsnack', since: SINCE_1_13.week, e: '🍪', t: 'Água no lanche', d: 'Beba água no lanche da tarde, entre 15h e 17h, em 5 dias desta semana', need: 5, day: (f, d) => waterBetween(d, 900, 1020) },
  { id: 'wbook', since: SINCE_1_13.week, e: '📖', t: 'Começo e fim do dia', d: 'Beba água antes das 10h e depois das 18h, no mesmo dia, em 4 dias desta semana', need: 4, day: (f, d) => waterBetween(d, 0, 600) && waterBetween(d, 1080, 1440) },
  // 1.14.0 (a partir de SINCE_1_14.week, uma segunda-feira)
  { id: 'wblocks4', since: SINCE_1_14.week, e: '⏲️', t: 'Água a cada 4 horas', d: 'Beba água a cada 4 horas, das 8h às 20h, em 5 dias desta semana', need: 5, day: (f, d) => !!d && spans(d.entries || [], 480, 240, 3) === 3 },
  { id: 'w23', since: SINCE_1_14.week, e: '🏊', t: 'Dois terços até as 17h', d: 'Chegue a dois terços da meta antes das 17h em 4 dias desta semana', need: 4, day: (f, d) => fracBy(d, 1020, 2, 3) },
  { id: 'wmid', since: SINCE_1_14.week, e: '🌻', t: 'Água no meio da manhã', d: 'Beba água no meio da manhã, entre 9h e 11h, em 5 dias desta semana', need: 5, day: (f, d) => waterBetween(d, 540, 660) },
];
export const MONTHLY = [
  { id: 'mgoal', e: '🏅', t: 'Meta em 20 dias', d: 'Bata a meta em 20 dias deste mês', need: 20, day: (f) => f.hit >= 0 },
  { id: 'mmorn', e: '🌄', t: 'Manhãs de água', d: 'Beba 500 ml de água antes das 10h em 12 dias deste mês', need: 12, day: (f) => f.m10 >= 500 },
  { id: 'msun', e: '⏳', t: 'Antes do pôr do sol', d: 'Bata a meta antes das 18h em 8 dias deste mês', need: 8, day: (f) => hitBy(f, 1080) },
  { id: 'mthirds', e: '🌗', t: 'Dias redondos', d: 'Beba água de manhã, à tarde e à noite em 15 dias deste mês', need: 15, day: (f) => f.parts === 3 },
  { id: 'mmis', e: '🧭', t: 'Missões do mês', d: 'Cumpra a missão do dia em 15 dias deste mês', need: 15, day: (f, d, S, k) => wasDone(S.missions, k) },
  { id: 'mtrio', e: '🍀', t: 'Trios de missões', d: 'Cumpra as 3 missões do dia em 8 dias deste mês', need: 8, day: (f, d, S, k) => isTrio(S, k) },
  { id: 'mused', e: '📆', t: 'Presença', d: 'Registre água em 25 dias deste mês', need: 25, day: (f) => f.n >= 1 },
  // 1.11.0 (a partir de SINCE_1_11.month)
  { id: 'mearly', since: SINCE_1_11.month, e: '🐓', t: 'Água ao amanhecer', d: 'Beba 500 ml de água antes das 9h em 10 dias deste mês', need: 10, day: (f) => f.morning >= 500 },
  { id: 'msix', since: SINCE_1_11.month, e: '🔁', t: 'Seis goles por dia', d: 'Beba água pelo menos 6 vezes em 20 dias deste mês', need: 20, day: (f) => f.n >= 6 },
  { id: 'mlate', since: SINCE_1_11.month, e: '🌆', t: 'Meta antes das 20h', d: 'Bata a meta antes das 20h em 20 dias deste mês', need: 20, day: (f) => hitBy(f, 1200) },
  { id: 'mlight', since: SINCE_1_11.month, e: '🍃', t: 'Missões leves', d: 'Cumpra a missão leve em 15 dias deste mês', need: 15, day: (f, d, S, k) => wasDone(S.extras, extraKey(k, 'e')) },
  { id: 'mbold', since: SINCE_1_11.month, e: '🚀', t: 'Missões ousadas', d: 'Cumpra a missão ousada em 8 dias deste mês', need: 8, day: (f, d, S, k) => wasDone(S.extras, extraKey(k, 'h')) },
  // 1.12.0 (a partir de SINCE_1_12.month)
  { id: 'mspread', since: SINCE_1_12.month, e: '🕒', t: 'Água bem espalhada', d: 'Beba água em 5 horários diferentes em 15 dias deste mês', need: 15, day: (f, d) => !!d && hoursOf(d.entries || []) >= 5 },
  { id: 'mfirst', since: SINCE_1_12.month, e: '⏱️', t: 'Começo cedo', d: 'Faça o primeiro registro de água antes das 10h em 20 dias deste mês', need: 20, day: (f) => f.first >= 0 && f.first < 600 },
  { id: 'mhalf', since: SINCE_1_12.month, e: '⏰', t: 'Metade até as 15h', d: 'Chegue à metade da meta antes das 15h em 18 dias deste mês', need: 18, day: (f, d) => halfBy(d, 900) },
  { id: 'meve', since: SINCE_1_12.month, e: '🌛', t: 'Ritual da noite', d: 'Beba água à noite, depois das 18h, em 20 dias deste mês', need: 20, day: (f, d) => waterBetween(d, 1080, 1440) },
  // 1.13.0 (a partir de SINCE_1_13.month)
  { id: 'mblocks', since: SINCE_1_13.month, e: '🔔', t: 'Água a cada 3 horas', d: 'Beba água a cada 3 horas, das 8h às 20h, em 12 dias deste mês', need: 12, day: (f, d) => !!d && spans(d.entries || [], 480, 180, 4) === 4 },
  { id: 'mlunch', since: SINCE_1_13.month, e: '🍽️', t: 'Água no almoço', d: 'Beba água na hora do almoço, entre 11h e 15h, em 20 dias deste mês', need: 20, day: (f, d) => waterBetween(d, 660, 900) },
  { id: 'm8', since: SINCE_1_13.month, e: '💦', t: 'Oito goles por dia', d: 'Beba água pelo menos 8 vezes em 12 dias deste mês', need: 12, day: (f) => f.n >= 8 },
  { id: 'mbook', since: SINCE_1_13.month, e: '📖', t: 'Começo e fim do dia', d: 'Beba água antes das 10h e depois das 18h, no mesmo dia, em 15 dias deste mês', need: 15, day: (f, d) => waterBetween(d, 0, 600) && waterBetween(d, 1080, 1440) },
  // 1.14.0 (a partir de SINCE_1_14.month): as versões do mês dos desafios da semana de "Metade até as 13h" e "Água no lanche" (1.13.0) e "Água no meio da manhã" (1.14.0)
  { id: 'mhalf13', since: SINCE_1_14.month, e: '🕐', t: 'Metade até as 13h', d: 'Chegue à metade da meta antes das 13h em 12 dias deste mês', need: 12, day: (f, d) => halfBy(d, 780) },
  { id: 'msnack', since: SINCE_1_14.month, e: '🍪', t: 'Água no lanche', d: 'Beba água no lanche da tarde, entre 15h e 17h, em 20 dias deste mês', need: 20, day: (f, d) => waterBetween(d, 900, 1020) },
  { id: 'mmid', since: SINCE_1_14.month, e: '🌻', t: 'Água no meio da manhã', d: 'Beba água no meio da manhã, entre 9h e 11h, em 20 dias deste mês', need: 20, day: (f, d) => waterBetween(d, 540, 660) },
];
export const weekStart = (k) => addDays(k, -((keyToDate(k).getDay() + 6) % 7)); // a segunda-feira da semana de k
export const monthStart = (k) => k.slice(0, 7) + '-01';
export const monthEnd = (k) => k.slice(0, 7) + '-' + pad(new Date(+k.slice(0, 4), +k.slice(5, 7), 0).getDate()); // o último dia do mês de k
const weekNo = (mon) => Math.floor((dnum(mon) - 4) / 7); // a segunda-feira de 5/1/1970 é a semana 0
const monthNo = (ym) => +ym.slice(0, 4) * 12 + (+ym.slice(5, 7) - 1);
const shuffled = (pool, cycle, tag) => pool.slice().sort((a, b) => rnd(tag + cycle + a.id) - rnd(tag + cycle + b.id) || (a.id < b.id ? -1 : 1));
// O baralho: a cada volta (n semanas ou meses, n = o tamanho da lista) os desafios saem todos uma vez, em ordem embaralhada pela volta. O tempo i pega a carta i % n da volta
// i / n, e a primeira de uma volta nunca é a última da anterior: nenhum desafio sai duas vezes seguidas.
// Épocas (1.11.0): cada `since` diferente abre uma época nova, que recomeça uma volta do zero no tempo noOf(since), com todas as entradas válidas até ali. A primeira época (as entradas sem
// `since`) é o baralho de sempre, carta por carta igual ao da 1.10.0, e a primeira carta de uma época nova também nunca repete a do tempo anterior. Antes da data de estreia a lista maior não existe.
function deckEpochs(pool, noOf) {
  const sinces = [];
  pool.forEach((c) => { if (c.since && sinces.indexOf(c.since) < 0) sinces.push(c.since); });
  sinces.sort();
  return [{ from: 0, since: '', pool: pool.filter((c) => !c.since) }].concat(sinces.map((s) => ({ from: noOf(s), since: s, pool: pool.filter((c) => !c.since || c.since <= s) })));
}
function deckAt(eps, e, i, tag) {
  const p = eps[e].pool, n = p.length, t = e ? tag + '@' + eps[e].since : tag, j = i - eps[e].from, c = Math.floor(j / n), r = j - c * n, cur = shuffled(p, c, t);
  if (r < 2) {
    // a última carta da volta anterior ou, na primeira volta de uma época nova, a carta do tempo que vem antes dela (a última da época anterior)
    const before = c > 0 || !e ? shuffled(p, c - 1, t)[n - 1] : deckAt(eps, e - 1, eps[e].from - 1, tag);
    if (cur[0].id === before.id) { const x = cur[0]; cur[0] = cur[1]; cur[1] = x; }
  }
  return cur[r];
}
function deckPick(pool, i, tag, noOf) {
  const eps = deckEpochs(pool, noOf);
  let e = 0;
  for (let x = 1; x < eps.length; x++) if (i >= eps[x].from) e = x;
  return deckAt(eps, e, i, tag);
}
// 1.14.2: o baralho com memória. O baralho de cima só garante que o mesmo desafio não sai DUAS VEZES SEGUIDAS; nas viradas de volta e de época (e numa lista de só 4 ou 6 cartas, como a da turma) ele deixa sair A, B, A:
// o "Fim de semana da turma" saiu em 16/11, 30/11 e 14/12. Aqui cada volta continua sendo um baralho (cada carta sai uma vez por volta), mas o sorteio olha para trás: a carta de agora é a que tira o menor número no sorteio
// da data entre as que ainda não saíram nesta volta e não são nenhuma das `keep` anteriores (3 semanas na turma, 2 meses no mês da turma); e as cartas novas (`since`) entram na volta em andamento, em vez de recomeçar o baralho.
// Como cada tempo depende dos anteriores, é uma corrente (como a das missões, NOREPEAT_FROM): do tempo `from` (a estreia) para a frente, um de cada vez, guardando o que já calculou (o próximo custa uma conta só).
// Os `keep` tempos de antes da estreia são os do baralho de cima (o que o celular antigo mostrava), então nada do que já passou muda; para além de `span` tempos da estreia (cerca de 10 anos, um relógio de celular
// maluco) volta o baralho de cima, e a conta fica sempre pequena. A guarda vale para as listas de agora (um teste troca o conteúdo delas: a corrente recomeça do zero). Se a volta não tiver mais nada que não seja
// recente (nunca acontece com as listas de hoje, que têm sempre mais cartas que `keep`: tests/crew-deck.test.js confere), vale qualquer uma da volta menos a de ontem; se nem essa houver, qualquer uma da lista menos a de ontem e, em último caso, qualquer uma.
// `burn`: o tempo da estreia já estava em andamento quando a regra chegou (a semana de 14/12/2026 já mostrava uma carta do baralho de cima): essa carta é trocada e conta como já sorteada nesta volta, então só volta na próxima.
// Quem ainda tem a versão antiga vê o sorteio antigo; os dois lados batem de novo assim que o celular atualiza (e o servidor, depois de publicado).
const MEMO = {};
function memoDeck(pool, noOf, tag, o, i) {
  if (!(i >= o.from && i < o.from + o.span)) return deckPick(pool, i, tag, noOf);
  const sig = pool.map((c) => c.id + ':' + (c.since || '')).join();
  let m = MEMO[tag];
  if (!m || m.sig !== sig) {
    const seen = []; // os ids dos `keep` tempos antes da estreia, do mais recente para o mais antigo (só os que existiram: a partir de `first`)
    for (let j = 1; j <= o.keep; j++) if (o.from - j >= o.first) seen.push(deckPick(pool, o.from - j, tag, noOf).id);
    m = MEMO[tag] = { sig: sig, ids: [], bag: [], seen: seen, burned: o.burn ? deckPick(pool, o.from, tag, noOf).id : '' };
  }
  while (m.ids.length <= i - o.from) {
    const t = o.from + m.ids.length, open = pool.filter((c) => !c.since || noOf(c.since) <= t).map((c) => c.id);
    let bag = m.bag;
    if (!m.ids.length) bag = open.filter((id) => id !== m.burned); // a primeira volta abre com a lista de então, menos a carta que o tempo da estreia já mostrava
    else if (!bag.length) bag = open; // a volta acabou: o baralho todo de novo
    else pool.forEach((c) => { if (c.since && noOf(c.since) === t && bag.indexOf(c.id) < 0) bag.push(c.id); }); // as cartas que estreiam agora entram na volta em andamento
    if (!bag.length) bag = open;
    let ok = bag.filter((id) => m.seen.indexOf(id) < 0);
    if (!ok.length) ok = bag.filter((id) => id !== m.seen[0]);
    if (!ok.length) ok = open.filter((id) => id !== m.seen[0]); // plano B das listas de 2 cartas: sai da volta, mas nunca repete a de ontem
    if (!ok.length) ok = open; // (rede de segurança: o baralho de cima, que dá os `seen` do começo, já pede pelo menos 2 cartas)
    let best = ok[0];
    for (let x = 1; x < ok.length; x++) { const a = rnd(tag + ':' + t + ':' + ok[x]), b = rnd(tag + ':' + t + ':' + best); if (a < b || (a === b && ok[x] < best)) best = ok[x]; }
    if (bag.indexOf(best) >= 0) bag.splice(bag.indexOf(best), 1);
    m.bag = bag;
    m.seen.unshift(best); if (m.seen.length > o.keep) m.seen.pop();
    m.ids.push(best);
  }
  const id = m.ids[i - o.from];
  return pool.filter((c) => c.id === id)[0];
}
// O desafio c entre from e to (chaves de dia; today = hoje): have = dias que já contam, left = dias que ainda podem contar (os de depois de hoje, e hoje se ainda não contou),
// max = o máximo que dá para chegar, days = um item por dia da janela (1 contou, 0 não contou, -1 ainda não chegou)
export function challengeState(S, c, from, to, today) {
  const days = [];
  let have = 0, left = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) {
    if (k > today) { days.push(-1); left++; continue; }
    const d = S.days[k], ok = c.day(d ? dayFact(d, k) : EMPTY_FACT, d, S, k) ? 1 : 0;
    days.push(ok); have += ok;
    if (!ok && k === today) left++;
  }
  return { have: have, left: left, max: have + left, days: days };
}
function goalInfo(S, c, from, to, key, today) {
  const st = challengeState(S, c, from, to, today), at = +(S.challenges || {})[key] || 0, done = at > 0 || st.have >= c.need;
  return { c: c, key: key, from: from, to: to, have: st.have, need: c.need, days: st.days, max: st.max, at: at, done: done,
    pct: done ? 100 : Math.round((st.have / c.need) * 100), over: !done && st.max < c.need, toEnd: dnum(to) - dnum(today) };
}
// O desafio da semana de `today` (e o do mês): { c, key (a segunda-feira ou AAAA-MM), from, to, have, need, days, max, at (instante em que foi guardado, ou 0),
// done (guardado, ou já fechado agora), pct, over (não dá mais para fechar), toEnd (dias até o fim da janela) }
// 1.15.0: o baralho com memória (memoDeck, da turma na 1.14.2) também nos desafios pessoais. As listas daqui são grandes (25 e 23 cartas), então um desafio quase nunca volta logo; mas o baralho de cima só impede o MESMO desafio
// DUAS vezes seguidas, e nas viradas de volta e de época ele deixa sair A, B, A: o "Oito goles" (w8) saiu em 14/12/2026 e sairia de novo em 28/12. De segunda-feira 28/12/2026 em diante o desafio da semana não repete nenhum
// dos 8 anteriores (dois meses); o do mês, de fevereiro de 2027 em diante, nenhum dos 4 anteriores (e as cartas novas, as de `since`, entram na volta em andamento em vez de recomeçar o baralho). O que veio antes é o baralho de sempre, carta por
// carta. As datas ficam no futuro de propósito (nenhuma semana nem mês em andamento muda); a volta nasce já olhando para trás (`first`: o baralho de antes existe desde sempre) e sem carta queimada (`burn`: ninguém viu o 28/12 ainda).
export const WEEK_DECK_FROM = '2026-12-28';
export const WEEK_DECK_KEEP = 8;
const WEEK_DECK = { from: weekNo(WEEK_DECK_FROM), first: -1e9, keep: WEEK_DECK_KEEP, span: 520, burn: false };
export const MONTH_DECK_FROM = '2027-02';
export const MONTH_DECK_KEEP = 4;
const MONTH_DECK = { from: monthNo(MONTH_DECK_FROM), first: -1e9, keep: MONTH_DECK_KEEP, span: 120, burn: false };
export function weekGoal(S, today) {
  const from = weekStart(today);
  return goalInfo(S, memoDeck(WEEKLY, weekNo, 'w', WEEK_DECK, weekNo(from)), from, addDays(from, 6), from, today);
}
export function monthGoal(S, today) {
  const from = monthStart(today), key = from.slice(0, 7);
  return goalInfo(S, memoDeck(MONTHLY, monthNo, 'm', MONTH_DECK, monthNo(key)), from, monthEnd(today), key, today);
}
/* ---------- desafio da turma (1.11.0) ---------- */
// Uma meta da semana (de segunda a domingo) para a turma toda, sorteada pela data como os desafios da semana e do mês: o mesmo para todo mundo e nunca o mesmo em duas semanas seguidas (desde a 1.14.2, de segunda-feira
// 14/12/2026 em diante, nunca um dos 3 desafios das semanas anteriores: o baralho com memória, ver memoDeck; a turma tem poucas cartas, e o baralho simples deixava sair A, B, A).
// Sai só do que a nuvem já tem, a semana de cada pessoa que o perfil publica (wm): nada novo vai para a nuvem e as regras do Firestore não mudam. Quem monta a grade é o social.js (crewGrid):
// uma linha por pessoa que está na conta (eu e os amigos que mostram o progresso e apareceram nos últimos 3 dias) e sete colunas (segunda a domingo), 1 = bateu a meta nesse dia.
// last = o índice do último dia que já aconteceu (0 = segunda). Cada desafio é { id, e, t, unit, d(n) (o texto, que conta as pessoas), calc(grade, last) → { have, need } } e a meta cresce com a
// turma (n pessoas). Quem vence guarda a semana em S.crewWon: { 'AAAA-MM-DD' (a segunda-feira): instante }; depois de guardada, nada a desfaz.
const colSum = (g, j) => g.reduce((s, r) => s + (r[j] ? 1 : 0), 0); // quantas pessoas bateram a meta no dia j
const rowSum = (r, last) => { let s = 0; for (let j = 0; j <= last; j++) if (r[j]) s++; return s; }; // quantos dias a pessoa bateu a meta, até o último que já aconteceu
const crowdOf = (n) => Math.min(n, CREW_MIN); // "turma cheia": 3 pessoas ou mais (todas, se são só 2)
const mostOf = (n) => Math.max(2, Math.ceil(n * 0.6)); // "a maior parte da turma"
const nearAll = (n) => Math.max(2, Math.ceil((n * 3) / 4)); // "quase todos": 3 de cada 4 pessoas (todas, numa turma de 2 ou 3)
const runOf = (last, ok) => { let best = 0, run = 0; for (let j = 0; j <= last; j++) { run = ok(j) ? run + 1 : 0; if (run > best) best = run; } return best; }; // a maior sequência de dias seguidos (até o último que já aconteceu) em que ok(j) vale
const hasPair = (r, last) => { for (let j = 1; j <= last; j++) if (r[j - 1] && r[j]) return true; return false; }; // a pessoa bateu a meta em 2 dias seguidos
const halfOf = (n) => Math.max(2, Math.ceil(n / 2)); // "metade da turma" (1.13.0): nunca menos de 2 pessoas (todas, numa turma de 2)
const hasRun = (r, last, k) => runOf(last, (j) => !!r[j]) >= k; // a pessoa bateu a meta em k dias seguidos (1.13.0)
const peopleSay = (k, n, verb) => (k === n ? 'as ' + n + ' pessoas ' + verb : 'pelo menos ' + k + ' das ' + n + ' pessoas ' + verb); // "as 2 pessoas batem" ou "pelo menos 3 das 4 pessoas batem" (1.13.0)
const hitIn = (r, a, b, last) => { for (let j = a; j <= b && j <= last; j++) if (r[j]) return true; return false; }; // a pessoa bateu a meta em algum dia de a a b (índices da semana, até o último que já aconteceu) (1.14.0)
export const CREW_CHALLENGES = [
  { id: 'ctotal', e: '🌊', t: 'Maré da semana', unit: 'metas', d: (n) => 'Juntos, a turma bate a meta ' + 4 * n + ' vezes nesta semana: 4 por pessoa, em média',
    calc: (g, last) => ({ have: g.reduce((s, r) => s + rowSum(r, last), 0), need: 4 * g.length }) },
  { id: 'ccrowd', e: '🤝', t: 'Turma cheia', unit: 'dias', d: (n) => 'Em 3 dias desta semana, ' + (n < CREW_MIN ? 'as ' + n + ' pessoas batem' : CREW_MIN + ' pessoas ou mais batem') + ' a meta no mesmo dia',
    calc: (g, last) => { let have = 0; for (let j = 0; j <= last; j++) if (colSum(g, j) >= crowdOf(g.length)) have++; return { have: have, need: 3 }; } },
  { id: 'call', e: '⛵', t: 'Todos a bordo', unit: 'pessoas', d: () => 'Cada pessoa da turma bate a meta em pelo menos 3 dias desta semana',
    calc: (g, last) => ({ have: g.filter((r) => rowSum(r, last) >= 3).length, need: g.length }) },
  { id: 'cweek', e: '🏖️', t: 'Fim de semana da turma', unit: 'dias', d: (n) => 'No sábado e no domingo, pelo menos ' + mostOf(n) + ' das ' + n + ' pessoas batem a meta, em cada dia',
    calc: (g, last) => ({ have: [5, 6].filter((j) => j <= last && colSum(g, j) >= mostOf(g.length)).length, need: 2 }) },
  // 1.12.0 (a partir de SINCE_1_12.crew, uma segunda-feira): as duas olham a constância (dias seguidos) e, como as de cima, nenhuma fecha com um dia só (tests/crew-challenge.test.js trava isso)
  { id: 'cchain', since: SINCE_1_12.crew, e: '🔗', t: 'Corrente da turma', unit: 'dias seguidos',
    d: (n) => 'Em 3 dias seguidos desta semana, ' + (mostOf(n) === n ? 'as ' + n + ' pessoas batem' : 'pelo menos ' + mostOf(n) + ' das ' + n + ' pessoas batem') + ' a meta, em cada dia',
    calc: (g, last) => ({ have: runOf(last, (j) => colSum(g, j) >= mostOf(g.length)), need: 3 }) },
  { id: 'cpairs', since: SINCE_1_12.crew, e: '🔥', t: 'Dois dias seguidos', unit: 'pessoas',
    d: (n) => (nearAll(n) === n ? 'Cada pessoa da turma tem' : 'Pelo menos ' + nearAll(n) + ' das ' + n + ' pessoas têm') + ' 2 dias seguidos na meta nesta semana',
    calc: (g, last) => ({ have: g.filter((r) => hasPair(r, last)).length, need: nearAll(g.length) }) },
  // 1.13.0 (a partir de SINCE_1_13.crew, uma segunda-feira): "Maré cheia" e "Quatro dias a bordo" são as versões de "Turma cheia" e "Todos a bordo" que crescem com a turma (frações em vez de um número fixo de
  // pessoas); "Meio da semana" olha dois dias que ficam entre o começo e o fim de semana; "Três seguidos" olha a constância de cada pessoa. Nenhuma fecha com um dia só e nenhuma olha quanto alguém bebeu.
  { id: 'cgrow', since: SINCE_1_13.crew, e: '🌕', t: 'Maré cheia', unit: 'dias',
    d: (n) => 'Em 4 dias desta semana, ' + peopleSay(mostOf(n), n, 'batem') + ' a meta no mesmo dia',
    calc: (g, last) => { let have = 0; for (let j = 0; j <= last; j++) if (colSum(g, j) >= mostOf(g.length)) have++; return { have: have, need: 4 }; } },
  { id: 'cnear', since: SINCE_1_13.crew, e: '⚓', t: 'Quatro dias a bordo', unit: 'pessoas',
    d: (n) => (nearAll(n) === n ? 'Cada pessoa da turma bate' : 'Pelo menos ' + nearAll(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos 4 dias desta semana',
    calc: (g, last) => ({ have: g.filter((r) => rowSum(r, last) >= 4).length, need: nearAll(g.length) }) },
  { id: 'cmid', since: SINCE_1_13.crew, e: '🚤', t: 'Meio da semana', unit: 'dias',
    d: (n) => 'Na quarta e na quinta, ' + peopleSay(mostOf(n), n, 'batem') + ' a meta, em cada dia',
    calc: (g, last) => ({ have: [2, 3].filter((j) => j <= last && colSum(g, j) >= mostOf(g.length)).length, need: 2 }) },
  { id: 'crun', since: SINCE_1_13.crew, e: '🐬', t: 'Três seguidos', unit: 'pessoas',
    d: (n) => 'Nesta semana, ' + peopleSay(mostOf(n), n, 'têm') + ' 3 dias seguidos na meta',
    calc: (g, last) => ({ have: g.filter((r) => hasRun(r, last, 3)).length, need: mostOf(g.length) }) },
  // 1.14.0 (a partir de SINCE_1_14.crew, uma segunda-feira): "Começo da semana" é o par que faltava (segunda e terça, ao lado de "Meio da semana" e "Fim de semana da turma"); "Presença na semana" pede de cada pessoa um dia na primeira
  // metade da semana (segunda a quarta) e outro na segunda (quinta a domingo): a mais leve da lista, para a semana em que ninguém some pela metade. Como as de cima, nenhuma fecha com um dia só e nenhuma olha quanto alguém bebeu.
  { id: 'cstart', since: SINCE_1_14.crew, e: '🛥️', t: 'Começo da semana', unit: 'dias',
    d: (n) => 'Na segunda e na terça, ' + peopleSay(mostOf(n), n, 'batem') + ' a meta, em cada dia',
    calc: (g, last) => ({ have: [0, 1].filter((j) => j <= last && colSum(g, j) >= mostOf(g.length)).length, need: 2 }) },
  { id: 'chalves', since: SINCE_1_14.crew, e: '🌓', t: 'Presença na semana', unit: 'pessoas',
    d: (n) => (nearAll(n) === n ? 'Cada pessoa da turma bate' : 'Pelo menos ' + nearAll(n) + ' das ' + n + ' pessoas batem') + ' a meta em algum dia até quarta e em algum de quinta em diante',
    calc: (g, last) => ({ have: g.filter((r) => hitIn(r, 0, 2, last) && hitIn(r, 3, 6, last)).length, need: nearAll(g.length) }) },
];
// 1.14.2: o sorteio do desafio da semana da turma não repete as 3 semanas anteriores, de segunda-feira 14/12/2026 (a semana em andamento quando a regra foi feita; ela troca "Fim de semana da turma", que saiu em
// 30/11 e 14/12) em diante. As semanas de antes seguem o baralho de cima, como sempre. Ver memoDeck (`burn`: o "Fim de semana da turma" que a semana de 14/12 mostrava conta como já sorteado nesta volta).
export const CREW_DECK_FROM = '2026-12-14';
export const CREW_DECK_KEEP = 3;
const CREW_DECK = { from: weekNo(CREW_DECK_FROM), first: -1e9, keep: CREW_DECK_KEEP, span: 520, burn: true };
/* ---------- desafio do mês da turma (1.13.0) ---------- */
// O mesmo desafio da turma, para o mês de calendário: um por mês, sorteado pela data (o mesmo para todo mundo, nunca o mesmo em dois meses seguidos e, desde a 1.14.2, de janeiro de 2027 em diante, nenhum dos 2 meses anteriores), a meta cresce com a turma e a vitória só vale se EU também
// bati a meta em alguns dias (CREW_MONTH_MINE). Em vez da grade de 7 dias (que não cobre um mês), cada pessoa entra com UMA conta: quantos dias do mês ela bateu a meta (os campos mm e mp do perfil; ver social.js, monthOf).
// Os limites são frações dos dias do mês (round(f × dias)), então um mês de 28 dias e um de 31 pedem a mesma proporção. Como as semanais, as regras olham a constância de cada pessoa (nunca quanto bebeu) e nenhuma
// fecha antes de o mês passar de 40% (o menor limite é 45% dos dias). A primeira regra pede a média da turma, as outras a fração da turma (a maior parte, quase todos, a metade) que atinge a fração dos dias.
// Quem vence guarda o mês em S.crewWon, na mesma tabela das semanas, com a chave 'AAAA-MM' (as medalhas das semanas, cw1 e cw4, só contam as chaves de 10 caracteres, as segundas-feiras; desde a 1.14.0 as dos meses, cm1 e cm3, contam as de 7).
export const CREW_MONTH_FROM = '2026-12'; // o primeiro mês com desafio da turma (os celulares têm até 1/12 para publicar os campos novos)
export const CREW_MONTH_MINE = 4; // dias do mês em que eu preciso ter batido a meta para a vitória da turma valer para mim
// 1.14.2: o sorteio do mês da turma não repete os 2 meses anteriores, a partir de janeiro de 2027 (dezembro de 2026 já estava em andamento e fica como estava). Ver memoDeck.
export const CREW_MONTH_DECK_FROM = '2027-01';
export const CREW_MONTH_DECK_KEEP = 2;
const CREW_MONTH_DECK = { from: monthNo(CREW_MONTH_DECK_FROM), first: monthNo(CREW_MONTH_FROM), keep: CREW_MONTH_DECK_KEEP, span: 120, burn: false };
const MF = { total: 0.58, most: 0.55, near: 0.45, half: 0.65, rumo: 0.5, stars: 0.7, remo: 0.62, cap: 0.85 }; // a fração dos dias do mês que cada regra pede (calibrada por simulação: decisão 7 da Parte 23; as quatro últimas, na Parte 27)
const twoThirds = (n) => Math.max(2, Math.ceil((2 * n) / 3)); // "dois terços da turma" (1.15.0): nunca menos de 2 pessoas (todas, numa turma de 2 ou 3)
const thirdOf = (n) => Math.max(2, Math.ceil(n / 3)); // "um terço da turma" (1.15.0): nunca menos de 2 pessoas
const mneed = (f, D) => Math.round(f * D);
const countsAt = (cs, k) => cs.filter((c) => c >= k).length; // quantas pessoas bateram a meta em pelo menos k dias do mês
// 1.14.1: as regras que contam pessoas (todas menos a Maré do mês) levam `k(D)` = os dias do mês que cada pessoa precisa ter na meta. Com ele a barra e o texto da linha andam em DIAS desde o dia 1, em vez de ficarem
// em "0 de 3 pessoas" até alguém chegar lá (o mais cedo possível é o dia 14, 17 ou 20, conforme a regra): vale a pessoa que decide a vitória, a `need`-ésima mais adiantada da turma (a 3ª, numa turma de 4).
export const CREW_MONTHLY = [
  { id: 'mtotal', e: '🌊', t: 'Maré do mês', unit: 'metas',
    d: (n, D) => 'Juntos, a turma bate a meta ' + n * mneed(MF.total, D) + ' vezes neste mês: ' + mneed(MF.total, D) + ' por pessoa, em média',
    calc: (cs, D) => ({ have: cs.reduce((s, c) => s + c, 0), need: cs.length * mneed(MF.total, D) }) },
  { id: 'mmost', e: '⚓', t: 'Turma firme', unit: 'pessoas', k: (D) => mneed(MF.most, D),
    d: (n, D) => (mostOf(n) === n ? 'As ' + n + ' pessoas batem' : 'Pelo menos ' + mostOf(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos ' + mneed(MF.most, D) + ' dias deste mês',
    calc: (cs, D) => ({ have: countsAt(cs, mneed(MF.most, D)), need: mostOf(cs.length) }) },
  { id: 'mnear', e: '🚢', t: 'Quase todos a bordo', unit: 'pessoas', k: (D) => mneed(MF.near, D),
    d: (n, D) => (nearAll(n) === n ? 'Cada pessoa da turma bate' : 'Pelo menos ' + nearAll(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos ' + mneed(MF.near, D) + ' dias deste mês',
    calc: (cs, D) => ({ have: countsAt(cs, mneed(MF.near, D)), need: nearAll(cs.length) }) },
  { id: 'mhalf', e: '💪', t: 'Ritmo forte', unit: 'pessoas', k: (D) => mneed(MF.half, D),
    d: (n, D) => (halfOf(n) === n ? 'As ' + n + ' pessoas batem' : 'Pelo menos ' + halfOf(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos ' + mneed(MF.half, D) + ' dias deste mês',
    calc: (cs, D) => ({ have: countsAt(cs, mneed(MF.half, D)), need: halfOf(cs.length) }) },
  // 1.15.0 (a partir de SINCE_1_15.crewMonth, março de 2027): três regras de formato novo, todas pela constância (nunca quanto alguém bebeu), nenhuma fecha antes do dia 14 e nenhuma cobra uma pessoa só.
  // "Rumo certo" é o meio-termo de "Turma firme" e "Quase todos a bordo" (dois terços da turma em metade dos dias); "Craques da maré" pede a frente da turma (um terço, nunca menos de 2 pessoas) em 70% dos dias, e
  // "Todo remo conta" é uma média em que cada pessoa vale no máximo 85% dos dias do mês: ninguém leva a turma sozinho. Calibradas por simulação junto das de cima (Parte 27 do HANDOFF).
  { id: 'mrumo', since: SINCE_1_15.crewMonth, e: '🧭', t: 'Rumo certo', unit: 'pessoas', k: (D) => mneed(MF.rumo, D),
    d: (n, D) => (twoThirds(n) === n ? 'As ' + n + ' pessoas batem' : 'Pelo menos ' + twoThirds(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos ' + mneed(MF.rumo, D) + ' dias deste mês',
    calc: (cs, D) => ({ have: countsAt(cs, mneed(MF.rumo, D)), need: twoThirds(cs.length) }) },
  { id: 'mstars', since: SINCE_1_15.crewMonth, e: '⭐', t: 'Craques da maré', unit: 'pessoas', k: (D) => mneed(MF.stars, D),
    d: (n, D) => (thirdOf(n) === n ? 'As ' + n + ' pessoas batem' : 'Pelo menos ' + thirdOf(n) + ' das ' + n + ' pessoas batem') + ' a meta em pelo menos ' + mneed(MF.stars, D) + ' dias deste mês',
    calc: (cs, D) => ({ have: countsAt(cs, mneed(MF.stars, D)), need: thirdOf(cs.length) }) },
  { id: 'mremo', since: SINCE_1_15.crewMonth, e: '🚣', t: 'Todo remo conta', unit: 'metas',
    d: (n, D) => 'Juntos, a turma bate a meta ' + n * mneed(MF.remo, D) + ' vezes neste mês (até ' + mneed(MF.cap, D) + ' dias por pessoa): ' + mneed(MF.remo, D) + ' por pessoa, em média',
    calc: (cs, D) => ({ have: cs.reduce((s, c) => s + Math.min(c, mneed(MF.cap, D)), 0), need: cs.length * mneed(MF.remo, D) }) },
];
// O desafio da turma do mês ym ('AAAA-MM'), visto de today (um dia desse mês ou, nos primeiros dias do mês seguinte, o mês que acabou de fechar). counts = uma conta por pessoa (os dias do mês em que bateu a meta),
// a minha primeiro. Devolve o mesmo que crewInfo (c, key = ym, n, text, unit, have, need, mine, ready, done, waiting, pct, at, toEnd), mais D (os dias do mês) e days e daysNeed (o andamento em dias, 1.14.1). null se a turma tem menos de 2 pessoas ou o mês é anterior a CREW_MONTH_FROM.
export function crewMonthInfo(S, counts, ym, today) {
  const n = counts.length;
  if (n < 2 || ym < CREW_MONTH_FROM) return null;
  const D = +monthEnd(ym + '-01').slice(8), c = memoDeck(CREW_MONTHLY, monthNo, 'cm', CREW_MONTH_DECK, monthNo(ym)), at = +(S.crewWon || {})[ym] || 0;
  const r = c.calc(counts, D), mine = counts[0], ready = r.have >= r.need, done = at > 0 || (ready && mine >= CREW_MONTH_MINE);
  // o andamento em dias (1.14.1): daysNeed = os dias que cada pessoa precisa (0 na Maré do mês, que já anda em metas) e days = os da pessoa que decide a vitória, no máximo daysNeed
  const dn = c.k ? c.k(D) : 0, days = dn ? Math.min(dn, counts.slice().sort((a, b) => b - a)[Math.max(0, r.need - 1)] || 0) : 0;
  return { c: c, key: ym, n: n, D: D, text: c.d(n, D), unit: c.unit, have: r.have, need: r.need, days: days, daysNeed: dn, mine: mine, ready: ready, done: done, waiting: !done && ready,
    pct: done || ready ? 100 : Math.min(99, Math.round(dn ? (days / dn) * 100 : (r.have / r.need) * 100)), at: at, toEnd: Math.max(0, dnum(ym + '-' + pad(D)) - dnum(today)) };
}
// O desafio da turma da semana que começa em mon (uma segunda-feira), visto de today (um dia dessa semana, ou o dia seguinte a ela): { c, key (mon), n (pessoas na conta), text, unit, have, need,
// mine (os dias em que EU bati a meta nesta semana), ready (a turma já cumpriu a conta), done (guardado, ou cumprido e eu também bati a meta em algum dia: é "a turma", mas quem não bebeu nada
// a semana inteira não leva a vitória de graça), waiting (a turma cumpriu e falta eu bater a meta num dia), pct, at (o instante em que foi guardado, ou 0), toEnd (dias até o domingo) }.
// A grade tem a minha linha primeiro (crewPeople). null se ainda não há turma (menos de 2 pessoas na grade).
export function crewInfo(S, grid, mon, today) {
  const n = grid.length;
  if (n < 2) return null;
  const c = memoDeck(CREW_CHALLENGES, weekNo, 'c', CREW_DECK, weekNo(mon)), at = +(S.crewWon || {})[mon] || 0, idx = dnum(today) - dnum(mon), last = Math.max(-1, Math.min(6, idx));
  const r = c.calc(grid, last), mine = rowSum(grid[0], last), ready = r.have >= r.need, done = at > 0 || (ready && mine >= 1);
  return { c: c, key: mon, n: n, text: c.d(n), unit: c.unit, have: r.have, need: r.need, mine: mine, ready: ready, done: done, waiting: !done && ready,
    pct: done || ready ? 100 : Math.min(99, Math.round((r.have / r.need) * 100)), at: at, toEnd: Math.max(0, 6 - idx) };
}
// O que acabou de fechar e ainda não foi guardado: as missões leve e ousada de hoje ([{ t: 'e' | 'h', m }]) e os desafios da semana e do mês de hoje ([{ kind: 'w' | 'm', key, c }])
export function extrasDue(S, k, goal) {
  const m = missionsOf(k), out = [];
  [['e', m.easy], ['h', m.hard]].forEach((x) => { if (!(S.extras || {})[extraKey(k, x[0])] && tierProgress(x[1], S.days[k], goal) >= 1) out.push({ t: x[0], m: x[1] }); });
  return out;
}
export function challengesDue(S, today) {
  const out = [];
  [['w', weekGoal(S, today)], ['m', monthGoal(S, today)]].forEach((x) => { const g = x[1]; if (!((S.challenges || {})[g.key] > 0) && g.have >= g.need) out.push({ kind: x[0], key: g.key, c: g.c }); });
  return out;
}
// Os dias (chaves, em ordem) de cada coisa cumprida, para as medalhas: o trio de missões (o dia das missões) e os desafios da semana e do mês (o dia em que fecharam)
function goalDays(S) {
  const ex = S.extras || {}, ch = S.challenges || {}, cw = S.crewWon || {}, trio = [], weeks = [], months = [], crew = [], crewMonths = [];
  Object.keys(ex).forEach((x) => { const k = x.slice(0, 10); if (x.slice(10) === ':e' && ex[x] && isTrio(S, k)) trio.push(k); });
  Object.keys(ch).forEach((x) => { const t = +ch[x]; if (t > 0 && isFinite(t)) (x.length === 10 ? weeks : x.length === 7 ? months : []).push(dayKey(new Date(t))); });
  Object.keys(cw).forEach((x) => { const t = +cw[x]; if (t > 0 && isFinite(t)) (x.length === 10 ? crew : x.length === 7 ? crewMonths : []).push(dayKey(new Date(t))); }); // o desafio da turma: a chave é a segunda-feira da semana (10 caracteres) ou o mês (7, desde a 1.14.0)
  return { trio: trio.sort(), weeks: weeks.sort(), months: months.sort(), crew: crew.sort(), crewMonths: crewMonths.sort() };
}
const NO_GOALS = { trio: [], weeks: [], months: [], crew: [], crewMonths: [] };

// O que as medalhas olham, somado de todos os dias até upTo (uma chave de dia; sem ele, o histórico inteiro). missionKeys = os dias das missões cumpridas;
// goals = os dias do trio de missões e dos desafios cumpridos (goalDays).
function contextFrom(facts, upTo, missionKeys, goals) {
  let totalMl = 0, entries = 0, earlyDays = 0, sunsetDays = 0, thirdsDays = 0, daysUsed = 0, summer = 0, wwd = false, oceans = false;
  const met = [], seasons = {};
  facts.forEach((f) => {
    if (upTo && f.k > upTo) return;
    totalMl += f.cum; entries += f.n;
    if (f.morning >= 500) earlyDays++;
    if (f.parts === 3) thirdsDays++;
    if (f.n) {
      daysUsed++;
      if (f.k.slice(5) === '03-22') wwd = true; // 22 de março, o Dia Mundial da Água
      if (f.k.slice(5) === '06-08') oceans = true; // 8 de junho, o Dia Mundial dos Oceanos
    }
    if (f.hit >= 0) {
      met.push(dnum(f.k));
      if (f.hit < 1080) sunsetDays++;
      const s = summerOf(f.k); // os dias de meta de cada verão, e vale o verão em que houve mais
      if (s) { seasons[s] = (seasons[s] || 0) + 1; if (seasons[s] > summer) summer = seasons[s]; }
    }
  });
  // sequências, janela de 30 dias, "volta por cima" e fins de semana saem da lista (em ordem) dos dias de meta
  let best = 0, run = 0, win30 = 0, weekends = 0, back = false, i = 0;
  for (let j = 0; j < met.length; j++) {
    run = j && met[j] - met[j - 1] === 1 ? run + 1 : 1;
    if (run > best) best = run;
    if (j && met[j] - met[j - 1] >= 4) back = true; // pelo menos 3 dias sem meta entre uma meta e a seguinte
    while (met[j] - met[i] > 29) i++; // a janela vai de i a j: no máximo 30 dias do calendário
    if (j - i + 1 > win30) win30 = j - i + 1;
    if ((((met[j] + 4) % 7) + 7) % 7 === 6 && met[j + 1] === met[j] + 1) weekends++; // sábado (o dia 0 do calendário, 1/1/1970, foi quinta) e o domingo seguinte, os dois na meta
  }
  const upc = (list) => (upTo ? list.filter((k) => k <= upTo).length : list.length), missions = upc(missionKeys), gd = goals || NO_GOALS;
  return { totalMl, entries, daysMet: met.length, early: earlyDays >= 1, sunset: sunsetDays >= 1, weekend: weekends >= 1,
    earlyDays, sunsetDays, thirdsDays, weekends, win30, back, wwd, best, missions, daysUsed, summer, oceans,
    trios: upc(gd.trio), weeksWon: upc(gd.weeks), monthsWon: upc(gd.months), crewWins: upc(gd.crew || []), crewMonths: upc(gd.crewMonths || []) };
}
// As medalhas de "primeiros registros" olham só a água (500 ml de água antes das 9h, primeira gota); o volume total de água
// agora vira insígnia (ver INSIGNIAS), não medalha. Já "bater a meta" (e a hora em que isso aconteceu) segue o total da meta,
// que inclui os outros líquidos se "Somar na meta" estiver ligado.
export function context(S, upTo) {
  return contextFrom(dayFacts(S), upTo || '', Object.keys(S.missions || {}), goalDays(S));
}
export function newAchievements(S, ctx) {
  const c = ctx || context(S), got = S.achievements || {};
  return ACHIEVEMENTS.filter((a) => !got[a.id] && a.test(c));
}
// Quando cada medalha da lista foi cumprida pelo histórico: o primeiro dia em que a conta já fechava (todas só crescem com o tempo, então basta
// uma busca binária pelos dias). Serve para datar medalhas que entram sem festa (backup, outro aparelho, medalha nova de uma versão nova) com o
// dia em que a pessoa de fato as mereceu, e não com o dia em que o app as notou. { id: ms }; sem data (a conta só fecha com missões de um dia sem registro) = fora.
export function medalDates(S, list) {
  const pend = list || newAchievements(S), out = {};
  if (!pend.length) return out;
  const facts = dayFacts(S), mk = Object.keys(S.missions || {}), gd = goalDays(S), memo = {}, now = Date.now();
  const at = (i) => memo[i] || (memo[i] = contextFrom(facts, facts[i].k, mk, gd));
  pend.forEach((a) => {
    let lo = 0, hi = facts.length - 1, found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (a.test(at(mid))) { found = mid; hi = mid - 1; } else lo = mid + 1;
    }
    if (found >= 0) out[a.id] = Math.min(now, keyToDate(facts[found].k).getTime());
  });
  return out;
}
// O andamento de uma medalha ainda não conquistada: { have, need, unit, pct } (have nunca passa de need), ou null se ela é "tudo ou nada".
export function medalProgress(a, c) {
  if (!a.p) return null;
  const x = a.p(c), need = x[1], have = Math.max(0, Math.min(need, Math.floor(+x[0] || 0)));
  return { have: have, need: need, unit: x[2], pct: Math.round((have / need) * 100) };
}
// A medalha que falta e está mais perto de sair (a maior fração do caminho, com pelo menos um passo dado); { a, have, need, unit, pct } ou null.
export function nearestMedal(S, c) {
  const got = S.achievements || {};
  let best = null;
  ACHIEVEMENTS.forEach((a) => {
    if (got[a.id]) return;
    const pr = medalProgress(a, c);
    if (pr && pr.have >= 1 && pr.have < pr.need && (!best || pr.pct > best.pct)) best = { a: a, have: pr.have, need: pr.need, unit: pr.unit, pct: pr.pct };
  });
  return best;
}
// As medalhas que vão ao perfil dos amigos (1.5.0): máscaras de bits na ordem de ACHIEVEMENTS (o bit i é ACHIEVEMENTS[i]). Essa ORDEM é um
// contrato com a nuvem e com os amigos: medalha nova entra só NO FIM da lista; nunca se reordena nem se remove (tests/core.test.js trava isso).
// A máscara tem DUAS palavras, porque as regras do Firestore (as de 30/10/2026, que os celulares de todo mundo ainda usam) só aceitam 24 bits em "md":
//   md  = as medalhas de índice 0 a 23, até 16777215 (MEDAL_MAX; firestore.rules). Quem está na 1.6.0 ou antes só lê esta palavra.
//   md2 = as de índice 24 a 54 (1.7.0), até 2147483647 (MEDAL_MAX2; firestore.rules). Só vai ao perfil quando não é zero.
// Uma palavra única maior faria um app antigo ler o excesso como "todas as 24 medalhas" (ele corta o valor no teto): por isso a palavra nova é à parte.
// Com as duas, a lista cabe até MEDAL_CAP (55) medalhas. Passar disso: ver "Como acrescentar uma medalha" no HANDOFF.
export const MEDAL_MAX = 24;
export const MEDAL_MAX2 = 31;
export const MEDAL_CAP = MEDAL_MAX + MEDAL_MAX2;
// A palavra das medalhas de índice lo a lo + n − 1, com o bit 0 na primeira delas
function maskWord(S, lo, n) {
  const got = S.achievements || {};
  let m = 0;
  ACHIEVEMENTS.forEach((a, i) => { if (i >= lo && i < lo + n && got[a.id]) m |= 1 << (i - lo); });
  return m;
}
export const medalMask = (S) => maskWord(S, 0, MEDAL_MAX);
export const medalMask2 = (S) => maskWord(S, MEDAL_MAX, MEDAL_MAX2);
// O caminho de volta: as medalhas das duas palavras, na ordem de ACHIEVEMENTS. Bits que este app não conhece (medalha de uma versão mais nova) ficam de fora.
export const medalsFromMask = (m, m2) => ACHIEVEMENTS.filter((a, i) => (i < MEDAL_MAX ? ((m >> i) & 1) === 1 : i < MEDAL_CAP && (((m2 || 0) >> (i - MEDAL_MAX)) & 1) === 1));
// Junta medalhas de outra cópia (o backup da conta, o arquivo de backup) às deste aparelho: de cada uma vale a data MAIS ANTIGA. Entram só ids que este
// app conhece e carimbos de verdade (número positivo). Devolve quantas mudaram aqui (medalha nova ou data mais antiga).
export function mergeAch(into, from) {
  let n = 0;
  if (!from || typeof from !== 'object') return n;
  ACHIEVEMENTS.forEach((a) => {
    const t = +from[a.id], cur = +into[a.id];
    if (!(t > 0) || !isFinite(t)) return;
    if (!(cur > 0) || t < cur) { into[a.id] = t; n++; }
  });
  return n;
}

/* ---------- estatísticas e padrões ---------- */
export function stats(S, today) {
  const start = dayKey(new Date(S.createdAt || Date.now()));
  const span = (n) => {
    let tot = 0, cnt = 0, met = 0;
    for (let i = 1; i <= n; i++) {
      const k = addDays(today, -i);
      if (k < start) break;
      cnt++; tot += dayTotal(S.days[k]); if (isMet(S.days[k])) met++;
    }
    return cnt ? { avg: Math.round(tot / cnt), cons: met / cnt } : { avg: null, cons: null };
  };
  const a = span(7), b = span(30);
  return { avg7: a.avg, cons30: b.cons };
}

// "Seus padrões" (Jornada): o que os registros das últimas 4 semanas (sem hoje, que ainda não acabou) dizem do jeito da pessoa beber. Só vale com pelo
// menos PATTERN_MIN dias de água. Devolve { n, ready, sum, day, week, texts }:
//   sum = o resumo; day = { texts, rhythm } (o ritmo do dia, das últimas 2 semanas); week = { texts, cols, best } (a média da meta por dia da semana);
//   texts = tudo junto, na ordem da tela. Cada texto é { e, t }. rhythm = { from, v, max, dry, peak } (v = a água de cada hora, a partir da hora from;
//   dry e peak = a hora em que começa a janela de 3 h mais seca e a de mais água, ou -1); cols = 7 colunas, domingo primeiro: { wd, avg (0 a mais de 1; null se
//   não houve esse dia), n }; best = o dia da semana de maior média (-1 se nenhum tem 2 dias).
export const PATTERN_MIN = 4;
const WD_PL = ['domingos', 'segundas', 'terças', 'quartas', 'quintas', 'sextas', 'sábados'];
const zeros = (n) => { const a = []; for (let i = 0; i < n; i++) a.push(0); return a; };
const pcent = (x) => Math.round(x * 100);
const median = (a) => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const clock = (min) => { const m = Math.round(min) % 1440; return Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''); }; // 560 → "9h20", 1110 → "18h30", 420 → "7h"
const lapse = (min) => { const m = Math.round(min / 10) * 10; return Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''); }; // 160 → "2h40", 120 → "2h"
export function patterns(S, today, p) {
  const out = { n: 0, ready: false, sum: [], day: { texts: [], rhythm: null }, week: { texts: [], cols: [], best: -1 }, texts: [] };
  const hours = zeros(24), wdS = zeros(7), wdC = zeros(7), firsts = [], hits = [];
  const keys = Object.keys(S.days).sort(), made = dayKey(new Date(S.createdAt || Date.now())), from = keys.length && keys[0] < made ? keys[0] : made;
  let n = 0, am = 0, all = 0, cnt = 0, met = 0, mC = 0, mHit = 0, oC = 0, oHit = 0, weC = 0, weS = 0, wkC = 0, wkS = 0;
  for (let i = 1; i <= 28; i++) {
    const k = addDays(today, -i), d = S.days[k];
    if (k >= from) { cnt++; if (isMet(d)) met++; }
    if (!d || !d.entries || !d.entries.some(isWater)) continue; // dia só com outros líquidos não conta como dia de dados
    n++;
    const wd = keyToDate(k).getDay(), pcDay = dayTotal(d) / (d.goal || 2000), f = dayFact(d, k);
    wdS[wd] += pcDay; wdC[wd]++;
    if (wd === 0 || wd === 6) { weS += pcDay; weC++; } else { wkS += pcDay; wkC++; }
    if (f.first >= 0) firsts.push(f.first);
    if (f.hit >= 0) hits.push(f.hit);
    if (f.m10 >= 500) { mC++; if (f.hit >= 0) mHit++; } else { oC++; if (f.hit >= 0) oHit++; }
    d.entries.forEach((e) => {
      const v = eff(e), h = new Date(e.t).getHours();
      if (i <= 14) hours[h] += v; // o ritmo do dia olha só as 2 últimas semanas: é o hábito de agora
      all += v; if (h < 12) am += v;
    });
  }
  out.n = n;
  if (n < PATTERN_MIN) return out;
  out.ready = true;
  const sum = out.sum, dt = out.day.texts, wt = out.week.texts, w = dayWindow(p.wake, p.sleep);

  // resumo: constância e tendência
  if (met === 0) sum.push({ e: '🎯', t: 'Você registrou água em ' + n + ' dias, mas ainda não bateu a meta. Comece com um copo ao acordar e vá aos poucos.' });
  else sum.push({ e: '🎯', t: 'Você bateu a meta em ' + met + ' dos últimos ' + cnt + ' dias (' + pcent(met / cnt) + '%).' + (met / cnt >= 0.8 ? ' Constância de respeito!' : '') });
  let a = 0, b = 0;
  for (let i = 1; i <= 7; i++) { a += dayTotal(S.days[addDays(today, -i)]); b += dayTotal(S.days[addDays(today, -i - 7)]); }
  if (b > 0) {
    const pct = Math.round(((a - b) / b) * 100);
    sum.push({ e: pct >= 0 ? '📈' : '📉', t: (pct >= 0 ? '+' : '') + pct + '% de hidratação nos últimos 7 dias em relação aos 7 anteriores.' });
  }

  // ritmo do dia: o período mais seco e o de mais água (janelas de 3 h dentro do horário em que a pessoa está acordada), a manhã e o começo do dia
  const h0 = Math.ceil(w.start / 60), last = Math.min(21, Math.floor(w.end / 60) - 3);
  let dry = -1, dryV = Infinity, peak = -1, peakV = 0;
  for (let h = h0; h <= last; h++) {
    const v = hours[h] + hours[h + 1] + hours[h + 2];
    if (v < dryV) { dryV = v; dry = h; }
    if (v > peakV) { peakV = v; peak = h; }
  }
  if (peak === dry) peak = -1; // distribuição reta: não há um "pico" a destacar
  const recent = hours.reduce((s, v) => s + v, 0); // sem água nas 2 últimas semanas todas as janelas empatam em zero: não há um "período mais seco" a apontar
  if (dry >= 0 && recent > 0) dt.push({ e: '🏜️', t: 'Seu período mais seco costuma ser das ' + dry + 'h às ' + (dry + 3) + 'h. Deixe uma garrafa por perto nesse horário.' });
  const share = all ? Math.round((am / all) * 100) : 0;
  dt.push(share < 30
    ? { e: '☀️', t: 'Só ' + share + '% da sua água vem antes do meio-dia. Um copo ao acordar faz diferença.' }
    : { e: '☀️', t: 'Boa! ' + share + '% da sua água vem antes do meio-dia.' });
  if (mC >= 3 && oC >= 3 && mHit / mC - oHit / oC >= 0.2) {
    dt.push({ e: '🌅', t: 'Nos dias em que você bebe 500 ml antes das 10h, bate a meta em ' + pcent(mHit / mC) + '% das vezes; nos outros, em ' + pcent(oHit / oC) + '%.' });
  }
  if (firsts.length >= PATTERN_MIN) {
    const mf = median(firsts), late = mf - hm(p.wake);
    if (late >= 90) dt.push({ e: '⏰', t: 'Seu primeiro copo costuma vir às ' + clock(mf) + ', cerca de ' + lapse(late) + ' depois de acordar. Um copo logo ao levantar ajuda a pegar o ritmo.' });
  }
  if (hits.length >= 3) {
    const mh = median(hits);
    dt.push({ e: '⌚', t: 'Você costuma completar a meta por volta das ' + clock(mh) + '.' +
      (mh >= w.end - 90 ? ' Tão perto da hora de dormir pode atrapalhar o sono: tente adiantar um pouco.' : '') });
  }
  let a0 = Math.floor(w.start / 60), b0 = Math.min(23, Math.floor(w.end / 60)), mx = 0;
  for (let h = 0; h < 24; h++) if (hours[h] > 0) { if (h < a0) a0 = h; if (h > b0) b0 = h; }
  const bars = [];
  for (let h = a0; h <= b0; h++) { bars.push(hours[h]); if (hours[h] > mx) mx = hours[h]; }
  if (mx > 0) out.day.rhythm = { from: a0, v: bars, max: mx, dry: dry, peak: peak };

  // semana: a média da meta em cada dia da semana (só dias com água), o melhor, o mais difícil e o fim de semana contra os dias úteis
  let bi = -1, bv = 0, wi = -1, wv = Infinity;
  for (let i = 0; i < 7; i++) {
    out.week.cols.push({ wd: i, avg: wdC[i] ? wdS[i] / wdC[i] : null, n: wdC[i] });
    if (wdC[i] >= 2) { const x = wdS[i] / wdC[i]; if (x > bv) { bv = x; bi = i; } if (x < wv) { wv = x; wi = i; } }
  }
  out.week.best = bi;
  if (bi >= 0) wt.push({ e: '📅', t: 'Você se hidrata melhor ' + (bi === 0 || bi === 6 ? 'aos ' : 'às ') + WD_PL[bi] + ': em média ' + Math.round(bv * 100) + '% da meta.' });
  if (bi >= 0 && wi !== bi && bv - wv >= 0.2) {
    wt.push({ e: '🐢', t: 'Seu ponto fraco são ' + (wi === 0 || wi === 6 ? 'os ' : 'as ') + WD_PL[wi] + ': em média ' + Math.round(wv * 100) + '% da meta.' });
  }
  if (weC >= 2 && wkC >= 3) {
    const we = weS / weC, wk = wkS / wkC;
    if (wk - we >= 0.15) wt.push({ e: '🗓️', t: 'Nos fins de semana você fica em média em ' + pcent(we) + '% da meta, contra ' + pcent(wk) + '% nos dias úteis. Sem a rotina é fácil esquecer: deixe a garrafa à vista.' });
    else if (we - wk >= 0.15) wt.push({ e: '🗓️', t: 'Nos dias úteis você fica em média em ' + pcent(wk) + '% da meta, contra ' + pcent(we) + '% nos fins de semana. Uma garrafa na mesa de trabalho pode ajudar.' });
  }
  out.texts = sum.concat(dt, wt);
  return out;
}
// Os textos de "Seus padrões", numa lista só (a mesma de patterns().texts)
export const insights = (S, today, p) => patterns(S, today, p).texts;

/* ---------- os meses (1.7.0) ---------- */
// "Seus meses" (Jornada): o mês de agora contra o anterior, e um calendário colorido das últimas 13 semanas (um quadradinho por dia, como o do GitHub).
// O primeiro dia de uso é o mais antigo entre o primeiro registro e a criação do app; antes dele não há "dia sem registro". Hoje nunca entra na conta de um
// mês (ainda não acabou), e um dia sem nenhum registro vale 0 ml e "não bateu a meta" (como em "Constância 30d" e na medalha Mês de ouro).
export const MONTH_MIN = 7; // dias de cada mês (desde que a pessoa começou) para um poder ser comparado com o outro
export const MONTH_USED = 3; // e dias com água em cada um (sem isso, um mês de férias sem registro viraria "-100%")
export const HM_WEEKS = 13; // semanas do calendário colorido (3 meses): os quadradinhos ficam legíveis até numa tela de 280 px
export const MONTH_NAMES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTH_ABBR = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const ymAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const ymDays = (ym) => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const firstDay = (S) => { const keys = Object.keys(S.days).sort(), made = dayKey(new Date(S.createdAt || Date.now())); return keys.length && keys[0] < made ? keys[0] : made; };
// Os números de um pedaço de mês, dos dias a a b (chaves de dia): quantos dias, quantos na meta, quantos com água, a média de ml por dia e a taxa de dias na meta (0 a 1)
function monthStats(S, a, b) {
  let days = 0, met = 0, ml = 0, used = 0;
  for (let k = a; k <= b; k = addDays(k, 1)) {
    const d = S.days[k];
    days++; ml += dayTotal(d);
    if (isMet(d)) met++;
    if (d && d.entries && d.entries.some(isWater)) used++;
  }
  return { days: days, met: met, used: used, avg: Math.round(ml / days), rate: met / days };
}
// Devolve { ready, cur, prev, texts }. cur e prev = { ym ('2026-10'), days, met, used, avg, rate }: os dias que contam de cada mês (do primeiro dia de uso e até ontem, no mês de agora).
// O "mês de agora" é o do último dia que já acabou (ontem); se ele ainda tem menos de MONTH_MIN dias (começo de mês), vale o mês que passou, inteiro, contra o anterior a ele.
// ready = os dois meses têm MONTH_MIN dias e MONTH_USED com água. texts = o que dizer, em { e, t }: uma frase sobre a média e outra sobre os dias na meta.
export function months(S, today) {
  const last = addDays(today, -1), first = firstDay(S), out = { ready: false, cur: null, prev: null, texts: [] };
  const stat = (ym) => {
    const a = ym + '-01' > first ? ym + '-01' : first, e = ym + '-' + pad(ymDays(ym)), b = e < last ? e : last;
    return a <= b ? Object.assign({ ym: ym }, monthStats(S, a, b)) : null;
  };
  let ym = last.slice(0, 7), cur = stat(ym);
  if (!cur || cur.days < MONTH_MIN) { ym = ymAdd(ym, -1); cur = stat(ym); }
  const prev = cur ? stat(ymAdd(ym, -1)) : null, ok = (m) => !!m && m.days >= MONTH_MIN && m.used >= MONTH_USED;
  out.cur = cur; out.prev = prev;
  if (!ok(cur) || !ok(prev)) return out;
  out.ready = true;
  const c = MONTH_NAMES[+cur.ym.slice(5, 7) - 1], p = MONTH_NAMES[+prev.ym.slice(5, 7) - 1], d = prev.avg > 0 ? Math.round(((cur.avg - prev.avg) / prev.avg) * 100) : null;
  if (d != null) {
    out.texts.push(Math.abs(d) < 3 ? { e: '➡️', t: 'Sua média por dia em ' + c + ' está igual à de ' + p + '.' }
      : { e: d > 0 ? '📈' : '📉', t: 'Sua média por dia em ' + c + ' está ' + Math.abs(d) + '% ' + (d > 0 ? 'acima' : 'abaixo') + ' da de ' + p + '.' });
  }
  if (cur.met > 0 || prev.met > 0) {
    out.texts.push({ e: '🎯', t: 'Você bateu a meta em ' + pcent(cur.rate) + '% dos dias de ' + c + ', contra ' + pcent(prev.rate) + '% em ' + p + '.' +
      (pcent(cur.rate) - pcent(prev.rate) >= 10 ? ' Que evolução!' : '') });
  }
  return out;
}
// O calendário colorido: HM_WEEKS colunas = semanas (de domingo a sábado; a última é a de hoje), com 7 quadradinhos por coluna (a última coluna para em hoje).
// Cada dia é { k, l, ml, today }: l = -1 (antes de a pessoa começar: só o lugar vazio), 0 (sem registro), 1 (menos da metade da meta), 2 (metade ou mais) e 3 (meta
// batida): os mesmos níveis do calendário do Histórico. Devolve { cols, labels, span, met, text }: labels = [{ w, m }], o mês (abreviado) que começa na coluna w
// (a primeira coluna diz o mês dela quando nenhum começa nas 3 primeiras); span = os dias que contam (do primeiro dia de uso até hoje) e met = os que bateram a meta.
export function heatmap(S, today) {
  const first = firstDay(S), start = addDays(today, -keyToDate(today).getDay() - 7 * (HM_WEEKS - 1)), cols = [], labels = [];
  let met = 0, span = 0;
  for (let w = 0; w < HM_WEEKS; w++) {
    const col = [];
    for (let r = 0; r < 7; r++) {
      const k = addDays(start, 7 * w + r);
      if (k > today) break;
      if (k.slice(8) === '01') labels.push({ w: w, m: MONTH_ABBR[+k.slice(5, 7) - 1] });
      if (k < first) { col.push({ k: k, l: -1, ml: 0, today: false }); continue; }
      const d = S.days[k], t = dayTotal(d), g = (d && d.goal) || goalToday(S, k), l = !t ? 0 : isMet(d) ? 3 : t >= g / 2 ? 2 : 1;
      span++;
      if (l === 3) met++;
      col.push({ k: k, l: l, ml: t, today: k === today });
    }
    cols.push(col);
  }
  if (!labels.some((x) => x.w < 3)) labels.unshift({ w: 0, m: MONTH_ABBR[+start.slice(5, 7) - 1] });
  return { cols: cols, labels: labels, span: span, met: met,
    text: !span ? '' : met ? 'Você bateu a meta em ' + met + ' de ' + span + (span === 1 ? ' dia.' : ' dias.') : 'Ainda sem meta batida neste calendário. Cada gole conta!' };
}

/* ---------- formatação ---------- */
const nf = (n, d) => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: d || 0 });
export const OZ = 29.5735;
export const fmtNum = (ml, u) => nf(u === 'oz' ? ml / OZ : Math.round(ml));
export const fmtVol = (ml, u) => fmtNum(ml, u) + (u === 'oz' ? ' oz' : ' ml');
export const fmtL = (ml) => nf(ml / 1000, 1) + ' L';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- estado ---------- */
// profile.others: mostra a segunda gota (outros líquidos). profile.mix: soma os outros líquidos na meta (até metade dela; só vale
// com others ligado). profile.mascot: insígnia do perfil ('' = a mais alta). last = água dos copos rápidos; lastO = bebida de "outros líquidos".
// insignias: { id: ms } das conquistadas. social: amigos, DESTE aparelho (o login é por aparelho, então não vai para o backup):
// on = ativou os amigos; nick = nome que os amigos veem; share = mostra o progresso do dia; code = código de convite atual;
// push = "Avisos dos amigos" (pedido, aceite e aceno chegam como notificação; começa ligado, mas só vale com a permissão de notificação);
// goal = mostra a meta do dia em ml para a turma (null = ainda não decidiu, e então não mostra; true/false = a escolha da pessoa);
// over = mostra quanto passou da meta (1.9.0): ligado (o padrão, como na 1.8.0), a turma vê a % de verdade, até 150%; desligado, a % para em 100 ("Meta batida");
// hit = avisa quando alguém da turma bate a meta (começa desligado: é escolha de quem quer); week = resumo da turma no domingo à noite
// (começa ligado, mas, como todo aviso, só chega com push ligado e a permissão de notificação).
export function defaults(createdAt) {
  return {
    v: 1, onboarded: false, createdAt: createdAt || Date.now(),
    profile: { name: '', weight: 70, activity: 'moderate', wake: '07:00', sleep: '23:00', unit: 'ml', theme: 'auto', others: true, mix: false, mascot: '' },
    goal: { mode: 'auto', manual: 2500, climate: false, bonus: 0, temp: null, day: '' },
    cups: [150, 250, 350, 500], last: 'water', lastO: 'coffee',
    reminders: { enabled: false, interval: 90, smart: true, nextAt: 0 },
    days: {}, achievements: {}, missions: {}, extras: {}, challenges: {}, crewWon: {}, insignias: {}, social: { on: false, nick: '', share: true, over: true, code: '', push: true, goal: null, hit: false, week: true }, ui: {},
  };
}
export function migrate(s) {
  if (!s || typeof s !== 'object') return defaults();
  const d = defaults(s.createdAt), o = Object.assign({}, d, s);
  ['profile', 'goal', 'reminders', 'ui', 'social'].forEach((k) => { o[k] = Object.assign({}, d[k], s[k]); });
  ['days', 'achievements', 'missions', 'extras', 'challenges', 'crewWon', 'insignias'].forEach((k) => { if (!o[k] || typeof o[k] !== 'object' || Array.isArray(o[k])) o[k] = {}; });
  if (!Array.isArray(o.cups) || o.cups.length !== 4) o.cups = d.cups.slice();
  o.profile.others = o.profile.others !== false;
  o.profile.mix = o.profile.mix === true; // "Somar outros líquidos na meta": só liga quando a pessoa pede
  o.profile.mascot = insigniaById(o.profile.mascot) ? o.profile.mascot : '';
  const sc = o.social;
  sc.on = sc.on === true;
  sc.nick = typeof sc.nick === 'string' ? sc.nick.slice(0, 20) : '';
  sc.share = sc.share !== false;
  sc.over = sc.over !== false;
  sc.push = sc.push !== false;
  sc.goal = sc.goal === true ? true : sc.goal === false ? false : null;
  sc.hit = sc.hit === true;
  sc.week = sc.week !== false;
  sc.code = typeof sc.code === 'string' && /^[A-Z0-9]{8}$/.test(sc.code) ? sc.code : '';
  // Bebida dos copos rápidos: só água ou água com gás. Quem deixou café, chá etc. como padrão passa a tê-lo em "outros líquidos".
  const l = byId(o.last);
  if (l && l.g === 'o') { o.lastO = l.id; o.last = 'water'; } else o.last = l ? l.id : 'water';
  const lo = byId(o.lastO);
  if (!lo || lo.g !== 'o') o.lastO = d.lastO;
  // Refrigerante e álcool saíram do app: seus registros antigos são descartados (senão virariam "água" por engano)
  const days = {};
  Object.keys(o.days).forEach((k) => {
    const x = o.days[k];
    days[k] = x && Array.isArray(x.entries) && x.entries.some((e) => e && retired(e.d))
      ? Object.assign({}, x, { entries: x.entries.filter((e) => !(e && retired(e.d))) }) : x;
  });
  o.days = days;
  o.v = 1;
  return o;
}

/* ---------- calendário (.ics): plano B para aparelhos sem push ---------- */
export function buildICS(p, interval, now) {
  now = now || new Date();
  interval = interval || 90;
  const w = dayWindow(p.wake, p.sleep), ymd = dayKey(now).replace(/-/g, '');
  const stamp = now.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mare//Hidratacao//PT-BR', 'CALSCALE:GREGORIAN'];
  for (let m = w.start + interval; m <= w.end && m < 1440; m += interval) {
    const t = ymd + 'T' + pad(Math.floor(m / 60)) + pad(m % 60) + '00';
    L.push('BEGIN:VEVENT', 'UID:mare-' + t + '@mare.app', 'DTSTAMP:' + stamp, 'DTSTART:' + t, 'DURATION:PT5M',
      'RRULE:FREQ=DAILY', 'SUMMARY:💧 Hora de beber água', 'DESCRIPTION:Lembrete do Maré — registre no app!',
      'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora de beber água',
      'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
