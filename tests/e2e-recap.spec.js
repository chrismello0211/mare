// Maré — testes de interface da retrospectiva do ano (1.17.0): quando o convite aparece, as paradas (toque, arraste, teclado, "voltar" do Android), os números na tela, o foco, a imagem de compartilhar e o
// leiaute em qualquer aparelho. As contas estão em tests/recap.test.js. Qualquer erro de JavaScript na página reprova.
import { test, expect } from '@playwright/test';
import { seed } from './helpers/seed.js';

let errors = [];
test.beforeEach(async ({ page }) => { errors = []; page.on('pageerror', (e) => { errors.push(e.message); }); });
test.afterEach(() => { expect(errors, 'erros de JavaScript na página').toEqual([]); });

const tab = (page, name) => page.locator('#tabbar').getByRole('button', { name: name }).click();
const NEW = { tip_rc2026: 0, tip_rc2027: 0 }; // o convite ainda não foi visto
const row = (i, ml) => [i, [[8, 10, ml * 0.2], [10, 30, ml * 0.4], [15, 0, ml * 0.4]]];
const rows = (n, ml) => Array.from({ length: n }, (_, i) => row(i + 1, typeof ml === 'function' ? ml(i + 1) : ml || 3000));
const BASE = { rows: rows(40, (i) => (i % 5 === 0 ? 1500 : 3000)), profile: { name: 'Ana Clara' }, insignias: { concha: 40, estrela: 36, baiacu: 30, tartaruga: 20, cavalo: 4 }, missions: [1, 2, 3], extras: [[1, 'e']], challenges: [['w', 1], ['m', 1]], crewWon: [1, 2], crewWonMonths: [1], ui: NEW };
async function start(page, day, o) {
  await page.clock.install({ time: new Date(day + 'T14:00:00-03:00') });
  await seed(page, Object.assign({}, BASE, o));
  await page.goto('/');
  await expect(page.locator('#drop')).toBeVisible();
}
const card = (page) => page.locator('#tTips .rc-card'), rc = (page) => page.locator('.rc');
const stop = (page) => page.evaluate(() => [...document.querySelectorAll('.rc-s')].findIndex((s) => s.classList.contains('on')));
async function open(page, day, o) { await start(page, day || '2026-12-26', o); await card(page).getByRole('button', { name: 'Mergulhar' }).click(); await expect(rc(page)).toHaveClass(/\bopen\b/); }
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mare:v1')));

test('o convite só existe do Natal a 10 de janeiro; na Jornada ela fica até o fim de janeiro; sem uma semana de água, não aparece', async ({ page, browser }, info) => {
  const see = async (day, o) => { const p = await (await browser.newContext(info.project.use)).newPage(); await start(p, day, o); const a = await card(p).count(); await tab(p, 'Jornada'); const b = await p.locator('.rc-row').count(); await p.context().close(); return [a, b]; };
  expect(await see('2026-12-24')).toEqual([0, 0]);
  expect(await see('2026-12-25')).toEqual([1, 1]);
  expect(await see('2027-01-10')).toEqual([1, 1]);
  expect(await see('2027-01-11')).toEqual([0, 1]);
  expect(await see('2027-02-01')).toEqual([0, 0]);
  expect(await see('2026-12-26', { rows: rows(5) })).toEqual([0, 0]);
  await start(page, '2026-12-26', { ui: Object.assign({}, NEW, { tip_news20: 0, tip_account: 0 }) });
  await expect(card(page), 'na época, o convite vem antes das outras dicas').toHaveCount(1);
  await expect(card(page)).toContainText('Seu 2026 em água');
});

test('o mergulho inteiro: seis paradas, com os números certos, por toque, teclado e arraste; fechar dispensa o convite, e a Jornada continua com ela', async ({ page }) => {
  await open(page);
  const dlg = page.getByRole('dialog', { name: 'Retrospectiva de 2026' }), say = page.locator('.rc-s.on');
  await expect(dlg).toBeVisible();
  await expect(page.locator('.rc-s')).toHaveCount(6);
  await expect(say).toContainText('Um mergulho no que você bebeu, Ana.');
  await expect(say.getByRole('button', { name: 'Mergulhar' })).toBeFocused();
  await say.getByRole('button', { name: 'Mergulhar' }).click();
  await expect.poll(() => stop(page)).toBe(1);
  await expect(say.locator('.rc-n')).toHaveText('108 L', { timeout: 6000 }); // 32 dias de 3 L e 8 de 1,5 L
  await expect(say).toContainText('em 40 dias');
  await expect(say).toContainText('Dá para encher 5 galões de 20 litros.');
  await expect(say.locator('.rc-j svg')).toHaveCount(6); // cinco cheios e um pela metade
  await page.keyboard.press('ArrowDown');
  await expect(say.locator('.rc-n')).toHaveText('32', { timeout: 6000 });
  await expect(say).toContainText('dias, de 40 com água registrada.');
  await expect(say).toContainText('A maior sequência foi de 4 dias');
  await expect(say.locator('.rc-g .l3')).toHaveCount(32);
  await expect(say.locator('.rc-g .l2')).toHaveCount(8);
  const c = await page.context().newCDPSession(page), v = page.viewportSize(), swipe = async (dy) => { const y = v.height / 2; for (const [t, p] of [['touchStart', y], ['touchMove', y + dy / 2], ['touchMove', y + dy], ['touchEnd', 0]]) await c.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x: v.width / 2, y: p }] }); };
  await swipe(-120);
  await expect.poll(() => stop(page)).toBe(3);
  await expect(say).toContainText('Seu dia mais cheio');
  await expect(say).toContainText('3.000 ml');
  await expect(say).toContainText('Dezembro');
  await swipe(120);
  await expect.poll(() => stop(page), 'arrastar para baixo volta, e o arraste não conta como toque').toBe(2);
  await page.getByRole('button', { name: 'Próxima parada' }).click();
  await page.getByRole('button', { name: 'Próxima parada' }).click();
  await expect.poll(() => stop(page)).toBe(4);
  await expect(say).toContainText('missões cumpridas');
  await expect(say).toContainText('Junto com a turma, você venceu 2 semanas e 1 mês de desafio.');
  await page.keyboard.press('ArrowRight');
  await expect(say).toContainText('Seu recife tem 5 bichinhos');
  await expect(say).toContainText('Boa maré em 2027, Ana!');
  await expect(say.locator('.bdg')).toHaveCount(5);
  await page.keyboard.press('ArrowDown');
  expect(await stop(page), 'a última parada é a última').toBe(5);
  await say.getByRole('button', { name: 'Voltar à tona' }).click();
  await expect(rc(page)).toHaveCount(0);
  await expect(card(page)).toHaveCount(0);
  expect((await stored(page)).ui.tip_rc2026).toBe(1);
  expect(await page.evaluate(() => document.body.classList.contains('lock'))).toBe(false);
  await tab(page, 'Jornada');
  await page.getByRole('button', { name: /Retrospectiva de 2026/ }).click();
  await expect(rc(page)).toHaveClass(/\bopen\b/);
});

test('só a parada da vez é lida; o foco fica dentro; Esc e o "voltar" do Android fecham e devolvem o foco e a rolagem', async ({ page }) => {
  await start(page, '2026-12-26');
  await tab(page, 'Jornada');
  const bar = () => page.evaluate(() => document.querySelector('meta[name=theme-color]').getAttribute('content')), link = page.getByRole('button', { name: /Retrospectiva de 2026/ });
  await page.evaluate(() => window.scrollTo(0, 90));
  await link.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => Math.round(window.pageYOffset));
  expect(y).toBeGreaterThan(60);
  await link.focus();
  await page.keyboard.press('Enter');
  await expect(rc(page)).toHaveClass(/\bopen\b/);
  expect(await bar(), 'a barra de status do Android pega a cor do alto da parada').toBe('#CBE9FF');
  await page.keyboard.press('ArrowDown');
  expect(await bar()).toBe('#186CCE');
  await page.clock.fastForward(61000); // o relógio do céu passa por aqui a cada minuto e não troca a cor
  expect(await bar()).toBe('#186CCE');
  expect(await page.evaluate(() => [...document.querySelectorAll('.rc-s')].map((s) => s.getAttribute('aria-hidden')))).toEqual(['true', null, 'true', 'true', 'true', 'true']);
  for (let i = 0; i < 7; i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => { const a = document.activeElement; return !!a.closest('.rc') && !a.closest('[aria-hidden="true"]'); }), 'Tab ' + i).toBe(true); }
  await page.keyboard.press('Escape');
  await expect(rc(page)).toHaveCount(0);
  await expect(link).toBeFocused();
  expect(await bar(), 'e devolve a do céu (clara, de dia)').toMatch(/^#[D-F]/);
  expect(Math.abs((await page.evaluate(() => Math.round(window.pageYOffset))) - y)).toBeLessThanOrEqual(1);
  await link.click();
  await expect(rc(page)).toHaveClass(/\bopen\b/);
  await page.goBack();
  await expect(rc(page)).toHaveCount(0);
  await expect(page.locator('#tabbar [aria-current="page"]')).toContainText('Jornada'); // o "voltar" fechou a tela, e não a aba
});

test('dispensar o convite sem abrir o apaga; quem não tem turma nem desafio não lê sobre eles; e quem ainda não bateu a meta é acolhido', async ({ page, browser }, info) => {
  await start(page, '2027-01-03');
  await expect(card(page)).toContainText('Seu 2026 em água');
  await page.getByRole('button', { name: 'Dispensar a retrospectiva' }).click();
  await expect(card(page)).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#drop')).toBeVisible();
  await expect(card(page)).toHaveCount(0);
  const p = await (await browser.newContext(info.project.use)).newPage();
  await open(p, '2026-12-28', { rows: rows(9, 900), insignias: { concha: 9 }, missions: [], extras: [], challenges: [], crewWon: [], crewWonMonths: [], medals: [], profile: { name: '' } });
  const all = await p.locator('.rc-strip').innerText();
  expect(all).toContain('Você registrou água em');
  expect(all).toContain('O começo é a parte mais difícil, e ela já passou.');
  expect(all).toContain('Seu recife já começou');
  expect(all).toContain('Boa maré em 2027!');
  expect(all).toContain('41% de um galão'); // 8,1 L
  expect(all).not.toMatch(/turma|desafio|mês mais firme|undefined|null|NaN/);
  await p.context().close();
});

test('compartilhar: no celular vai uma imagem pronta; sem o "compartilhar" do aparelho, ela é salva', async ({ page }) => {
  await page.addInitScript(() => {
    window.__foi = [];
    navigator.canShare = (d) => !!(d && d.files);
    navigator.share = (d) => { window.__foi.push({ n: d.files[0].name, t: d.files[0].type, s: d.files[0].size, a: navigator.userActivation.isActive }); return Promise.resolve(); };
  });
  await open(page);
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await page.clock.runFor(1500);
  await page.getByRole('button', { name: 'Compartilhar', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__foi.length)).toBe(1);
  const f = await page.evaluate(() => window.__foi[0]);
  expect(f).toMatchObject({ n: 'mare-2026.png', t: 'image/png', a: true });
  expect(f.s).toBeGreaterThan(30000);
  const size = await page.evaluate(async () => { // a imagem é um PNG de verdade, do tamanho certo, e não saiu em branco
    const m = await import('/js/recap-view.js'), r = await import('/js/recap.js'), b = await m.recapImage(r.recap(JSON.parse(localStorage.getItem('mare:v1')), 2026, '2026-12-26'), {}), i = new Image();
    await new Promise((ok) => { i.onload = ok; i.src = URL.createObjectURL(b); });
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const px = (x, y) => [...g.getImageData(x, y, 1, 1).data].slice(0, 3); return [i.width, i.height, px(20, 20), px(20, 1300)];
  });
  expect(size.slice(0, 2)).toEqual([1080, 1350]);
  expect(size[2][0]).toBeGreaterThan(180); // céu claro em cima
  expect(size[3][0]).toBeLessThan(40); // mar fundo embaixo
  await page.evaluate(() => { navigator.canShare = () => false; });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Compartilhar', exact: true }).click()]);
  expect(dl.suggestedFilename()).toBe('mare-2026.png');
  await expect(page.locator('#toast')).toContainText('Imagem salva');
});

test('uma insígnia nova espera a retrospectiva fechar (a atualização automática também: tests/e2e-update.spec.js)', async ({ page }) => {
  // com a tela escondida o painel da insígnia fica esperando: dá tempo de abrir a retrospectiva antes dele
  await page.addInitScript(() => { window.__vis = 'hidden'; Object.defineProperty(document, 'visibilityState', { get: () => window.__vis, configurable: true }); });
  await open(page, '2026-12-26', { ui: Object.assign({}, NEW, { unseenIns: ['cavalo'] }) });
  await page.evaluate(() => { window.__vis = 'visible'; });
  await page.clock.runFor(8000);
  await expect(rc(page)).toHaveClass(/\bopen\b/);
  await expect(page.locator('#sheet')).not.toHaveClass(/\bopen\b/);
  await page.keyboard.press('Escape');
  await page.clock.runFor(3000);
  await expect(page.getByRole('dialog')).toContainText('Nova insígnia!');
});

test.describe('com "reduzir movimento" ligado no aparelho', () => {
  test.use({ reducedMotion: 'reduce' });
  test('os números já nascem prontos e a troca de parada é imediata', async ({ page }) => {
    await open(page);
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.rc-s.on .rc-n')).toHaveText('108 L', { timeout: 300 });
    await expect.poll(() => page.evaluate(() => { const s = document.querySelector('.rc-s.on'); return [Math.abs(Math.round(s.getBoundingClientRect().top)), getComputedStyle(s.querySelector('.rc-in')).opacity]; }), { timeout: 250, intervals: [20] }).toEqual([0, '1']); // sem a descida de 1 s nem a chegada em fila
    await page.keyboard.press('ArrowDown');
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.rc-s.on .rc-g > div')].every((c) => getComputedStyle(c).opacity === '1')), { timeout: 250, intervals: [20] }).toBe(true);
  });
});

test('layout: cada parada cabe na tela, com pouco e com muito para contar, e os botões têm alvo confortável', async ({ page, browser }, info) => {
  test.setTimeout(90000); // doze paradas, com a descida de cada uma no tempo de verdade
  const all = Object.keys({ concha: 1, estrela: 1, baiacu: 1, tartaruga: 1, cavalo: 1, polvo: 1, 'agua-viva': 1, golfinho: 1, 'arraia-manta': 1, baleia: 1, orca: 1, 'peixe-pescador': 1, 'lula-gigante': 1, perola: 1 }), reef = {};
  all.forEach((id, i) => { reef[id] = 350 - i * 24; });
  const big = { rows: rows(358, (i) => (i % 6 === 0 ? 1500 : 3400)), insignias: reef, medals: true, profile: { name: 'Maximiliano-Bartolomeu' } };
  for (const o of [undefined, big]) {
    const p = o ? await (await browser.newContext(info.project.use)).newPage() : page;
    await start(p, '2026-12-26', o);
    await card(p).scrollIntoViewIfNeeded();
    const cb = await card(p).boundingBox();
    expect(cb.x).toBeGreaterThanOrEqual(0);
    expect(cb.x + cb.width).toBeLessThanOrEqual(p.viewportSize().width);
    await card(p).getByRole('button', { name: 'Mergulhar' }).click();
    for (let i = 0; i < 6; i++) {
      if (i) await p.keyboard.press('ArrowDown');
      await p.clock.runFor(2600);
      await p.waitForTimeout(1500); // a descida é do CSS, no tempo de verdade
      const b = await p.evaluate((j) => {
        const s = document.querySelectorAll('.rc-s')[j], line = document.querySelector('.rc-p i').getBoundingClientRect(), x = document.querySelector('.rc-x').getBoundingClientRect();
        const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }; // o texto de verdade, e não a caixa dele, que ocupa a largura toda
        const all = [...s.querySelectorAll('.rc-in *')].filter((e) => !e.closest('svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map(box).concat([...s.querySelectorAll('.rc-in .bdg, .rc-in .rc-g, .rc-in button')].map((e) => e.getBoundingClientRect()));
        const hit = all.filter((r) => r.left < x.right - 14 && r.right > x.left + 14 && r.top < x.bottom - 14 && r.bottom > x.top + 14).length, out = all.filter((r) => r.left < -0.5 || r.right > innerWidth + 0.5).length;
        return { top: Math.min(...all.map((r) => r.top)) - line.bottom, bottom: innerHeight - Math.max(...all.map((r) => r.bottom)), hit: hit, out: out, btn: [...s.querySelectorAll('button')].map((e) => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height); }), wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, sq: Math.min(...[...s.querySelectorAll('.rc-g i')].map((e) => e.getBoundingClientRect().width)) };
      }, i);
      expect(b.top, 'parada ' + i + ': embaixo dos tracinhos do alto').toBeGreaterThanOrEqual(4);
      expect(b.hit, 'parada ' + i + ': nada embaixo do ×').toBe(0);
      expect(b.bottom, 'parada ' + i + ': acima do fim da tela').toBeGreaterThanOrEqual(0);
      expect(b.out, 'parada ' + i + ': nada sai pelos lados').toBe(0);
      b.btn.forEach((x) => expect(x).toBeGreaterThanOrEqual(44));
      if (i === 2) expect(b.sq, 'os quadradinhos do ano se enxergam (deitado, a faixa é baixa)').toBeGreaterThanOrEqual(p.viewportSize().height <= 460 ? 3 : 6);
      expect(b.wide).toBeLessThanOrEqual(0);
    }
    const x = await p.getByRole('button', { name: 'Fechar a retrospectiva' }).boundingBox();
    expect(Math.min(x.width, x.height)).toBeGreaterThanOrEqual(44);
    if (o) await p.context().close();
  }
});
