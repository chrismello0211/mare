// Maré — a retrospectiva na tela (1.17.0): um mergulho no ano, da superfície até o recife. Carregado só quando a pessoa abre (app.js, "rc-open"); as contas são do recap.js.
// Um "filme" vertical (.rc-strip) com uma tela por parada: passar de parada desce (ou sobe) o mar inteiro. Toque, arraste, setas do teclado e "voltar" funcionam.
import { $, $$, tween, openFull, closeFull, announce } from './ui.js';
import { reducedMotion } from './platform.js';
import { plural, vol, big, MONTHS } from './store.js';
import { ART, badge } from './art.js';
import { insigniaById, INSIGNIAS } from './core.js';
import { JUG, jugsText } from './recap.js';

const day = (k) => +k.slice(8) + ' de ' + MONTHS[+k.slice(5, 7) - 1];
const span = (a, b) => (a.slice(0, 7) === b.slice(0, 7) ? 'de ' + +a.slice(8) + ' a ' + day(b) : 'de ' + day(a) + ' a ' + day(b));
const num = (n, unit) => '<b class="rc-n" data-n="' + n + '"' + (unit ? ' data-u="' + unit + '"' : '') + '>' + (unit ? big(n) : n) + '</b>'; // conta de zero até o número quando a parada chega
const fish = (id, cls) => '<svg class="rc-f ' + cls + '" viewBox="0 0 100 100" aria-hidden="true">' + ART[id] + '</svg>'; // um bichinho ao fundo, bem apagado
const swell = (cls, y) => '<svg class="rc-w ' + cls + '" style="top:' + y + '" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 12Q15 0 30 12T60 12T90 12T120 12T150 12T180 12T210 12T240 12V40H0Z"/></svg>';
const bubbles = '<i class="rc-b" style="left:12%"></i><i class="rc-b m" style="left:31%"></i><i class="rc-b s" style="left:74%"></i><i class="rc-b l" style="left:88%"></i>';
const TOP = ['#CBE9FF', '#186CCE', '#0F4EA5', '#0B3D88', '#08306E', '#06275C']; // a cor da água no alto de cada parada: a barra de status do Android acompanha a descida (ao fechar, o app.js devolve a do céu)
const JUG_PATH = 'M7.5 1h5v4.4l4.2 3c.9.7 1.4 1.6 1.4 2.7V25a2 2 0 0 1-2 2H3.9a2 2 0 0 1-2-2V11.1c0-1.1.5-2 1.4-2.7l4.2-3Z';

function jugs(ml) {
  const n = Math.max(1, Math.min(60, Math.ceil(ml / JUG)));
  let h = '';
  for (let i = 0; i < n; i++) {
    const p = Math.max(0.06, Math.min(1, ml / JUG - i));
    h += '<svg viewBox="0 0 20 28"><g clip-path="url(#rcJ)"><rect class="jw" x="0" y="' + (27 - 21 * p).toFixed(1) + '" width="20" height="28" style="transition-delay:' + (250 + i * Math.min(90, 1800 / n)).toFixed(0) + 'ms"/></g><path d="' + JUG_PATH + '"/></svg>';
  }
  return '<div class="rc-j' + (n > 30 ? ' s' : n > 12 ? ' m' : '') + '" aria-hidden="true">' + h + '</div>';
}
const block = (cols, from, all) => '<div class="rc-g" aria-hidden="true">' + cols.map((c, i) => '<div style="transition-delay:' + (200 + ((from + i) * 900) / all).toFixed(0) + 'ms">' + c.map((l) => '<i class="' + (l < 0 ? 'x' : 'l' + l) + '"></i>').join('') + '</div>').join('') + '</div>';
function grid(cols) { // mais de meio ano não cabe numa faixa só: vira duas, uma embaixo da outra
  const n = cols.length, half = Math.ceil(n / 2);
  return n > 30 ? block(cols.slice(0, half), 0, n) + block(cols.slice(half), half, n) : block(cols, 0, n);
}

// As paradas, de cima para baixo. r = recap(…); o = { name, on: a pessoa está nos Amigos? }
function stops(r, o) {
  const y = r.year, tiles = [[r.medals, 'medalha', 'medalhas'], [r.missions, 'missão cumprida', 'missões cumpridas'], [r.challenges, 'desafio vencido', 'desafios vencidos'], [r.sips, 'gole registrado', 'goles registrados']].filter((t) => t[0] > 0);
  const crew = [r.crewWeeks ? plural(r.crewWeeks, 'semana', 'semanas') : '', r.crewMonths ? plural(r.crewMonths, 'mês', 'meses') : ''].filter(Boolean).join(' e '), n = r.reef.length;
  const rec = [r.top.k ? ['Seu dia mais cheio', vol(r.top.ml), day(r.top.k)] : null,
    r.month ? ['Seu mês mais firme', MONTHS[r.month.m].charAt(0).toUpperCase() + MONTHS[r.month.m].slice(1), plural(r.month.met, 'dia na meta', 'dias na meta')] : null,
    r.hour >= 0 ? ['Sua hora da água', r.hour + 'h', 'é quando você mais bebe'] : null].filter(Boolean);
  return [
    '<h2 class="rc-t">Seu ' + y + '<br>em água</h2><p class="rc-c">Um mergulho no que você bebeu' + (o.name ? ', ' + o.name : '') + '.</p><button class="btn rc-go" type="button" data-rc="1">Mergulhar</button>',
    '<h2>Você bebeu</h2>' + num(r.ml, 'L') + '<p>de água, em ' + r.days + ' dias.</p>' + jugs(r.ml) + '<p class="rc-note">' + jugsText(r.ml) + '</p>',
    r.met ? '<h2>Você ficou na meta em</h2>' + num(r.met) + '<p>' + (r.met === 1 ? 'dia' : 'dias') + ', de ' + r.days + ' com água registrada.</p>' + grid(r.grid) +
      '<p class="rc-note">' + (r.best.n > 1 ? 'A maior sequência foi de ' + r.best.n + ' dias, ' + span(r.best.from, r.best.to) + '.' : 'Cada quadradinho claro é um dia na meta.') + '</p>'
      : '<h2>Você registrou água em</h2>' + num(r.days) + '<p>dias.</p>' + grid(r.grid) + '<p class="rc-note">O começo é a parte mais difícil, e ela já passou.</p>',
    '<h2>Seus recordes</h2><ul class="rc-r">' + rec.map((x, i) => '<li style="transition-delay:' + (150 + i * 140) + 'ms"><small>' + x[0] + '</small><b>' + x[1] + '</b><span>' + x[2] + '</span></li>').join('') + '</ul>',
    '<h2>Pelo caminho</h2><ul class="rc-m">' + tiles.map((t, i) => '<li style="transition-delay:' + (150 + i * 110) + 'ms">' + num(t[0]) + '<span>' + (t[0] === 1 ? t[1] : t[2]) + '</span></li>').join('') + '</ul>' +
      (crew ? '<p class="rc-note">Junto com a turma, você venceu ' + crew + ' de desafio.</p>' : ''),
    '<h2>' + (n > 1 ? 'Seu recife tem ' + n + ' bichinhos' : 'Seu recife já começou') + '</h2><div class="rc-reef' + (n > 10 ? ' s' : n > 5 ? ' m' : '') + '">' + r.reef.map((id, i) => '<span style="transition-delay:' + (150 + i * 90) + 'ms">' + badge(id, { size: 0, label: insigniaById(id).n }) + '</span>').join('') + '</div>' +
      '<p class="rc-bye">Boa maré em ' + (y + 1) + (o.name ? ', ' + o.name : '') + '!</p><div class="btns stk"><button class="btn rc-go" type="button" data-rc="share">Compartilhar</button><button class="btn rc-up" type="button" data-rc="x">Voltar à tona</button></div>',
  ];
}

// o = { name, on, share(blob, r): compartilha a imagem (ou o texto, se blob é null), closed(): chamado ao fechar }
export function openRecap(r, o) {
  const list = stops(r, o), n = list.length, sea = (64 / n).toFixed(3) + '%', el = document.createElement('div'), // sea = onde o mar começa, na capa
    next = INSIGNIAS[Math.min(INSIGNIAS.length - 1, r.reef.length)].id;
  let at = -1, img = null;
  el.className = 'rc';
  el.innerHTML = '<svg class="rc-defs" aria-hidden="true"><defs><clipPath id="rcJ"><path d="' + JUG_PATH + '"/></clipPath></defs></svg>' +
    '<button class="rc-z p" type="button" data-rc="-1" aria-label="Parada anterior"></button><button class="rc-z n" type="button" data-rc="1" aria-label="Próxima parada"></button>' +
    '<div class="rc-strip" style="height:' + n * 100 + '%"><i class="rc-sun"></i>' + swell('b', sea) + '<span class="rc-me" style="top:' + sea + '">' + badge(r.reef[r.reef.length - 1] || 'concha', { size: 128, cls: 'float' }) + '</span>' + swell('f', sea) + '<div class="rc-sea" style="top:' + sea + '"><i class="rc-ray"></i><i class="rc-ray b"></i></div>' +
      fish(r.reef[1] || 'estrela', 'a') + fish(r.reef[2] || 'baiacu', 'b') + fish(next, 'c') + '<div class="rc-sand"></div>' +
      list.map((h, i) => '<section class="rc-s s' + i + '" style="top:' + (100 * i / n).toFixed(3) + '%;height:' + (100 / n).toFixed(3) + '%">' + (i ? bubbles : '') + '<div class="rc-in">' + h + '</div></section>').join('') + '</div>' +
    '<div class="rc-top"><div class="rc-p" aria-hidden="true">' + list.map(() => '<i></i>').join('') + '</div><button class="rc-x" type="button" data-rc="x" aria-label="Fechar a retrospectiva"></button></div>';
  const strip = $('.rc-strip', el), secs = $$('.rc-s', el), dots = $$('.rc-p i', el), bar = $('meta[name=theme-color]');

  function show(i) {
    i = Math.max(0, Math.min(n - 1, i));
    if (i === at) return;
    at = i;
    strip.style.transform = 'translateY(-' + (100 * i / n).toFixed(4) + '%)';
    if (bar) bar.setAttribute('content', TOP[i]);
    el.classList.toggle('deep', i > 0); // do segundo em diante o alto da tela é mar: os botões ficam claros
    dots.forEach((d, j) => { d.className = j <= i ? 'on' : ''; });
    secs.forEach((s, j) => {
      const on = j === i;
      if (on) { s.classList.add('on'); s.removeAttribute('aria-hidden'); } else { s.classList.remove('on'); s.setAttribute('aria-hidden', 'true'); }
      $$('button', s).forEach((b) => { b.tabIndex = on ? 0 : -1; });
    });
    $('.rc-z.p', el).disabled = i === 0;
    $('.rc-z.n', el).disabled = i === n - 1;
    $$('.rc-n', secs[i]).forEach((b) => {
      const to = +b.getAttribute('data-n'), f = (v) => (b.getAttribute('data-u') ? big(v) : Math.round(v).toLocaleString('pt-BR'));
      if (reducedMotion()) { b.textContent = f(to); return; }
      b.textContent = f(0);
      setTimeout(() => { tween(1300, (k) => { if (at !== i) { b.textContent = f(to); return false; } b.textContent = f(to * k); }); }, 380);
    });
    announce(secs[i].querySelector('.rc-in').textContent.replace(/\s+/g, ' ').trim());
    if (i === n - 1 && !img) img = recapImage(r, o).catch(() => null); // a imagem já fica pronta: o iPhone só abre o "compartilhar" logo depois do toque
  }
  const act = (v) => { if (v === 'x') closeFull(); else if (v === 'share') (img || Promise.resolve(null)).then((b) => o.share(b, r)); else show(at + +v); };
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-rc]'); if (b) act(b.getAttribute('data-rc')); });
  let t0 = null;
  el.addEventListener('touchstart', (e) => { t0 = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  el.addEventListener('touchend', (e) => { // arrastar para cima ou para a esquerda segue; para baixo ou para a direita, volta
    if (!t0) return;
    const dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y, d = Math.abs(dy) > Math.abs(dx) ? dy : dx;
    if (Math.abs(d) > 44) { if (e.cancelable) e.preventDefault(); show(at + (d < 0 ? 1 : -1)); }
  });
  el.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false }); // a tela de trás não rola
  openFull(el, {
    label: 'Retrospectiva de ' + r.year, focus: '.s0 .rc-go', closed: o.closed,
    keys: (e) => { const k = e.key, d = k === 'ArrowDown' || k === 'ArrowRight' || k === 'PageDown' ? 1 : k === 'ArrowUp' || k === 'ArrowLeft' || k === 'PageUp' ? -1 : 0; if (d) { e.preventDefault(); show(at + d); } },
  });
  show(0);
  return el;
}

/* ---------- a imagem para compartilhar ---------- */
const draw = (id) => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i); i.onerror = no;
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="240" height="240">' + ART[id] + '</svg>');
});
// 1080 x 1350, desenhada no aparelho: os litros, três números e o recife. Promessa de um Blob PNG.
export function recapImage(r, o) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = 1080, H = 1350, F = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
  if (!g || !c.toBlob) return Promise.resolve(null);
  const ids = r.reef.slice(-8);
  return Promise.all(ids.map(draw)).then((pics) => {
    c.width = W; c.height = H;
    const wave = (y, amp, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x / 86 + y) * amp); g.lineTo(W, H); g.lineTo(0, H); g.fill(); };
    const text = (s, y, size, weight, color) => { g.font = weight + ' ' + size + 'px ' + F; g.fillStyle = color; g.fillText(s, W / 2, y); };
    const sky = g.createLinearGradient(0, 0, 0, 420), sea = g.createLinearGradient(0, 330, 0, H);
    sky.addColorStop(0, '#CBE9FF'); sky.addColorStop(1, '#8ED0FF'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    sea.addColorStop(0, '#3D9DF0'); sea.addColorStop(0.35, '#1463C6'); sea.addColorStop(1, '#062A62');
    wave(318, 16, 'rgba(61,157,240,.45)'); wave(344, 18, sea);
    g.textAlign = 'center';
    text('Meu ' + r.year + ' em água', 190, 84, 800, '#0B2545');
    text(big(r.ml), 600, 190, 800, '#FFFFFF');
    text('em ' + r.days + ' dias', 696, 46, 600, 'rgba(255,255,255,.9)');
    [[r.met, 'na meta'], [r.best.n, 'seguidos'], [r.medals, r.medals === 1 ? 'medalha' : 'medalhas']].filter((x) => x[0] > 0).forEach((x, i, all) => {
      const w = 300, gap = 24, x0 = W / 2 - (all.length * w + (all.length - 1) * gap) / 2 + i * (w + gap), rad = 34, y0 = 756, h = 190;
      g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x0 + rad, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, rad); g.arcTo(x0 + w, y0 + h, x0, y0 + h, rad); g.arcTo(x0, y0 + h, x0, y0, rad); g.arcTo(x0, y0, x0 + w, y0, rad); g.fill();
      g.fillStyle = '#FFFFFF'; g.font = '800 82px ' + F; g.fillText(String(x[0]), x0 + w / 2, y0 + 98);
      g.font = '600 34px ' + F; g.fillText((i < 2 && x[1] !== 'medalhas' && x[1] !== 'medalha' ? (x[0] === 1 ? 'dia ' : 'dias ') : '') + x[1], x0 + w / 2, y0 + 150);
    });
    const s = pics.length > 5 ? 116 : 150, step = Math.min(s + 26, (W - 120) / Math.max(1, pics.length));
    pics.forEach((p, i) => {
      const cx = W / 2 + (i - (pics.length - 1) / 2) * step, cy = 1072 + (i % 2 ? 18 : 0);
      g.fillStyle = 'rgba(214,238,255,.95)'; g.beginPath(); g.arc(cx, cy, s / 2, 0, 7); g.fill();
      g.drawImage(p, cx - s * 0.46, cy - s * 0.46, s * 0.92, s * 0.92);
    });
    text('Maré', 1252, 54, 800, '#FFFFFF');
    text('hidratação no seu ritmo', 1302, 32, 600, 'rgba(255,255,255,.8)');
    return new Promise((ok) => { c.toBlob((b) => ok(b), 'image/png'); });
  });
}
