"use strict";
/* =====================================================================
   «Кем быть?» — рисование персонажей.
   KB_ART.drawPerson(ctx, x, y, look, state, time)
   x, y — точка между ступнями. Рост персонажа ≈ 58 px.
   look: { skin, hair, hairStyle: short|buzz|pony|curly|bob, top, topType: hoodie|jacket|tee|cardigan,
           inner, pants, shoes, eyes, acc: glasses|null, print }
   state: { face: down|up|left|right, moving, walk, phase, talking }
   ===================================================================== */
const KB_ART = (() => {
  const INK = "#211e31";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LW = 1.7;

  function shade(hex, k) {
    if (!hex || hex[0] !== "#") return hex;
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); else c.rect(x, y, w, h); }
  function fs(c, fill, stroke = true) { c.fillStyle = fill; c.fill(); if (stroke) { c.lineWidth = LW; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke(); } }
  function ell(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function shadow(c, x, y, rx, ry, a) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(25,15,45,${a})`); g.addColorStop(.7, `rgba(25,15,45,${a * .5})`); g.addColorStop(1, "rgba(25,15,45,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
  }

  /* ----- части тела: руки и ноги — «капсулы» с контуром, с суставами ----- */
  function limb(c, pts, w, col) {
    c.lineCap = "round"; c.lineJoin = "round";
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.strokeStyle = INK; c.lineWidth = w + 3.2; c.stroke();
    c.strokeStyle = col; c.lineWidth = w; c.stroke();
  }
  const rot = (x, y, a, len) => [x - Math.sin(a) * len, y + Math.cos(a) * len];
  function shoe(c, x, y, L, side) {
    if (side) rr(c, x - 3.2, y - 4.4, 9.4, 4.8, 2.4); else rr(c, x - 3.9, y - 4.4, 7.8, 5, 2.5);
    fs(c, L.shoes);
    c.fillStyle = /^#f/i.test(L.shoes) ? "#c9ced8" : shade(L.shoes, .35);
    c.fillRect(side ? x - 2.2 : x - 3, y - 1.4, side ? 7.8 : 6, 1);
  }
  function hand(c, x, y, L) { c.beginPath(); c.arc(x, y, 2.75, 0, Math.PI * 2); fs(c, L.skin); }
  function legsFront(c, x, y, sw, L, back) {
    for (const s of [-1, 1]) {
      const lift = Math.max(0, s * sw) * 3.4;
      const hx = x + s * 4.3, hy = y - 15;
      const kx = hx + s * .7, ky = hy + 6.8 - lift * .45, fx = hx + s * .3, fy = y - 2.4 - lift;
      limb(c, [[hx, hy], [kx, ky], [fx, fy]], 5.8, back ? shade(L.pants, -.12) : L.pants);
      shoe(c, fx, fy + 2.4, L, false);
    }
    rr(c, x - 8.6, y - 19, 17.2, 6.5, 3); fs(c, L.pants);
  }
  function armsFront(c, x, sy, sw, L, back) {
    for (const s of [-1, 1]) {
      const swing = s * sw, sx = x + s * 9.4;
      const ex = sx + s * 1.7, ey = sy + 6.3 + swing * .5, hx = sx + s * 1.5 - swing * .3, hy2 = sy + 12.4 + swing * 1.9;
      limb(c, [[sx, sy], [ex, ey], [hx, hy2]], 5.2, back ? shade(L.top, -.12) : (s > 0 ? shade(L.top, -.06) : L.top));
      hand(c, hx, hy2 + 1.6, L);
    }
  }
  function torsoPath(c, x, top, bot, wt, wb) {
    c.beginPath(); c.moveTo(x - wb / 2, bot); c.lineTo(x + wb / 2, bot);
    c.quadraticCurveTo(x + wt / 2 + .8, (top + bot) / 2, x + wt / 2, top + 4.5); c.quadraticCurveTo(x + wt / 2, top, x + wt / 2 - 4.5, top);
    c.lineTo(x - wt / 2 + 4.5, top); c.quadraticCurveTo(x - wt / 2, top, x - wt / 2, top + 4.5); c.quadraticCurveTo(x - wt / 2 - .8, (top + bot) / 2, x - wb / 2, bot); c.closePath();
  }
  function torsoFront(c, x, by, L, back) {
    const w = 21, h = 19;
    torsoPath(c, x, by, by + h, 21, 18.5);
    const g = c.createLinearGradient(x - w / 2, by, x + w / 2, by + h);
    g.addColorStop(0, shade(L.top, .14)); g.addColorStop(.55, L.top); g.addColorStop(1, shade(L.top, -.16));
    fs(c, g);
    c.lineWidth = 1.2; c.strokeStyle = shade(L.top, -.3); c.beginPath(); c.moveTo(x - 8.4, by + h - 2.4); c.lineTo(x + 8.4, by + h - 2.4); c.stroke();
    c.strokeStyle = shade(L.top, -.35);
    const tt = L.topType || "tee";
    if (back) {
      if (tt === "hoodie") { rr(c, x - 6.5, by + 1, 13, 7, 4); fs(c, shade(L.top, -.08)); }
      c.strokeStyle = shade(L.top, -.25); c.beginPath(); c.moveTo(x, by + 9); c.lineTo(x, by + h - 2); c.stroke();
      return;
    }
    if (tt === "hoodie") {
      rr(c, x - 6, by + 10.5, 12, 6.5, 2.5); c.fillStyle = shade(L.top, -.08); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x - 2.4, by + 2); c.lineTo(x - 2.8, by + 8); c.moveTo(x + 2.4, by + 2); c.lineTo(x + 2.8, by + 8); c.strokeStyle = L.strings || "#fffaf0"; c.lineWidth = 1.3; c.stroke();
      c.fillStyle = L.strings || "#fffaf0"; c.beginPath(); c.arc(x - 2.8, by + 8.6, .9, 0, 7); c.arc(x + 2.8, by + 8.6, .9, 0, 7); c.fill();
    } else if (tt === "jacket") {
      c.beginPath(); c.moveTo(x, by + 1); c.lineTo(x, by + h - 1); c.stroke();
      c.beginPath(); c.moveTo(x - 5.5, by + .5); c.lineTo(x - 1, by + 5); c.lineTo(x - 3.5, by + 1); c.moveTo(x + 5.5, by + .5); c.lineTo(x + 1, by + 5); c.lineTo(x + 3.5, by + 1); c.stroke();
      rr(c, x - 8, by + 8, 5.5, 4.5, 1); c.fillStyle = shade(L.top, -.06); c.fill(); c.stroke();
      rr(c, x + 2.5, by + 8, 5.5, 4.5, 1); c.fill(); c.stroke();
      if (L.inner) { c.fillStyle = L.inner; c.beginPath(); c.moveTo(x - 2.6, by + .6); c.lineTo(x, by + 4); c.lineTo(x + 2.6, by + .6); c.closePath(); c.fill(); }
    } else if (tt === "cardigan") {
      c.fillStyle = L.inner || "#fffaf0"; rr(c, x - 4, by + .5, 8, h - 1.5, 2); c.fill();
      c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 4, by + 1); c.lineTo(x - 4, by + h - 1); c.moveTo(x + 4, by + 1); c.lineTo(x + 4, by + h - 1); c.stroke();
      if (L.print) { c.fillStyle = L.print; c.beginPath(); c.arc(x, by + 9, 2.2, 0, 7); c.fill(); }
    } else {
      c.beginPath(); c.arc(x, by + .5, 4, .15, Math.PI - .15); c.stroke();
      if (L.print) { c.fillStyle = L.print; star(c, x, by + 10, 3.6); }
    }
  }
  function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } c.closePath(); c.fill(); }

  /* ----- голова ----- */
  function headBase(c, x, hy, L) {
    c.beginPath(); c.arc(x, hy, 12.5, 0, Math.PI * 2);
    const g = c.createRadialGradient(x - 4, hy - 5, 2, x, hy, 13); g.addColorStop(0, shade(L.skin, .14)); g.addColorStop(1, shade(L.skin, -.05));
    fs(c, g);
  }
  function earsFront(c, x, hy, L) { for (const s of [-1, 1]) { ell(c, x + s * 12.3, hy + 1.5, 2.6, 3.3); fs(c, L.skin); } }

  function faceFront(c, x, hy, L, st, t) {
    const blink = !reduce && ((t + (st.phase || 0)) % 3.9) < .13;
    const ey = hy + 2.2;
    for (const s of [-1, 1]) {
      const ex = x + s * 4.6;
      if (blink) { c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex - 2, ey + .5); c.quadraticCurveTo(ex, ey + 1.6, ex + 2, ey + .5); c.stroke(); }
      else {
        ell(c, ex, ey, 2.3, 2.9); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke();
        c.beginPath(); c.arc(ex + .2, ey + .4, 1.7, 0, Math.PI * 2); c.fillStyle = L.eyes || "#3a2618"; c.fill();
        c.beginPath(); c.arc(ex + .2, ey + .4, .9, 0, Math.PI * 2); c.fillStyle = INK; c.fill();
        c.fillStyle = "#fff"; c.fillRect(ex - .3, ey - .9, 1.1, 1.1);
      }
      c.strokeStyle = shade(L.hair, -.25); c.lineWidth = 1.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(ex - 2.2, ey - 4.3 + (s < 0 ? .3 : 0)); c.quadraticCurveTo(ex, ey - 5.3, ex + 2.2, ey - 4.3 + (s > 0 ? .3 : 0)); c.stroke();
    }
    c.fillStyle = "rgba(255,110,110,.28)"; ell(c, x - 7.6, hy + 6.2, 2.4, 1.5); c.fill(); ell(c, x + 7.6, hy + 6.2, 2.4, 1.5); c.fill();
    c.strokeStyle = shade(L.skin, -.3); c.lineWidth = 1.1; c.beginPath(); c.moveTo(x - .4, hy + 4.6); c.quadraticCurveTo(x + .8, hy + 5.6, x - .2, hy + 6); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 1.4;
    if (st.mouth) { ell(c, x, hy + 8.4, 2.6, 2.3); c.fillStyle = "#8a2f45"; c.fill(); c.stroke(); c.fillStyle = "#ff8fa0"; ell(c, x, hy + 9.4, 1.4, .8); c.fill(); }
    else { c.beginPath(); c.arc(x, hy + 6.6, 2.8, .3, Math.PI - .3); c.stroke(); }
    if (L.acc === "glasses") {
      c.strokeStyle = INK; c.lineWidth = 1.2;
      rr(c, x - 8, ey - 3.2, 6.4, 5.8, 1.6); c.stroke(); rr(c, x + 1.6, ey - 3.2, 6.4, 5.8, 1.6); c.stroke();
      c.beginPath(); c.moveTo(x - 1.6, ey - 1); c.lineTo(x + 1.6, ey - 1); c.stroke();
      c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(x - 7, ey - 2.4, 2, 2);
    }
  }

  /* причёски (вид спереди) */
  function hairFrontBack(c, x, hy, L) { // то, что за головой: хвост, объём
    const st = L.hairStyle;
    if (st === "pony") { // высокий хвост сбоку-сзади
      c.save(); c.translate(x + 9, hy - 7); c.rotate(.5);
      ell(c, 0, 6, 4.2, 9.5); fs(c, L.hair); c.restore();
    }
    if (st === "bob") { rr(c, x - 14, hy - 4, 28, 15, 6); fs(c, L.hair); }
    if (st === "curly") { for (let i = 0; i < 8; i++) { const a = Math.PI * (.85 + i * .19); c.beginPath(); c.arc(x + Math.cos(a) * 12.5, hy - 1 + Math.sin(a) * 12.5, 5, 0, 7); fs(c, L.hair); } }
  }
  function hairFront(c, x, hy, L) {
    const st = L.hairStyle, col = L.hair;
    c.lineWidth = LW; c.strokeStyle = INK; c.lineJoin = "round";
    if (st === "curly") {
      c.beginPath(); c.arc(x, hy - 3, 12.6, Math.PI, 0); c.lineTo(x + 12.6, hy - 2); c.closePath(); c.fillStyle = col; c.fill();
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.0 + i / 6); c.beginPath(); c.arc(x + Math.cos(a) * 11, hy - 2.5 + Math.sin(a) * 10.5, 4.6, 0, 7); fs(c, col); }
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x - 6 + i * 4, hy - 7.5 + (i % 2) * 1.5, 3.4, 0, 7); fs(c, col); }
      c.fillStyle = shade(col, .3); for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x - 6 + i * 5, hy - 11, 1.1, 0, 7); c.fill(); }
      return;
    }
    c.beginPath();
    if (st === "buzz") {
      c.moveTo(x - 12.6, hy - 1.5);
      c.arc(x, hy - .5, 12.9, Math.PI * 1.03, Math.PI * 1.97);
      c.lineTo(x + 12.6, hy - 1.5);
      c.quadraticCurveTo(x + 9, hy - 8.5, x, hy - 8.8);
      c.quadraticCurveTo(x - 9, hy - 8.5, x - 12.6, hy - 1.5);
    } else if (st === "bob" || st === "pony") {
      c.moveTo(x - 13.3, hy + (st === "bob" ? 9 : 3));
      c.arc(x, hy - .5, 13.4, Math.PI * .98, Math.PI * 2.02);
      c.lineTo(x + 13.3, hy + (st === "bob" ? 9 : 3));
      c.lineTo(x + 11, hy + (st === "bob" ? 9 : 3));
      c.quadraticCurveTo(x + 11, hy - 4, x + 6, hy - 4.5);
      c.lineTo(x - 7, hy - 4.5);
      c.quadraticCurveTo(x - 11, hy - 4, x - 11, hy + (st === "bob" ? 9 : 3));
    } else { // short
      c.moveTo(x - 12.9, hy + 1.5);
      c.arc(x, hy - 1, 13.3, Math.PI * .99, Math.PI * 2.01);
      c.lineTo(x + 12.9, hy + 1.5);
      c.quadraticCurveTo(x + 11.5, hy - 5, x + 5, hy - 6);
      c.quadraticCurveTo(x + 1, hy - 3.2, x - 3, hy - 6.8);
      c.quadraticCurveTo(x - 10.5, hy - 6, x - 12.9, hy + 1.5);
    }
    c.closePath(); fs(c, col);
    // блик
    c.strokeStyle = shade(col, .35); c.lineWidth = 1.6; c.lineCap = "round";
    c.beginPath(); c.arc(x - 1, hy - 1, 10, Math.PI * 1.25, Math.PI * 1.45); c.stroke();
    if (st === "buzz") { c.fillStyle = shade(col, -.15); for (let i = 0; i < 9; i++) c.fillRect(x - 8 + (i * 7) % 16, hy - 10 + (i * 3) % 5, .9, .9); }
    if (st === "pony") { rr(c, x + 6, hy - 12.5, 5, 4, 2); fs(c, "#ff6b9a"); }
  }
  function hairBackView(c, x, hy, L) {
    const st = L.hairStyle, col = L.hair;
    if (st === "curly") { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * 10, hy - 1 + Math.sin(a) * 10, 5, 0, 7); fs(c, col); } c.beginPath(); c.arc(x, hy - 1, 10, 0, 7); c.fillStyle = col; c.fill(); return; }
    if (st === "short" || st === "buzz") {
      c.beginPath(); c.arc(x, hy, 12.5, 0, Math.PI * 2); fs(c, L.skin);
      c.save(); c.beginPath(); c.rect(x - 16, hy - 16, 32, st === "buzz" ? 22.5 : 24); c.clip();
      c.beginPath(); c.arc(x, hy - .5, 13.2, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.restore();
      c.beginPath(); c.arc(x, hy - .5, 13.2, Math.PI * (st === "buzz" ? .2 : .1), Math.PI * (st === "buzz" ? .8 : .9), true); c.lineWidth = LW; c.strokeStyle = INK; c.stroke();
      c.beginPath(); c.arc(x, hy, 12.5, Math.PI * .25, Math.PI * .75); c.stroke();
      c.strokeStyle = shade(col, -.2); c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 9.5, hy + (st === "buzz" ? 6.2 : 7.8)); c.quadraticCurveTo(x, hy + (st === "buzz" ? 8.5 : 10.4), x + 9.5, hy + (st === "buzz" ? 6.2 : 7.8)); c.stroke();
      if (st === "buzz") { c.fillStyle = shade(col, -.18); for (let i = 0; i < 14; i++) c.fillRect(x - 9 + (i * 5.3) % 18, hy - 9 + (i * 3.7) % 13, 1, 1); }
    } else { c.beginPath(); c.arc(x, hy - .5, 13.2, 0, Math.PI * 2); fs(c, col); }
    if (st === "bob") { rr(c, x - 13.5, hy - 2, 27, 13, 6); fs(c, col); }
    if (st === "pony") { c.save(); c.translate(x, hy - 2); ell(c, 0, 11, 4.4, 10); fs(c, col); rr(c, -3.5, -1, 7, 4, 2); fs(c, "#ff6b9a"); c.restore(); }
    c.strokeStyle = shade(col, .3); c.lineWidth = 1.6; c.beginPath(); c.arc(x - 1, hy - 2, 9.5, Math.PI * 1.15, Math.PI * 1.45); c.stroke();
  }

  /* вид сбоку: рисуем «лицом вправо» в локальных координатах (0 = центр) */
  function headSide(c, hy, L, st, t) {
    const sty = L.hairStyle, col = L.hair;
    if (sty === "pony") { c.save(); c.translate(-10, hy - 3); c.rotate(-.35); ell(c, -2, 6, 4.2, 9.5); fs(c, col); c.restore(); }
    if (sty === "curly") for (let i = 0; i < 6; i++) { const a = Math.PI * (.55 + i * .2); c.beginPath(); c.arc(Math.cos(a) * 12, hy - 1 + Math.sin(a) * 11.5, 4.8, 0, 7); fs(c, col); }
    if (sty === "bob") { rr(c, -14, hy - 4, 20, 15, 6); fs(c, col); }
    c.beginPath(); c.arc(0, hy, 12.5, 0, Math.PI * 2);
    const g = c.createRadialGradient(4, hy - 5, 2, 0, hy, 13); g.addColorStop(0, shade(L.skin, .14)); g.addColorStop(1, shade(L.skin, -.05)); fs(c, g);
    // нос
    c.beginPath(); c.moveTo(11.6, hy + 1); c.quadraticCurveTo(14.6, hy + 4, 11.8, hy + 5.6); fs(c, L.skin);
    // глаз
    const blink = !reduce && ((t + (st.phase || 0)) % 3.9) < .13, ex = 7.2, ey = hy + 2.2;
    if (blink) { c.strokeStyle = INK; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ex - 1.8, ey + .6); c.lineTo(ex + 1.6, ey + .6); c.stroke(); }
    else { ell(c, ex, ey, 1.9, 2.8); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 1; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(ex + .7, ey + .4, 1.5, 0, 7); c.fillStyle = L.eyes || "#3a2618"; c.fill(); c.beginPath(); c.arc(ex + .8, ey + .4, .8, 0, 7); c.fillStyle = INK; c.fill(); c.fillStyle = "#fff"; c.fillRect(ex + .2, ey - .8, 1, 1); }
    c.strokeStyle = shade(col, -.25); c.lineWidth = 1.5; c.lineCap = "round"; c.beginPath(); c.moveTo(ex - 2, ey - 4.2); c.quadraticCurveTo(ex, ey - 5.2, ex + 2.4, ey - 4.4); c.stroke();
    c.fillStyle = "rgba(255,110,110,.28)"; ell(c, 5, hy + 6.4, 2.3, 1.5); c.fill();
    c.strokeStyle = INK; c.lineWidth = 1.4;
    if (st.mouth) { ell(c, 8.4, hy + 8.3, 1.8, 2); c.fillStyle = "#8a2f45"; c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(6.4, hy + 8); c.quadraticCurveTo(8.4, hy + 9, 10, hy + 7.6); c.stroke(); }
    // ухо
    ell(c, -5, hy + 3, 1.9, 2.6); c.fillStyle = shade(L.skin, -.06); c.fill(); c.lineWidth = 1; c.strokeStyle = shade(L.skin, -.38); c.stroke();
    c.beginPath(); c.moveTo(-5.4, hy + 1.8); c.quadraticCurveTo(-4.3, hy + 3, -5.2, hy + 4.2); c.stroke();
    // волосы
    c.lineWidth = LW; c.strokeStyle = INK; c.beginPath();
    if (sty === "curly") {
      c.arc(0, hy - 3, 12.6, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill();
      for (let i = 0; i < 6; i++) { const a = Math.PI * (1.0 + i / 5.5); c.beginPath(); c.arc(Math.cos(a) * 10.5 - 1, hy - 3 + Math.sin(a) * 10, 4.6, 0, 7); fs(c, col); }
    } else {
      const low = sty === "bob" ? 9 : sty === "pony" ? 4 : sty === "buzz" ? -1 : 2.5;
      c.moveTo(9, hy - 6.5);
      c.arc(0, hy - .5, 13.3, Math.PI * 1.78, Math.PI * .92, true);
      c.lineTo(-11.5, hy + low);
      c.quadraticCurveTo(-7.5, hy + low + 1, -7, hy - 1.2);
      c.quadraticCurveTo(-1, hy - 4, 3, hy - 4.2);
      c.quadraticCurveTo(7, hy - 4, 9, hy - 6.5);
      c.closePath(); fs(c, col);
      c.strokeStyle = shade(col, .35); c.lineWidth = 1.6; c.beginPath(); c.arc(0, hy - 1, 10, Math.PI * 1.3, Math.PI * 1.55); c.stroke();
      if (sty === "pony") { rr(c, -12.5, hy - 5, 4.5, 5, 2); fs(c, "#ff6b9a"); }
    }
    if (L.acc === "glasses") { c.strokeStyle = INK; c.lineWidth = 1.2; rr(c, ex - 2.8, ey - 3, 6, 5.6, 1.6); c.stroke(); c.beginPath(); c.moveTo(ex - 2.8, ey - 1.2); c.lineTo(-3, ey - .6); c.stroke(); }
  }

  /* ----- сборка ----- */
  function drawPerson(c, x, y, L, st, t) {
    st = st || {}; t = t || 0;
    const face = st.face || "down", mv = !!st.moving, ph = st.walk || 0; // шаг рисуем всегда: это не декор, а движение героя
    const sw = mv ? Math.sin(ph) : 0;
    const bob = mv ? Math.abs(Math.cos(ph)) * 1.5 : (reduce ? 0 : Math.sin(t * 2.1 + (st.phase || 0)) * .5);
    shadow(c, x, y + .5, 13 - (mv ? Math.abs(Math.cos(ph)) : 0), 4.6, .34);
    c.lineCap = "round"; c.lineJoin = "round";
    const by = y - 32 - bob - (st.hop || 0), hy = by - 11.5;

    if (face === "left" || face === "right") {
      c.save(); c.translate(x, 0); if (face === "left") c.scale(-1, 1);
      const hipY = y - 15 - bob * .5, shY = by + 4;
      const legA = -sw * .52, legB = sw * .52;
      const bendA = mv ? Math.max(0, Math.sin(ph + 1.4)) * .9 : 0, bendB = mv ? Math.max(0, Math.sin(ph + 1.4 + Math.PI)) * .9 : 0;
      const leg = (a, bend, dark) => {
        const knee = rot(0, hipY, a, 6.7), ank = rot(knee[0], knee[1], a + bend, 6.7);
        limb(c, [[0, hipY], knee, ank], 5.8, dark ? shade(L.pants, -.2) : L.pants);
        shoe(c, ank[0] + .5, ank[1] + 2.3, L, true);
      };
      const armS = (a, dark) => {
        const el = rot(0, shY, a, 6.2), hd = rot(el[0], el[1], a - .45, 5.8);
        limb(c, [[0, shY], el, hd], 5.2, dark ? shade(L.top, -.2) : L.top);
        hand(c, hd[0], hd[1] + 1.2, L);
      };
      armS(legB * .9 * -1 + .05, true);
      leg(legB, bendB, true);
      leg(legA, bendA, false);
      rr(c, -6.6, y - 19.5 - bob * .5, 13.2, 6.5, 3); fs(c, L.pants);
      rr(c, -7.6, by, 15.2, 19.5, 6.5);
      const g = c.createLinearGradient(-8, by, 8, by + 19); g.addColorStop(0, shade(L.top, -.1)); g.addColorStop(.5, L.top); g.addColorStop(1, shade(L.top, .1)); fs(c, g);
      c.lineWidth = 1.2; c.strokeStyle = shade(L.top, -.3); c.beginPath(); c.moveTo(-6, by + 17); c.lineTo(6, by + 17); c.stroke();
      if ((L.topType || "tee") === "hoodie") { rr(c, -9, by - 1, 9, 8, 4); fs(c, shade(L.top, -.08)); }
      if (L.topType === "jacket") { rr(c, 1.5, by + 8, 5, 4.5, 1); c.fillStyle = shade(L.top, -.06); c.fill(); c.stroke(); c.beginPath(); c.moveTo(6.5, by + 2); c.lineTo(6.5, by + 16); c.stroke(); }
      rr(c, -2.8, by - 3.5, 5.6, 5, 2); fs(c, shade(L.skin, -.06), false);
      headSide(c, hy, L, st, t);
      armS(legA * .9 * -1 + .05, false);
      c.restore();
      return;
    }
    const back = face === "up", xs = x + (mv ? Math.sin(ph) * .5 : 0);
    legsFront(c, x, y, sw, L, back);
    if (!back) hairFrontBack(c, xs, hy, L);
    armsFront(c, xs, by + 3.8, back ? -sw : sw, L, back);
    torsoFront(c, xs, by, L, back);
    rr(c, xs - 3, by - 3.5, 6, 5, 2); fs(c, shade(L.skin, -.08), false);
    earsFront(c, xs, hy, L);
    if (back) { hairBackView(c, xs, hy, L); return; }
    headBase(c, xs, hy, L);
    faceFront(c, xs, hy, L, st, t);
    hairFront(c, xs, hy, L);
  }
  return { drawPerson, shade };
})();
