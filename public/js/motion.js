// Maré — a matemática do movimento (1.16.0). Só contas, sem tela: quem desenha é o ui.js. Fica separado para poder ser testado (tests/motion.test.js).
// A regra do app: só se mexe o que responde a um toque ou mostra um nível. Nada fica se mexendo só de enfeite.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- o voo da gota ---------- */
// Um arremesso de verdade: a gota sai de a, sobe freando até a altura `top` e cai acelerando até b. As duas partes usam a mesma gravidade, então o tempo de cada
// uma é proporcional à raiz da altura dela. De lado, ela chega ao centro junto com o alto: a queda é reta, pela ponta da gota grande.
// at(t), com t em ms, devolve { x, y, r: para onde aponta (graus; 0 = caindo), s: velocidade de 0 a 1 }.
export function flight(a, b, top, ms) {
  const up = Math.max(0, a.y - top), down = Math.max(1, b.y - top), q = Math.sqrt(up) + Math.sqrt(down);
  const tu = ms * Math.sqrt(up) / q, td = ms - tu, dx = b.x - a.x, vmax = Math.max(tu ? up / tu : 0, down / td);
  return function at(t) {
    t = clamp(t, 0, ms);
    if (t < tu) {
      const f = 1 - t / tu, w = (Math.PI / 2) * (t / tu), vx = dx * Math.cos(w) * (Math.PI / 2) / tu, vy = -2 * up * f / tu;
      return { x: a.x + dx * Math.sin(w), y: top + up * f * f, r: Math.atan2(-vx, vy) * 180 / Math.PI, s: (up / tu) * f / vmax };
    }
    const g = (t - tu) / td;
    return { x: b.x, y: top + down * g * g, r: 0, s: (down / td) * g / vmax };
  };
}

/* ---------- a superfície da água ---------- */
// hits = as batidas ainda vivas: { t: quando (ms), p: força, k: quanto inclina (graus, com sinal) }. Batidas seguidas se somam, como na água de verdade.
// Devolve { a: quanto a onda cresce (1 = calma), r: a inclinação da superfície em graus }.
export const RIPPLE_MS = 2200;
export function ripple(hits, now) {
  let a = 0, r = 0;
  hits.forEach((h) => {
    const s = (now - h.t) / 1000;
    if (s < 0 || s * 1000 >= RIPPLE_MS) return;
    a += h.p * Math.min(1, s / 0.09) * Math.exp(-2.5 * s) * (0.8 + 0.2 * Math.cos(13 * s));
    r += (h.k || 0) * Math.exp(-1.7 * s) * Math.sin(8.5 * s);
  });
  return { a: 1 + clamp(a, 0, 2.6), r: clamp(r, -12, 12) };
}
// A força da batida de um gole: 150 ml é um pingo, 500 ml já balança a gota toda, e de 800 ml em diante não cresce mais
export const powerOf = (ml) => clamp(0.35 + 1.35 * Math.pow(Math.max(0, +ml || 0) / 500, 0.7), 0.35, 2.2);
// O tamanho da gota que voa, em px
export const sizeOf = (ml) => Math.round(clamp(11 + (+ml || 0) / 70, 11, 20));

/* ---------- a água que acompanha o celular (1.17.0) ---------- */
// beta e gamma = a posição do celular, do sensor (deviceorientation, em graus); turn = quanto a tela está girada (screen.orientation.angle). Devolve o ângulo da água na tela: ela fica
// na horizontal de verdade, então gira ao contrário do celular. Quase deitado não existe "para baixo" na tela, e a água volta ao normal aos poucos.
export const LEAN_MAX = 40;
export function waterAngle(beta, gamma, turn) {
  const R = Math.PI / 180, x = Math.cos(beta * R) * Math.sin(gamma * R), y = Math.sin(beta * R), up = clamp((Math.sqrt(x * x + y * y) - 0.15) / 0.35, 0, 1);
  const roll = ((Math.atan2(x, y) / R + (turn || 0) + 540) % 360) - 180; // quanto o celular girou, no sentido do relógio, de -180 a 180
  return clamp(-roll, -LEAN_MAX, LEAN_MAX) * up * up * (3 - 2 * up) + 0; // + 0: sem "-0"
}
// A água não gruda no celular: ela corre atrás do ângulo como uma mola com pouco freio, passa um pouco e volta. s = { a: ângulo, v: graus por segundo }; ms = quanto tempo passou.
export function spring(s, to, ms) {
  for (let left = clamp(ms, 0, 100); left > 0; left -= 8) {
    const h = Math.min(left, 8) / 1000;
    s.v += ((to - s.a) * 70 - s.v * 5.4) * h;
    s.a += s.v * h;
  }
  return s;
}
export const resting = (s, to) => Math.abs(to - s.a) < 0.05 && Math.abs(s.v) < 0.5;

/* ---------- segurar a gota para encher (1.17.0) ---------- */
// Quanto já caiu depois de ms segurando: 200 ml por segundo, e um pouco mais rápido depois de meio litro. Um litro é o máximo de uma vez.
export const HOLD_MAX = 1000;
export const poured = (ms) => { const t = Math.max(0, ms) / 1000; return Math.min(HOLD_MAX, t < 2.5 ? 200 * t : 500 + 320 * (t - 2.5)); };

/* ---------- a gotinha da aba Hoje ---------- */
// Quanto descer a água do ícone (viewBox 24×24: o desenho vai de 3,5 a 20,2). Um dia começado sempre mostra um fiozinho, e só a meta batida enche até a ponta.
export function tabLevel(total, goal) {
  const p = goal > 0 ? clamp(total / goal, 0, 1) : 0;
  return +((1 - (p > 0 ? 0.08 + 0.92 * p : 0)) * 17).toFixed(1);
}
