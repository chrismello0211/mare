// Maré — testes de interface do movimento (1.16.0): o gole (a gota sai do copo tocado, cai na gota grande e a água balança), a ordem da cena (primeiro a água sobe, depois vem o cartão), a maré que sobe na
// meta do dia e na turma completa, a barra de abas que desliza e a gotinha que enche, o botão de escolha, a água do cartão da turma e do da insígnia, as barras que esperam aparecer na tela, e o "reduzir
// movimento", em que nada disso acontece. A matemática está em tests/motion.test.js. Qualquer erro de JavaScript na página reprova.
import { test, expect } from '@playwright/test';
import * as C from '../public/js/core.js';
import { tabLevel } from '../public/js/motion.js';
import { seed } from './helpers/seed.js';
import { stubFriendsCloud, UID, SOCIAL_ON } from './helpers/friends.js';

let errors = [];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', (e) => { errors.push(e.message); }); });
test.afterEach(() => { expect(errors, 'erros de JavaScript na página').toEqual([]); });

const tab = (page, name) => page.locator('#tabbar').getByRole('button', { name: name }).click();
const cup = (page, label) => page.getByRole('button', { name: 'Adicionar ' + label, exact: true });
const pop = (page) => page.locator('.medal-pop');
const num = (t) => +String(t).replace(/\D/g, '');
// Nada além do que o teste quer pode virar cartão: as missões e os desafios de hoje já vêm guardados, e as medalhas também
const QUIET = { missions: [0], extras: [[0, 'e'], [0, 'h']], challenges: [['w', 0], ['m', 0]], crewWon: [0, 1], crewWonMonths: [0, 1], medals: true, insignias: { concha: 6, estrela: 5 } };
const mk = (uid, nm, pct) => ({ uid: uid, prof: { nm: nm, mc: 'concha', ins: ['concha'], pct: pct, met: pct >= 100, st: 1, gl: 2800, wm: pct >= 100 ? 1 : 0, md: 0 } });
const ty = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s), m = new DOMMatrix(getComputedStyle(e).transform); return Math.round((m.m42 / e.offsetHeight) * 100); }, sel); // o translateY que está na tela, em % da altura
// Anota, com a hora, cada efeito que entra na página, o número que a gota mostrava naquele instante e o caminho da gota que voa
const watch = (page) => page.evaluate(() => {
  const t0 = performance.now(), L = [], P = [], now = () => Math.round(performance.now() - t0);
  window.__log = L; window.__path = P;
  new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => {
    if (n.nodeType !== 1) return;
    ['fx-drop', 'fx-hit', 'medal-pop', 'tu', 'cf-box', 'seg-g'].forEach((k) => {
      if (n.classList.contains(k)) { const g = document.querySelector('#drop .t-num'); L.push({ k: k, t: now(), num: g ? g.textContent : '', cls: n.className }); }
    });
  }))).observe(document.body, { childList: true, subtree: true });
  (function f() {
    const d = document.querySelector('.fx-drop');
    if (d && d.style.transform) { const r = d.getBoundingClientRect(); P.push({ t: now(), x: r.left + r.width / 2, y: r.top + r.height / 2 }); }
    if (now() < 9000) requestAnimationFrame(f);
  })();
});
const log = (page, k) => page.evaluate((key) => window.__log.filter((x) => x.k === key), k);
const center = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, top: b.y, h: b.height }; };
async function start(page, o) { await seed(page, Object.assign({}, QUIET, o)); await page.goto('/'); await expect(page.locator('#drop')).toBeVisible(); await page.waitForTimeout(1700); } // a água entra balançando e se acalma

// Um toque como o de uma pessoa: na parte do copo que está à vista. O click() do Playwright rolaria a tela até o copo inteiro sair de trás da barra de abas, e no iPhone SE isso tira a gota da tela.
async function tapCup(page, label) {
  const b = await cup(page, label).boundingBox(), bar = await page.locator('#tabbar').boundingBox(), y = Math.min(b.y + b.height * 0.4, bar.y - 6);
  expect(y, 'dá para tocar no copo sem rolar a tela').toBeGreaterThan(b.y + 4);
  await page.mouse.click(b.x + b.width / 2, y);
}

/* ---------- o gole ---------- */
test('o gole: a gota sai do copo tocado, passa por cima da ponta e cai na água; só então o número sobe, e a superfície balança e se acalma', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  const b = cup(page, '350 ml'), wv = page.locator('#drop .wv').first();
  const from = await center(b.locator('svg')), drop = await center(page.locator('#drop'));
  await watch(page);
  await tapCup(page, '350 ml');
  await expect(page.locator('#tQuick .cup.go')).toHaveCount(1);
  await expect(page.locator('#tQuick .cup.go')).toHaveAttribute('data-ml', '350'); // é o copo tocado que esvazia, e não outro
  await expect.poll(async () => (await log(page, 'fx-hit')).length).toBe(1);
  const path = await page.evaluate(() => window.__path), hit = (await log(page, 'fx-hit'))[0], first = path[0], last = path[path.length - 1];
  expect(Math.abs(first.x - from.x), 'sai do copo').toBeLessThan(40);
  expect(first.y).toBeGreaterThan(drop.top + drop.h * 0.5);
  expect(Math.min(...path.map((p) => p.y)), 'passa por cima da ponta (ou pelo alto da tela, se a ponta está fora dela)').toBeLessThan(Math.max(40, drop.top + 6));
  expect(Math.abs(last.x - drop.x), 'cai no centro da gota').toBeLessThan(4);
  expect(num(hit.num), 'até a gota bater, a água não sobe').toBe(1200);
  expect(await wv.getAttribute('transform')).toMatch(/scale\(1 1\.\d+\)|scale\(1 [23]/); // a onda cresceu
  await expect(page.locator('#drop .t-num').first()).toHaveText('1.550');
  await expect(wv).toHaveAttribute('transform', 'scale(1 1)', { timeout: 4000 }); // e se acalmou
  await expect(page.locator('.fx-drop, .fx-hit')).toHaveCount(0);
  await expect(page.locator('#tQuick .cup.go')).toHaveCount(1); // o botão continua lá, com a água de volta
});

test('dois goles seguidos: cada um tem a sua gota, a conta fecha e a água termina calma', async ({ page }) => {
  await start(page, { todayMl: 500 });
  await watch(page);
  await cup(page, '250 ml').click();
  await cup(page, '150 ml').click();
  await expect(page.locator('#drop .t-num').first()).toHaveText('900', { timeout: 4000 });
  await expect(page.locator('#drop .wv').first()).toHaveAttribute('transform', 'scale(1 1)', { timeout: 5000 });
  await expect(page.locator('.fx-drop, .fx-hit')).toHaveCount(0);
});

test('água com gás borbulha por um instante; água comum, não', async ({ page }) => {
  await start(page, { todayMl: 500, last: 'sparkling' });
  await cup(page, '250 ml').click();
  await expect(page.locator('#drop')).toHaveClass(/\bfizz\b/);
  await expect(page.locator('#drop')).not.toHaveClass(/\bfizz\b/, { timeout: 5000 });
  await page.getByRole('radio', { name: /^\W*Água$/ }).click();
  await cup(page, '250 ml').click();
  await expect(page.locator('#drop .t-num').first()).toHaveText('1.000', { timeout: 4000 });
  expect(await page.locator('#drop').getAttribute('class'), 'lido na hora: esperar daria tempo de as bolhas acabarem sozinhas').not.toMatch(/\bfizz\b/);
});

test('tocar na gota faz a água balançar e não registra nada; cada lado inclina para um lado', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  const d = page.locator('#drop'), r0 = await d.boundingBox(), wv = d.locator('.wv').first();
  await expect(wv).toHaveAttribute('transform', 'scale(1 1)', { timeout: 4000 });
  const tilt = async (x) => { await d.click({ position: { x: x, y: r0.height * 0.7 } }); await page.waitForTimeout(140); const t = await wv.getAttribute('transform'); await expect(wv).toHaveAttribute('transform', 'scale(1 1)', { timeout: 4000 }); return +/rotate\(([-\d.]+)/.exec(t)[1]; };
  expect(await tilt(r0.width * 0.2)).toBeLessThan(-1);
  expect(await tilt(r0.width * 0.8)).toBeGreaterThan(1);
  await expect(d.locator('.t-num').first()).toHaveText('1.200');
  await expect(page.locator('#tLog .card-h small')).toHaveText('1 registro');
});

test('"Desfazer" baixa a água sem gota nenhuma', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  await cup(page, '250 ml').click();
  await expect(page.locator('#drop .t-num').first()).toHaveText('1.450', { timeout: 4000 });
  await watch(page);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.locator('#drop .t-num').first()).toHaveText('1.200', { timeout: 4000 });
  expect(await log(page, 'fx-drop')).toEqual([]);
});

/* ---------- a ordem da cena ---------- */
test('primeiro a água, depois a festa: o cartão de conquista só entra quando o gole já subiu quase tudo (antes ele tampava a gota)', async ({ page }) => {
  await start(page, { todayMl: 0, medals: [] }); // o primeiro gole da vida dá a medalha "Primeira gota"
  await watch(page);
  await tapCup(page, '500 ml');
  await expect(pop(page)).toContainText('Primeira gota');
  const c = (await log(page, 'medal-pop'))[0];
  expect(num(c.num), 'o que a gota mostrava quando o cartão entrou').toBeGreaterThanOrEqual(400);
  expect(c.t).toBeLessThan(2600); // e não demora
  expect((await log(page, 'tu')).concat(await log(page, 'cf-box')), 'medalha sozinha não tem maré nem confete').toEqual([]);
});

test('com a gota fora da tela não há voo nem espera: o cartão entra na hora', async ({ page }) => {
  await start(page, { todayMl: 0, medals: [] });
  await page.evaluate(() => { const r = document.querySelector('#drop').getBoundingClientRect(); window.scrollTo(0, window.pageYOffset + r.bottom - 60); });
  await watch(page);
  const t0 = await page.evaluate(() => { const c = document.querySelector('#tQuick .cup'), t = performance.now(); c.click(); return document.querySelector('.medal-pop') ? 0 : t; }); // no mesmo toque
  expect(t0, 'o cartão já está na tela quando o toque termina').toBe(0);
  await page.waitForTimeout(700);
  expect(await log(page, 'fx-drop')).toEqual([]);
});

/* ---------- a maré ---------- */
test('bater a meta: a maré sobe junto com o cartão, que boia nela, sem confete; o "Desfazer" continua à vista e funciona; depois a água desce', async ({ page }) => {
  await start(page, { todayMl: 2550 });
  await watch(page);
  await cup(page, '250 ml').click();
  await expect(pop(page)).toContainText('Você bateu a meta!');
  await expect(pop(page)).toHaveClass(/\bsea\b/);
  await expect(page.locator('.tu')).toHaveCount(1);
  await expect(page.locator('.tu')).toHaveAttribute('aria-hidden', 'true');
  const [t, c] = [(await log(page, 'tu'))[0], (await log(page, 'medal-pop'))[0]];
  expect(Math.abs(t.t - c.t), 'a maré e o cartão entram juntos').toBeLessThan(60);
  await page.waitForTimeout(900); // a água chegou ao alto
  const y = await ty(page, '.tu-in');
  expect(y, 'a água para na altura do cartão').toBeGreaterThan(35);
  expect(y).toBeLessThan(50);
  const undo = page.getByRole('button', { name: 'Desfazer' });
  expect(await undo.evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e; })).toBe(true);
  expect(await page.evaluate(() => { const z = (s) => +getComputedStyle(document.querySelector(s)).zIndex; return z('#toast') > z('.tu') && z('#fx') > z('.tu') && z('.tu') > z('#tabbar'); }), 'a ordem das camadas: abas, maré, aviso, cartão').toBe(true);
  await undo.click();
  await expect(page.locator('#toast')).toContainText('Registro desfeito');
  await expect(page.locator('.tu')).toHaveCount(0, { timeout: 5000 });
  expect(await log(page, 'cf-box')).toEqual([]);
});

test('a sequência cresce com a meta: o fogo do topo comemora uma vez, e não a cada gole', async ({ page }) => {
  await start(page, { todayMl: 2550, history: [3, 3000] });
  const chip = page.locator('#tTop .chip');
  await expect(chip).toHaveText('🔥3');
  await expect(chip).not.toHaveClass(/\bup\b/);
  await cup(page, '250 ml').click();
  await expect(chip).toHaveText('🔥4');
  await expect(chip).toHaveClass(/\bup\b/);
  await cup(page, '150 ml').click();
  await expect(chip).not.toHaveClass(/\bup\b/);
});

test('uma festa por vez: quando a minha meta também completa a turma, a maré sobe uma vez só e os dois cartões aparecem', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 110)], code: 'ABCD2345' });
  await start(page, { todayMl: 2550, social: SOCIAL_ON });
  await watch(page);
  await cup(page, '250 ml').click();
  await expect(pop(page)).toContainText('Você bateu a meta!');
  await expect(pop(page)).toContainText('Turma completa!', { timeout: 9000 });
  await expect(pop(page)).toHaveCount(0, { timeout: 9000 });
  expect((await log(page, 'tu')).length).toBe(1);
  expect(await log(page, 'cf-box')).toEqual([]);
});

test('a turma se completa com um painel aberto: a maré passa por trás dele, e o campo continua na frente', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 40)], code: 'ABCD2345' });
  await start(page, { todayMl: 2900, social: SOCIAL_ON });
  await page.getByRole('button', { name: 'Outro volume ou horário' }).click();
  await expect(page.locator('#eMl')).toBeVisible();
  await page.waitForTimeout(400);
  await page.evaluate((u) => window.__fake.person(u, { pct: 100, met: true, wm: 1 }), UID.caio);
  await expect(pop(page)).toContainText('Turma completa!');
  await expect(page.locator('.tu')).toHaveClass(/\blow\b/);
  expect(await page.evaluate(() => +getComputedStyle(document.querySelector('.tu')).zIndex < +getComputedStyle(document.querySelector('#sheet')).zIndex)).toBe(true);
});

test('abrir um painel com a maré na tela: ela vai para trás dele na hora', async ({ page }) => {
  await start(page, { todayMl: 2550 });
  await cup(page, '250 ml').click();
  await expect(page.locator('.tu')).toHaveCount(1);
  await expect(page.locator('.tu')).not.toHaveClass(/\blow\b/);
  await page.locator('#tTop .chip').click(); // a água não prende o toque: a tela por baixo continua viva
  await expect(page.locator('#tabbar [aria-current="page"]')).toContainText('Jornada');
  await page.locator('.reef .rf').first().click();
  await expect(page.locator('#sheet')).toHaveClass(/\bopen\b/);
  expect(await page.evaluate(() => { const t = document.querySelector('.tu'); return !t || t.classList.contains('low'); })).toBe(true);
});

test('acertar a hora do celular para trás no meio do gole não prende a gota, a água nem o cartão', async ({ page }) => {
  await start(page, { todayMl: 0, medals: [] });
  await page.evaluate(() => { document.querySelector('#tQuick .cup').click(); const d = Date.now.bind(Date); Date.now = () => d() - 120000; });
  await expect(pop(page)).toContainText('Primeira gota', { timeout: 3000 });
  await expect(page.locator('.fx-drop, .fx-hit')).toHaveCount(0);
  await expect(page.locator('#drop .t-num').first()).toHaveText('150');
  await expect(page.locator('#drop .wv').first()).toHaveAttribute('transform', 'scale(1 1)', { timeout: 4000 });
});

test('o desafio da turma continua com confete: a maré é só da meta do dia e da turma completa', async ({ page }) => {
  const Z = [[0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]];
  let mon = '2026-11-16';
  while (C.crewInfo(C.defaults(), Z, mon, mon).c.id !== 'ccrowd') mon = C.addDays(mon, 7);
  await page.clock.install({ time: new Date(C.addDays(mon, 3) + 'T15:00:00Z') });
  const day = (ago) => [ago, [[9, 0, 3000]]], fr = (uid, nm, wm) => ({ uid: uid, prof: { nm: nm, mc: 'concha', ins: ['concha'], pct: 100, met: true, st: 1, gl: 2800, wm: wm, md: 0 } });
  await stubFriendsCloud(page, { friends: [fr(UID.bia, 'Bia', 0b1111), fr(UID.caio, 'Caio', 0b1101)], code: 'ABCD2345' });
  await seed(page, Object.assign({}, QUIET, { rows: [day(3), day(2), day(1)], todayMl: 900, social: SOCIAL_ON, crewWon: [], medals: true }));
  await page.goto('/');
  await expect(page.locator('#tChallenges .crw')).toHaveCount(1);
  await page.waitForTimeout(600);
  await watch(page);
  await page.evaluate((u) => window.__fake.person(u, { wm: 0b1111 }), UID.caio);
  await expect(pop(page)).toContainText('Desafio da turma');
  expect((await log(page, 'cf-box')).length).toBe(1);
  expect(await log(page, 'tu')).toEqual([]);
});

/* ---------- a barra de abas e os botões de escolha ---------- */
test('a barra de abas fica: os botões são os mesmos ao trocar de aba, a pílula vai para a aba aberta e a gotinha mostra o dia em qualquer aba', async ({ page }) => {
  await start(page, { todayMl: 700 });
  await page.evaluate(() => { document.querySelectorAll('#tabbar .tab').forEach((e, i) => { e.__m = i; }); });
  const same = () => page.evaluate(() => Array.from(document.querySelectorAll('#tabbar .tab')).map((e) => e.__m).join());
  const level = () => page.evaluate(() => document.querySelector('.ti-w').style.transform);
  expect(await level()).toBe('translateY(' + tabLevel(700, 2800) + 'px)');
  const names = ['Hoje', 'Histórico', 'Jornada', 'Amigos', 'Ajustes'];
  for (const i of [3, 1, 4, 2, 0]) {
    await tab(page, names[i]);
    await expect(page.locator('#tabbar [aria-current="page"]')).toHaveCount(1);
    await expect(page.locator('#tabbar [aria-current="page"]')).toContainText(names[i]);
    expect(await page.evaluate(() => document.querySelector('.tp').style.transform)).toBe('translateX(' + 100 * i + '%)');
    expect(await same()).toBe('0,1,2,3,4');
  }
  await cup(page, '500 ml').click();
  expect(await level()).toBe('translateY(' + tabLevel(1200, 2800) + 'px)');
  await tab(page, 'Histórico');
  await page.locator('.wk-col').last().click(); // e um registro feito pelo painel do dia também conta na gotinha
  await page.getByRole('button', { name: '+ Adicionar registro' }).click();
  await page.locator('#eMl').fill('1600');
  await page.locator('#sheet').getByRole('button', { name: 'Adicionar', exact: true }).click();
  await expect.poll(level).toBe('translateY(0px)');
});

test('a bolinha de novidades entra e sai sem refazer a barra', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 40)], code: 'ABCD2345' });
  await start(page, { todayMl: 700, social: SOCIAL_ON });
  await page.evaluate(() => { document.querySelectorAll('#tabbar .tab').forEach((e, i) => { e.__m = i; }); });
  await expect(page.locator('#tabbar .td')).toHaveCount(0);
  await page.evaluate((u) => window.__fake.incoming(u, { nm: 'Zé', mc: 'concha', ins: ['concha'] }), UID.ze);
  await expect(page.locator('#tabbar .td')).toHaveCount(1);
  await expect(page.locator('#tabbar').getByRole('button', { name: 'Amigos (novidades)' })).toHaveCount(1);
  await page.evaluate((u) => window.__fake.unfriend(u), UID.ze);
  await expect(page.locator('#tabbar .td')).toHaveCount(0);
  await expect(page.locator('#tabbar').getByRole('button', { name: 'Amigos', exact: true })).toHaveCount(1);
  expect(await page.evaluate(() => Array.from(document.querySelectorAll('#tabbar .tab')).map((e) => e.__m).join())).toBe('0,1,2,3,4');
});

test('o botão de escolha desliza e, parado, fica como sempre foi (nenhum resto na tela)', async ({ page }) => {
  await start(page, { todayMl: 700 });
  const look = (n) => page.getByRole('radio', { name: n }).evaluate((e) => { const c = getComputedStyle(e); return [c.backgroundColor, c.boxShadow, c.color].join('|'); });
  const on = await look(/Água$/), off = await look(/Com gás/);
  await watch(page);
  await page.getByRole('radio', { name: /Com gás/ }).click();
  expect((await log(page, 'seg-g')).length).toBe(1);
  await expect(page.locator('.seg-g')).toHaveCount(0);
  await expect(page.locator('.seg .sl')).toHaveCount(0);
  expect(await look(/Com gás/)).toBe(on);
  expect(await look(/Água$/)).toBe(off);
  await page.getByRole('radio', { name: /Com gás/ }).click(); // tocar no que já está marcado não faz nada
  expect((await log(page, 'seg-g')).length).toBe(1);
  await tab(page, 'Ajustes');
  await page.getByRole('radio', { name: 'Escuro' }).click(); // o mesmo vale em Ajustes
  await expect.poll(async () => (await log(page, 'seg-g')).length).toBe(2);
  await expect(page.locator('.seg-g')).toHaveCount(0);
});

/* ---------- a água nos cartões, as barras e o mascote ---------- */
test('Maré da turma: a água está no nível de quem já bateu a meta e sobe na hora em que mais alguém bate, a partir de onde estava', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 40), mk(UID.duda, 'Duda', 20)], code: 'ABCD2345' });
  await start(page, { todayMl: 900, social: SOCIAL_ON });
  await tab(page, /^Amigos/);
  const at = (p) => Math.round(88 - 0.86 * p), w = page.locator('.tide-w');
  await expect(page.locator('.tide-t')).toHaveText('1 de 4 já bateu a meta hoje');
  await expect(w).toHaveAttribute('data-y', String(at(25)));
  await expect.poll(() => ty(page, '.tide-w'), { timeout: 4000 }).toBe(at(25));
  await expect(page.locator('.tide [role="progressbar"]')).toHaveAttribute('aria-valuenow', '25'); // quem usa leitor de tela continua com a barra
  await page.evaluate((u) => window.__fake.person(u, { pct: 100, met: true, wm: 1 }), UID.caio);
  await expect(w).toHaveAttribute('data-y', String(at(50)));
  const mid = await ty(page, '.tide-w');
  expect(mid, 'parte do nível de antes, e não do zero').toBeLessThanOrEqual(at(25));
  expect(mid).toBeGreaterThan(at(50));
  await expect.poll(() => ty(page, '.tide-w'), { timeout: 4000 }).toBe(at(50));
});

test('Jornada: a água do cartão é o caminho até a próxima insígnia; o mascote grande pisca e os pequenos ficam parados', async ({ page }) => {
  await start(page, { todayMl: 900, history: [20, 1500] }); // 30,9 L: a caminho do baiacu ou da tartaruga
  await tab(page, 'Jornada');
  const pct = +(await page.locator('.level [role="progressbar"]').getAttribute('aria-valuenow'));
  expect(pct).toBeGreaterThan(0);
  await expect.poll(() => ty(page, '.lv-w'), { timeout: 4000 }).toBe(Math.round(86 - 0.8 * pct));
  const anim = (s) => page.evaluate((q) => Array.from(document.querySelectorAll(q)).map((e) => getComputedStyle(e).animationName), s);
  expect((await anim('.level .bdg.float .ey')).every((n) => n === 'blink')).toBe(true);
  expect((await anim('.level .bdg.float .ey')).length).toBeGreaterThan(0);
  expect((await anim('.reef .ey')).every((n) => n === 'none')).toBe(true);
});

test('as barras e o pódio esperam a pessoa chegar neles; o que já está na tela enche ao entrar', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 40), mk(UID.duda, 'Duda', 20)], code: 'ABCD2345' });
  await start(page, { todayMl: 900, history: [40, 2000], social: SOCIAL_ON });
  await tab(page, 'Jornada');
  await page.waitForTimeout(900);
  const w = (s) => page.evaluate((q) => { const e = document.querySelector(q); return Math.round((e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width) * 100); }, s);
  expect(await w('.level .bar i')).toBeGreaterThan(0);
  expect(await w('.mo-t i')).toBe(0);
  await expect(page.locator('.hm-g')).toHaveClass(/\bto-see\b/);
  await page.locator('.mo-t').first().scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 160));
  await expect.poll(() => w('.mo-t i')).toBeGreaterThan(30);
  await page.locator('.hm-g').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 160));
  await expect(page.locator('.hm-g')).toHaveClass(/\bseen\b/);
  await tab(page, /^Amigos/);
  await page.locator('.pod').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 160));
  await expect(page.locator('.pod')).toHaveClass(/\bseen\b/);
  await expect.poll(() => page.locator('.pod .pd').evaluateAll((els) => els.every((e) => getComputedStyle(e).opacity === '1'))).toBe(true);
  await page.evaluate((u) => window.__fake.person(u, { pct: 55 }), UID.caio); // a tela se redesenha: o pódio não some nem repete a entrada
  await expect(page.locator('.pod')).toContainText('55%');
  await expect(page.locator('.pod')).not.toHaveClass(/\bto-see\b|\bseen\b/);
});

/* ---------- reduzir movimento ---------- */
test.describe('com "reduzir movimento" ligado no aparelho', () => {
  test.use({ reducedMotion: 'reduce' });
  test('nada voa, nada sobe e nada espera: o número e o cartão mudam na hora, e as barras já nascem cheias', async ({ page }) => {
    await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 40), mk(UID.duda, 'Duda', 20)], code: 'ABCD2345' });
    await start(page, { todayMl: 2550, last: 'sparkling', history: [40, 2000], social: SOCIAL_ON });
    await watch(page);
    const now = await page.evaluate(() => { document.querySelectorAll('#tQuick .cup')[1].click(); return !!document.querySelector('.medal-pop'); });
    expect(now, 'o cartão entra no mesmo toque').toBe(true);
    await expect(page.locator('#drop .t-num').first()).toHaveText('2.800');
    expect(await page.locator('#drop').getAttribute('class')).not.toMatch(/\bfizz\b/);
    await page.waitForTimeout(700);
    for (const k of ['fx-drop', 'fx-hit', 'tu', 'cf-box']) expect(await log(page, k), k).toEqual([]);
    expect(await page.locator('#drop .wv').first().getAttribute('transform')).toBeNull();
    await page.getByRole('radio', { name: /^\W*Água$/ }).click();
    expect(await log(page, 'seg-g')).toEqual([]);
    await tab(page, 'Jornada');
    await expect.poll(() => page.evaluate(() => Array.from(document.querySelectorAll('.mo-t i, .level .bar i')).every((e) => e.style.width === e.getAttribute('data-w') + '%'))).toBe(true);
    await expect(page.locator('.hm-g')).not.toHaveClass(/\bto-see\b/);
    await tab(page, /^Amigos/);
    await expect(page.locator('.pod')).not.toHaveClass(/\bto-see\b/);
  });
});

/* ---------- em qualquer tela ---------- */
test('layout: a pílula fica atrás do ícone da aba aberta, os cartões com água não vazam para os lados e a maré cobre a tela toda', async ({ page }) => {
  await stubFriendsCloud(page, { friends: [mk(UID.bia, 'Bia', 100), mk(UID.caio, 'Caio', 40), mk(UID.duda, 'Duda', 20)], code: 'ABCD2345' });
  await start(page, { todayMl: 2550, history: [40, 2000], social: SOCIAL_ON });
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const n of [/^Histórico/, /^Jornada/, /^Amigos/, /^Ajustes/, /^Hoje/]) {
    await tab(page, n);
    await page.waitForTimeout(700); // a pílula chega
    const d = await page.evaluate(() => { const c = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; }, a = c(document.querySelector('.tp i')), b = c(document.querySelector('.tab[aria-current="page"] .ti')); return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; });
    d.forEach((x) => { expect(Math.abs(x), 'pílula e ícone').toBeLessThan(1); });
    expect(await wide(), 'nada passa da largura da tela').toBeLessThanOrEqual(0);
  }
  await cup(page, '250 ml').click();
  await expect(page.locator('.tu')).toHaveCount(1);
  const box = await page.evaluate(() => { const r = document.querySelector('.tu').getBoundingClientRect(), w = document.querySelector('.tu-w.f').getBoundingClientRect(); return [r.left, r.top, r.width - window.innerWidth, r.height - window.innerHeight, w.left <= 0, w.right >= window.innerWidth]; });
  expect(box).toEqual([0, 0, 0, 0, true, true]);
  expect(await wide()).toBeLessThanOrEqual(0);
});

test('layout: no recife, as datas (ou os litros) de cada linha ficam na mesma altura, com nomes de uma ou de duas linhas', async ({ page }) => {
  await start(page, { todayMl: 900, history: [40, 2000] });
  await tab(page, 'Jornada');
  const rows = await page.evaluate(() => { const o = {}; document.querySelectorAll('.reef .rf').forEach((e) => { const t = Math.round(e.getBoundingClientRect().top); (o[t] = o[t] || []).push(Math.round(e.querySelector('small').getBoundingClientRect().bottom)); }); return Object.values(o); });
  expect(rows.length).toBeGreaterThan(2);
  rows.forEach((r) => { expect(Math.max(...r) - Math.min(...r)).toBeLessThanOrEqual(1); });
});
