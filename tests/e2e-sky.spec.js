// Maré — testes de interface da 1.17.0 na tela Hoje: o céu conforme a hora (o sol, a lua na fase certa e a cor do alto), a água que acompanha o celular (opção de Ajustes, com e sem sensor, com a permissão do
// iPhone), segurar a gota para encher e o mascote que reage ao toque. A matemática está em tests/sky.test.js e tests/motion.test.js. Qualquer erro de JavaScript na página reprova.
import { test, expect } from '@playwright/test';
import { waterAngle } from '../public/js/motion.js';
import { seed } from './helpers/seed.js';

let errors = [];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', (e) => { errors.push(e.message); }); });
test.afterEach(() => { expect(errors, 'erros de JavaScript na página').toEqual([]); });

const tab = (page, name) => page.locator('#tabbar').getByRole('button', { name: name }).click();
const QUIET = { missions: [0], extras: [[0, 'e'], [0, 'h']], challenges: [['w', 0], ['m', 0]], medals: true, insignias: { concha: 6, estrela: 5 } }; // nada além do que o teste quer pode virar cartão
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mare:v1')));
const entries = async (page) => { const d = Object.values((await stored(page)).days).pop(); return d ? d.entries.map((e) => e.ml) : []; };
async function start(page, o) { await seed(page, Object.assign({}, QUIET, o)); await page.goto('/'); await expect(page.locator('#drop')).toBeVisible(); await page.waitForTimeout(1700); }
const num = (page) => page.locator('#drop .t-num').first();
const glow = (page) => page.evaluate(() => document.documentElement.style.getPropertyValue('--glow'));
const wide = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/* ---------- o céu ---------- */
async function skyAt(page, iso, o) {
  await page.clock.install({ time: new Date(iso + '-03:00') }); // os testes rodam no fuso de São Paulo
  await seed(page, Object.assign({}, QUIET, { todayMl: 900 }, o));
  await page.goto('/');
  await expect(page.locator('#drop')).toBeVisible();
}
test('de dia há sol, e à noite a lua com estrelas; o leitor de tela não lê o cenário', async ({ page }) => {
  await skyAt(page, '2026-12-23T09:00:00', { profile: { name: 'Zé&Cia' } });
  await expect(page.locator('#sky .sun')).toHaveCount(1);
  await expect(page.locator('#sky .moon, #sky .stars')).toHaveCount(0);
  await expect(page.locator('#sky')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#tTop .h1')).toHaveText('Bom dia, Zé&Cia');
  const morning = await glow(page), x = await page.locator('#sky .sun').evaluate((e) => parseFloat(e.style.left));
  await page.clock.fastForward('06:30:00'); // o app ficou aberto: o relógio dele repinta o céu a cada minuto
  await expect.poll(() => page.locator('#sky .sun').evaluate((e) => parseFloat(e.style.left))).toBeGreaterThan(x + 25);
  expect(await glow(page)).not.toBe(morning);
  await expect(page.locator('#tTop .h1'), 'a saudação acompanha o céu').toHaveText('Boa tarde, Zé&Cia');
  await page.clock.fastForward('05:30:00'); // 21h de uma noite de lua cheia
  await expect(page.locator('#sky .moon')).toHaveCount(1);
  await expect(page.locator('#sky .sun')).toHaveCount(0);
  await expect(page.locator('#tTop .h1')).toHaveText('Boa noite, Zé&Cia');
  expect(await page.locator('#sky .stars i').count()).toBeGreaterThan(5);
  const cover = await page.evaluate(() => { const m = document.querySelector('#sky .moon').getBoundingClientRect(), c = [m.left + m.width / 2, m.top + m.height / 2]; return [...document.querySelectorAll('#sky .stars i')].filter((s) => { const r = s.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - c[0], r.top + r.height / 2 - c[1]) < 15; }).length; });
  expect(cover, 'nenhuma estrela dentro da lua').toBe(0);
  const bad = await page.evaluate(async () => { // e em qualquer hora da noite, com a lua em qualquer ponto do caminho
    const v = await import('/js/views.js'), box = document.querySelector('#sky'), out = [], mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    for (let i = 0; i <= 200; i++) { box.innerHTML = v.skyHTML({ sun: null, stars: 1, moon: { p: i / 200, el: 180, south: true } }); const c = mid(box.querySelector('.moon')); if ([...box.querySelectorAll('.stars i')].some((s) => { const q = mid(s); return Math.hypot(q[0] - c[0], q[1] - c[1]) < 16; })) out.push(i); }
    return out;
  });
  expect(bad).toEqual([]);
});
test('a lua do app é a do céu: na lua nova só há estrelas, e na crescente o lado iluminado é o esquerdo, como no Brasil', async ({ page, browser }, info) => {
  await skyAt(page, '2026-12-09T21:00:00');
  await expect(page.locator('#sky .stars')).toHaveCount(1);
  await expect(page.locator('#sky .moon')).toHaveCount(0);
  const p2 = await (await browser.newContext(info.project.use)).newPage();
  await skyAt(p2, '2026-12-15T20:30:00');
  await expect(p2.locator('#sky .moon')).toHaveCount(1);
  const lit = await p2.evaluate(() => { const b = document.querySelector('#mnC path').getBBox(); return [b.x, b.x + b.width]; });
  expect(lit[0]).toBeCloseTo(-14, 0);
  expect(lit[1]).toBeLessThan(6);
  await p2.context().close();
});
test('a cor do alto muda com o tema na hora, e a barra de status do Android acompanha', async ({ page }) => {
  await skyAt(page, '2026-12-23T18:35:00', { profile: { theme: 'light' } }); // perto do pôr do sol
  await expect(page.locator('#sky .sun.low')).toHaveCount(1);
  const meta = () => page.evaluate(() => document.querySelector('meta[name=theme-color]').getAttribute('content')), a = [await glow(page), await meta()];
  await tab(page, 'Ajustes');
  expect(await glow(page), 'a cor é do app todo, não só da Hoje').toBe(a[0]);
  await page.getByRole('radio', { name: 'Escuro' }).click();
  const b = [await glow(page), await meta()];
  expect(b[0]).not.toBe(a[0]);
  expect(b[1]).not.toBe(a[1]);
  expect(a[1], 'metade céu, metade fundo: nem o fundo puro, nem a cor do céu inteira').not.toMatch(new RegExp('^(#F3F8FC|' + a[0] + ')$'));
  expect(b[1]).not.toMatch(new RegExp('^(#06121F|' + b[0] + ')$'));
  const dark = (c) => parseInt(c.slice(1, 3), 16) < 110;
  expect([dark(a[0]), dark(a[1]), dark(b[0]), dark(b[1])]).toEqual([false, false, true, true]);
});
test('layout: o céu não empurra nada, não passa da tela e fica atrás do texto e da gota', async ({ page }) => {
  for (const h of ['05:30:00', '12:05:00', '18:40:00', '23:30:00']) {
    if (h === '05:30:00') await skyAt(page, '2026-12-23T' + h); else { await page.clock.setSystemTime(new Date('2026-12-23T' + h + '-03:00')); await tab(page, 'Histórico'); await tab(page, 'Hoje'); }
    await expect(page.locator('#sky .sun, #sky .moon')).toHaveCount(1);
    expect(await wide(page), h).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => { const h1 = document.querySelector('#tTop .h1').getBoundingClientRect(), e = document.elementFromPoint(h1.left + 20, h1.top + h1.height / 2), d = document.querySelector('#drop').getBoundingClientRect(), f = document.elementFromPoint(d.left + d.width / 2, Math.min(d.top + d.height * 0.7, innerHeight - 90)); /* deitado, a barra de abas cobre a metade de baixo da gota */ return [!!e.closest('#tTop'), !!f.closest('#drop')]; })).toEqual([true, true]);
    expect(await page.evaluate(() => +getComputedStyle(document.querySelector('#sky')).zIndex)).toBeLessThan(0);
  }
});

/* ---------- a água acompanha o celular ---------- */
const lean = (page, beta, gamma) => page.evaluate(([b, g]) => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g })); }, [beta, gamma]);
const angle = (page, sel) => page.evaluate((s) => { const m = /rotate\(([-\d.]+) 100 [-\d.]+\) rotate/.exec(document.querySelector(s + ' .wv').getAttribute('transform') || ''); return m ? +m[1] : 0; }, sel || '#drop');
const sw = (page) => page.getByRole('switch', { name: 'Água acompanha o celular' });
const turnOn = async (page) => { // o sensor de verdade manda leituras o tempo todo
  await tab(page, 'Ajustes');
  await sw(page).click();
  await expect(async () => { await lean(page, 60, 0); expect(await sw(page).getAttribute('aria-checked')).toBe('true'); }).toPass({ timeout: 4000, intervals: [60] });
};

test('desligada de fábrica: o sensor nem é escutado, e a água não se inclina', async ({ page }) => {
  await page.addInitScript(() => { window.__ouve = 0; const a = window.addEventListener.bind(window); window.addEventListener = (t, f, o) => { if (t === 'deviceorientation') window.__ouve++; return a(t, f, o); }; });
  await start(page, { todayMl: 1200 });
  await lean(page, 60, 30);
  await page.waitForTimeout(500);
  expect(await angle(page)).toBe(0);
  expect(await page.evaluate(() => window.__ouve)).toBe(0);
  await tab(page, 'Ajustes');
  await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
});
test('ligada: a água fica na horizontal de verdade, nas duas gotas, e volta; fora da Hoje o sensor não é lido', async ({ page }) => {
  await start(page, { entries: [[1200, 'water'], [250, 'coffee']] });
  await turnOn(page);
  await expect(page.locator('#toast')).toContainText('a água se inclina');
  expect((await stored(page)).ui.tilt).toBe(1);
  await lean(page, 60, 35);
  await tab(page, 'Hoje');
  expect(await angle(page), 'em Ajustes o sensor não estava sendo lido').toBe(0);
  await lean(page, 60, 35);
  const want = waterAngle(60, 35, 0);
  expect(want).toBeLessThan(-15);
  await expect.poll(() => angle(page), { timeout: 5000 }).toBeCloseTo(want, 0);
  await expect.poll(() => angle(page, '#drop2'), { timeout: 5000 }).toBeCloseTo(want, 0);
  const axis = await page.evaluate(() => { const d = document.querySelector('#drop'), m = / 100 ([-\d.]+)\) rotate/.exec(d.querySelector('.wv').getAttribute('transform')); return +m[1] + d._st.y; });
  expect(axis, 'a água gira em volta do centro da parte redonda da gota: não parece aumentar nem diminuir').toBeCloseTo(150, 0);
  await expect(num(page)).toHaveText('1.200');
  await lean(page, 60, -35);
  await expect.poll(() => angle(page), { timeout: 5000 }).toBeCloseTo(-want, 0);
  await lean(page, 60, 0.5); // quase em pé: a água para a três décimos de grau
  await lean(page, 60, 0); // e em pé ela fica reta de verdade, mesmo com o passo menor que o tremor que o app ignora
  await expect(page.locator('#drop .wv').first()).toHaveAttribute('transform', 'scale(1 1)', { timeout: 6000 });
  await lean(page, 60, 35);
  await tab(page, 'Histórico');
  await tab(page, 'Hoje');
  await page.waitForTimeout(300);
  expect(await angle(page), 'ao voltar, começa de novo pela leitura nova').toBe(0);
  await tab(page, 'Ajustes');
  await sw(page).click();
  await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
  await tab(page, 'Hoje');
  await lean(page, 60, 35);
  await page.waitForTimeout(300);
  expect(await angle(page)).toBe(0);
});
test('com a água inclinada, um gole e um toque na gota continuam balançando a superfície, e ela volta à inclinação do celular', async ({ page }) => {
  await start(page, { todayMl: 1200, ui: { tilt: 1 } });
  await lean(page, 60, 30);
  const want = waterAngle(60, 30, 0);
  await expect.poll(() => angle(page), { timeout: 5000 }).toBeCloseTo(want, 0);
  await page.locator('#tQuick .cup').nth(1).click();
  await expect(num(page)).toHaveText('1.450', { timeout: 5000 });
  await page.waitForTimeout(2300);
  expect(await angle(page)).toBeCloseTo(want, 0);
  expect(await page.locator('#drop .wv').first().getAttribute('transform')).toMatch(/rotate\(-?0\.00 100 0\) scale\(1 1\.0/);
});
test('aparelho sem sensor: a chave não liga, e o app diz por quê', async ({ page }) => {
  await start(page, { todayMl: 500 });
  await tab(page, 'Ajustes');
  await sw(page).click();
  await page.evaluate(() => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', {})); }); // é o que o Chrome manda sem sensor: uma leitura vazia
  await expect(page.locator('#toast')).toContainText('não mostrou o sensor', { timeout: 4000 });
  await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
  expect((await stored(page)).ui.tilt || 0).toBe(0);
});
// O iPhone de mentira, fiel ao de verdade: a permissão só é pedida dentro de um toque, vale enquanto a tela está aberta (fechou o app, ela some) e, sem ela, o sensor não manda nada
const IPHONE = (answer) => {
  let state = '';
  window.__perguntas = 0; // quantas vezes a pergunta do sistema apareceu na tela
  window.__resposta = answer || 'granted';
  window.__leitura = (b, g) => { if (state === 'granted') window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g })); };
  DeviceOrientationEvent.requestPermission = () => {
    if (state) return Promise.resolve(state);
    if (!navigator.userActivation.isActive) return Promise.reject(new DOMException('só dentro de um toque', 'NotAllowedError'));
    window.__perguntas++; state = window.__resposta;
    return Promise.resolve(state);
  };
};
const asked = (page) => page.evaluate(() => window.__perguntas), say = (page, v) => page.evaluate((x) => { window.__resposta = x; }, v);
const ilean = (page, b, g) => page.evaluate(([x, y]) => window.__leitura(x, y), [b, g]);
const follows = async (page, g) => { await ilean(page, 60, g); await expect.poll(() => angle(page), { timeout: 5000 }).toBeCloseTo(waterAngle(60, g, 0), 0); };
const paused = (page) => page.locator('#tMeta .paused', { hasText: 'Movimento da água pausado' }); // a linha embaixo da gota, no lugar da do lembrete
// Fechar o app e abrir de novo: outra janela, com o que ficou guardado no aparelho e mais nada
async function reopen(page, browser, info, answer) {
  const c = await browser.newContext(Object.assign({}, info.project.use, { storageState: await page.context().storageState() })), p = await c.newPage();
  p.on('pageerror', (e) => { errors.push(e.message); });
  await p.addInitScript(IPHONE, answer);
  await p.goto('/');
  await expect(p.locator('#drop')).toBeVisible();
  return p;
}
const tapDrop = async (page) => { const r = await page.locator('#drop').boundingBox(); await page.mouse.click(r.x + r.width / 2, r.y + r.height * 0.6); };

test('no iPhone, a permissão é pedida no toque; negada, a chave não liga', async ({ page }) => {
  await page.addInitScript(IPHONE, 'denied');
  await start(page, { todayMl: 1200 });
  expect(await asked(page), 'com a opção desligada, nada é pedido').toBe(0);
  await tab(page, 'Ajustes');
  await sw(page).click();
  await expect(page.locator('#toast')).toContainText('não liberou o sensor');
  await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
  expect(await asked(page)).toBe(1);
});
test('fechar e abrir o app no iPhone: a opção continua ligada, a Hoje avisa que o movimento foi pausado, e um toque em "Ativar" o traz de volta', async ({ page, browser }, info) => {
  await page.addInitScript(IPHONE);
  await start(page, { todayMl: 1200 });
  await tab(page, 'Ajustes');
  await sw(page).click();
  await expect(async () => { await ilean(page, 60, 0); expect(await sw(page).getAttribute('aria-checked')).toBe('true'); }).toPass({ timeout: 4000, intervals: [60] });
  await tab(page, 'Hoje');
  await follows(page, 30);
  const p = await reopen(page, browser, info);
  await expect(paused(p)).toBeVisible();
  expect(await asked(p), 'abrir não mostra a pergunta do iPhone sozinho').toBe(0);
  await ilean(p, 60, 30);
  await p.waitForTimeout(200);
  expect(await angle(p), 'sem a permissão, a água está parada').toBe(0);
  await paused(p).getByRole('button', { name: 'Ativar' }).click();
  expect(await asked(p)).toBe(1);
  await follows(p, 30);
  await expect(paused(p)).toHaveCount(0);
  await expect(p.locator('#tMeta')).toContainText('Lembretes desligados'); // a linha do lembrete volta para o lugar dela
  await tapDrop(p);
  expect(await asked(p), 'liberado, tocar na gota não pergunta de novo').toBe(1);
  await tab(p, 'Ajustes');
  await expect(sw(p)).toHaveAttribute('aria-checked', 'true');
  await expect(p.getByText('Movimento pausado')).toHaveCount(0);
  await p.context().close();
});
test('também volta tocando na gota, ou em Ajustes, que diz que o movimento está pausado; e desligar a chave tira o aviso', async ({ page, browser }, info) => {
  await start(page, { todayMl: 1200, ui: { tilt: 1 } });
  let p = await reopen(page, browser, info);
  await expect(paused(p)).toBeVisible();
  await tapDrop(p);
  expect(await asked(p)).toBe(1);
  await follows(p, 30);
  await expect(paused(p), 'já voltou: não há o que avisar').toHaveCount(0);
  const q = await reopen(p, browser, info);
  await tab(q, 'Ajustes');
  await expect(sw(q)).toHaveAttribute('aria-checked', 'true');
  const line = q.locator('.row', { hasText: 'Movimento pausado' });
  await expect(line).toHaveCount(1);
  await line.getByRole('button', { name: 'Ativar' }).click();
  expect(await asked(q)).toBe(1);
  await expect(line).toHaveCount(0);
  await tab(q, 'Hoje');
  await follows(q, 30);
  await expect(paused(q)).toHaveCount(0);
  const r = await reopen(q, browser, info);
  await expect(paused(r)).toBeVisible();
  await tab(r, 'Ajustes');
  await sw(r).click();
  await expect(sw(r)).toHaveAttribute('aria-checked', 'false');
  await expect(r.getByText('Movimento pausado')).toHaveCount(0);
  await tab(r, 'Hoje');
  await expect(paused(r)).toHaveCount(0);
  await p.context().close(); await q.context().close(); await r.context().close();
});
test('o aviso de pausado não cobre nem empurra os copos, fica até o fim daquela abertura e, sem uso em três aberturas seguidas, não volta', async ({ page, browser }, info) => {
  await start(page, { todayMl: 1200 });
  const at = (x) => x.locator('#tQuick .cup').first().evaluate((e) => Math.round(e.getBoundingClientRect().top + window.pageYOffset)), y = await at(page);
  await page.evaluate(() => { const st = JSON.parse(localStorage.getItem('mare:v1')); st.ui.tilt = 1; localStorage.setItem('mare:v1', JSON.stringify(st)); });
  let p = page;
  for (const n of [1, 2, 3]) {
    const q = await reopen(p, browser, info);
    await expect(paused(q), 'abertura ' + n).toBeVisible();
    await q.waitForTimeout(700);
    expect(await at(q), 'os copos ficam no lugar').toBe(y);
    const hit = await paused(q).evaluate((e) => { const b = e.querySelector('button').getBoundingClientRect(), on = (dx, dy) => { const t = document.elementFromPoint(b.left + b.width / 2 + dx, b.top + b.height / 2 + dy); return !!t && t.dataset.action === 'tilt-on'; }; return [on(0, 0), on(0, -20), on(0, 20), on(28, 0), e.getBoundingClientRect().height < 34]; });
    expect(hit, 'uma linha só, e o alvo do dedo tem 44 px de altura').toEqual([true, true, true, true, true]);
    await tab(q, 'Histórico'); await tab(q, 'Hoje');
    await expect(paused(q), 'trocar de aba não o apaga nem conta de novo').toBeVisible();
    expect((await stored(q)).ui.tiltNo).toBe(n);
    if (p !== page) await p.context().close();
    p = q;
  }
  const q = await reopen(p, browser, info);
  await q.waitForTimeout(900);
  expect(await paused(q).count(), 'três vezes sem uso: chega').toBe(0);
  await tapDrop(q); // quem usa a opção de novo volta a ser avisado
  await follows(q, 30);
  const r = await reopen(q, browser, info);
  await expect(paused(r)).toBeVisible();
  await p.context().close(); await q.context().close(); await r.context().close();
});
test('recusar no aviso explica o que fazer, e a gota não insiste até o app ser aberto de novo', async ({ page, browser }, info) => {
  await start(page, { todayMl: 1200, ui: { tilt: 1 } });
  const p = await reopen(page, browser, info, 'denied');
  await paused(p).getByRole('button', { name: 'Ativar' }).click();
  await expect(p.locator('#toast')).toContainText('não liberou o sensor');
  await expect(paused(p)).toHaveCount(0);
  await expect(p.locator('#toast.show')).toHaveCount(0, { timeout: 8000 });
  await tapDrop(p); await tapDrop(p);
  await p.waitForTimeout(400);
  await expect(p.locator('#toast.show')).toHaveCount(0);
  expect((await stored(p)).ui.tilt, 'a escolha da pessoa continua guardada').toBe(1);
  await p.context().close();
});
test('no Android, nada se perde ao fechar o app: a água volta a acompanhar sozinha, sem aviso nenhum (com e sem o pedido de permissão do Chrome novo)', async ({ page, browser }, info) => {
  await start(page, { todayMl: 1200, ui: { tilt: 1 } });
  for (const novo of [false, true]) {
    const c = await browser.newContext(Object.assign({}, info.project.use, { storageState: await page.context().storageState() })), p = await c.newPage();
    await p.addInitScript((n) => { if (n) DeviceOrientationEvent.requestPermission = () => Promise.resolve('granted'); }, novo);
    await p.goto('/');
    await expect(p.locator('#drop')).toBeVisible();
    await lean(p, 60, 30);
    await expect.poll(() => angle(p), { timeout: 5000 }).toBeCloseTo(waterAngle(60, 30, 0), 0);
    await p.waitForTimeout(500);
    expect(await paused(p).count()).toBe(0);
    await c.close();
  }
});
test('no computador, sem tela de toque, a opção nem aparece', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: 'http://localhost:5173', viewport: { width: 1200, height: 800 }, hasTouch: false, isMobile: false, locale: 'pt-BR', serviceWorkers: 'block' }), page = await ctx.newPage();
  await seed(page, Object.assign({}, QUIET, { todayMl: 500 }));
  await page.goto('/');
  await tab(page, 'Ajustes');
  await expect(page.getByText('Unidade', { exact: true })).toBeVisible();
  await expect(sw(page)).toHaveCount(0);
  await ctx.close();
});

/* ---------- segurar a gota para encher ---------- */
// Um dedo de verdade (toque pelo navegador, com o gesto longo e a rolagem que ele traz), e não um evento de mentira
async function finger(page) {
  const c = await page.context().newCDPSession(page), send = (type, p) => c.send('Input.dispatchTouchEvent', { type: type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  return { down: (x, y) => send('touchStart', [x, y]), move: (x, y) => send('touchMove', [x, y]), up: () => send('touchEnd'), cancel: () => send('touchCancel') };
}
const middle = async (page) => { const r = await page.locator('#drop').boundingBox(); return [r.x + r.width / 2, r.y + r.height * 0.62, r]; };
const tag = (page) => page.locator('#holdTag');
const numbers = (page) => page.evaluate(() => new Promise((ok) => { const seen = new Set(); let n = 0; (function t() { seen.add(document.querySelector('#drop .t-num').textContent); if (++n < 45) requestAnimationFrame(t); else ok([...seen]); })(); })); // tudo o que o número mostrou nos próximos 45 quadros

test('segurar a gota enche: a etiqueta mostra quanto caiu, soltar registra exatamente isso, e "Desfazer" devolve', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  const f = await finger(page), [x, y] = await middle(page);
  await f.down(x, y);
  await expect(tag(page)).toHaveClass(/\bon\b/, { timeout: 3000 });
  await expect(page.locator('.hero')).toHaveClass(/\bjet-on\b/);
  await expect.poll(async () => +(await tag(page).textContent()).replace(/\D/g, ''), { timeout: 5000 }).toBeGreaterThanOrEqual(250);
  await f.up();
  const drops = await page.locator('.fx-drop').count(), ml = +(await tag(page).textContent()).replace(/\D/g, ''), es = await entries(page);
  expect(drops, 'a água já subiu: nenhuma gota cai depois').toBe(0);
  expect(ml % 50).toBe(0);
  expect(es).toEqual([1200, ml]);
  expect(await numbers(page), 'solto o dedo, o número já é o final: só a água termina de assentar').toEqual([(1200 + ml).toLocaleString('pt-BR')]);
  await expect(page.locator('#toast')).toContainText('+' + ml.toLocaleString('pt-BR') + ' ml de água');
  await expect(tag(page)).not.toHaveClass(/\bon\b/);
  await page.waitForTimeout(700);
  await expect(page.locator('.hero')).not.toHaveClass(/\bjet-/);
  expect(await entries(page), 'o toque que solta não vira outro registro').toEqual([1200, ml]);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(num(page)).toHaveText('1.200', { timeout: 4000 });
  expect(await entries(page)).toEqual([1200]);
});
test('toque curto só balança; dedo que anda é rolagem; sair da gota cancela, e a água volta para onde estava', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  const f = await finger(page), [x, y, r] = await middle(page);
  await f.down(x, y); await page.waitForTimeout(120); await f.up();
  await page.waitForTimeout(500);
  await expect(tag(page)).not.toHaveClass(/\bon\b/);
  await f.down(x, y); await f.move(x, y - 14); await f.move(x, y - 40); await page.waitForTimeout(600);
  await expect(tag(page)).not.toHaveClass(/\bon\b/);
  await f.move(x, y - 90); await f.up();
  expect(await entries(page)).toEqual([1200]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await f.down(x, y);
  await expect.poll(async () => +(await tag(page).textContent()).replace(/\D/g, ''), { timeout: 5000 }).toBeGreaterThanOrEqual(150);
  await f.move(x + 6, y + 4); // tremer o dedo não cancela
  await expect(tag(page)).toHaveClass(/\bon\b/);
  await f.move(Math.max(2, r.x - 40), y);
  await expect(tag(page)).not.toHaveClass(/\bon\b/);
  await f.up();
  await expect(num(page)).toHaveText('1.200');
  await page.waitForTimeout(1300);
  expect(await page.evaluate(() => document.querySelector('#drop')._st.n)).toBe(1200);
  expect(await entries(page)).toEqual([1200]);
});
test('um litro é o máximo de uma vez; bater a meta segurando também faz a maré subir', async ({ page }) => {
  await start(page, { todayMl: 2100 });
  const f = await finger(page), [x, y] = await middle(page);
  await f.down(x, y);
  await expect.poll(() => tag(page).textContent(), { timeout: 9000 }).toBe('+1.000 ml');
  await page.waitForTimeout(500);
  await expect(tag(page)).toHaveText('+1.000 ml');
  await f.up();
  expect(await entries(page)).toEqual([2100, 1000]);
  await expect(page.locator('.medal-pop')).toContainText('Você bateu a meta!');
  await expect(page.locator('.tu')).toHaveCount(1);
});
test('com o mouse, no computador, também enche; e o celular que apaga a tela no meio cancela', async ({ page }) => {
  await start(page, { todayMl: 1200 });
  const [x, y] = await middle(page);
  await page.mouse.move(x, y); await page.mouse.down();
  await expect.poll(async () => +(await tag(page).textContent()).replace(/\D/g, ''), { timeout: 5000 }).toBeGreaterThanOrEqual(100);
  await page.mouse.up();
  expect(await page.evaluate(() => document.querySelector('#drop')._sf.hits.some((h) => Math.abs(h.k) === 13)), 'o clique que encerra o gesto não é um toque na gota').toBe(false);
  const es = await entries(page);
  expect(es.length).toBe(2);
  await page.waitForTimeout(1500);
  await page.mouse.down();
  await expect(tag(page)).toHaveClass(/\bon\b/, { timeout: 3000 });
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(tag(page)).not.toHaveClass(/\bon\b/);
  await page.mouse.up();
  expect(await entries(page)).toEqual(es);
});
test('em onças, enche de 2 em 2', async ({ page }) => {
  await start(page, { todayMl: 1200, profile: { unit: 'oz' } });
  const f = await finger(page), [x, y] = await middle(page);
  await f.down(x, y);
  await expect.poll(async () => parseInt((await tag(page).textContent()).replace(/\D/g, '') || '0', 10), { timeout: 5000 }).toBeGreaterThanOrEqual(8);
  await f.up();
  const oz = parseInt((await tag(page).textContent()).replace(/\D/g, ''), 10), es = await entries(page);
  expect(oz % 2).toBe(0);
  expect(es[1]).toBe(Math.round(oz * 29.5735));
});
test('a dica ensina o gesto uma vez: some na primeira vez em que a pessoa usa', async ({ page }) => {
  await start(page, { todayMl: 900, history: [3, 1500], ui: { tip_hold: 0 } });
  await expect(page.locator('#tTips')).toContainText('Segure a gota para encher');
  const f = await finger(page), [x, y] = await middle(page);
  await f.down(x, y);
  await expect.poll(async () => +(await tag(page).textContent()).replace(/\D/g, ''), { timeout: 5000 }).toBeGreaterThanOrEqual(50);
  await f.up();
  await expect(page.locator('#tTips')).toBeEmpty();
  expect((await stored(page)).ui.tip_hold).toBe(1);
});

/* ---------- o mascote ---------- */
async function poke(page, sel) { const b = await page.locator(sel).boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); } // ele flutua o tempo todo: o click() do Playwright esperaria ele parar
test('o mascote grande dá um pulinho quando é tocado, na Jornada e no painel da insígnia, e nada mais muda', async ({ page }) => {
  await start(page, { todayMl: 900, history: [20, 1500] });
  await tab(page, 'Jornada');
  const before = JSON.stringify(await stored(page)), big = page.locator('.level .bdg.float');
  await poke(page, '.level .bdg.float');
  await expect(big).toHaveClass(/\bhop\b/);
  await expect(page.locator('.fx-bub')).toHaveCount(1);
  await expect(page.locator('.fx-bub')).toHaveCount(0, { timeout: 4000 });
  expect(JSON.stringify(await stored(page))).toBe(before);
  await page.locator('.reef .rf').first().click();
  await page.waitForTimeout(500);
  await poke(page, '#sheet .bdg.float');
  await expect(page.locator('#sheet .bdg.float')).toHaveClass(/\bhop\b/);
  await page.getByRole('button', { name: 'Fechar' }).first().click();
  await page.locator('.reef .rf.off').first().click(); // a bloqueada é uma silhueta: não pula
  await expect(page.locator('#sheet .bdg.lock')).toBeVisible();
  await expect(page.locator('#sheet [data-action="poke"]')).toHaveCount(0);
});

/* ---------- reduzir movimento ---------- */
test.describe('com "reduzir movimento" ligado no aparelho', () => {
  test.use({ reducedMotion: 'reduce' });
  test('segurar a gota continua registrando, sem o fio de água; a água não se inclina, e Ajustes explica; o mascote fica quieto', async ({ page }) => {
    await page.addInitScript(() => { window.__ouve = 0; const a = window.addEventListener.bind(window); window.addEventListener = (t, f, o) => { if (t === 'deviceorientation') window.__ouve++; return a(t, f, o); }; });
    await start(page, { todayMl: 1200, ui: { tilt: 1 } });
    expect(await page.evaluate(() => window.__ouve), 'o sensor nem é lido').toBe(0);
    await lean(page, 60, 35);
    await page.waitForTimeout(200);
    expect(await angle(page)).toBe(0);
    const f = await finger(page), [x, y] = await middle(page);
    await f.down(x, y);
    await expect.poll(async () => +(await tag(page).textContent()).replace(/\D/g, ''), { timeout: 5000 }).toBeGreaterThanOrEqual(100);
    await expect(page.locator('.hero')).not.toHaveClass(/\bjet-on\b/);
    await f.up();
    expect((await entries(page)).length).toBe(2);
    await tab(page, 'Ajustes');
    await expect(page.getByText('então ela fica parada')).toBeVisible();
    await tab(page, 'Jornada');
    await poke(page, '.level .bdg.float');
    expect(await page.locator('.fx-bub').count(), 'lido na hora: as bolhas somem sozinhas em 1,5 s').toBe(0);
  });
});

/* ---------- em qualquer tela ---------- */
test('layout: a etiqueta de quanto caiu cabe na tela, e a opção nova de Ajustes tem alvo confortável', async ({ page }) => {
  await start(page, { todayMl: 300 });
  await page.locator('#drop').scrollIntoViewIfNeeded();
  const f = await finger(page), [x, y] = await middle(page);
  await f.down(x, Math.min(y, page.viewportSize().height - 90));
  await expect.poll(async () => (await tag(page).textContent()), { timeout: 9000 }).toBe('+1.000 ml');
  await page.waitForTimeout(400);
  const b = await tag(page).boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width);
  expect(await wide(page)).toBeLessThanOrEqual(0);
  await f.up();
  await tab(page, 'Ajustes');
  await sw(page).scrollIntoViewIfNeeded();
  const s = await sw(page).boundingBox();
  expect(Math.min(s.width, s.height)).toBeGreaterThanOrEqual(30);
  expect(await wide(page)).toBeLessThanOrEqual(0);
});
