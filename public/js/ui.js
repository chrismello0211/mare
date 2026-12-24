// Maré — base da interface (Parte 3A): ícones, avisos, painel inferior, botão voltar,
// animações, efeitos e a gota líquida. Não conhece as telas: só oferece peças.
import { reducedMotion, haptic } from './platform.js';
import { esc, clamp } from './store.js';
import { flight, ripple, RIPPLE_MS, powerOf, sizeOf, spring, resting } from './motion.js';

export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));

/* ---------- ícones (traço, 24×24) ---------- */
const ICON = {
  today: '<path d="M12 3.5C8.8 7.6 6 11 6 14.2a6 6 0 0 0 12 0C18 11 15.2 7.6 12 3.5z"/>',
  history: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
  journey: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6l-1-3h-4z"/>',
  friends: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.4 19.5a5.6 5.6 0 0 1 11.2 0"/><path d="M15.4 5.7a3 3 0 0 1 0 5.7M17.6 14.3a5.2 5.2 0 0 1 3.1 5.2"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
};
export const svgI = (n, cls) => '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>';

/* ---------- animação ---------- */
const clock = () => performance.now(); // nunca volta: acertar a hora do celular no meio de uma animação não a deixa presa na tela
// step(k) recebe 0→1 com easing; retornar false cancela.
export function tween(ms, step) {
  const t0 = clock();
  (function frame() {
    const x = Math.min(1, (clock() - t0) / ms);
    if (step(1 - Math.pow(1 - x, 3)) === false || x >= 1) return;
    requestAnimationFrame(frame);
  })();
}
// Elementos com data-w="60" (e data-p="height" opcional) crescem até o valor via transição do CSS, e os que têm data-in trocam a classe "to-see" por "seen" (a entrada deles é CSS).
// Desde a 1.16.0 isso acontece quando eles aparecem na tela: os gráficos da Jornada e as missões ficam abaixo da dobra e terminavam de crescer antes de alguém chegar neles.
export const fillBar = (el) => { el.style[el.getAttribute('data-p') || 'width'] = el.getAttribute('data-w') + '%'; };
let eye = null, watched = [];
function seen(box) {
  $$('[data-w]', box).forEach(fillBar);
  if (box.classList.contains('to-see')) { box.classList.remove('to-see'); box.classList.add('seen'); }
}
export function animBars(root) {
  const els = $$('[data-w]', root), ins = $$('[data-in]', root);
  if (!els.length && !ins.length) return;
  if (reducedMotion() || !window.IntersectionObserver) { els.forEach(fillBar); return; }
  void root.offsetWidth; // força o layout para a transição partir do valor inicial
  if (!eye) {
    eye = new IntersectionObserver((list) => {
      list.forEach((x) => { // apareceu de verdade: um terço dele, ou 100 px do que é maior do que a tela (só a pontinha, atrás da barra de abas, ainda não conta)
        if (!x.isIntersecting || (x.intersectionRatio < 0.3 && x.intersectionRect.height < 100)) return;
        eye.unobserve(x.target);
        watched = watched.filter((b) => b !== x.target);
        seen(x.target);
      });
    }, { threshold: [0, 0.1, 0.2, 0.3] });
  }
  watched = watched.filter((b) => { const on = document.body.contains(b); if (!on) eye.unobserve(b); return on; }); // a tela que saiu não fica na espera
  ins.forEach((el) => { el.classList.add('to-see'); });
  els.map((el) => el.parentNode).concat(ins).forEach((b) => { if (watched.indexOf(b) < 0) { watched.push(b); eye.observe(b); } });
}

// Botão de escolha (kit.seg): a marca desliza do lugar antigo para o novo. A tela é redesenhada a cada toque, então o app guarda de onde a marca saiu (segFrom) e, com
// o botão novo na tela, um "fantasma" dela faz o caminho. Parado, o botão é o de sempre: nada muda no leiaute.
export const segFrom = (btn) => { const cur = $('[aria-checked="true"]', btn.parentNode); return cur && cur !== btn ? { l: cur.offsetLeft, w: cur.offsetWidth } : null; };
export function segSlide(btn, from) {
  if (!btn || !from || reducedMotion() || from.l === btn.offsetLeft) return;
  const g = document.createElement('i');
  g.className = 'seg-g';
  g.style.left = btn.offsetLeft + 'px'; g.style.top = btn.offsetTop + 'px';
  g.style.width = btn.offsetWidth + 'px'; g.style.height = btn.offsetHeight + 'px';
  g.style.transform = 'translateX(' + (from.l - btn.offsetLeft) + 'px)';
  btn.parentNode.insertBefore(g, btn.parentNode.firstChild);
  btn.classList.add('sl');
  void g.offsetWidth;
  g.style.transform = 'translateX(0)';
  setTimeout(() => { g.remove(); btn.classList.remove('sl'); }, 330);
}

/* ---------- botão voltar (Android) e histórico ---------- */
// Painéis e abas empilham entradas no histórico; o "voltar" do sistema fecha o painel ou volta para Hoje.
// Voltas programáticas são agrupadas num único history.go(-n), e pushes durante uma volta ficam na fila.
let silent = 0, queued = 0, pending = 0, popFn = null;
// A rolagem é do app (1.17.0): sem isto, a volta que fecha um painel levava a tela para o alto, porque o navegador devolvia a posição de quando o fundo já estava travado
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
export const onBack = (fn) => { popFn = fn; };
export function hPush() {
  if (silent || pending) queued++;
  else history.pushState({ mare: 1 }, '');
}
export function hBack(n) {
  if (!pending) setTimeout(flushBack, 0);
  pending += n || 1;
}
function flushQueued() { while (queued > 0) { queued--; history.pushState({ mare: 1 }, ''); } }
function flushBack() {
  let n = pending;
  pending = 0;
  const c = Math.min(queued, n); // um push e uma volta no mesmo instante se anulam
  queued -= c; n -= c;
  if (n > 0) { silent++; history.go(-n); } else if (!silent) flushQueued();
}
window.addEventListener('popstate', () => {
  if (silent) { silent--; if (!silent) flushQueued(); return; }
  if (full) { closeFull(true); return; }
  if (sheetOpen) { closeSheet(true); return; }
  if (popFn) popFn();
});

/* ---------- avisos ---------- */
const toastEl = $('#toast');
let toastT = 0, toastFn = null;
// html é conteúdo confiável (montado pelo app); textos do usuário devem passar por esc().
export function toast(html, act) {
  clearTimeout(toastT);
  toastFn = act ? act.fn : null;
  const shown = toastEl.classList.contains('show');
  toastEl.innerHTML = '<div class="toast-in' + (act ? ' act' : '') + '"><span>' + html + '</span>' +
    (act ? '<button type="button" data-action="toast-act">' + esc(act.label) + '</button>' : '') + '</div>';
  if (!shown) { void toastEl.offsetWidth; toastEl.classList.add('show'); }
  toastT = setTimeout(hideToast, act ? 5200 : 3400);
}
export function hideToast() { clearTimeout(toastT); toastEl.classList.remove('show'); toastFn = null; }
export function runToastAction() { const f = toastFn; hideToast(); if (f) f(); }

export function showBanner(text, label, action) {
  if ($('.banner')) return;
  const b = document.createElement('div');
  b.className = 'banner';
  b.innerHTML = '<div class="banner-in" role="status">' + esc(text) +
    '<button class="btn sm" type="button" data-action="' + action + '">' + esc(label) + '</button></div>';
  document.body.appendChild(b);
}

// Região invisível para leitores de tela (o #fx é aria-hidden)
const live = document.createElement('div');
live.className = 'sr';
live.setAttribute('aria-live', 'polite');
document.body.appendChild(live);
export function announce(t) { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 60); }

/* ---------- painel inferior ---------- */
const sheet = $('#sheet'), panel = $('.sheet-panel');
export const sheetBody = $('#sheetBody');
let sheetOpen = false, lastFocus = null, lockY = 0, confirmFn = null;
export const sheetIsOpen = () => sheetOpen;
export const sheetHead = (title) => '<div class="sheet-head"><h2 id="sheetTitle" tabindex="-1" style="outline:none">' + title +
  '</h2><button class="btn-x" type="button" data-action="close-sheet" aria-label="Fechar">' + svgI('close') + '</button></div>';

// Se já estiver aberto, só troca o conteúdo (sem nova entrada no histórico).
export function openSheet(html) {
  sheetBody.innerHTML = html;
  panel.scrollTop = 0;
  if (!sheetOpen) {
    sheetOpen = true;
    lastFocus = document.activeElement;
    lockY = window.pageYOffset || 0;
    document.body.style.top = -lockY + 'px'; // trava o fundo sem pular a rolagem (iOS)
    document.body.classList.add('lock');
    sheet.hidden = false;
    void sheet.offsetWidth;
    sheet.classList.add('open');
    const tu = $('.tu');
    if (tu) tu.classList.add('low'); // a maré que ainda está passando vai para trás do painel
    hPush();
  }
  // Foco no título (acessível) e não no campo, para o teclado não cobrir o painel.
  const t = $('#sheetTitle');
  if (t) { try { t.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
}
const closeFns = [];
export const onSheetClose = (fn) => { closeFns.push(fn); }; // avisado sempre que o painel fecha (botão, fundo, Esc, arrastar ou "voltar")
export function closeSheet(fromPop) {
  if (!sheetOpen) return;
  sheetOpen = false;
  confirmFn = null;
  closeFns.forEach((fn) => { try { fn(); } catch (e) { /* um gancho com erro não pode travar o fechamento */ } });
  sheet.classList.remove('open');
  document.body.classList.remove('lock');
  document.body.style.top = '';
  window.scrollTo(0, lockY);
  setTimeout(() => { if (!sheetOpen) { sheet.hidden = true; sheetBody.innerHTML = ''; } }, 340);
  if (lastFocus && lastFocus !== document.body && lastFocus.focus && document.body.contains(lastFocus)) {
    try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignora */ }
  }
  if (!fromPop) hBack();
}
export function confirmSheet(title, text, okLabel, danger, fn) {
  openSheet(sheetHead(title) + '<p class="sheet-text">' + text + '</p><div class="btns">' +
    '<button class="btn ghost" type="button" data-action="close-sheet">Cancelar</button>' +
    '<button class="btn' + (danger ? ' danger' : '') + '" type="button" data-action="confirm-ok">' + okLabel + '</button></div>');
  confirmFn = fn;
}
export function runConfirm() { const f = confirmFn; confirmFn = null; closeSheet(); if (f) f(); }

/* ---------- tela cheia (1.17.0): a retrospectiva ---------- */
// el cobre tudo, trava a rolagem de trás, fecha no "voltar" do Android e no Esc e devolve o foco a quem abriu. o = { label, focus (seletor), keys(e), closed() }
let full = null;
export const fullIsOpen = () => !!full;
export function openFull(el, o) {
  if (full) return;
  full = { el: el, o: o, back: document.activeElement, y: window.pageYOffset || 0 };
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.label);
  document.body.style.top = -full.y + 'px';
  document.body.classList.add('lock');
  document.body.appendChild(el);
  void el.offsetWidth;
  el.classList.add('open');
  const f = $(o.focus, el);
  if (f) { try { f.focus({ preventScroll: true }); } catch (e) { /* navegador antigo */ } }
  hPush();
}
export function closeFull(fromPop) {
  const x = full;
  if (!x) return;
  full = null;
  x.el.classList.remove('open');
  document.body.classList.remove('lock');
  document.body.style.top = '';
  window.scrollTo(0, x.y);
  setTimeout(() => { x.el.remove(); }, 380);
  if (x.back && x.back.focus && document.body.contains(x.back)) { try { x.back.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
  if (!fromPop) hBack();
  if (x.o.closed) x.o.closed();
}

// Esc fecha; Tab fica preso dentro do painel (ou da tela cheia)
document.addEventListener('keydown', (e) => {
  if (!sheetOpen && !full) return;
  if (e.key === 'Escape' || e.key === 'Esc') { e.preventDefault(); if (full) closeFull(); else closeSheet(); return; }
  if (full && full.o.keys) full.o.keys(e);
  if (e.key !== 'Tab') return;
  const f = $$('button:not([disabled]), input:not([type="file"]), select, textarea', full ? full.el : panel).filter((x) => x.offsetParent !== null && x.tabIndex >= 0);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

// Arrastar para baixo fecha (quando o conteúdo está no topo)
let drag = null;
panel.addEventListener('touchstart', (e) => {
  if (e.touches.length !== 1 || panel.scrollTop > 0) { drag = null; return; }
  drag = { x: e.touches[0].clientX, y: e.touches[0].clientY, dy: 0, t0: Date.now(), on: false };
}, { passive: true });
panel.addEventListener('touchmove', (e) => {
  if (!drag) return;
  const dx = e.touches[0].clientX - drag.x, dy = e.touches[0].clientY - drag.y;
  if (!drag.on) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (dy < 0 || Math.abs(dx) > Math.abs(dy) || panel.scrollTop > 0) { drag = null; return; }
    drag.on = true;
    panel.style.transition = 'none';
  }
  drag.dy = Math.max(0, dy);
  panel.style.transform = 'translateY(' + drag.dy + 'px)';
  if (e.cancelable) e.preventDefault();
}, { passive: false });
function dragEnd() {
  const d = drag;
  drag = null;
  if (!d || !d.on) return;
  panel.style.transition = '';
  panel.style.transform = '';
  if (d.dy > 120 || d.dy / Math.max(1, Date.now() - d.t0) > 0.6) closeSheet();
}
panel.addEventListener('touchend', dragEnd);
panel.addEventListener('touchcancel', dragEnd);

/* ---------- efeitos ---------- */
const fx = $('#fx');
// O gole (1.16.0). A gota sai do copo tocado (o.from = { x, y } na tela), sobe, entra pela ponta da gota grande e bate na água, que balança na proporção do volume.
// Sem o copo (registro manual, atalho, segunda gota) ela só cai do alto. Devolve em quantos ms bate, para o app subir a água na hora certa; 0 = sem efeito.
// O arco é feito quadro a quadro porque o offset-path do CSS só existe no Safari 16 em diante.
export function pour(el, o) {
  if (reducedMotion() || !el) return 0;
  const r = el.getBoundingClientRect();
  if (r.bottom < 80 || r.top > window.innerHeight - 80) return 0; // gota fora da tela: sem efeito
  const k = r.height / 240, x = r.left + r.width / 2, y = r.top + clamp(el._st ? el._st.y : 238, 24, 226) * k; // onde a água está agora
  const from = o.from || null, top = from ? Math.max(14, r.top - 26) : r.top - 30, ms = from ? 600 : 420;
  const at = flight(from || { x: x, y: top }, { x: x, y: y - 6 }, top, ms), size = k < 0.6 ? 10 : sizeOf(o.ml);
  // a gota e dois respingos que vêm atrás dela: [atraso em ms, tamanho, opacidade]
  const parts = [[0, 1, 1]].concat(from ? [[46, 0.58, 0.8], [88, 0.36, 0.6]] : []).map((q) => {
    const d = document.createElement('i');
    d.className = 'fx-drop' + (o.alt ? ' alt' : '');
    d.style.width = d.style.height = size * q[1] + 'px';
    d.style.margin = -size * q[1] / 2 + 'px';
    d.style.opacity = 0;
    fx.appendChild(d);
    return { d: d, lag: q[0], op: q[2] };
  });
  const t0 = clock();
  (function frame() {
    const t = clock() - t0;
    if (t >= ms) {
      parts.forEach((q) => { q.d.remove(); });
      ringAt(x, y, size, o.alt);
      slosh(el, powerOf(o.ml), from ? clamp((x - from.x) / 26, -4, 4) : 0);
      return;
    }
    parts.forEach((q) => {
      const u = t - q.lag, c = at(u);
      q.d.style.opacity = u < 0 ? 0 : q.op;
      // parada no alto ela é redonda; correndo, estica e ganha a ponta de gota (o canto que fica para trás)
      q.d.style.borderTopLeftRadius = Math.round(50 * (1 - c.s)) + '%';
      q.d.style.transform = 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px) rotate(' + c.r.toFixed(1) + 'deg) scaleY(' + (1 + 0.28 * c.s).toFixed(2) + ') rotate(45deg)';
    });
    requestAnimationFrame(frame);
  })();
  return ms;
}
// Onde a gota bateu: o anel que abre e uns pingos que saltam
function ringAt(x, y, size, alt) {
  const box = document.createElement('div');
  box.className = 'fx-hit' + (alt ? ' alt' : '');
  box.style.left = x + 'px';
  box.style.top = y + 'px';
  box.innerHTML = '<i class="fx-ring"></i>' + (size >= 11 ? '<i class="fx-sp s1"></i><i class="fx-sp s2"></i><i class="fx-sp s3"></i>' : '') + (size >= 15 ? '<i class="fx-sp s4"></i><i class="fx-sp s5"></i>' : '');
  fx.appendChild(box);
  setTimeout(() => { box.remove(); }, 720);
}
// A superfície da água. Duas coisas mexem nela, e só no grupo .wv (o nível, .lv, é do dropTo): as batidas (slosh), que fazem a onda crescer e se acalmar, e a inclinação do celular
// (leanTo, 1.17.0), que a água persegue como uma mola. Cada gota guarda o seu estado em el._sf, e o quadro só corre enquanto alguma coisa ainda se mexe.
let lean = 0; // o ângulo que o sensor pede, em graus; 0 com a opção desligada
const surf = (el) => el._sf || (el._sf = { hits: [], a: lean, v: 0, on: false });
function stir(el) {
  const s = surf(el), wv = $$('.wv', el);
  let last = clock();
  if (s.on) return; // o quadro que já corre leva em conta o que mudou
  s.on = true;
  (function frame() {
    const now = clock();
    while (s.hits.length && now - s.hits[0].t >= RIPPLE_MS) s.hits.shift();
    spring(s, lean, now - last);
    last = now;
    if (!s.hits.length && resting(s, lean)) { s.a = lean; s.v = 0; s.on = false; }
    const w = ripple(s.hits, now), c = (150 - (el._st ? el._st.y : 238)).toFixed(1); // c = o centro da parte redonda da gota: girando em volta dele, a água não aumenta nem diminui
    const tr = !s.on && !s.a ? 'scale(1 1)' : (s.a ? 'rotate(' + s.a.toFixed(2) + ' 100 ' + c + ') ' : '') + 'rotate(' + w.r.toFixed(2) + ' 100 0) scale(1 ' + (w.a + Math.min(1.2, Math.abs(s.v) / 130)).toFixed(3) + ')';
    wv.forEach((g) => { g.setAttribute('transform', tr); });
    if (s.on) requestAnimationFrame(frame);
  })();
}
export function slosh(el, power, tilt) { // power = a força da batida; tilt = quanto ela balança de lado, em graus
  if (reducedMotion() || !el) return;
  surf(el).hits.push({ t: clock(), p: power, k: tilt || 0 });
  stir(el);
}
export function leanTo(deg) {
  lean = reducedMotion() ? 0 : deg;
  ['#drop', '#drop2'].forEach((id) => { const el = $(id); if (el) stir(el); });
}
// O fio de água de quem segura a gota para encher (1.17.0): cai do alto da tela por trás do texto (.jet), entra pela ponta (.jt, dentro do desenho) e para de cair quando o dedo solta
export function jet(el, on) {
  const box = el && el.closest ? el.closest('.hero') : null;
  if (reducedMotion() || !box) return;
  box.classList.remove('jet-off');
  if (on) { box.classList.add('jet-on'); return; }
  box.classList.remove('jet-on');
  box.classList.add('jet-off');
  setTimeout(() => { box.classList.remove('jet-off'); }, 340);
}
// Água com gás borbulha por um instante
export function fizz(el) {
  if (reducedMotion() || !el) return;
  clearTimeout(el._fz);
  el.classList.add('fizz');
  el._fz = setTimeout(() => { el.classList.remove('fizz'); }, 2600);
}
// Uma faixa de onda que se repete: o desenho tem 4 voltas iguais e desliza metade da largura, então o laço não tem emenda. Serve à maré da tela e ao cartão da turma.
export const waveStrip = (cls, defs, fill) => '<svg class="' + cls + '" viewBox="0 0 240 100" preserveAspectRatio="none" focusable="false" aria-hidden="true">' + (defs || '') +
  '<path' + (fill ? ' fill="' + fill + '"' : '') + ' d="M0 4Q15 0 30 4T60 4T90 4T120 4T150 4T180 4T210 4T240 4V100H0Z"/></svg>';
// A maré sobe (1.16.0): a festa da meta do dia e da turma completa. A água sobe até a altura do cartão de conquista, que parece boiar nela, e depois desce.
// Tem camada própria (.tu, no body), abaixo do aviso: o "Desfazer" do gole continua à vista por cima da água.
function tideUp() {
  const box = document.createElement('div');
  let bu = '';
  for (let i = 0; i < 16; i++) {
    const z = 5 + Math.random() * 10;
    bu += '<i class="tu-o" style="left:' + (3 + i * 6 + Math.random() * 3).toFixed(1) + '%;width:' + z.toFixed(1) + 'px;height:' + z.toFixed(1) + 'px;animation-delay:' + (0.25 + Math.random() * 1.3).toFixed(2) +
      's;animation-duration:' + (1.3 + Math.random() * 0.8).toFixed(2) + 's"></i>';
  }
  box.className = 'tu' + (sheetOpen ? ' low' : ''); // com um painel aberto a maré passa por trás dele: quem está digitando não perde o campo de vista
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<div class="tu-in">' + waveStrip('tu-w b') +
    waveStrip('tu-w f', '<defs><linearGradient id="tuG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="st1"/><stop offset=".5" class="st2"/></linearGradient></defs>', 'url(#tuG)') + bu + '</div>';
  document.body.appendChild(box);
  setTimeout(() => { box.remove(); }, 3700);
}
export function confetti() {
  if (reducedMotion()) return;
  const C = ['#6CCBFF', '#1A7FE8', '#34D399', '#F5B556', '#FF7EB6', '#B794F4'];
  let h = '';
  for (let i = 0; i < 64; i++) {
    h += '<i class="cf' + (i % 3 === 1 ? ' cf1' : i % 3 === 2 ? ' cf2' : '') + '" style="left:' + (Math.random() * 100).toFixed(1) +
      '%;background:' + C[i % C.length] + ';animation-delay:' + (Math.random() * 0.5).toFixed(2) +
      's;animation-duration:' + (1.9 + Math.random()).toFixed(2) + 's"></i>';
  }
  const box = document.createElement('div');
  box.className = 'cf-box';
  box.innerHTML = h;
  fx.appendChild(box);
  setTimeout(() => { box.remove(); }, 3800);
}
// Emoji que sobe e some a partir de um elemento (aceno enviado a um amigo)
export function floatEmoji(el, emoji) {
  if (reducedMotion() || !el || !el.getBoundingClientRect) return;
  const r = el.getBoundingClientRect();
  if (r.bottom < 0 || r.top > window.innerHeight) return;
  const e = document.createElement('div');
  e.className = 'fx-emoji';
  e.textContent = emoji;
  e.style.left = (r.left + r.width / 2) + 'px';
  e.style.top = (r.top + r.height / 2) + 'px';
  fx.appendChild(e);
  setTimeout(() => { e.remove(); }, 1000);
}
// O mascote grande dá um pulinho quando é tocado e solta umas bolhas (1.17.0)
export function hop(b) {
  if (reducedMotion() || !b || b.classList.contains('lock')) return;
  b.classList.remove('hop');
  void b.offsetWidth;
  b.classList.add('hop');
  const r = b.getBoundingClientRect(), box = document.createElement('div');
  box.className = 'fx-bub';
  box.style.left = r.left + r.width / 2 + 'px';
  box.style.top = r.top + r.height * 0.45 + 'px';
  for (let i = 0; i < 8; i++) {
    const z = 5 + Math.random() * 8;
    box.innerHTML += '<i style="left:' + ((i - 3.5) * r.width * 0.12 + Math.random() * 10 - 5).toFixed(0) + 'px;width:' + z.toFixed(0) + 'px;height:' + z.toFixed(0) + 'px;animation-delay:' + (0.12 + Math.random() * 0.25).toFixed(2) + 's"></i>';
  }
  fx.appendChild(box);
  setTimeout(() => { box.remove(); }, 1500);
}
// Cartão central de conquista (medalha, missão, nível). Fila: um de cada vez. party = a festa que entra junto com o cartão: 'tide' (a maré sobe) ou 'confetti'.
// O cartão fica bem em cima da gota, então depois de um gole ele espera a água subir (popAfter): antes da 1.16.0 ele a tampava no melhor momento.
// Uma festa por fila: quando um gole fecha várias coisas, a primeira comemora e as outras só mostram o cartão.
const pops = [];
let popping = false, partied = false, popAt = 0;
export const popBusy = () => popping || pops.length > 0; // há um cartão de conquista na tela, na fila ou esperando a água
export const popAfter = (ms) => { popAt = clock() + ms; };
export function pop(e, kind, title, sub, party) {
  pops.push([e, kind, title, sub, party]);
  if (popping) return;
  popping = true;
  const left = popAt - clock();
  if (left > 0) setTimeout(nextPop, left); else nextPop();
}
function nextPop() {
  const p = pops.shift();
  if (!p) { popping = false; partied = false; return; }
  const sea = p[4] === 'tide' && !partied && !reducedMotion();
  if (p[4] && !partied) { partied = true; if (sea) tideUp(); else confetti(); }
  haptic('success');
  announce(p[1] + ': ' + p[2]);
  const el = document.createElement('div');
  el.className = 'medal-pop' + (sea ? ' sea' : '');
  el.innerHTML = '<div class="mp-in"><span class="mp-e">' + p[0] + '</span><span class="mp-k">' + esc(p[1]) +
    '</span><b>' + esc(p[2]) + '</b><small>' + esc(p[3]) + '</small></div>';
  fx.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => { el.remove(); nextPop(); }, 360);
  }, reducedMotion() ? 1800 : sea ? 2700 : 2400);
}

/* ---------- a gota líquida ---------- */
// viewBox 200×240. Ondas: caminhos longos que deslizam na horizontal (SMIL, nativo e leve).
// O nível sobe/desce trocando o transform dos grupos .lv, e a superfície balança nos grupos .wv, dentro deles (slosh). O texto branco é recortado pela
// mesma onda, então o número fica branco exatamente onde a água passa.
const DROP = 'M100 6C82 34 18 92 18 150A82 82 0 0 0 182 150C182 92 118 34 100 6Z';
function wave(amp, half) {
  let x = -240, d = 'M-240 0Q' + (x + half / 2) + ' ' + -amp + ' ' + (x + half) + ' 0';
  for (x += half; x < 460; x += half) d += 'T' + (x + half) + ' 0';
  return d + 'V320H-240Z';
}
const W1 = wave(5, 50), W2 = wave(6, 60);
// As bolhas da água com gás: ficam escondidas e só sobem com a classe "fizz" (ver fizz)
const FIZZ = '<g class="fz">' + [[62, 2], [78, 2.8], [90, 1.8], [104, 2.6], [116, 2], [130, 2.4], [84, 2.2], [110, 1.7], [98, 2.9]].map((b) => '<circle cx="' + b[0] + '" cy="66" r="' + b[1] + '"/>').join('') + '</g>';
const BUBBLES = [[72, 3, 3.4, 0], [118, 2.2, 2.8, 1.1], [96, 2.6, 4.1, 2]].map((b) =>
  '<circle class="bub" cx="' + b[0] + '" cy="74" r="' + b[1] + '" opacity="0">' +
  '<animate attributeName="cy" values="74;8" dur="' + b[2] + 's" begin="' + b[3] + 's" repeatCount="indefinite"/>' +
  '<animate attributeName="opacity" values="0;.9;0" dur="' + b[2] + 's" begin="' + b[3] + 's" repeatCount="indefinite"/></circle>').join('');

export const levelY = (p) => 238 - clamp(p, 0, 1) * 236;

// id: prefixo único por gota na página. txt: { pct, num, sub, label }
export function dropSVG(id, txt) {
  const a = !reducedMotion();
  const mv = (dx, s) => (a ? '<animateTransform attributeName="transform" type="translate" from="0 0" to="' + dx + ' 0" dur="' + s + 's" repeatCount="indefinite"/>' : '');
  const lv = '<g class="lv" transform="translate(0 238)">';
  const texts = (w) =>
    '<text class="t-pct' + w + '" x="100" y="122" text-anchor="middle">' + esc(txt.pct) + '</text>' +
    '<text class="t-num' + w + '" x="100" y="168" text-anchor="middle">' + esc(txt.num) + '</text>' +
    '<text class="t-sub' + w + '" x="100" y="192" text-anchor="middle">' + esc(txt.sub) + '</text>';
  return '<svg viewBox="0 0 200 240" role="img" aria-label="' + esc(txt.label || '') + '"><defs>' +
    '<clipPath id="' + id + 'C"><path d="' + DROP + '"/></clipPath>' +
    // máscara (e não clipPath): clipPath só aceita formas, e o <g class="lv"> que sobe/desce com a água o invalidava
    '<mask id="' + id + 'W" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="240">' + lv + '<g class="wv"><path fill="#fff" d="' + W1 + '">' + mv(-100, 3.6) + '</path></g></g></mask>' +
    '<linearGradient id="' + id + 'G" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="st1"/><stop offset="1" class="st2"/></linearGradient>' +
    '</defs><path class="d-bg" d="' + DROP + '"/>' + (a && id === 'hd' ? '<g clip-path="url(#' + id + 'C)"><g class="jt"><rect x="96" y="0" width="8" height="240"/><path d="M98.6 0V240"/></g></g>' : '') + texts('') +
    '<g clip-path="url(#' + id + 'C)">' +
      lv + '<g class="wv"><g transform="translate(0 -5)"><path class="w-back" d="' + W2 + '">' + mv(120, 5.2) + '</path></g></g></g>' +
      lv + '<g class="wv"><path fill="url(#' + id + 'G)" d="' + W1 + '">' + mv(-100, 3.6) + '</path></g>' + (a ? BUBBLES + FIZZ : '') + '</g>' +
    '</g><g mask="url(#' + id + 'W)">' + texts(' w') + '</g>' +
    '<path class="shine" d="M46 128A60 60 0 0 1 66 96"/><path class="d-line" d="' + DROP + '"/></svg>';
}

// Sobe/desce a água e conta o número junto. Chamadas seguidas cancelam a anterior sem "pulo".
// o: { fmt(n)→texto, sub, label, keepText, instant, ms }
export function dropTo(el, total, goal, o) {
  if (!el) return;
  o = o || {};
  const s = el._st || (el._st = { y: 238, n: 0, tok: 0 });
  const y0 = s.y, n0 = s.n, y1 = levelY(goal ? total / goal : 0), tok = ++s.tok;
  const lv = $$('.lv', el), nums = $$('.t-num', el), pcts = $$('.t-pct', el);
  if (!o.keepText) {
    $$('.t-sub', el).forEach((t) => { t.textContent = o.sub || ''; });
    const svg = $('svg', el);
    if (svg && o.label) svg.setAttribute('aria-label', o.label);
  }
  const paint = (y, n) => {
    s.y = y; s.n = n;
    const tr = 'translate(0 ' + y.toFixed(2) + ')';
    lv.forEach((g) => { g.setAttribute('transform', tr); });
    if (o.keepText) return;
    const v = o.fmt ? o.fmt(n) : String(Math.round(n)), pc = Math.round((n / (goal || 1)) * 100) + '%';
    nums.forEach((t) => { t.textContent = v; t.style.fontSize = v.length > 5 ? '38px' : ''; });
    pcts.forEach((t) => { t.textContent = pc; });
  };
  if (reducedMotion() || o.instant || (Math.abs(y0 - y1) < 0.01 && n0 === total)) { paint(y1, total); return; }
  tween(o.ms || 1100, (k) => {
    if (s.tok !== tok) return false;
    paint(y0 + (y1 - y0) * k, n0 + (total - n0) * k);
  });
}
