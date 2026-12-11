/* =====================================================================
   «Кем быть?» — мир: движок, сценарий, мини-игры.
   Тексты и пробы — в world-data.js. Этот файл подключается после него.
   ===================================================================== */
(() => {
"use strict";
const T = 32, INK = "#211e31";
const STORE = "kem-byt.world.v1", OLD_STORE = "kem-byt.interview.v1", PREFS = "kem-byt.world.prefs";
const DIRS = Object.keys(WORLD_DIRECTIONS);
Object.assign(SPECS, CAREER_TASKS);
const $ = id => document.getElementById(id);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const coarse = matchMedia("(pointer: coarse)").matches;
const esc = s => String(s ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- настройки и качество графики ---------------- */
const prefs = (() => { try { return { quality: "auto", sound: true, ...JSON.parse(localStorage.getItem(PREFS) || "{}") }; } catch (e) { return { quality: "auto", sound: true }; } })();
const savePrefs = () => { try { localStorage.setItem(PREFS, JSON.stringify(prefs)); } catch (e) {} };
function autoLevel() {
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (coarse && (cores <= 4 || mem <= 3)) return 0;
  if (coarse) return 1;
  if (cores <= 2 || mem <= 2) return 1;
  return 2;
}
let level = prefs.quality === "auto" ? autoLevel() : { low: 0, mid: 1, high: 2 }[prefs.quality] ?? 1;
const LEVEL_NAME = ["низкое", "среднее", "высокое"];

/* ---------------- звук ---------------- */
let ac = null;
function beep(f = 660, d = .08, type = "square", vol = .045) {
  if (!prefs.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
  } catch (e) {}
}
const chime = () => { beep(660, .08); setTimeout(() => beep(990, .12), 80); };
const blip = () => beep(520 + Math.random() * 160, .03, "triangle", .03);

/* ---------------- рисование: общие помощники ---------------- */
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); else c.rect(x, y, w, h); }
const H = {
  box(c, x, y, w, h, fill, r = 3, lw = 2) { rr(c, x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } },
  fill(c, x, y, w, h, fill, r = 0) { rr(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); },
  circle(c, x, y, r, fill, lw = 2) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.stroke(); } },
  dot(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); },
  shadow(c, x, y, rx, ry, a = .28) {
    c.save(); c.translate(x, y); c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(33,30,49,${a})`); g.addColorStop(1, "rgba(33,30,49,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, Math.PI * 2); c.fill(); c.restore();
  },
  glow(c, x, y, r, col) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); },
  sky(c, w, h, a, b) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); },
  phone(c, x, y, w, h, screen = "#2a2f4f") { H.box(c, x, y, w, h, "#1b1c26", 14, 2); H.fill(c, x + 5, y + 6, w - 10, h - 12, screen, 10); H.fill(c, x + w / 2 - 14, y + 9, 28, 5, "#1b1c26", 3); },
  wrap(c, text, x, y, maxW, lh) {
    const words = String(text).split(" "); let line = "", yy = y;
    for (const w of words) { const test = line ? line + " " + w : w; if (c.measureText(test).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = test; }
    if (line) c.fillText(line, x, yy);
  },
  hero(c, x, y, t) { H.shadow(c, x, y + 1, 9, 3); H.box(c, x - 7, y - 20, 14, 14, "#c9f47b", 4); H.circle(c, x, y - 26, 7, "#f3c9a0"); H.dot(c, x + 3, y - 27, 1.4, INK); H.fill(c, x - 6, y - 7, 4, 7, "#3a3d5c", 1); H.fill(c, x + 2, y - 7, 4, 7, "#3a3d5c", 1); },
  flag(c, x, y) { c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 34); c.stroke(); c.fillStyle = "#ff6b6b"; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x + 18, y - 28); c.lineTo(x, y - 22); c.fill(); c.stroke(); },
  icon(c, name, x, y, size = 20, opts) { KB_ICONS.draw(c, name, x, y, size, opts); },
  text(c, s, x, y, size = 10, col = INK, align = "center", weight = "bold") { c.fillStyle = col; c.font = `${weight} ${size}px system-ui, sans-serif`; c.textAlign = align; c.fillText(s, x, y); },
};

/* ---------------- персонажи ---------------- */
const drawPerson = KB_ART.drawPerson; // персонажи — в world-art.js

/* ---------------- мебель и предметы ---------------- */
function legs(c, r, col = "#6b4626") { H.box(c, r.x + 4, r.y + r.h - 12, 5, 12, col, 1, 1.5); H.box(c, r.x + r.w - 9, r.y + r.h - 12, 5, 12, col, 1, 1.5); }
function desk(c, r, top = "#c99a5c", h = 16) {
  H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 4, 6, .3); legs(c, r);
  H.box(c, r.x, r.y + r.h - h - 12, r.w, h, top, 4);
  H.fill(c, r.x + 3, r.y + r.h - h - 10, r.w - 6, 2, "rgba(255,255,255,.35)");
}
const FURN = {
  pc(c, r) {
    desk(c, r, "#8a6a4a"); const cx = r.x + r.w / 2, ty = r.y + r.h - 28;
    H.box(c, cx - 26, ty - 34, 52, 34, "#1f2237", 4); H.fill(c, cx - 22, ty - 30, 44, 26, "#1d5a8a", 2);
    [[0, 26, "#7dff9a"], [1, 18, "#4fd1ff"], [2, 30, "#ffd166"], [3, 14, "#7dff9a"]].forEach(([i, w, col]) => H.fill(c, cx - 18 + (i % 2) * 4, ty - 26 + i * 5, w, 2.2, col, 1));
    H.box(c, cx - 5, ty - 2, 10, 4, "#3b3f5a", 1, 1.5); H.box(c, cx - 22, ty + 3, 30, 6, "#d6d9e3", 2, 1.5); H.box(c, cx + 14, ty + 3, 8, 6, "#d6d9e3", 3, 1.5);
    H.box(c, r.x + 6, ty - 18, 12, 18, "#e9edf3", 3, 1.5); H.dot(c, r.x + 12, ty - 9, 2, "#7ee08f");
  },
  arcade(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .32);
    const x = r.x + r.w / 2 - 22, y = r.y - 30;
    H.box(c, x, y, 44, r.h + 30, "#5b2bb5", 5); H.box(c, x - 3, y - 6, 50, 14, "#ff4fa3", 4);
    H.text(c, "GAME", x + 22, y + 4, 8, "#fff");
    H.fill(c, x + 6, y + 12, 32, 22, "#22306b", 3); H.fill(c, x + 8, y + 28, 28, 4, "#3fae6a", 1); H.fill(c, x + 26, y + 22, 8, 6, "#3fae6a", 1); H.fill(c, x + 12, y + 20, 5, 7, "#c9f47b", 1); H.dot(c, x + 30, y + 16, 2, "#ffd166");
    H.box(c, x + 4, y + 38, 36, 10, "#7d52ea", 3, 1.5); H.circle(c, x + 13, y + 42, 3, "#ff6b6b", 1.2); H.circle(c, x + 30, y + 41, 2.5, "#ffd166", 1.2); H.circle(c, x + 35, y + 44, 2.5, "#4fd1ff", 1.2);
    H.box(c, r.x + r.w - 22, r.y + r.h - 16, 16, 14, "#3b3f5a", 4, 1.5); H.circle(c, r.x + r.w - 14, r.y + r.h - 18, 5, "#ff4fa3", 1.5);
  },
  phones(c, r) {
    desk(c, r, "#3b4166"); const ty = r.y + r.h - 28;
    for (let i = 0; i < 3; i++) { const x = r.x + 14 + i * 26; H.box(c, x, ty - 30, 18, 30, "#1b1c26", 4, 1.5); H.fill(c, x + 2, ty - 27, 14, 24, ["#4fd1ff", "#ff8fb8", "#c9f47b"][i], 2); }
    H.box(c, r.x + r.w - 26, ty - 14, 18, 14, "#e9edf3", 3, 1.5);
  },
  robotTable(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 6, .3); legs(c, r, "#3b3f5a");
    H.box(c, r.x, r.y + r.h - 34, r.w, 22, "#e9edf3", 4);
    c.strokeStyle = "rgba(79,120,200,.4)"; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(r.x + i * r.w / 6, r.y + r.h - 33); c.lineTo(r.x + i * r.w / 6, r.y + r.h - 13); c.stroke(); }
    const bx = r.x + r.w * .3, by = r.y + r.h - 30;
    H.box(c, bx - 9, by - 12, 18, 12, "#4fd1ff", 4, 1.5); H.circle(c, bx - 6, by, 3, "#3b3a4a", 1.2); H.circle(c, bx + 6, by, 3, "#3b3a4a", 1.2); H.dot(c, bx - 3, by - 7, 1.5, INK); H.dot(c, bx + 3, by - 7, 1.5, INK);
    H.box(c, r.x + r.w * .62, r.y + r.h - 32, 12, 10, "#c48a4a", 2, 1.5); H.box(c, r.x + r.w * .8, r.y + r.h - 33, 10, 12, "#c48a4a", 2, 1.5);
    H.flag(c, r.x + r.w - 8, r.y + r.h - 24);
  },
  easel(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .3);
    const cx = r.x + r.w * .4;
    c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.moveTo(cx - 18, r.y + r.h); c.lineTo(cx, r.y - 34); c.lineTo(cx + 18, r.y + r.h); c.stroke();
    c.strokeStyle = "#a8743f"; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 18, r.y + r.h); c.lineTo(cx, r.y - 34); c.lineTo(cx + 18, r.y + r.h); c.stroke();
    H.box(c, cx - 24, r.y - 30, 48, 40, "#2a2350", 2); H.text(c, "ФЕСТ", cx, r.y - 12, 10, "#ffd166", "center", "900"); H.circle(c, cx, r.y, 5, "#ff8fb8", 1.2);
    H.box(c, cx - 26, r.y + 10, 52, 4, "#a8743f", 1, 1.5);
    H.box(c, r.x + r.w - 26, r.y + r.h - 16, 20, 14, "#e9edf3", 3, 1.5); ["#ff6b6b", "#4fd1ff", "#ffd166"].forEach((col, i) => H.dot(c, r.x + r.w - 21 + i * 5, r.y + r.h - 10, 2, col));
  },
  tablet(c, r) {
    desk(c, r, "#f5f0ff"); const ty = r.y + r.h - 28;
    H.box(c, r.x + r.w / 2 - 22, ty - 6, 44, 30, "#1b1c26", 4, 1.5); H.fill(c, r.x + r.w / 2 - 19, ty - 3, 38, 24, "#fde7f0", 2);
    H.fill(c, r.x + r.w / 2 - 12, ty + 10, 24, 7, "#d6457f", 3);
    H.box(c, r.x + 8, ty - 20, 14, 18, "#7ee08f", 7, 1.5); c.strokeStyle = "#3fae6a"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(r.x + 15, ty - 2); c.lineTo(r.x + 15, ty - 24); c.stroke();
  },
  model(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 6, .3); legs(c, r);
    H.box(c, r.x, r.y + r.h - 30, r.w, 18, "#e8d3a8", 4);
    const mx = r.x + 10, my = r.y + r.h - 46;
    H.box(c, mx, my, r.w - 20, 20, "#f3ece2", 2, 1.5); H.fill(c, mx + 2, my + 2, (r.w - 24) * .4, 8, "#7fe0c3", 1);
    H.box(c, mx + 8, my + 10, 14, 7, "#7aa6ff", 2, 1.2); H.box(c, mx + r.w - 46, my + 9, 12, 8, "#ff8fb8", 2, 1.2);
  },
  animDesk(c, r) {
    desk(c, r, "#7a5a9a"); const ty = r.y + r.h - 28;
    H.box(c, r.x + 10, ty - 30, 46, 30, "#1f2237", 4); H.fill(c, r.x + 14, ty - 26, 38, 22, "#463a86", 2); H.dot(c, r.x + 33, ty - 12, 5, "#ff8fb8"); H.fill(c, r.x + 14, ty - 8, 38, 4, "#6c5bc4", 0);
    for (let i = 0; i < 3; i++) H.box(c, r.x + r.w - 30 + i * 4, ty - 16 + i * 2, 18, 14, "#fff", 1, 1);
  },
  board(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .3);
    H.box(c, r.x + 6, r.y + r.h - 14, 4, 14, "#9aa3b5", 1, 1.5); H.box(c, r.x + r.w - 10, r.y + r.h - 14, 4, 14, "#9aa3b5", 1, 1.5);
    H.box(c, r.x, r.y - 30, r.w, r.h + 18, "#ffffff", 4);
    ["#ffd166", "#ff8fb8", "#c9f47b", "#7dd3ff", "#ffb26b"].forEach((col, i) => H.box(c, r.x + 8 + (i % 3) * 26, r.y - 22 + Math.floor(i / 3) * 22, 20, 16, col, 2, 1.2));
    c.strokeStyle = "#e0703a"; c.lineWidth = 2; c.beginPath(); c.moveTo(r.x + 8, r.y + r.h - 22); c.lineTo(r.x + r.w - 8, r.y + r.h - 22); c.stroke();
  },
  kids(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .25);
    H.fill(c, r.x - 2, r.y + 4, r.w + 4, r.h - 4, "#c9f47b", 10); c.strokeStyle = INK; c.lineWidth = 2; rr(c, r.x - 2, r.y + 4, r.w + 4, r.h - 4, 10); c.stroke();
    H.box(c, r.x + 8, r.y + 10, 14, 14, "#ff6b6b", 3, 1.5); H.box(c, r.x + 12, r.y + 2, 14, 12, "#4fd1ff", 3, 1.5); H.box(c, r.x + 30, r.y + 14, 12, 12, "#ffd166", 3, 1.5);
    H.circle(c, r.x + r.w - 18, r.y + 22, 9, "#ff8fb8"); c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); c.arc(r.x + r.w - 18, r.y + 22, 5, 0, 3); c.stroke();
  },
  counter(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 4, 6, .3);
    H.box(c, r.x, r.y - 6, r.w, r.h + 6, "#e0703a", 4); H.box(c, r.x - 3, r.y - 12, r.w + 6, 8, "#f5f0ff", 3);
    H.box(c, r.x + r.w - 30, r.y - 26, 22, 14, "#2b2e45", 3, 1.5); H.fill(c, r.x + r.w - 27, r.y - 23, 16, 8, "#7ee08f", 1);
    H.box(c, r.x + 8, r.y - 24, 20, 12, "#ffffff", 2, 1.5); H.icon(c, "headphones", r.x + 18, r.y - 18, 11, { flat: true });
  },
  media(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .3);
    desk(c, { x: r.x + 18, y: r.y, w: r.w - 18, h: r.h }, "#3a4a7a");
    const cx = r.x + 12;
    c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, r.y + r.h); c.lineTo(cx, r.y - 26); c.stroke();
    c.beginPath(); c.arc(cx, r.y - 34, 11, 0, 7); c.lineWidth = 5; c.strokeStyle = "#fff"; c.stroke(); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke();
    H.box(c, r.x + r.w / 2 + 2, r.y + r.h - 44, 22, 16, "#1b1c26", 3, 1.5); H.circle(c, r.x + r.w / 2 + 13, r.y + r.h - 36, 5, "#3b3f5a", 1.2);
  },
  panel(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2, 6, .3);
    H.box(c, r.x + 6, r.y - 34, r.w - 12, r.h + 30, "#c9ced8", 4); H.box(c, r.x + 10, r.y - 30, r.w - 20, r.h + 22, "#e9edf3", 3, 1.5);
    for (let i = 0; i < 5; i++) { H.box(c, r.x + 16 + i * 14, r.y - 22, 10, 18, "#ffffff", 2, 1.2); H.fill(c, r.x + 18 + i * 14, r.y - 18, 6, 5, i === 2 ? "#ff6b6b" : "#3b3a4a", 1); }
    c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(r.x + r.w / 2, r.y + 2); c.lineTo(r.x + r.w / 2 - 7, r.y + 14); c.lineTo(r.x + r.w / 2 + 7, r.y + 14); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke(); H.text(c, "!", r.x + r.w / 2, r.y + 13, 8);
  },
  stove(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 6, .32);
    H.box(c, r.x, r.y - 14, r.w, r.h + 14, "#e9edf3", 4); H.box(c, r.x + 6, r.y + 2, r.w - 12, r.h - 8, "#3b3f5a", 3, 1.5);
    H.fill(c, r.x + 2, r.y - 12, r.w - 4, 10, "#2b2e45", 3);
    H.circle(c, r.x + r.w * .3, r.y - 7, 6, "#555a72", 1.2); H.circle(c, r.x + r.w * .7, r.y - 7, 6, "#555a72", 1.2);
    H.box(c, r.x + r.w * .55, r.y - 20, 26, 10, "#3b3a4a", 5, 1.5); H.box(c, r.x + r.w * .55 + 24, r.y - 17, 12, 4, "#3b3a4a", 2, 1.2);
    H.box(c, r.x + 6, r.y - 26, 16, 14, "#c0c6d4", 3, 1.5);
  },
  car(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 6, 7, .35);
    c.fillStyle = "#ffd166"; c.fillRect(r.x - 4, r.y + r.h - 6, r.w + 8, 4); c.fillStyle = INK; for (let i = 0; i < 6; i++) c.fillRect(r.x - 2 + i * (r.w + 4) / 6, r.y + r.h - 6, 6, 4);
    H.box(c, r.x + 2, r.y - 6, r.w - 4, r.h - 4, "#e05a4f", 8); H.box(c, r.x + 14, r.y - 18, r.w - 28, 16, "#bfe8ff", 6, 1.8);
    H.circle(c, r.x + 14, r.y + r.h - 8, 7, "#2b2b36"); H.circle(c, r.x + r.w - 14, r.y + r.h - 8, 7, "#2b2b36");
    H.dot(c, r.x + 14, r.y + r.h - 8, 2.5, "#c0c6d4"); H.dot(c, r.x + r.w - 14, r.y + r.h - 8, 2.5, "#c0c6d4");
    H.fill(c, r.x + 4, r.y + 4, 8, 5, "#fff3a8", 2);
  },
  workbench(c, r) {
    desk(c, r, "#c99a5c", 18); const ty = r.y + r.h - 30;
    H.box(c, r.x + 8, ty - 10, 34, 8, "#e8c48f", 2, 1.5); H.box(c, r.x + 12, ty - 18, 26, 8, "#e8c48f", 2, 1.5);
    H.box(c, r.x + r.w - 30, ty - 20, 18, 18, "#7aa36a", 2, 1.5); c.fillStyle = "#5a7a4a"; c.beginPath(); c.moveTo(r.x + r.w - 33, ty - 18); c.lineTo(r.x + r.w - 21, ty - 28); c.lineTo(r.x + r.w - 9, ty - 18); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.5; c.stroke();
    H.box(c, r.x + 46, ty - 4, 18, 4, "#9aa3b5", 1, 1.2);
  },
  /* холл и декор */
  door(c, r, o) {
    const d = WORLD_DIRECTIONS[o.dir];
    H.box(c, r.x - 4, r.y - 4, r.w + 8, r.h + 4, "#3a2a5a", 4);
    H.box(c, r.x, r.y, r.w, r.h, shade(d.door, -.1), 3);
    H.fill(c, r.x + 4, r.y + 4, r.w / 2 - 6, r.h - 10, shade(d.door, .12), 2); H.fill(c, r.x + r.w / 2 + 2, r.y + 4, r.w / 2 - 6, r.h - 10, shade(d.door, .05), 2);
    H.circle(c, r.x + r.w / 2 + 6, r.y + r.h / 2 + 4, 2.5, "#ffd166", 1.2);
    H.box(c, r.x - 10, r.y - 16, r.w + 20, 13, "#fffaf0", 4, 1.5);
    H.text(c, d.room, r.x + r.w / 2, r.y - 6.5, 7.5, INK);
  },
  exit(c, r) { H.box(c, r.x, r.y + 2, r.w, r.h, "#b0703a", 3); H.text(c, "НА ГЛАВНУЮ", r.x + r.w / 2, r.y + 15, 7, "#fff"); },
  back(c, r) { H.box(c, r.x, r.y + 2, r.w, r.h, "#b0703a", 3); H.text(c, "В ХОЛЛ", r.x + r.w / 2, r.y + 15, 8, "#fff"); },
  infoBoard(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 5, .3);
    H.box(c, r.x + r.w / 2 - 2, r.y, 4, r.h, "#6b4626", 1, 1.5);
    H.box(c, r.x - 6, r.y - 34, r.w + 12, 40, "#c9915a", 4); H.box(c, r.x - 2, r.y - 30, r.w + 4, 32, "#fffaf0", 2, 1.5);
    for (let i = 0; i < 4; i++) { H.circle(c, r.x + 4, r.y - 23 + i * 7, 2.5, ["#8a5cf6", "#4fd1ff", "#ffb26b", "#c9f47b"][i], 1); H.fill(c, r.x + 9, r.y - 24 + i * 7, r.w - 14, 2, "#9aa0ad"); }
  },
  vacBoard(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 5, .3);
    H.box(c, r.x + 6, r.y - 6, 4, r.h + 6, "#6b4626", 1, 1.5); H.box(c, r.x + r.w - 10, r.y - 6, 4, r.h + 6, "#6b4626", 1, 1.5);
    H.box(c, r.x - 4, r.y - 46, r.w + 8, 44, "#c9915a", 4); H.box(c, r.x, r.y - 42, r.w, 36, "#e9c99a", 2, 1.5);
    [["#fffaf0", -.06], ["#ffd6cf", .05], ["#fffaf0", -.03], ["#dff7c9", .06]].forEach(([col, rot], i) => { c.save(); c.translate(r.x + 9 + i * 13.5, r.y - 24); c.rotate(rot); H.box(c, -6, -14, 12, 26, col, 1, 1.2); H.fill(c, -4, -8, 8, 1.5, "#9aa0ad"); H.fill(c, -4, -4, 6, 1.5, "#9aa0ad"); H.fill(c, -4, 0, 8, 1.5, "#9aa0ad"); H.circle(c, 0, -13, 1.8, "#e05a4f", 1); c.restore(); });
  },
  cvDesk(c, r) {
    desk(c, r, "#e8d3a8"); const ty = r.y + r.h - 30;
    H.box(c, r.x + 12, ty - 22, 34, 22, "#2b2e45", 3); H.fill(c, r.x + 15, ty - 19, 28, 16, "#fffaf0", 1); for (let i = 0; i < 4; i++) H.fill(c, r.x + 18, ty - 16 + i * 3.5, 18 - i * 3, 1.5, "#9aa0ad");
    H.box(c, r.x + 8, ty + 1, 42, 4, "#3b3f5a", 2, 1.2);
    c.save(); c.translate(r.x + r.w - 20, ty - 4); c.rotate(.15); H.box(c, -9, -12, 18, 24, "#ffffff", 1, 1.2); H.fill(c, -6, -9, 6, 7, "#dfe6f5"); for (let i = 0; i < 3; i++) H.fill(c, -6, 0 + i * 3.5, 12, 1.4, "#9aa0ad"); c.restore();
    H.box(c, r.x + r.w - 40, ty + 2, 14, 3, "#ff6b6b", 1, 1);
  },
  infoBoardSmall(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 4, .3);
    H.box(c, r.x + r.w / 2 - 2, r.y - 4, 4, r.h + 4, "#6b4626", 1, 1.5);
    H.box(c, r.x - 6, r.y - 34, r.w + 12, 32, "#7a4ee8", 4); H.text(c, "1-я", r.x + r.w / 2, r.y - 20, 9, "#c9f47b", "center", "900"); H.text(c, "профессия", r.x + r.w / 2, r.y - 9, 6.5, "#fff", "center", "800");
  },
  sofa(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 4, 6, .3);
    H.box(c, r.x, r.y - 14, r.w, 18, "#7d52ea", 7); H.box(c, r.x + 2, r.y, r.w - 4, r.h - 2, "#9a74f2", 6);
    H.box(c, r.x - 4, r.y - 6, 9, r.h + 4, "#6c3ce0", 4); H.box(c, r.x + r.w - 5, r.y - 6, 9, r.h + 4, "#6c3ce0", 4);
    H.box(c, r.x + 10, r.y - 10, 14, 10, "#ffd166", 4, 1.5);
  },
  plant(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 4, .3);
    H.box(c, r.x + 3, r.y + r.h - 14, r.w - 6, 14, "#e07a5f", 3);
    const cx = r.x + r.w / 2, cy = r.y + r.h - 16;
    [[-8, -10, 8], [7, -12, 8], [0, -20, 9], [-4, -4, 7], [6, -3, 6]].forEach(([dx, dy, s]) => { c.save(); c.translate(cx + dx, cy + dy); c.rotate(dx * .06); c.beginPath(); c.ellipse(0, 0, s * .55, s, 0, 0, 7); c.fillStyle = dx > 0 ? "#3fae6a" : "#56c77d"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); c.restore(); });
  },
  sign(c, r) {
    H.box(c, r.x, r.y, r.w, r.h, "#2a1a5a", 6);
    H.text(c, "КЕМ", r.x + r.w / 2, r.y + 17, 12, "#c9f47b", "center", "900"); H.text(c, "БЫТЬ?", r.x + r.w / 2, r.y + 31, 12, "#ffd166", "center", "900");
  },
  poster(c, r, o) {
    const d = WORLD_DIRECTIONS[o.dir];
    H.box(c, r.x, r.y, r.w, r.h, "#fffaf0", 3);
    H.fill(c, r.x + 4, r.y + 4, r.w - 8, 10, d.color, 2);
    let fs = 7; c.font = `bold ${fs}px system-ui, sans-serif`; while (c.measureText(d.name.toUpperCase()).width > r.w - 12 && fs > 4) { fs -= .5; c.font = `bold ${fs}px system-ui, sans-serif`; }
    H.text(c, d.name.toUpperCase(), r.x + r.w / 2, r.y + 11.5, fs, INK);
    for (let i = 0; i < 3; i++) H.fill(c, r.x + 8, r.y + 20 + i * 6, r.w - 16 - i * 10, 2.5, "#c3c6d1");
    H.circle(c, r.x + 8, r.y + 4, 2, "#e05a4f", 1); H.circle(c, r.x + r.w - 8, r.y + 4, 2, "#e05a4f", 1);
  },
  rack(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 4, .3);
    H.box(c, r.x, r.y - 44, r.w, r.h + 44, "#2b2f45", 3);
    for (let i = 0; i < 5; i++) { H.fill(c, r.x + 3, r.y - 40 + i * 11, r.w - 6, 8, "#3b4166", 1); H.dot(c, r.x + 6, r.y - 36 + i * 11, 1.3, i % 2 ? "#7dff9a" : "#4fd1ff"); H.dot(c, r.x + 10, r.y - 36 + i * 11, 1.3, "#ffd166"); }
  },
  cooler(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 4, .3);
    H.box(c, r.x + 2, r.y - 20, r.w - 4, r.h + 20, "#e9edf3", 4); H.box(c, r.x + 4, r.y - 40, r.w - 8, 20, "rgba(120,200,255,.75)", 8);
    H.fill(c, r.x + 7, r.y - 36, 3, 12, "rgba(255,255,255,.7)", 2); H.box(c, r.x + r.w / 2 - 3, r.y - 12, 6, 4, "#4fd1ff", 1, 1.2);
  },
  balloons(c, r) {
    const cx = r.x + r.w / 2, base = r.y + r.h;
    H.shadow(c, cx, base, 10, 3, .25);
    [["#ff6b9a", -7, -52], ["#ffd166", 6, -58], ["#7dd3ff", 0, -44], ["#c9f47b", 9, -42]].forEach(([col, dx, dy]) => {
      c.strokeStyle = "rgba(33,30,49,.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, base - 2); c.quadraticCurveTo(cx + dx * .5, base + dy * .5, cx + dx, base + dy + 8); c.stroke();
      c.beginPath(); c.ellipse(cx + dx, base + dy, 6.5, 8, 0, 0, 7); c.fillStyle = col; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke();
      c.fillStyle = "rgba(255,255,255,.55)"; c.beginPath(); c.ellipse(cx + dx - 2, base + dy - 3, 1.6, 2.4, -.4, 0, 7); c.fill();
    });
    H.box(c, cx - 4, base - 5, 8, 5, "#a8743f", 1.5, 1.5);
  },
  speaker(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 4, .3);
    H.box(c, r.x + 2, r.y - 30, r.w - 4, r.h + 30, "#2b2e45", 4);
    H.circle(c, r.x + r.w / 2, r.y - 18, 6, "#3b3f5a", 1.5); H.circle(c, r.x + r.w / 2, r.y - 18, 2.5, "#555a72", 1); H.circle(c, r.x + r.w / 2, r.y - 3, 4, "#3b3f5a", 1.5);
  },
  tires(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 4, .32);
    for (let i = 0; i < 3; i++) { const y = r.y + r.h - 6 - i * 9; c.beginPath(); c.ellipse(r.x + r.w / 2, y, r.w / 2, 6, 0, 0, 7); c.fillStyle = "#2b2b36"; c.fill(); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.ellipse(r.x + r.w / 2, y - 1, r.w / 4, 2.5, 0, 0, 7); c.fillStyle = "#555a72"; c.fill(); }
  },
  crates(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 3, 4, .3);
    H.box(c, r.x, r.y - 10, r.w, r.h + 10, "#c48a4a", 2); H.box(c, r.x + 3, r.y - 26, r.w - 8, 16, "#d9a062", 2);
    c.strokeStyle = "rgba(33,30,49,.45)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(r.x + 2, r.y - 2); c.lineTo(r.x + r.w - 2, r.y - 2); c.moveTo(r.x + 5, r.y - 18); c.lineTo(r.x + r.w - 7, r.y - 18); c.stroke();
  },
  bigPlant(c, r) { FURN.plant(c, { x: r.x - 4, y: r.y - 10, w: r.w + 8, h: r.h + 10 }); FURN.plant(c, { x: r.x + 2, y: r.y - 2, w: r.w - 4, h: r.h + 2 }); },
  shelf(c, r) {
    H.shadow(c, r.x + r.w / 2, r.y + r.h, r.w / 2 + 2, 4, .3);
    H.box(c, r.x, r.y - 40, r.w, r.h + 40, "#a8743f", 3);
    for (let i = 0; i < 3; i++) H.fill(c, r.x + 2, r.y - 26 + i * 18, r.w - 4, 2, INK);
    [["#4fd1ff", 4, -38], ["#ff8fb8", 14, -38], ["#ffd166", 6, -20], ["#7ee08f", 18, -20], ["#a98bff", 8, -2]].forEach(([col, dx, dy]) => H.box(c, r.x + dx, r.y + dy, 8, 11, col, 1, 1.2));
  },
};

/* ---------------- комнаты ---------------- */
const THEMES = {
  hall:   { floor: "tiles",   a: "#efe7ff", b: "#e1d4fb", wall: "#6c3ce0", wall2: "#7a4ee8", base: "#4a23a8", ambient: [30, 15, 70, .22] },
  code:   { floor: "tech",    a: "#2f3654", b: "#272d48", line: "rgba(79,209,255,.16)", wall: "#2d3a66", wall2: "#33437c", base: "#1b2444", ambient: [5, 10, 35, .5] },
  design: { floor: "herring", a: "#f3dcb8", b: "#e7c99c", wall: "#e07aa6", wall2: "#e78ab2", base: "#b4467a", ambient: [60, 20, 50, .15] },
  people: { floor: "carpet",  a: "#f6c79e", b: "#eeb688", wall: "#e2774a", wall2: "#e8875e", base: "#b04f28", ambient: [60, 25, 10, .17] },
  craft:  { floor: "planks",  a: "#e5c08a", b: "#d8b178", wall: "#9a5b34", wall2: "brick", base: "#5e3820", ambient: [40, 20, 5, .26] },
};
const SLOTS = [
  { rect: [1.2, 2.3, 3, 1.25], spot: [2.7, 4.15] },
  { rect: [10.8, 2.3, 3, 1.25], spot: [12.3, 4.15] },
  { rect: [1.0, 6.7, 2.6, 1.6], spot: [4.25, 7.7] },
  { rect: [11.4, 6.7, 2.6, 1.6], spot: [10.75, 7.7] },
];
const R = (x, y, w, h) => ({ x: x * T, y: y * T, w: w * T, h: h * T });
const P2 = (x, y) => ({ x: x * T, y: y * T });

function buildRoom(id) {
  const room = { id, theme: THEMES[id], objs: [], lights: [], dust: [] };
  const add = o => { o.rect = R(...o.rect); o.spot = o.spot ? P2(...o.spot) : null; room.objs.push(o); return o; };
  if (id === "hall") {
    room.w = 18; room.h = 11; room.spawn = P2(9, 9.4);
    [3.5, 7, 11, 14.5].forEach((cx, i) => add({ id: "door_" + DIRS[i], kind: "door", dir: DIRS[i], name: WORLD_DIRECTIONS[DIRS[i]].room, rect: [cx - .8, .55, 1.6, 1.75], spot: [cx, 2.9], draw: "door", wall: true }));
    add({ id: "sign", kind: "info", name: "Вывеска", rect: [8.15, .45, 1.7, 1.25], spot: [9, 2.9], draw: "sign", wall: true, text: HALL_TEXT.formula });
    add({ id: "npc_sasha", kind: "npc", who: "sasha", name: "Саша", rect: [8.55, 5.15, .9, .6], spot: [9, 6.45], solid: true, face: "down" });
    add({ id: "car_vacancies", kind: "career", task: "vacancies", name: "Доска вакансий", rect: [1.1, 5.5, 1.9, .55], spot: [2.05, 6.75], draw: "vacBoard", solid: true });
    add({ id: "car_cv", kind: "career", task: "cv", name: "Стол для резюме", rect: [14.6, 5.4, 2.2, .9], spot: [15.7, 6.95], draw: "cvDesk", solid: true });
    add({ id: "board", kind: "info", name: "Стенд о проекте", rect: [16.4, 7.7, 1, .45], spot: [15.9, 8.6], draw: "infoBoardSmall", solid: true, text: HALL_TEXT.board });
    add({ id: "plant1", kind: "deco", rect: [.6, 9.2, .9, .8], draw: "plant", solid: true });
    add({ id: "plant2", kind: "deco", rect: [16.5, 9.2, .9, .8], draw: "plant", solid: true });
    add({ id: "plant3", kind: "deco", rect: [5.1, 2.35, .8, .6], draw: "plant", solid: true });
    add({ id: "plant4", kind: "deco", rect: [12.1, 2.35, .8, .6], draw: "plant", solid: true });
    add({ id: "cooler", kind: "deco", rect: [.6, 7.6, .8, .6], draw: "cooler", solid: true });
    add({ id: "exit", kind: "exit", name: "Выход", rect: [8.2, 10.3, 1.6, .7], spot: [9, 10.1], draw: "exit", flat: true });
    room.lights = [{ x: 5 * T, y: 5.5 * T, r: 150, col: "rgba(255,220,170,.10)" }, { x: 13 * T, y: 5.5 * T, r: 150, col: "rgba(255,220,170,.10)" }, { x: 9 * T, y: 8 * T, r: 150, col: "rgba(255,230,190,.08)" }, { x: 9 * T, y: 3.5 * T, r: 120, col: "rgba(201,244,123,.08)" }];
  } else {
    const d = WORLD_DIRECTIONS[id];
    room.w = 15; room.h = 11; room.spawn = P2(7.5, 9.5);
    ROOM_SPECS[id].forEach((sid, i) => {
      const sl = SLOTS[i], sp = SPECS[sid];
      add({ id: "st_" + sid, kind: "station", spec: sid, name: sp.station, rect: sl.rect, spot: sl.spot, draw: sp.furniture, solid: true });
    });
    add({ id: "npc_" + d.mentor, kind: "npc", who: d.mentor, name: WORLD_PEOPLE[d.mentor].name, rect: [7.05, 4.65, .9, .6], spot: [7.5, 5.95], solid: true, face: "down" });
    add({ id: "poster", kind: "info", name: "Плакат", dir: id, rect: [6.35, .5, 2.3, 1.35], spot: [7.5, 2.9], draw: "poster", wall: true, text: d.poster });
    add({ id: "back", kind: "back", name: "Дверь в холл", rect: [6.7, 10.3, 1.6, .7], spot: [7.5, 10.1], draw: "back", flat: true });
    add({ id: "plantA", kind: "deco", rect: [.6, 9.2, .9, .8], draw: "plant", solid: true });
    add({ id: "plantB", kind: "deco", rect: [13.5, 9.2, .9, .8], draw: "plant", solid: true });
    add({ id: "shelfA", kind: "deco", rect: [4.7, 2.35, .9, .55], draw: "shelf", solid: true });
    const dec = { code: ["rack", "cooler"], design: ["bigPlant", "plant"], people: ["balloons", "speaker"], craft: ["tires", "crates"] }[id];
    add({ id: "decL", kind: "deco", rect: [.55, 4.4, .8, .7], draw: dec[0], solid: true });
    add({ id: "decR", kind: "deco", rect: [13.65, 4.6, .8, .7], draw: dec[1], solid: true });
    room.window = R(10.95, .45, 2.1, 1.3);
    room.lights = [{ x: 4.2 * T, y: 5.8 * T, r: 140, col: "rgba(255,215,160,.10)" }, { x: 10.8 * T, y: 5.8 * T, r: 140, col: "rgba(255,215,160,.10)" }, { x: 11.2 * T, y: 4.4 * T, r: 120, col: "rgba(200,230,255,.10)" }, { x: 7.5 * T, y: 9.2 * T, r: 90, col: "rgba(255,230,190,.06)" }];
    if (id === "code") ROOM_SPECS.code.forEach((s, i) => { const sl = SLOTS[i]; room.lights.push({ x: (sl.rect[0] + sl.rect[2] / 2) * T, y: (sl.rect[1] + .2) * T, r: 70, col: "rgba(79,209,255,.18)", flicker: true }); });
    if (id === "craft") room.sparks = { x: (SLOTS[0].rect[0] + 1.5) * T, y: (SLOTS[0].rect[1] - .3) * T };
  }
  room.LW = room.w * T; room.LH = room.h * T;
  room.walls = [R(0, 0, room.w, 2.25), R(0, 0, .45, room.h), R(room.w - .45, 0, .45, room.h), R(0, room.h - .45, room.w, .45)];
  room.solids = [...room.walls, ...room.objs.filter(o => o.solid).map(o => o.rect)];
  room.grid = null;
  return room;
}
const ROOMS = {};
const getRoom = id => ROOMS[id] || (ROOMS[id] = buildRoom(id));

/* декор пола и стен (рисуется один раз в кэш) */
const RUGS = { hall: ["#7a4ee8", "#c9f47b"], code: ["#24406e", "#4fd1ff"], design: ["#ffd166", "#ff8fb8"], people: ["#7a4ee8", "#ffd166"], craft: ["#a8432e", "#ffd166"] };
function rug(c, x, y, w, h, a, b) {
  H.shadow(c, x + w / 2, y + h / 2 + 2, w / 2 + 6, h / 2 + 4, .12);
  rr(c, x, y, w, h, 14); c.fillStyle = a; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
  rr(c, x + 6, y + 6, w - 12, h - 12, 10); c.lineWidth = 2.5; c.strokeStyle = b; c.stroke();
  c.fillStyle = b; for (let i = 0; i < Math.floor((w - 40) / 18); i++) { const px = x + 24 + i * 18, py = y + h / 2; c.beginPath(); c.moveTo(px, py - 5); c.lineTo(px + 5, py); c.lineTo(px, py + 5); c.lineTo(px - 5, py); c.closePath(); c.fill(); }
  c.strokeStyle = shade(a, .3); c.lineWidth = 1.2; for (let i = 0; i < w; i += 6) { c.beginPath(); c.moveTo(x + i + 3, y + h); c.lineTo(x + i + 3, y + h + 3); c.moveTo(x + i + 3, y); c.lineTo(x + i + 3, y - 3); c.stroke(); }
}
function frame(c, x, y, w, h, draw) { H.box(c, x - 3, y - 3, w + 6, h + 6, "#8a5a2b", 2); H.fill(c, x, y, w, h, "#fffaf0"); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(c, x, y, w, h); c.restore(); c.strokeStyle = INK; c.lineWidth = 1.5; c.strokeRect(x, y, w, h); }
function drawFloorDecor(c, room) {
  const [a, b] = RUGS[room.id];
  if (room.id === "hall") {
    rr(c, 8.35 * T, 6.9 * T, 1.3 * T, 3.6 * T, 6); c.fillStyle = "#a8432e"; c.fill(); c.lineWidth = 2; c.strokeStyle = INK; c.stroke();
    c.strokeStyle = "#ffd166"; c.lineWidth = 2; c.strokeRect(8.5 * T, 7.05 * T, 1 * T, 3.3 * T);
    rug(c, 6.2 * T, 4.85 * T, 5.6 * T, 2.1 * T, a, b);
  } else rug(c, (room.w / 2 - 2.4) * T, 4.95 * T, 4.8 * T, 1.85 * T, a, b);
  if (room.id === "code") {
    c.lineWidth = 2.2; c.strokeStyle = "#11162b";
    [[2.7, 3.6, 1.2, 2.6], [12.3, 3.6, 13.8, 2.6], [2.3, 8.3, .8, 9.5], [12.7, 8.3, 14.2, 9.6]].forEach(([x1, y1, x2, y2]) => { c.beginPath(); c.moveTo(x1 * T, y1 * T); c.bezierCurveTo(x1 * T, (y1 + .8) * T, x2 * T, (y2 + .5) * T, x2 * T, y2 * T); c.stroke(); });
    H.fill(c, 6.6 * T, 9.3 * T, 1.8 * T, .45 * T, "#1e2440", 3); c.strokeStyle = "#3b4a7a"; c.lineWidth = 1; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(6.7 * T + i * 7, 9.35 * T); c.lineTo(6.7 * T + i * 7, 9.7 * T); c.stroke(); }
  }
  if (room.id === "design") [["#ff8fb8", 3.4, 9.3], ["#7dd3ff", 11.2, 9.6], ["#ffd166", 5.2, 4.3], ["#c9f47b", 9.4, 3.2]].forEach(([col, x, y]) => { c.fillStyle = col; c.globalAlpha = .8; c.beginPath(); c.arc(x * T, y * T, 6, 0, 7); c.arc(x * T + 7, y * T + 3, 3, 0, 7); c.arc(x * T - 5, y * T + 4, 2, 0, 7); c.fill(); c.globalAlpha = 1; });
  if (room.id === "people") { c.fillStyle = "rgba(255,255,255,.35)"; for (let i = 0; i < 26; i++) { c.save(); c.translate((1.5 + (i * 2.9) % 12) * T, (3 + (i * 1.7) % 7) * T); c.rotate(i); c.fillStyle = ["#ff6b9a", "#ffd166", "#7dd3ff", "#c9f47b"][i % 4]; c.fillRect(-2, -1, 4, 2); c.restore(); } }
  if (room.id === "craft") {
    c.fillStyle = "rgba(40,30,20,.22)"; c.beginPath(); c.ellipse(3 * T, 9.4 * T, 22, 8, .2, 0, 7); c.fill();
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? "#ffd166" : INK; c.beginPath(); c.moveTo(.9 * T + i * 10, 8.55 * T); c.lineTo(.9 * T + i * 10 + 10, 8.55 * T); c.lineTo(.9 * T + i * 10 + 4, 8.75 * T); c.lineTo(.9 * T + i * 10 - 6, 8.75 * T); c.fill(); }
  }
}
function drawWallDecor(c, room) {
  const id = room.id;
  if (id === "hall") {
    frame(c, 1.0 * T, .45 * T, 1.2 * T, .9 * T, (c, x, y, w, h) => { c.fillStyle = "#bfe8ff"; c.fillRect(x, y, w, h); c.fillStyle = "#7ee08f"; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x + w * .4, y + h * .4); c.lineTo(x + w * .7, y + h * .7); c.lineTo(x + w, y + h * .3); c.lineTo(x + w, y + h); c.fill(); H.dot(c, x + w * .78, y + h * .28, 4, "#ffd166"); });
    frame(c, 15.9 * T, .45 * T, 1.3 * T, .9 * T, (c, x, y, w, h) => { c.fillStyle = "#ffe7a8"; c.fillRect(x, y, w, h); H.text(c, "1-я", x + w / 2, y + h / 2, 10, "#7a4ee8", "center", "900"); H.text(c, "ПРОФЕССИЯ", x + w / 2, y + h / 2 + 10, 6, INK, "center", "800"); });
    const cx = 12.75 * T, cy = .95 * T; H.circle(c, cx, cy, 12, "#fffaf0", 2); c.strokeStyle = INK; c.lineWidth = 1.8; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 8); c.moveTo(cx, cy); c.lineTo(cx + 6, cy + 2); c.stroke(); for (let i = 0; i < 12; i++) { const a2 = i * Math.PI / 6; H.dot(c, cx + Math.cos(a2) * 9.5, cy + Math.sin(a2) * 9.5, .9, INK); }
    for (const x of [2.1, 5.3, 12.0, 16.0]) { H.fill(c, x * T - 5, 1.55 * T, 10, 6, "#ffd166", 2); H.glow(c, x * T, 1.6 * T, 18, "rgba(255,220,140,.35)"); }
    return;
  }
  const sx = 9.0 * T, sy = .45 * T, sw = 1.7 * T, sh = 1.15 * T;
  if (id === "code") {
    H.box(c, sx, sy, sw, sh, "#141a33", 6); H.glow(c, sx + sw / 2, sy + sh / 2, 34, "rgba(79,209,255,.35)");
    H.text(c, "</>", sx + sw / 2, sy + sh / 2 + 6, 18, "#4fd1ff", "center", "900");
    c.fillStyle = "rgba(79,209,255,.85)"; c.fillRect(.45 * T, 2.05 * T - 2, room.LW - .9 * T, 2);
  }
  if (id === "design") {
    frame(c, sx, sy + 4, sw * .45, sh * .7, (c, x, y, w, h) => { c.fillStyle = "#ffd166"; c.fillRect(x, y, w, h); H.dot(c, x + w * .4, y + h * .45, 7, "#ff6b9a"); c.fillStyle = "#4fd1ff"; c.fillRect(x + w * .5, y + h * .5, w * .4, h * .35); });
    frame(c, sx + sw * .55, sy, sw * .45, sh * .85, (c, x, y, w, h) => { c.fillStyle = "#7a4ee8"; c.fillRect(x, y, w, h); c.strokeStyle = "#c9f47b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 3, y + h - 6); c.bezierCurveTo(x + w * .3, y + 4, x + w * .7, y + h, x + w - 3, y + 6); c.stroke(); });
    ["#ff6b9a", "#ffd166", "#7ee08f", "#4fd1ff", "#a98bff"].forEach((col, i) => H.box(c, 1.3 * T + i * 14, 1.55 * T, 11, 8, col, 2, 1.2));
  }
  if (id === "people") {
    c.strokeStyle = INK; c.lineWidth = 1.2; c.beginPath(); c.moveTo(.5 * T, .3 * T); for (let x = .5; x <= room.w - .5; x += 1) c.quadraticCurveTo((x + .5) * T, .75 * T, (x + 1) * T, .3 * T); c.stroke();
    for (let x = .7, i = 0; x < room.w - .6; x += .5, i++) { const yy = .3 * T + Math.abs(Math.sin((x - .5) * Math.PI)) * 9; c.fillStyle = ["#ff6b9a", "#ffd166", "#7dd3ff", "#c9f47b"][i % 4]; c.beginPath(); c.moveTo(x * T - 5, yy); c.lineTo(x * T + 5, yy); c.lineTo(x * T, yy + 10); c.closePath(); c.fill(); c.lineWidth = 1; c.stroke(); }
    H.box(c, sx, sy + 8, sw, sh - 6, "#c9915a", 4);
    [[6, 14, -.1], [26, 12, .12], [16, 24, .05]].forEach(([dx, dy, rot]) => { c.save(); c.translate(sx + dx + 8, sy + dy + 8); c.rotate(rot); H.box(c, -8, -8, 16, 18, "#fff", 1, 1.2); H.fill(c, -6, -6, 12, 10, ["#ffb26b", "#7dd3ff", "#c9f47b"][Math.round(dx / 10) % 3]); c.restore(); });
  }
  if (id === "craft") {
    H.box(c, sx, sy, sw, sh, "#d9b98a", 4);
    c.fillStyle = "rgba(33,30,49,.3)"; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) c.fillRect(sx + 6 + i * 7.5, sy + 5 + j * 9, 1.6, 1.6);
    H.box(c, sx + 8, sy + 6, 4, 22, "#8a5a2b", 1, 1.2); H.box(c, sx + 4, sy + 4, 12, 6, "#9aa3b5", 2, 1.2);
    H.box(c, sx + 22, sy + 6, 5, 24, "#9aa3b5", 2, 1.2); H.circle(c, sx + 24.5, sy + 6, 4, "#9aa3b5", 1.2);
    H.box(c, sx + 34, sy + 10, 14, 5, "#9aa3b5", 1, 1.2); H.box(c, sx + 46, sy + 8, 6, 9, "#e05a4f", 2, 1.2);
    c.fillStyle = "#ffd166"; c.beginPath(); c.moveTo(6.0 * T, .5 * T); c.lineTo(5.55 * T, 1.25 * T); c.lineTo(6.45 * T, 1.25 * T); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 1.8; c.stroke(); H.text(c, "!", 6 * T, 1.15 * T, 13, INK, "center", "900");
  }
}
/* статический слой: пол и стены */
function drawStatic(c, room) {
  const th = room.theme, W = room.LW, Hh = room.LH, wallH = 2.25 * T;
  c.fillStyle = th.a; c.fillRect(0, 0, W, Hh);
  if (th.floor === "tiles") { for (let y = wallH; y < Hh; y += 32) for (let x = 0; x < W; x += 32) if (((x + y) / 32) % 2 < 1) { c.fillStyle = th.b; c.fillRect(x, y, 32, 32); } c.strokeStyle = "rgba(108,60,224,.08)"; c.lineWidth = 1; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, wallH); c.lineTo(x, Hh); c.stroke(); } }
  if (th.floor === "tech") { for (let y = wallH; y < Hh; y += 32) for (let x = 0; x < W; x += 32) { c.fillStyle = ((x + y) / 32) % 2 < 1 ? th.a : th.b; c.fillRect(x, y, 32, 32); } c.strokeStyle = th.line; c.lineWidth = 1; for (let x = 0; x <= W; x += 32) { c.beginPath(); c.moveTo(x, wallH); c.lineTo(x, Hh); c.stroke(); } for (let y = wallH; y <= Hh; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = "rgba(79,209,255,.35)"; c.lineWidth = 2; c.beginPath(); c.moveTo(7.5 * T, Hh); c.lineTo(7.5 * T, 6.5 * T); c.lineTo(4.25 * T, 6.5 * T); c.moveTo(7.5 * T, 6.5 * T); c.lineTo(10.75 * T, 6.5 * T); c.stroke(); }
  if (th.floor === "herring") { for (let y = wallH; y < Hh; y += 12) for (let x = -24; x < W; x += 48) { const o = ((y / 12) % 2) * 24; c.fillStyle = ((x + o) / 24) % 4 < 2 ? th.a : th.b; c.fillRect(x + o, y, 24, 12); c.strokeStyle = "rgba(150,100,50,.18)"; c.strokeRect(x + o, y, 24, 12); } }
  if (th.floor === "carpet") { c.fillStyle = th.b; for (let y = wallH; y < Hh; y += 24) for (let x = 0; x < W; x += 24) { c.beginPath(); c.arc(x + 12, y + 12, 3, 0, 7); c.fill(); } }
  if (th.floor === "planks") { c.strokeStyle = "rgba(120,75,30,.28)"; c.lineWidth = 1; for (let y = wallH; y < Hh; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); const off = ((y / 16) % 3) * 30; for (let x = off; x < W; x += 90) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } for (let i = 0; i < 40; i++) { c.fillStyle = "rgba(120,75,30,.12)"; c.fillRect((i * 97) % W, wallH + (i * 53) % (Hh - wallH), 10, 1.5); } }
  drawFloorDecor(c, room);
  // мягкая тень у стен
  let g = c.createLinearGradient(0, wallH, 0, wallH + 26); g.addColorStop(0, "rgba(20,10,40,.28)"); g.addColorStop(1, "rgba(20,10,40,0)"); c.fillStyle = g; c.fillRect(0, wallH, W, 26);
  g = c.createLinearGradient(.45 * T, 0, .45 * T + 20, 0); g.addColorStop(0, "rgba(20,10,40,.22)"); g.addColorStop(1, "rgba(20,10,40,0)"); c.fillStyle = g; c.fillRect(.45 * T, wallH, 20, Hh);
  g = c.createLinearGradient(W - .45 * T, 0, W - .45 * T - 20, 0); g.addColorStop(0, "rgba(20,10,40,.22)"); g.addColorStop(1, "rgba(20,10,40,0)"); c.fillStyle = g; c.fillRect(W - .45 * T - 20, wallH, 20, Hh);
  // стена
  c.fillStyle = th.wall; c.fillRect(0, 0, W, wallH);
  if (th.wall2 === "brick") { for (let y = 0; y < wallH - 8; y += 10) for (let x = -20; x < W; x += 28) { const o = ((y / 10) % 2) * 14; H.fill(c, x + o + 1, y + 1, 26, 8, ((x + y) % 3) ? "#a8653c" : "#93532e", 1); } }
  else { c.fillStyle = th.wall2; for (let x = 0; x < W; x += 28) c.fillRect(x, 0, 14, wallH); }
  g = c.createLinearGradient(0, 0, 0, wallH); g.addColorStop(0, "rgba(0,0,0,.18)"); g.addColorStop(.25, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(255,255,255,.06)"); c.fillStyle = g; c.fillRect(0, 0, W, wallH);
  c.fillStyle = th.base; c.fillRect(0, wallH - 8, W, 8); c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, wallH - 8, W, 1.5);
  c.fillStyle = INK; c.fillRect(0, wallH - 1.5, W, 1.5);
  drawWallDecor(c, room);
  if (room.window) {
    const w = room.window;
    H.box(c, w.x - 3, w.y - 3, w.w + 6, w.h + 6, "#fffaf0", 4);
    const sg = c.createLinearGradient(0, w.y, 0, w.y + w.h); sg.addColorStop(0, "#8fd3ff"); sg.addColorStop(1, "#dff3ff"); c.fillStyle = sg; c.fillRect(w.x, w.y, w.w, w.h);
    c.fillStyle = "rgba(255,255,255,.85)"; c.beginPath(); c.arc(w.x + 14, w.y + w.h - 8, 6, 0, 7); c.arc(w.x + 22, w.y + w.h - 10, 7, 0, 7); c.arc(w.x + 30, w.y + w.h - 8, 5, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(w.x, w.y, w.w, w.h); c.beginPath(); c.moveTo(w.x + w.w / 2, w.y); c.lineTo(w.x + w.w / 2, w.y + w.h); c.moveTo(w.x, w.y + w.h / 2); c.lineTo(w.x + w.w, w.y + w.h / 2); c.stroke();
    H.fill(c, w.x - 6, w.y + w.h + 2, w.w + 12, 4, "#fffaf0", 2);
  }
  if (room.id === "hall") { for (let i = 0; i < 3; i++) { const x = (4 + i * 5) * T; H.fill(c, x - 18, 2, 36, 6, "#fffaf0", 3); } }
  // рамка
  c.fillStyle = INK; c.fillRect(0, 0, .45 * T, Hh); c.fillRect(W - .45 * T, 0, .45 * T, Hh); c.fillRect(0, Hh - .45 * T, W, .45 * T);
}

/* ---------------- состояние ---------------- */
const fresh = () => ({
  v: 1, resume: null, room: "hall", pos: null, talked: {}, probas: {}, recommended: null, target: null, mode: "undecided", started: Date.now(), finished: false,
});
let S = fresh();
function load() { try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); if (s && s.v === 1 && s.resume) return s; } catch (e) {} return null; }
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(() => { try { S.pos = { x: P.x, y: P.y }; S.room = room.id; localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) {} }, 200); }

const HEROES = [
  { skin: "#f3c9a0", hair: "#4b2e1f", hairStyle: "short", top: "#c9f47b", topType: "hoodie", pants: "#3a3d5c", shoes: "#211e31", eyes: "#3a2618" },
  { skin: "#f6d0b4", hair: "#2b1d18", hairStyle: "pony", top: "#7dd3ff", topType: "tee", print: "#fffaf0", pants: "#2f3150", shoes: "#ffffff", eyes: "#3a2618" },
  { skin: "#c98a5e", hair: "#1d1b26", hairStyle: "curly", top: "#ffd166", topType: "tee", print: "#ff6b6b", pants: "#3b3360", shoes: "#211e31", eyes: "#2a1a10" },
  { skin: "#eab995", hair: "#c9893a", hairStyle: "bob", top: "#ff8fb8", topType: "hoodie", pants: "#2b2e45", shoes: "#ffffff", eyes: "#3a5a7a" },
];

/* ---------------- холст, камера, ввод ---------------- */
const cv = $("cv"), ctx = cv.getContext("2d");
const lightCv = document.createElement("canvas"), lctx = lightCv.getContext("2d");
let room = getRoom("hall");
let scale = 1, rs = 1, dpr = 1, viewW = 480, viewH = 352, camX = 0, camY = 0;
let staticCv = null, sprites = new Map(), vignette = null;
const P = { x: 9 * T, y: 9.4 * T, face: "up", walk: 0, moving: false };
const keys = {};
let route = [], target = null, pending = null, stuck = 0, cur = null, busy = false, t = 0;
let fadeA = 0;

function fit() {
  const st = $("stage");
  const aw = Math.max(200, st.clientWidth - 8), ah = Math.max(160, st.clientHeight - 8);
  const fitS = Math.min(aw / room.LW, ah / room.LH);
  const portrait = ah > aw * 1.15;
  const zoomS = portrait ? Math.min(aw / (7 * T), ah / (6.5 * T)) : Math.min(aw / (9.5 * T), ah / (7 * T));
  let s = fitS < 1.05 ? Math.max(fitS, Math.min(zoomS, portrait ? 1.9 : 1.35)) : fitS;
  scale = clamp(s, .5, 3);
  viewW = Math.min(room.LW, aw / scale); viewH = Math.min(room.LH, ah / scale);
  dpr = Math.min(window.devicePixelRatio || 1, [1, 1.5, 2][level]);
  rs = Math.min(scale * dpr, 4.5);
  cv.style.width = Math.floor(viewW * scale) + "px"; cv.style.height = Math.floor(viewH * scale) + "px";
  cv.width = Math.round(viewW * rs); cv.height = Math.round(viewH * rs);
  const lk = [0, .35, .5][level];
  lightCv.width = Math.max(1, Math.round(cv.width * lk)); lightCv.height = Math.max(1, Math.round(cv.height * lk));
  buildCaches();
  snapCam();
}
function buildCaches() {
  staticCv = document.createElement("canvas");
  staticCv.width = Math.round(room.LW * rs); staticCv.height = Math.round(room.LH * rs);
  const c = staticCv.getContext("2d"); c.setTransform(rs, 0, 0, rs, 0, 0); drawStatic(c, room);
  for (const o of room.objs) if (o.flat && FURN[o.draw]) FURN[o.draw](c, o.rect, o);
  for (const o of room.objs) if (o.wall && FURN[o.draw]) FURN[o.draw](c, o.rect, o);
  sprites = new Map();
  for (const o of room.objs) {
    if (!o.draw || o.flat || o.wall || !FURN[o.draw]) continue;
    const b = { x: o.rect.x - 26, y: o.rect.y - 76, w: o.rect.w + 52, h: o.rect.h + 92 };
    const sc = document.createElement("canvas"); sc.width = Math.ceil(b.w * rs); sc.height = Math.ceil(b.h * rs);
    const sx = sc.getContext("2d"); sx.setTransform(rs, 0, 0, rs, -b.x * rs, -b.y * rs);
    FURN[o.draw](sx, o.rect, o);
    sprites.set(o.id, { cv: sc, b });
  }
  vignette = document.createElement("canvas"); vignette.width = 256; vignette.height = 256;
  const vc = vignette.getContext("2d"), g = vc.createRadialGradient(128, 128, 70, 128, 128, 182);
  g.addColorStop(0, "rgba(10,5,30,0)"); g.addColorStop(1, "rgba(10,5,30,.42)"); vc.fillStyle = g; vc.fillRect(0, 0, 256, 256);
  initDust();
}
function camTarget() { return { x: clamp(P.x - viewW / 2, 0, room.LW - viewW), y: clamp(P.y - 24 - viewH / 2, 0, room.LH - viewH) }; }
function snapCam() { const c = camTarget(); camX = c.x; camY = c.y; }
let resizeT = 0; addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(fit, 120); });
if (window.visualViewport) visualViewport.addEventListener("resize", () => { clearTimeout(resizeT); resizeT = setTimeout(fit, 120); });

function hits(x, y) {
  const bx = x - 7, by = y - 8;
  for (const s of room.solids) if (bx < s.x + s.w && bx + 14 > s.x && by < s.y + s.h && by + 8 > s.y) return true;
  return false;
}
function move(dx, dy) { let m = 0; if (dx && !hits(P.x + dx, P.y)) { P.x += dx; m += Math.abs(dx); } if (dy && !hits(P.x, P.y + dy)) { P.y += dy; m += Math.abs(dy); } return m; }
/* поиск пути по сетке 16px */
const G = 16;
function buildGrid() { const GW = room.LW / G, GH = room.LH / G, g = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) g[j * GW + i] = hits(i * G + 8, j * G + 12) ? 0 : 1; room.grid = { g, GW, GH }; }
function clearLine(a, b) { const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 4); for (let k = 1; k <= n; k++) if (hits(a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n)) return false; return true; }
function findPath(tx, ty) {
  if (!room.grid) buildGrid();
  const { g, GW, GH } = room.grid;
  const cellOf = (x, y) => [clamp(Math.floor(x / G), 0, GW - 1), clamp(Math.floor((y - 4) / G), 0, GH - 1)];
  const ctr = (i, j) => ({ x: i * G + 8, y: j * G + 12 });
  const [si, sj] = cellOf(P.x, P.y); let [gi, gj] = cellOf(tx, ty);
  if (!g[gj * GW + gi]) { let best = null, bd = 1e9; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (g[j * GW + i]) { const d = (i - gi) ** 2 + (j - gj) ** 2; if (d < bd) { bd = d; best = [i, j]; } } if (!best) return []; [gi, gj] = best; ({ x: tx, y: ty } = ctr(gi, gj)); }
  const prev = new Int32Array(GW * GH).fill(-1), start = sj * GW + si, goal = gj * GW + gi;
  const q = [start]; prev[start] = start; let qi = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (qi < q.length) { const cc = q[qi++]; if (cc === goal) break; const ci = cc % GW, cj = (cc / GW) | 0;
    for (const [di, dj] of dirs) { const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue; const n = nj * GW + ni; if (prev[n] !== -1 || !g[n]) continue; if (di && dj && (!g[cj * GW + ni] || !g[nj * GW + ci])) continue; prev[n] = cc; q.push(n); } }
  if (prev[goal] === -1) return [{ x: tx, y: ty }];
  const cells = []; for (let cc = goal; cc !== start; cc = prev[cc]) cells.push(ctr(cc % GW, (cc / GW) | 0));
  cells.reverse(); if (cells.length) cells[cells.length - 1] = { x: tx, y: ty }; else cells.push({ x: tx, y: ty });
  const out = []; let from = { x: P.x, y: P.y }, k = 0;
  while (k < cells.length) { let far = k; for (let m = cells.length - 1; m > k; m--) if (clearLine(from, cells[m])) { far = m; break; } out.push(cells[far]); from = cells[far]; k = far + 1; }
  return out;
}
function distTo(o) { const r = o.rect; const cx = clamp(P.x, r.x, r.x + r.w), cy = clamp(P.y - 4, r.y, r.y + r.h); return Math.hypot(P.x - cx, P.y - 4 - cy); }
function near() { let best = null, bd = 30; for (const o of room.objs) { if (!o.kind || o.kind === "deco") continue; const d = distTo(o); if (d < bd) { bd = d; best = o; } } return best; }

const KEYMAP = { ArrowLeft: "l", KeyA: "l", ArrowRight: "r", KeyD: "r", ArrowUp: "u", KeyW: "u", ArrowDown: "d", KeyS: "d" };
const overlayOpen = () => document.querySelector(".ov:not([hidden])");
addEventListener("keydown", e => {
  if (e.code === "Escape" && !$("mg").hidden) { e.preventDefault(); mgClose(); return; }
  if (overlayOpen()) return;
  if (!$("dlg").hidden) {
    if (e.repeat) return;
    if (typing && (e.code === "KeyE" || e.code === "Space" || e.code === "Enter")) { e.preventDefault(); typing.finish(); return; }
    const btns = [...$("dlgOpts").querySelectorAll("button")];
    if (/^Digit[1-9]$/.test(e.code)) { const b = btns[+e.code.slice(5) - 1]; if (b) { e.preventDefault(); b.click(); } }
    else if (e.code === "KeyE" && btns.length === 1) { e.preventDefault(); btns[0].click(); }
    return;
  }
  if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = true; e.preventDefault(); }
  const actKey = e.code === "KeyE" || ((e.code === "Space" || e.code === "Enter") && (e.target === cv || e.target === document.body));
  if (actKey && !e.repeat && cur && !busy) { e.preventDefault(); interact(cur); }
});
addEventListener("keyup", e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = false; });
addEventListener("blur", () => { for (const k in keys) keys[k] = false; });
cv.addEventListener("pointerdown", e => {
  if (busy || overlayOpen()) return;
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * viewW + camX, y = (e.clientY - r.top) / r.height * viewH + camY;
  let hit = null;
  for (const o of room.objs) {
    if (!o.kind || o.kind === "deco") continue;
    let q = o.rect;
    if (o.kind === "npc") q = { x: q.x - 4, y: q.y - 42, w: q.w + 8, h: q.h + 46 };
    else if (!o.wall && !o.flat) q = { x: q.x, y: q.y - 34, w: q.w, h: q.h + 34 };
    if (x > q.x - 6 && x < q.x + q.w + 6 && y > q.y - 6 && y < q.y + q.h + 6) { hit = o; break; }
  }
  if (hit) { if (distTo(hit) < 30) { interact(hit); return; } route = findPath(hit.spot.x, hit.spot.y); pending = hit; }
  else { route = findPath(x, y + 4); pending = null; }
  target = route[route.length - 1] || null; stuck = 0;
});
$("act").addEventListener("click", () => { if (cur && !busy) interact(cur); });

/* ---------------- диалоги: текст печатается, персонаж «говорит» ---------------- */
let openedAt = 0, talking = null, typing = null;
const mouth = { who: null, open: false, hop: 0 };
const VOWEL = { "а": 0, "о": -2, "у": -4, "э": 2, "ы": -3, "и": 5, "е": 3, "ё": -1, "ю": -5, "я": 1, a: 0, o: -2, u: -4, e: 3, i: 5, y: 2 };
const portraitImgs = {};
function preloadPortraits() { for (const p of Object.values(WORLD_PEOPLE)) for (const src of [`${p.portrait}.png`, `${p.portrait.replace("-talk", "")}.png`]) { const im = new Image(); im.src = src; portraitImgs[src] = im; } }
/* короткий «слог» голоса: чистый тон с лёгким скольжением, фильтром и быстрым затуханием */
function voiceBlip(v, ch) {
  if (!prefs.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    const now = ac.currentTime, low = ch.toLowerCase();
    const semi = (VOWEL[low] ?? 0) * (v.spread / 4) + (Math.random() - .5) * v.spread * .6;
    const f = v.base * Math.pow(2, semi / 12), dur = .055 + (v.base < 160 ? .015 : 0);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain(), g2 = ac.createGain(), flt = ac.createBiquadFilter();
    o.type = v.wave; o.frequency.setValueAtTime(f * 1.06, now); o.frequency.exponentialRampToValueAtTime(f, now + .025);
    o2.type = "sine"; o2.frequency.setValueAtTime(f * 2, now); g2.gain.value = .3;
    flt.type = "lowpass"; flt.frequency.value = Math.min(4200, f * 6.5); flt.Q.value = .8;
    const vol = (v.vol || 1) * (v.wave === "sawtooth" ? .05 : v.wave === "triangle" ? .11 : .055);
    g.gain.setValueAtTime(.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + .005); g.gain.setValueAtTime(vol, now + dur * .45); g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(flt); o2.connect(g2).connect(flt); flt.connect(g).connect(ac.destination);
    o.start(now); o2.start(now); o.stop(now + dur + .02); o2.stop(now + dur + .02);
  } catch (e) {}
}
function mouthPulse(who) {
  mouth.who = who; mouth.open = true; mouth.hop = reduce ? 0 : 1.4;
  const img = $("dlgImg"), p = WORLD_PEOPLE[who];
  if (p && !img.hidden) {
    img.src = `${p.portrait}.png`;
    if (!reduce) img.style.transform = `translate(${(Math.random() - .5) * 3}px, ${-1 - Math.random() * 2.5}px) rotate(${(Math.random() - .5) * 3}deg) scale(1.03)`;
  }
  clearTimeout(mouthPulse.t);
  mouthPulse.t = setTimeout(() => {
    mouth.open = false; mouth.hop = 0;
    if (p && !img.hidden) { img.src = `${p.portrait.replace("-talk", "")}.png`; img.style.transform = ""; }
  }, 85);
}
function stopMouth() { clearTimeout(mouthPulse.t); mouth.open = false; mouth.hop = 0; const img = $("dlgImg"), p = WORLD_PEOPLE[mouth.who]; if (p && !img.hidden) { img.src = `${p.portrait.replace("-talk", "")}.png`; img.style.transform = ""; } }
function typeText(who, text) {
  return new Promise(res => {
    const el = $("dlgTxt"), v = WORLD_PEOPLE[who]?.voice || NARRATOR_VOICE;
    el.textContent = ""; el.setAttribute("aria-hidden", "true"); $("dlgSr").textContent = text;
    let i = 0, lastBlip = 0, lastAny = 0; const tok = {};
    const done = () => { if (typing !== tok) return; typing = null; el.textContent = text; stopMouth(); res(); };
    tok.finish = () => { clearTimeout(tok.t); done(); };
    typing = tok;
    const tick = () => {
      if (typing !== tok) return;
      if (i >= text.length) { done(); return; }
      const ch = text[i++]; el.textContent = text.slice(0, i);
      const now = performance.now(), letter = /[a-zа-яё0-9]/i.test(ch), vowel = VOWEL[ch.toLowerCase()] !== undefined;
      if (letter && ((vowel && now - lastBlip > v.gap) || now - lastBlip > v.gap * 1.9)) { lastBlip = now; voiceBlip(v, ch); if (WORLD_PEOPLE[who]) mouthPulse(who); }
      let d = v.speed; if (/[.!?…]/.test(ch) && text[i] !== "»") d = 230; else if (/[,;:—]/.test(ch)) d = 120;
      void lastAny; tok.t = setTimeout(tick, d);
    };
    tick();
  });
}
function openDlg(who) {
  const img = $("dlgImg"), person = WORLD_PEOPLE[who];
  if (typing) typing.finish();
  if (person) { img.src = `${person.portrait.replace("-talk", "")}.png`; img.hidden = false; $("dlgWho").textContent = person.name; talking = who; }
  else { img.hidden = true; $("dlgWho").textContent = who || ""; talking = null; }
  $("dlgOpts").innerHTML = ""; $("dlg").hidden = false; openedAt = performance.now();
}
function addBtn(label, cls, fn) {
  const b = document.createElement("button"); b.type = "button"; b.className = "opt " + cls; b.textContent = label;
  b.addEventListener("click", () => { if (performance.now() - openedAt > 180) fn(); });
  $("dlgOpts").appendChild(b); return b;
}
/* нажатие по окну диалога во время печати — показать текст сразу */
$("dlg").addEventListener("click", e => { if (typing && !e.target.closest("button")) typing.finish(); });
async function say(who, text) {
  openDlg(who);
  const skip = addBtn("Дальше ▸", "next", () => { if (typing) typing.finish(); else res2(); });
  let res2; const after = new Promise(r => res2 = r);
  setTimeout(() => skip.focus({ preventScroll: true }), 40);
  await typeText(who, text);
  openedAt = performance.now() - 150;
  await after;
}
async function choose(who, text, opts) {
  openDlg(who);
  const skip = addBtn("Дальше ▸", "next", () => typing && typing.finish());
  setTimeout(() => skip.focus({ preventScroll: true }), 40);
  await typeText(who, text);
  $("dlgOpts").innerHTML = ""; openedAt = performance.now() - 120;
  return new Promise(res => { const bs = opts.map((o, i) => addBtn(`${i + 1}. ${o}`, "", () => res(i))); setTimeout(() => bs[0].focus({ preventScroll: true }), 40); });
}
async function scene(fn) {
  if (busy) return; busy = true; target = null; pending = null; route = []; for (const k in keys) keys[k] = false;
  try { await fn(); } finally { if (typing) typing.finish(); stopMouth(); $("dlg").hidden = true; talking = null; busy = false; refreshHud(); save(); }
}
function toast(msg, ic) { const el = $("toast"); el.innerHTML = (ic ? KB_ICONS.svg(ic) : "") + esc(msg); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); }

/* ---------------- переходы между комнатами ---------------- */
async function goRoom(id, spawn, face = "up") {
  busy = true;
  await fadeTo(1);
  room = getRoom(id); S.room = id;
  P.x = spawn.x; P.y = spawn.y; P.face = face; route = []; target = null; pending = null;
  fit(); snapCam(); goalPath = []; goalCache = null;
  $("roomTitle").textContent = id === "hall" ? "Холл «Первой профессии»" : WORLD_DIRECTIONS[id].room;
  beep(392, .06, "triangle"); setTimeout(() => beep(523, .08, "triangle"), 60);
  await fadeTo(0);
  busy = false; refreshHud(); save();
  if (id !== "hall" && !S.talked[WORLD_DIRECTIONS[id].mentor]) {
    const npc = room.objs.find(o => o.kind === "npc");
    if (npc) setTimeout(() => { if (!busy && room.id === id) interact(npc); }, 350);
  }
}
function fadeTo(v) { return new Promise(r => { const el = $("fade"); el.style.opacity = v; setTimeout(r, reduce ? 0 : 230); }); }

/* ---------------- подсчёт ---------------- */
const canScore = m => m === 0 ? 2 : m <= 2 ? 1 : 0;
const probaScore = p => p ? p.rating * 2 + canScore(p.mistakes) : -1;
function dirStats(dir) {
  const list = ROOM_SPECS[dir].map(s => S.probas[s]).filter(Boolean);
  if (!list.length) return { n: 0, avg: -1, best: -1 };
  const scores = list.map(probaScore);
  return { n: list.length, avg: scores.reduce((a, b) => a + b, 0) / list.length, best: Math.max(...scores) };
}
function likesBonus(dir) { return (S.resume?.likes || []).filter(l => RESUME_LIKES.find(x => x.label === l)?.dir === dir).length * .25; }
function topDir() {
  let best = null, bv = -1;
  for (const d of DIRS) { const st = dirStats(d); if (!st.n) continue; const v = st.avg * .6 + st.best * .4 + likesBonus(d); if (v > bv) { bv = v; best = d; } }
  return best;
}
function topSpec(dir) {
  let best = null, bv = -1;
  for (const s of (dir ? ROOM_SPECS[dir] : Object.keys(SPECS))) { const p = S.probas[s]; if (!p) continue; const v = probaScore(p) + p.rating * .01; if (v > bv) { bv = v; best = s; } }
  return best;
}
const triedDirs = () => DIRS.filter(d => dirStats(d).n > 0);
const totalProbas = () => Object.keys(S.probas).length;

/* ---------------- HUD ---------------- */
function needCount() { return S.target ? 2 : 3; }
function progress() { if (S.target) return Math.min(dirStats(S.target).n, 2); return Math.min(triedDirs().length, 3); }
function readyForResult() { return !!S.target && dirStats(S.target).n >= 2; }
const C = () => S.career || {};
const needsOrder = () => !C().order && !C().vacancies;
const needsOpening = () => !!C().order && !C().opening && !C().vacancies;
const needsShow = () => !!C().opening && !C().show && !C().vacancies;
const needsReply = () => !!C().vacancies && !C().reply && !C().cv;
function step() { if (!S.talked.sasha || !readyForResult()) return 1; if (!C().vacancies || needsReply()) return 2; if (!C().cv) return 3; if (!C().interview) return 4; return 5; }
const mentorIns = w => ({ timur: "Тимуром", lera: "Лерой", dasha: "Дашей", misha: "Мишей" })[w];
function questText() {
  const st = step(), tgt = S.target, d = tgt && WORLD_DIRECTIONS[tgt];
  if (!S.talked.sasha) return room.id === "hall" ? "Подойди к Саше — он в центре" : "Вернись в холл к Саше";
  if (st === 2 && needsOrder()) return room.id === tgt ? "Заказ для фестиваля ждёт у наставника" : `За заказом иди в «${d.room}»`;
  if (st === 2 && needsOpening()) return room.id === "hall" ? "Фестиваль начался! Поговори с Сашей" : "Фестиваль начался! Возвращайся в холл";
  if (st === 2 && needsShow()) return "Первый номер вот-вот начнётся. Подойди к Саше в холле";
  if (st === 2 && needsReply()) return "На доске вакансий пришли два ответа";
  if (st === 2 && room.id === tgt && !S.talked[d.mentor + "_job"]) return `Шаг 1 пройден! Поговори с ${mentorIns(d.mentor)}`;
  if (st === 2) return room.id === "hall" ? "Шаг 2: найди работу — доска «Вакансии» слева" : "Шаг 2: вернись в холл к доске вакансий";
  if (st === 3) return room.id === "hall" ? "Шаг 3: составь резюме — стол «Резюме» справа" : "Шаг 3: вернись в холл к столу для резюме";
  if (st === 4) return room.id === tgt ? `Шаг 4: пройди собеседование у ${{ timur: "Тимура", lera: "Леры", dasha: "Даши", misha: "Миши" }[d.mentor]}` : room.id === "hall" ? `Шаг 4: собеседование — иди в «${d.room}»` : `Шаг 4: собеседование ждёт в «${d.room}»`;
  if (st === 5) return "Все 4 шага пройдены! Нажми «Итог»";
  if (tgt) {
    if (room.id === "hall") return `Шаг 1: иди в дверь «${d.room}»`;
    if (room.id !== tgt) return `Пробы здесь тоже считаются. Главное — «${d.room}»`;
    if (!S.talked[d.mentor]) return `Поговори с ${mentorIns(d.mentor)}`;
    if (dirStats(tgt).n >= 2) return `Поговори с ${mentorIns(d.mentor)}`;
    return "Шаг 1: подойди к любому месту и нажми «Пробовать»";
  }
  if (triedDirs().length >= 3) return room.id === "hall" ? "Подойди к Саше — он подскажет, что выбрать" : "Вернись в холл к Саше";
  if (room.id === "hall") return "Шаг 1: зайди в любую дверь";
  if (dirStats(room.id).n) return "Готово! Иди в другую комнату";
  return "Шаг 1: попробуй одно любое место";
}
function refreshHud() {
  const qic = !S.talked.sasha ? "chat" : ["target", "target", "clipboard", "doc", "handshake", "trophy"][step()];
  $("quest").innerHTML = KB_ICONS.svg(qic) + `<span>${esc(questText().replace(/^[^А-ЯA-Zа-я«]+/u, ""))}</span>`;
  const st = step();
  document.querySelectorAll(".tstep").forEach(el => { const k = +el.dataset.s; el.classList.toggle("done", k < st); el.classList.toggle("now", k === st); });
  $("tCount").textContent = `${progress()}/${needCount()}`;
  $("resultBtn").disabled = totalProbas() < 2;
  $("resultBtn").classList.toggle("pulse", st === 5);
  goalCache = null;
}
/* навигатор: куда идти сейчас */
let goalCache = null, goalPath = [], goalT = 0;
function goal() {
  const tgt = S.target, find = id => room.objs.find(o => o.id === id);
  const back = () => find("back"), st = step();
  if (!S.talked.sasha) return room.id === "hall" ? find("npc_sasha") : back();
  if (st === 2 && needsOrder()) return room.id === "hall" ? find("door_" + tgt) : room.id === tgt ? find("npc_" + mentorOf(tgt)) : back();
  if (st === 2 && needsOpening()) return room.id === "hall" ? find("npc_sasha") : back();
  if (st === 2 && needsShow()) return room.id === "hall" ? find("npc_sasha") : back();
  if (st === 2 && !needsReply() && room.id === tgt && !S.talked[WORLD_DIRECTIONS[tgt].mentor + "_job"]) return find("npc_" + WORLD_DIRECTIONS[tgt].mentor);
  if (st === 2) return room.id === "hall" ? find("car_vacancies") : back();
  if (st === 3) return room.id === "hall" ? find("car_cv") : back();
  if (st === 4 || st === 5) { const d = WORLD_DIRECTIONS[tgt]; if (room.id === "hall") return st === 5 ? null : find("door_" + tgt); return room.id === tgt ? (st === 5 ? null : find("npc_" + d.mentor)) : back(); }
  if (tgt) {
    const d = WORLD_DIRECTIONS[tgt];
    if (room.id === "hall") return find("door_" + tgt);
    if (room.id !== tgt) return back();
    if (!S.talked[d.mentor] || readyForResult()) return find("npc_" + d.mentor);
    const left = ROOM_SPECS[tgt].filter(sid => !S.probas[sid]);
    const pref = S.resume.spec && left.includes(S.resume.spec) ? S.resume.spec : left[0];
    return pref ? find("st_" + pref) : find("npc_" + d.mentor);
  }
  if (triedDirs().length >= 3) return room.id === "hall" ? find("npc_sasha") : back();
  if (room.id === "hall") { const nd = DIRS.find(k => !dirStats(k).n); return find("door_" + nd); }
  if (dirStats(room.id).n) return back();
  const mentor = WORLD_DIRECTIONS[room.id].mentor;
  if (!S.talked[mentor]) return find("npc_" + mentor);
  return find("st_" + ROOM_SPECS[room.id][0]);
}
/* ---------------- взаимодействия ---------------- */
function interact(o) { if (busy || overlayOpen()) return; const fn = ACT[o.kind]; if (fn) scene(() => fn(o)); }
const mentorOf = dir => WORLD_DIRECTIONS[dir].mentor;
const nameDat = who => ({ sasha: "Саше", timur: "Тимуру", lera: "Лере", dasha: "Даше", misha: "Мише" }[who]);
const ACT = {
  async info(o) { await say(o.name, o.text); },
  async deco() {},
  async exit() { const i = await choose("Выход", "Вернуться на главную страницу? Прогресс сохранится.", ["Да, на главную", "Остаться"]); if (i === 0) location.href = "project.html"; },
  async back() { const d = WORLD_DIRECTIONS[room.id], idx = DIRS.indexOf(room.id); busy = false; await goRoom("hall", P2([3.5, 7, 11, 14.5][idx], 3.3), "down"); void d; },
  async door(o) {
    if (!S.talked.sasha) { await say("sasha", "Эй, подожди! Сначала подойди ко мне, я расскажу, как тут всё устроено."); return; }
    busy = false; await goRoom(o.dir, getRoom(o.dir).spawn, "up");
  },
  async station(o) {
    const sp = SPECS[o.spec], done = S.probas[o.spec];
    if (!S.talked[mentorOf(room.id)]) { await say(mentorOf(room.id), `Привет! Сначала давай познакомимся, а потом покажу ${sp.station.toLowerCase()}.`); await mentorTalk(room.id); return; }
    if (done) { const i = await choose(sp.station, `${sp.name}: ты уже пробовал. Пройти ещё раз?`, ["Да, ещё раз", "Нет"]); if (i !== 0) return; }
    $("dlg").hidden = true;
    await mgRun(o.spec);
  },
  async npc(o) { if (o.who === "sasha") await sashaTalk(); else await mentorTalk(room.id); },
  async career(o) {
    const sp = SPECS[o.task], st = step();
    if (st < sp.step) { await say("sasha", sp.step === 2 ? "Сначала выбери профессию — пройди 2 мини-игры у наставника. Потом будем искать работу!" : "Сначала найди вакансию на доске слева, потом — резюме."); return; }
    if (o.task === "vacancies" && needsOrder()) {
      await say("sasha", `Сначала забери заказ для фестиваля. Наставник ждёт тебя в «${WORLD_DIRECTIONS[S.target].room}».`);
      return;
    }
    if (o.task === "vacancies" && needsOpening()) { await say("sasha", "Фестиваль уже начался. Сначала подойди ко мне в холле — нужна твоя помощь."); return; }
    if (o.task === "vacancies" && needsShow()) { await say("sasha", "У нас сейчас два номера на сцене. Подойди ко мне в центре холла, покажу пульт."); return; }
    if (o.task === "vacancies" && needsReply()) { await mgRun("reply"); return; }
    if (C()[o.task]) { const i = await choose(sp.station, `${sp.name}: уже готово. Пройти ещё раз?`, ["Да", "Нет"]); if (i !== 0) return; }
    $("dlg").hidden = true;
    const finished = await mgRun(o.task);
    if (finished && o.task === "vacancies" && needsReply()) await mgRun("reply");
  },
};

async function sashaTalk() {
  const r = S.resume, nm = r.name ? `, ${r.name}` : "";
  if (!S.talked.sasha) {
    await say("sasha", `Привет${nm}! Я Саша. Помогу понять, какая профессия тебе подходит.`);
    if (S.mode === "decided") {
      const d = WORLD_DIRECTIONS[S.target];
      await say("sasha", `Ты хочешь стать: «${r.roleLabel}». Проверим, что именно тебе ближе! Иди в «${d.room}» — дверь подсвечена.`);
    } else {
      await say("sasha", `${r.roleText && !r.dir ? `Профессию «${r.roleText}» я пока не знаю. ` : "Ещё не решил — не страшно! "}Загляни в 3 комнаты и пройди в каждой одну мини-игру. Потом приходи ко мне.`);
    }
    S.talked.sasha = true; return;
  }
  if (!S.target && triedDirs().length >= 3) {
    const td = topDir(), d = WORLD_DIRECTIONS[td], st = dirStats(td);
    if (st.best <= 2) { await say("sasha", "Пока ничего не зацепило — это тоже нормально. Попробуй ещё пару мини-игр в любых комнатах."); return; }
    const i = await choose("sasha", `Тебе больше всего понравилось: «${d.name}». Пойдёшь туда разобраться подробнее?`, ["Да, идём!", "Ещё похожу"]);
    if (i === 0) { S.target = td; S.recommended = td; await say("sasha", `Отлично! Дверь «${d.room}» подсвечена.`); }
    return;
  }
  if (C().order && !C().opening) {
    const opening = FESTIVAL_OPENING[S.target];
    if (opening) {
      const i = await choose("sasha", opening.call, ["Помогу с открытием", needsOpening() ? "Чуть позже" : "Продолжить свой маршрут"]);
      if (i === 0) {
        $("dlg").hidden = true;
        if (!await mgRun("opening")) return;
      }
      if (needsOpening()) return;
    }
  }
  if (C().opening && C().show?.version !== SHOW_VERSION) {
    const i = await choose("sasha", S.drafts?.show ? "Пульт ждёт. Продолжим выступление?" : "Гости уже в зале. Возьмёшь пульт? Сначала прогоним свет и звук, потом проведёшь два номера.", ["К пульту сцены", "Чуть позже"]);
    if (i === 0) { $("dlg").hidden = true; await mgRun("show"); return; }
    if (needsShow()) return;
  }
  const sp0 = step();
  if (sp0 === 2) {
    const note = needsOrder() ? `У наставника в «${WORLD_DIRECTIONS[S.target].room}» есть заказ для фестиваля. Загляни туда.`
      : needsReply() ? "На доске слева тебе ответили два работодателя. Спроси об условиях, прежде чем выбрать."
      : "Шаг 2. Доска вакансий слева от тебя. Посмотри, кто ищет помощников.";
    await say("sasha", note); return;
  }
  if (sp0 === 3) { await say("sasha", "Вакансию нашёл! Шаг 3: составь резюме — стол справа."); return; }
  if (sp0 === 4) { await say("sasha", `Резюме готово! Шаг 4: собеседование у ${({ timur: "Тимура", lera: "Леры", dasha: "Даши", misha: "Миши" })[WORLD_DIRECTIONS[S.target].mentor]}.`); return; }
  if (sp0 === 5) { const i = await choose("sasha", "Ты прошёл все шаги, как в модуле «Старт карьеры»! Смотрим итог?", ["Да, итог!", "Позже"]); if (i === 0) showResult(); return; }
  if (totalProbas() >= 2) { const i = await choose("sasha", "Показать промежуточный итог?", ["Да", "Ещё поиграю"]); if (i === 0) showResult(); return; }
  await say("sasha", S.target ? `Тебе в «${WORLD_DIRECTIONS[S.target].room}» — дверь подсвечена.` : "Зайди в любую дверь — наставники ждут!");
}

async function mentorTalk(dir) {
  const d = WORLD_DIRECTIONS[dir], who = d.mentor, specs = ROOM_SPECS[dir];
  if (!S.talked[who]) {
    await say(who, `Привет! Я ${WORLD_PEOPLE[who].name}. Тут 4 места — это 4 разные профессии. Над каждым есть табличка.`);
    if (S.target === dir) await say(who, `Попробуй хотя бы 2. Начни с того, где стрелка. Подойди и нажми «Пробовать».`);
    else await say(who, "Выбери любое место и попробуй. Одной мини-игры здесь хватит!");
    S.talked[who] = true; return;
  }
  const st = dirStats(dir), sp0 = step();
  if (S.target === dir && st.n >= 2) {
    if ((sp0 === 2 && needsOrder()) || (sp0 > 1 && !C().order?.practice && !needsOrder())) {
      const required = needsOrder();
      const intro = required ? "Гости скоро придут, а у фестиваля ещё есть дела. Возьмёшь заказ?" : "Хочешь попробовать две новые задачи с фестиваля?";
      const i = await choose(who, intro, ["Беру заказ", required ? "Позже" : "Продолжить свой маршрут"]);
      if (i === 0) {
        $("dlg").hidden = true;
        if (await mgRun("order")) {
          S.talked[who + "_job"] = true;
          await say(who, "Работу забрали на фестиваль. Иди в холл к Саше и посмотри, как проходит открытие.");
        }
        return;
      }
      if (required) return;
    }
    if (sp0 === 2 && !S.talked[who + "_job"]) {
      await say(who, `Шаг 1 пройден! Тебе ближе всего «${SPECS[topSpec(dir)].name}» — профессия «${SPECS[topSpec(dir)].role}».`);
      await say(who, "Теперь как во взрослой жизни: найди работу, составь резюме и приходи ко мне на собеседование. Доска вакансий — в холле.");
      S.talked[who + "_job"] = true; return;
    }
    if (sp0 === 2) { await say(who, "Доска вакансий ждёт тебя в холле, слева."); return; }
    if (sp0 === 3) { await say(who, "Почти! Осталось резюме — стол в холле, справа."); return; }
    if (sp0 === 4) {
      const reply = C().reply;
      const intro = reply?.accepted ? "Условия со «Стартом» ты уточнил. Теперь потренируем собеседование." :
        reply ? "Ты решил взять паузу с вакансиями. Давай пока потренируем собеседование." :
        "Резюме получил, спасибо! Готов к собеседованию? Я буду работодателем.";
      const i = await choose(who, intro, ["Да, начинаем!", "Чуть позже"]);
      if (i === 0) { $("dlg").hidden = true; await mgRun("interview"); }
      return;
    }
    const i = await choose(who, "Ты прошёл все 4 шага! Смотрим итог?", ["Да, итог!", "Позже"]);
    if (i === 0) showResult();
    return;
  }
  const left = specs.filter(s => !S.probas[s]);
  if (!left.length) { await say(who, "Ты попробовал всё здесь! Возвращайся в холл."); return; }
  await say(who, st.n ? "Здорово! Можешь попробовать ещё одно место." : "Подходи к любому месту — там, где табличка.");
}

/* ---------------- мини-игры ---------------- */
let MG = null;
const mgCv = $("mgCv"), mgx = mgCv.getContext("2d");
function mgSize() { const w = mgCv.clientWidth || 320; const k = Math.min(window.devicePixelRatio || 1, 2); mgCv.width = Math.round(w * k); mgCv.height = Math.round(w * k * 200 / 320); }
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => { if (MG && mgCv.clientWidth && mgCv.width !== Math.round(mgCv.clientWidth * Math.min(window.devicePixelRatio || 1, 2))) mgSize(); }).observe(mgCv);
}
function miniGameSpec(sid, ctx) {
  if (sid === "show") return { name: "Свет, звук, занавес", brief: "", career: true, step: 2, type: "stage-show" };
  if (sid === "order") {
    const order = FESTIVAL_ORDERS[S.target];
    return { ...order, career: true, step: 1, type: "order-work" };
  }
  if (sid === "opening") {
    return { ...FESTIVAL_OPENING[S.target], name: "Фестиваль начался", career: true, step: 1, type: "festival-opening" };
  }
  if (sid === "reply") {
    return { name: "Два ответа на отклик", brief: "Компания «Старт» и команда «Первый выход» готовы обсудить пробную смену. Ты можешь задать обоим два вопроса.", career: true, step: 2, type: "offer-chat" };
  }
  const spec = SPECS[sid];
  if (sid !== "interview" || !ctx.order) return spec;
  const order = ctx.order;
  const steps = [...spec.steps.slice(0, 2), ...portfolioQuestions(order), ...spec.steps.slice(2)];
  return { ...spec, steps, intro: { ...spec.intro, points: [
    ["handshake", `Будет ${steps.length} вопросов. Наставник попросит показать работу с фестиваля.`],
    ["chat", "Расскажи о конкретном решении и объясни, как проверил результат."],
    ["trophy", `Для предложения о стажировке в игре нужно набрать ${Math.ceil(steps.length * 2 * .7)} из ${steps.length * 2} баллов.`],
  ] } };
}
function mgRun(sid) {
  return new Promise(resolve => {
    const ctx = careerCtx(), sp = miniGameSpec(sid, ctx), d = sp.career ? null : WORLD_DIRECTIONS[sp.dir];
    const who = sid === "opening" || sid === "show" ? "sasha" : sp.career ? (S.target ? WORLD_DIRECTIONS[S.target].mentor : "sasha") : d.mentor;
    MG = { sid, sp, mistakes: 0, hints: 0, state: null, resolve, done: false, rated: false, ctx };
    $("mgKicker").textContent = sp.career ? `Шаг ${sp.step} из 4 · как в модуле «Старт карьеры»` : `Шаг 1 из 4 · Проба · ${d.name}`;
    const how = { tune: ["sliders", "Двигай ползунки → смотри на картинку → «Проверить»"], order: ["tap", "Нажимай шаги по порядку: сначала первый"], compose: ["tap", "Выбери по одному варианту в каждой строке → «Готово»"], choose: ["tap", "Выбери, как ты поступишь"], grid: ["tap", "Собери команды → «Запуск»"], judge: ["tap", "У каждой вакансии выбери: настоящая или подозрительная → «Проверить»"], cv: ["tap", "Заполни каждую строку → «Готово»"], "order-work": ["tap", "Две практические задачи фестиваля"], "offer-chat": ["chat", "Задай два вопроса и сравни ответы"] }[sp.type];
    $("mgHow").hidden = !how;
    $("mgHow").innerHTML = how ? KB_ICONS.svg(how[0]) + esc(how[1]) : "";
    $("mgSite").hidden = !sp.career || sid === "opening" || sid === "show";
    $("mgTitle").textContent = sp.name;
    const briefLabel = $("mgBrief").previousElementSibling;
    if (briefLabel) { briefLabel.textContent = "Задание:"; briefLabel.hidden = false; }
    if ($("mgBrief").parentElement) $("mgBrief").parentElement.hidden = false;
    $("mgBrief").textContent = sp.brief;
    $("mgImg").src = `${WORLD_PEOPLE[who].portrait}.png`;
    $("mgMsg").textContent = ""; $("mgMsg").className = "msg";
    $("mgCtl").innerHTML = ""; $("mgAct").innerHTML = "";
    $("mg").classList.toggle("show-game", sid === "show");
    $("mg").classList.remove("show-live");
    $("mg").hidden = false; $("mg").querySelector(".mg-card").scrollTop = 0;
    const startGame = () => {
      const game = MG;
      $("mgIntro").hidden = true; $("mgMain").hidden = false;
      requestAnimationFrame(() => { if (MG === game) { mgSize(); TEMPLATES[sp.type].init(game); } });
    };
    if (sp.intro) {
      $("mgMain").hidden = true; $("mgIntro").hidden = false;
      $("mgIntroTitle").textContent = sp.intro.title;
      $("mgIntroList").innerHTML = sp.intro.points.map(([ic, txt]) => `<li>${KB_ICONS.svg(ic)}<span>${txt}</span></li>`).join("");
      $("mgIntroGo").onclick = () => { beep(660, .06); startGame(); setTimeout(() => $("mgClose").focus(), 60); };
      setTimeout(() => $("mgIntroGo").focus(), 60);
    } else { $("mgIntro").hidden = true; $("mgMain").hidden = false; startGame(); setTimeout(() => $("mgClose").focus(), 60); }
  });
}
function mgClose() {
  if (!MG) return;
  const m = MG; MG = null; $("mg").hidden = true;
  m.resolve(m.rated);
}
$("mgClose").addEventListener("click", mgClose);
function mgMsg(text, kind = "") { const el = $("mgMsg"); el.textContent = text; el.className = "msg " + kind; if (kind === "bad") { const c = $("mg").querySelector(".mg-card"); c.classList.remove("shake"); void c.offsetWidth; c.classList.add("shake"); } }
function mgBtn(parent, label, cls, fn) { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = label; b.addEventListener("click", fn); parent.appendChild(b); return b; }
function mgFail(msg) { MG.mistakes++; beep(180, .15, "sawtooth", .035); mgMsg(msg, "bad"); }
function finishCareer(extra) {
  const { sid, mistakes } = MG;
  S.career = S.career || {};
  S.career[sid] = { mistakes, at: Date.now(), ...extra };
  if (S.drafts) {
    delete S.drafts[sid];
    if (sid === "order") delete S.drafts.festival;
  }
  MG.rated = true; mgClose(); afterCareer(sid);
}
function mgSuccess(text, extra) {
  if (!MG || MG.done) return;
  MG.done = true; chime();
  mgMsg(text, "good");
  const ctl = $("mgAct"); ctl.innerHTML = "";
  if (MG.sp.career) {
    $("mgCtl").querySelectorAll("button,input").forEach(el => el.disabled = true);
    const b = mgBtn(ctl, "Дальше ▸", "big", () => finishCareer(extra));
    setTimeout(() => b.focus(), 60);
    return;
  }
  const q = document.createElement("div"); q.className = "rate"; q.innerHTML = "<b>Как тебе эта проба?</b>";
  const row = document.createElement("div"); row.className = "rate-row";
  [["face-love", "Интересно", 2], ["face-ok", "Нормально", 1], ["face-meh", "Не моё", 0]].forEach(([em, lab, val]) => {
    const b = mgBtn(row, "", "rate-btn", () => {
      const prev = S.probas[MG.sid];
      S.probas[MG.sid] = { rating: val, mistakes: prev ? Math.min(prev.mistakes, MG.mistakes) : MG.mistakes, hints: MG.hints, at: Date.now() };
      MG.rated = true; beep(880, .07);
      const sid = MG.sid; mgClose(); afterProba(sid, val);
    });
    b.innerHTML = `${KB_ICONS.svg(em, "ico big-ico")}${lab}`;
  });
  q.appendChild(row); ctl.appendChild(q);
  $("mgCtl").querySelectorAll("button,input").forEach(el => el.disabled = true);
  setTimeout(() => row.querySelector("button").focus(), 60);
}
function afterProba(sid, rating) {
  refreshHud(); save();
  const sp = SPECS[sid];
  toast(`${sp.name}: ${["записал «не моё»", "записал «нормально»", "записал «интересно»"][rating]}`);
  if (S.target === sp.dir && dirStats(sp.dir).n === 2) setTimeout(() => !S.talked[WORLD_DIRECTIONS[sp.dir].mentor + "_job"] && !busy && toast(`Шаг 1 пройден! Поговори с ${({ timur: "Тимуром", lera: "Лерой", dasha: "Дашей", misha: "Мишей" })[WORLD_DIRECTIONS[sp.dir].mentor]}`, "target"), 2800);
  if (!S.target && triedDirs().length === 3 && S.talked.sasha) setTimeout(() => toast("Три направления есть! Возвращайся к Саше"), 2800);
}
function careerCtx() {
  const ts = S.target ? topSpec(S.target) : topSpec(null);
  const role = ts ? SPECS[ts].role : (S.resume?.roleLabel || "Стажёр");
  const dirsDone = DIRS.filter(d => dirStats(d).n);
  const sugg = new Set(); dirsDone.forEach(d => CAREER_SKILLS[d].forEach(x => sugg.add(x)));
  const skills = [...sugg, ...CAREER_SKILLS.any].slice(0, 9);
  const work = C().order;
  const order = work && FESTIVAL_ORDERS[work.dir] ? { ...FESTIVAL_ORDERS[work.dir], ...work } : null;
  return { role, name: S.resume?.name || "", skills, suggested: sugg, order };
}
function afterCareer(sid) {
  refreshHud(); save();
  if (sid === "show" && step() === 2) setTimeout(() => toast("Выступление прошло! Теперь загляни к доске вакансий", "check"), 300);
  if (sid === "reply") setTimeout(() => toast("Условия уточнили. Теперь резюме — стол справа", "check"), 300);
  if (sid === "cv") setTimeout(() => toast(`Резюме готово! Иди на собеседование к ${nameDat(WORLD_DIRECTIONS[S.target].mentor)}`, "check"), 300);
  if (sid === "interview") setTimeout(showResult, 250);
}
function renderMg() {
  if (!MG || MG.state == null) return;
  const c = mgx, k = mgCv.width / 320;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, 320, 200);
  const tp = TEMPLATES[MG.sp.type];
  if (tp.draw) tp.draw(c, MG); else if (MG.sp.preview) MG.sp.preview(c, 320, 200, MG.state, t, H);
}

function portfolioQuestions(order) {
  const changed = order.rows.find(row => order.first?.[row.key] != null && order.first[row.key] !== order.choices[row.key]);
  const example = order.practice ? `«${order.name}». На фестивале ты прошёл две практические проверки.` : changed ? `«${changed.label}». Сначала ты выбрал «${changed.choices[order.first[changed.key]]}», затем — «${changed.choices[order.choices[changed.key]]}».`
    : `«${order.name}». Первый вариант прошёл проверку.`;
  return [
    { work: true, text: `${example} Как расскажешь об этом на собеседовании?`, options: [
      { t: "Покажу свой вариант, назову причину выбора и расскажу, что вышло на проверке", s: 2, r: `Это конкретный пример. ${order.why}` },
      { t: "Покажу работу и скажу, что всё получилось", s: 1, r: "Результат виден. Добавь одно своё решение и расскажи, как проверил его." },
      { t: "Скажу, что всё сделал наставник", s: 0, r: "Отметь, чем помог наставник, и отдельно расскажи, что сделал ты." },
    ] },
  ];
}

function draftFor(sid, initial) {
  S.drafts ??= {};
  return S.drafts[sid] ??= initial;
}

function drawOrder(c, dir, order, choices, checked) {
  if (dir === "design") {
    SPECS.graphic.preview(c, 320, 200, { ...choices, date: 1 }, t, H);
    return;
  }
  H.sky(c, 320, 200, "#efe7ff", "#d9cbf7");
  H.box(c, 45, 13, 230, 174, "#fffaf0", 8);
  H.icon(c, order.icon, 70, 35, 25);
  H.text(c, order.handoff, 89, 39, 12, INK, "left", "900");
  order.rows.forEach((row, i) => {
    const yy = 66 + i * 36;
    const value = choices[row.key];
    H.fill(c, 60, yy - 10, 200, 30, value == null ? "#ece8f2" : "#dfd3f8", 5);
    H.text(c, row.label, 69, yy, 8, "#40355c", "left", "800");
    c.font = "700 10px system-ui";
    c.textAlign = "left";
    c.fillStyle = INK;
    c.fillText(row.choices[value] || "Ожидает выбора", 69, yy + 13, 172);
    if (checked && value != null) H.icon(c, value === row.good ? "check" : "flag", 248, yy + 4, 16);
  });
}

const POSTER_TILES = { title: "Фестиваль талантов", time: "20 мая · 15:00", place: "Актовый зал · 2 этаж" };
const sameCell = (a, b) => a[0] === b[0] && a[1] === b[1];
const ROUTE_ORIGIN = [50, 45], ROUTE_CELL = 44;
const routeDirections = [["↑ Вверх", 0, -1], ["← Влево", -1, 0], ["→ Вправо", 1, 0], ["↓ Вниз", 0, 1]];

function practiceGroup(parent, label) {
  const block = document.createElement("div"); block.className = "seg";
  const heading = document.createElement("span"); heading.className = "seg-name"; heading.textContent = label;
  const group = document.createElement("div"); group.className = "seg-opts";
  group.setAttribute("role", "group"); group.setAttribute("aria-label", label);
  block.append(heading, group); parent.appendChild(block);
  return group;
}

function posterPlace(value, row) {
  if (!value.selected || row < 0 || row >= value.layout.length) return;
  const from = value.layout.indexOf(value.selected);
  if (from !== -1) value.layout[from] = value.layout[row];
  value.layout[row] = value.selected;
  value.selected = null;
  blip(); save();
}

function sendTestRequest(value, level) {
  if (value.log.length >= level.guests.length) return;
  const name = level.guests[value.log.length];
  const duplicate = value.unique && value.list.includes(name);
  const full = value.limit && value.list.length >= level.capacity;
  if (!duplicate && !full) value.list.push(name);
  value.log.push({ name, result: duplicate ? "Повтор отклонён" : full ? "Мест нет" : "Гость записан", ok: !duplicate && !full });
  blip(); save();
}

function moveGuest(value, level, dx, dy) {
  const next = [value.pos[0] + dx, value.pos[1] + dy];
  if (Math.abs(dx) + Math.abs(dy) !== 1 || next[0] < 0 || next[0] > 4 || next[1] < 0 || next[1] > 2) return;
  if (level.blocked.some(cell => sameCell(next, cell))) { mgMsg("Здесь проход закрыт. Ищи свободную плитку."); return; }
  value.pos = next;
  if (sameCell(next, level.desk)) { value.visited = true; mgMsg("Маршрут уточнили. Теперь веди гостя к двери зала.", "good"); }
  else if (sameCell(next, level.exit) && !value.visited) mgMsg("Гость дошёл до двери. Сначала ему нужно уточнить зал у стойки.");
  blip(); save();
}

function standResult(value, level) {
  if (value.width > level.limit) return "Края основания выходят за жёлтую зону стола. Подбери ширину.";
  if (Math.abs(value.offset) + level.swing + 2 > value.width / 2) return "При толчке вес вышел за край опоры. Сдвинь стойку ближе к центру или расширь основание.";
  return "";
}

const FESTIVAL_PLAY = {
  design: {
    fresh: () => ({ layout: [null, null, null], selected: null }),
    controls(parent, value) {
      const tiles = practiceGroup(parent, "Карточки");
      const positions = practiceGroup(parent, "Позиции на афише");
      const options = Object.entries(POSTER_TILES).map(([id, label]) => {
        const button = mgBtn(tiles, label, "seg-btn", () => { value.selected = id; update(); blip(); save(); });
        return [id, button];
      });
      const slots = ["Верхний ряд", "Средний ряд", "Нижний ряд"].map((label, index) =>
        mgBtn(positions, label, "seg-btn", () => { posterPlace(value, index); update(); }));
      const update = () => {
        options.forEach(([id, button]) => button.setAttribute("aria-pressed", value.selected === id));
        slots.forEach((button, index) => {
          const label = ["Верхний ряд", "Средний ряд", "Нижний ряд"][index];
          button.textContent = value.layout[index] ? `${label}: ${POSTER_TILES[value.layout[index]]}` : label;
          button.disabled = !value.selected;
        });
      };
      update();
      return update;
    },
    tap(value, level, x, y) {
      if (x >= 75 && x <= 245 && y >= 35 && y < 158) posterPlace(value, Math.floor((y - 35) / 41));
    },
    check(value, level) {
      if (value.layout.includes(null)) return "Размести все три карточки. Нажми карточку и выбери ряд.";
      return value.layout.every((tile, i) => tile === level.layout[i]) ? "" : "Проверь, что гость увидит сверху вниз. Переставь карточки и попробуй снова.";
    },
    draw(c, value, level, round) {
      H.sky(c, 320, 200, "#efe3d0", "#e3d2b8");
      H.box(c, 69, 13, 182, 174, "#2a2350", round ? 13 : 7);
      value.layout.forEach((tile, index) => {
        const y = 35 + index * 41;
        H.fill(c, 80, y, 160, 36, tile && value.selected === tile ? "#d9c8ff" : tile ? "#fff3c8" : "#4d416f", 5);
        c.font = tile === "title" ? "900 14px system-ui" : "700 12px system-ui";
        c.fillStyle = tile ? INK : "#ede2ff"; c.textAlign = "center"; c.textBaseline = "alphabetic";
        c.fillText(POSTER_TILES[tile] || ["Верхний ряд", "Средний ряд", "Нижний ряд"][index], 160, y + 23, 148);
      });
      if (round) H.fill(c, 103, 116, 114, 2, "#ff8fb8", 1);
      H.icon(c, "star", 160, 171, 20);
    },
  },
  code: {
    fresh: (level, round) => ({ unique: !!round, limit: false, log: [], list: [] }),
    controls(parent, value, level, round) {
      const tools = practiceGroup(parent, "Пробные заявки");
      const key = round ? "limit" : "unique";
      const total = level.guests.length;
      const next = mgBtn(tools, "", "pick", () => {
        sendTestRequest(value, level);
        const last = value.log.at(-1), sent = value.log.length;
        const hint = sent < total ? `Отправь заявку ${sent + 1} из ${total}.` : "Все заявки отправлены. Нажми «Проверить».";
        mgMsg(`${last.name} — ${last.result.toLowerCase()}. ${hint}`);
        update();
      });
      const rule = mgBtn(tools, "", "seg-btn", () => {
        value[key] = !value[key]; value.log = []; value.list = [];
        mgMsg("Настройка изменилась, журнал очищен. Отправь заявки с первой.");
        blip(); save(); update();
      });
      const reset = mgBtn(tools, "Сбросить тест", "seg-btn", () => { value.log = []; value.list = []; mgMsg(""); save(); update(); });
      const update = () => {
        const sent = value.log.length;
        next.disabled = sent >= total;
        next.textContent = next.disabled ? `Готово: ${total} из ${total}` : `Отправить заявку ${sent + 1} из ${total}: ${level.guests[sent]}`;
        rule.textContent = value[key]
          ? (round ? "Ограничение мест включено" : "Защита от повторов включена")
          : (round ? "Включить ограничение мест" : "Включить защиту от повторов");
        rule.setAttribute("aria-pressed", value[key]);
        rule.title = value[key] ? "Нажми, чтобы выключить и начать тест заново" : "";
        reset.disabled = !value.log.length;
      };
      update();
      return update;
    },
    check(value, level) {
      if (value.log.length !== level.guests.length) return "Сначала отправь все три пробные заявки.";
      if (value.list.length === level.expected.length && value.list.every((name, i) => name === level.expected[i])) return "";
      return level.capacity === 1 ? "Записалось больше одного гостя. Включи ограничение мест и запусти тест снова."
        : "В списке повторяется имя. Включи защиту от повторов и прогони заявки заново.";
    },
    draw(c, value, level) {
      H.sky(c, 320, 200, "#e5f6ff", "#cfe7f7");
      H.box(c, 18, 19, 284, 162, "#fffaf0", 8);
      H.text(c, "Журнал заявок", 34, 42, 13, INK, "left", "900");
      H.text(c, `Мест: ${level.capacity}`, 286, 42, 10, INK, "right", "800");
      level.guests.forEach((name, i) => {
        const log = value.log[i], y = 54 + i * 31;
        H.fill(c, 32, y, 256, 27, !log ? "#eae6f3" : log.ok ? "#d8f6ac" : "#ffe0bc", 5);
        H.text(c, name, 41, y + 17, 12, INK, "left", "800");
        H.text(c, log?.result || "Ожидает отправки", 279, y + 17, 10, INK, "right");
      });
      H.text(c, `Записались: ${value.list.join(", ") || "пока никто"}`, 34, 165, 10, INK, "left", "800");
    },
  },
  people: {
    fresh: level => ({ pos: [...level.start], visited: false }),
    controls(parent, value, level) {
      const pad = practiceGroup(parent, "Движение гостя");
      for (const [label, dx, dy] of routeDirections) mgBtn(pad, label, "seg-btn", () => moveGuest(value, level, dx, dy));
      mgBtn(pad, "Начать маршрут заново", "seg-btn", () => {
        value.pos = [...level.start]; value.visited = false; mgMsg(""); save();
      });
      return () => {};
    },
    tap(value, level, x, y) {
      const col = Math.floor((x - ROUTE_ORIGIN[0]) / ROUTE_CELL);
      const row = Math.floor((y - ROUTE_ORIGIN[1]) / ROUTE_CELL);
      moveGuest(value, level, col - value.pos[0], row - value.pos[1]);
    },
    check(value, level) {
      if (!value.visited) return "Зайди на жёлтую клетку со стойкой информации.";
      return sameCell(value.pos, level.exit) ? "" : "Теперь проведи гостя на зелёную клетку с дверью зала.";
    },
    draw(c, value, level) {
      H.sky(c, 320, 200, "#efe7ff", "#d9cbf7");
      H.text(c, value.visited ? "Зал отмечен зелёным" : "Сначала — стойка информации", 160, 28, 12, INK, "center", "900");
      for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
        const cell = [col, row], x = ROUTE_ORIGIN[0] + col * ROUTE_CELL, y = ROUTE_ORIGIN[1] + row * ROUTE_CELL;
        const blocked = level.blocked.some(p => sameCell(cell, p)), desk = sameCell(cell, level.desk), exit = sameCell(cell, level.exit);
        const color = blocked ? "#a99ebd" : desk ? "#ffd166" : exit ? "#c9f47b" : "#fffaf0";
        H.box(c, x + 2, y + 2, 40, 40, color, 5, 1.5);
        if (blocked || desk || exit) H.icon(c, blocked ? "flag" : desk ? "chat" : "check", x + 22, y + 21, 18);
        if (sameCell(cell, value.pos)) drawPerson(c, x + 22, y + 38, HEROES[S.resume?.hero || 0], { face: "down" }, t);
      }
    },
  },
  craft: {
    fresh: level => ({ width: level.initial[0], offset: level.initial[1], tested: false }),
    controls(parent, value) {
      const makeSlider = (key, label, min, max) => {
        const row = document.createElement("label"); row.className = "slider";
        const name = document.createElement("span"); name.className = "sl-name"; name.textContent = label;
        const input = document.createElement("input"); input.type = "range"; input.min = min; input.max = max; input.step = 2; input.value = value[key];
        const number = document.createElement("output"); number.textContent = value[key];
        input.addEventListener("input", () => { value[key] = Number(input.value); value.tested = false; number.textContent = input.value; save(); });
        row.append(name, input, number); parent.appendChild(row);
      };
      makeSlider("width", "Ширина основания", 32, 96);
      makeSlider("offset", "Положение стойки", -40, 40);
      return () => {};
    },
    check(value, level) { value.tested = true; return standResult(value, level); },
    draw(c, value, level) {
      H.sky(c, 320, 200, "#fff4e6", "#f0d7b6");
      H.box(c, 24, 152, 272, 25, "#c18a56", 5);
      H.fill(c, 160 - level.limit, 153, 2 * level.limit, 8, "#ffd166", 3);
      const half = value.width, center = 160 + value.offset * 2;
      const unstable = value.tested && !!standResult(value, level);
      H.box(c, 160 - half, 140, half * 2, 16, unstable ? "#ff8fb8" : "#9b6b46", 5);
      c.save(); c.translate(center, 140);
      if (unstable) c.rotate(value.offset < 0 ? -.19 : .19);
      H.box(c, -5, -55, 10, 55, "#a87447", 3);
      H.box(c, -34, -87, 68, 34, "#2a2350", 5);
      H.text(c, "В ЗАЛ", 0, -65, 12, "#ffd166", "center", "900");
      c.restore();
      H.text(c, value.tested ? (unstable ? "Испытание не пройдено" : "Табличка устойчива") : "Жёлтым отмечена доступная зона", 160, 22, 12, INK, "center", "900");
    },
  },
};

mgCv.addEventListener("click", event => {
  const m = MG;
  if (!m || m.state?.phase !== "play" || !["order", "opening"].includes(m.sid)) return;
  const rect = mgCv.getBoundingClientRect();
  const x = (event.clientX - rect.left) * 320 / rect.width;
  const y = (event.clientY - rect.top) * 200 / rect.height;
  if (m.sid === "opening") {
    OPENING_PLAY[S.target].tap?.(m, x, y);
    return;
  }
  const level = FESTIVAL_GAMES[S.target][m.state.round];
  FESTIVAL_PLAY[S.target].tap?.(m.state.value, level, x, y);
  m.updatePractice?.();
});

function festivalStage(c, title) {
  H.sky(c, 320, 200, "#efe7ff", "#d9cbf7");
  H.box(c, 7, 7, 306, 186, "#fcf4e3", 9);
  c.strokeStyle = "#b69acf"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(15, 17); c.quadraticCurveTo(160, 39, 305, 17); c.stroke();
  for (let i = 0; i < 10; i++) {
    const x = 26 + i * 29, y = 16 + 12 * Math.sin(i / 9 * Math.PI);
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 13, y + 1); c.lineTo(x + 5, y + 10); c.closePath();
    c.fillStyle = ["#ff8fb8", "#ffd166", "#c9f47b", "#a98bff"][i % 4]; c.fill();
  }
  if (title) H.text(c, title, 160, 51, 13, INK, "center", "900");
}

function openingGuest(c, x, y, i, moving) {
  c.save(); c.translate(x, y); c.scale(.72, .72);
  drawPerson(c, 0, 0, HEROES[(i + 1) % HEROES.length], { face: moving ? "right" : "down", moving, walk: t * 9 + i }, t);
  c.restore();
}

function openingPath(c, points, color, width) {
  c.beginPath(); c.moveTo(...points[0]); points.slice(1).forEach(p => c.lineTo(...p));
  c.lineCap = "round"; c.lineJoin = "round"; c.lineWidth = width; c.strokeStyle = color; c.stroke();
}

function openingFeedback(m, ok, text) {
  m.state.note = text;
  m.state.warning = !ok;
  if (ok) { m.state.phase = "ready"; chime(); }
  else { mgFail(text); m.state.mistakes = m.mistakes; }
  save(); m.renderOpening(true);
}

const SIGN_X = [98, 168, 244], SIGN_Y = 143;
const SIGN_STOPS = [[98, 100], [168, 100], [244, 100]];
function guestPath(value, first = 0) {
  const points = [[first ? SIGN_X[first - 1] + 15 : 30, SIGN_Y]];
  for (let index = first; index < SIGN_X.length; index++) {
    points.push([SIGN_X[index], SIGN_Y]);
    if (value.signs[index] === 0) return { points: [...points, SIGN_STOPS[index]], stop: index };
  }
  return { points: [...points, [284, SIGN_Y], [284, 165]], stop: -1 };
}
const TEAM_NAMES = ["Саша", "Даша"], OPENING_POSTS = ["Вход", "Развилка", "Дверь зала"];
const OPENING_CROWD = [
  { needed: [0,2], text: "Семьи ищут вход, а зал уже открывают для первой группы." },
  { needed: [0,1], text: "К входу подошли новые гости. На развилке спрашивают дорогу." },
  { needed: [1,2], text: "Новая группа уже внутри. Помоги у развилки и у двери зала." },
];
const STAND_GRID = ["####..", "###...", ".....#", "..####"];
const STAND_GOAL = [[4,0],[4,1]], STAND_ORIGIN = [64,59], STAND_CELL = 32;
const STAND_DELTA = [[1,0],[0,1],[-1,0],[0,-1]];
function standCells(pos, turn) {
  const [dx,dy] = STAND_DELTA[turn];
  return [pos, [pos[0]+dx,pos[1]+dy]];
}
function carryStand(m, dx, dy, rotation = 0) {
  const value = m.state.value, pos = [value.pos[0]+dx,value.pos[1]+dy], angle = (value.turn + rotation + 4) % 4;
  if (!standCells(pos, angle).every(([x,y]) => STAND_GRID[y]?.[x] === ".")) {
    mgMsg("Стойка задевает коробки или стену. Попробуй сдвинуться либо повернуть её на свободном месте.");
    return;
  }
  value.pos = pos; value.turn = angle; mgMsg(""); blip(); save();
}

const OPENING_PLAY = {
  design: {
    fresh: () => ({ signs: [0,0,1], lastRun: null }),
    controls(m, parent, actions) {
      const value = m.state.value;
      const update = () => buttons.forEach((button,i) => {
        button.textContent = `Стрелка ${i+1} ${value.signs[i] ? "→ прямо" : "↑ вверх"}`;
        button.setAttribute("aria-label", `Стрелка ${i+1}: ${value.signs[i] ? "прямо" : "вверх"}. Поменять направление`);
      });
      m.flipSign = index => { value.signs[index] = 1 - value.signs[index]; value.lastRun = null; mgMsg(""); blip(); save(); update(); };
      const group = practiceGroup(parent, "Переставь указатели");
      const buttons = value.signs.map((_,i) => mgBtn(group, "", "seg-btn", () => m.flipSign(i)));
      update();
      mgBtn(actions, "Впустить гостей", "big", () => {
        value.lastRun = [0,1,2].map(first => guestPath(value,first).stop);
        m.animationStart = t;
        const passed = value.lastRun.filter(stop => stop === 2).length;
        const wrong = value.lastRun.find(stop => stop !== 2);
        const where = wrong === 0 ? "к стойке информации" : wrong === 1 ? "к старому залу" : "в боковой проход";
        const sign = wrong === -1 ? 3 : wrong+1;
        openingFeedback(m, passed === 3, passed === 3 ? "Все три гостя нашли новый зал." : `${passed} из 3 гостей дошли. Кто-то ушёл ${where}. Проверь стрелку ${sign}.`);
      });
    },
    tap(m, x, y) {
      const index = SIGN_X.findIndex(center => Math.abs(x-center) < 20);
      if (index >= 0 && y > 115 && y < 175) m.flipSign(index);
    },
    draw(c, m) {
      const value = m.state.value;
      festivalStage(c, "Куда идут гости?");
      openingPath(c, [[27,SIGN_Y],[284,SIGN_Y],[284,165]], "#e6d6ee", 20);
      SIGN_STOPS.forEach(([x,y]) => openingPath(c, [[x,SIGN_Y],[x,y]], "#e6d6ee", 17));
      ["Стойка", "Старый зал", "Новый зал"].forEach((label,i) => {
        H.box(c, SIGN_X[i]-33, 65, 66, 34, i === 2 ? "#c9f47b" : "#e5d7f0", 5);
        H.text(c, label, SIGN_X[i], 85, 10, INK, "center", "800");
      });
      SIGN_X.forEach((x,i) => {
        H.box(c,x-13,122,26,23,"#ffd166",5,1.5);
        H.text(c,value.signs[i] ? "→" : "↑",x,139,15,INK,"center","900");
        H.text(c,String(i+1),x,166,10,INK,"center","900");
      });
      for (let i=0;i<3;i++) {
        const path = guestPath(value,i).points;
        if (!value.lastRun) { openingGuest(c,path[0][0]-i*8,187,i,false); continue; }
        const progress = reduce ? path.length-1 : clamp((t-(m.animationStart ?? t)-i*.18)*2.2,0,path.length-1);
        const j = Math.floor(progress), a = path[j], b = path[j+1] || a, q = progress-j;
        openingGuest(c,a[0]+(b[0]-a[0])*q-i*8,a[1]+(b[1]-a[1])*q+12+(i%2)*7,i,q>0);
      }
    },
  },
  code: {
    fresh: () => ({ cancelled: false, booked: ["Илья", "Соня"], waiting: ["Аня", "Даша", "Макс"], invited: null, log: "Илья сообщил, что не придёт." }),
    controls(m, parent, actions) {
      const value = m.state.value;
      const group = practiceGroup(parent, "Управление записью");
      const remove = mgBtn(group, "Отметить отмену Ильи", "seg-btn", () => {
        value.cancelled = true; value.booked = value.booked.filter(name => name !== "Илья");
        m.state.note = "";
        value.log = "Место освободилось. Кому предложить его дальше?"; save(); m.renderOpening(true);
      });
      remove.disabled = value.cancelled;
      const waiting = practiceGroup(parent, "Очередь ожидания");
      for (const guest of value.waiting) {
        const b = mgBtn(waiting, `Пригласить: ${guest}`, "seg-btn", () => {
          if (value.booked.length >= 2) { openingFeedback(m, false, "Места ещё заняты. Сначала отметь отмену Ильи."); return; }
          if (guest !== value.waiting[0]) { openingFeedback(m, false, `Первой в очереди сейчас ${value.waiting[0]}. Предложи место по порядку.`); return; }
          value.invited = guest; value.log = `${guest} получил(а) приглашение. Проверь ответ перед следующим шагом.`;
          m.state.note = ""; blip(); save(); m.renderOpening(true);
        });
        b.disabled = !!value.invited;
      }
      if (value.invited) mgBtn(actions, "Посмотреть ответ", "big", () => {
        const guest = value.invited;
        value.invited = null; value.waiting.shift();
        if (guest === "Аня") {
          value.log = "Аня не успевает и отказалась. Место всё ещё свободно.";
          m.state.note = ""; save(); m.renderOpening(true); return;
        }
        value.booked.push(guest);
        value.log = `${guest} подтверждает участие. Мест больше нет.`;
        openingFeedback(m, true, "Даша получила место по очереди. Теперь в зале два гостя, как и было запланировано.");
      });
    },
    draw(c, m) {
      const value = m.state.value;
      festivalStage(c, "Список у двери зала");
      H.box(c, 20, 63, 130, 79, "#fffaf0", 6); H.box(c, 161, 63, 139, 79, "#fffaf0", 6);
      H.text(c, `Места ${value.booked.length}/2`, 32, 82, 11, INK, "left", "900");
      H.text(c, "В ожидании", 173, 82, 11, INK, "left", "900");
      for (let n=0;n<3;n++) {
        if(n<2) H.text(c,value.booked[n] || "Свободно",32,101+n*15,11,value.booked[n] ? INK : "#6b4c91","left");
        if(value.waiting[n]) H.text(c,value.waiting[n]===value.invited ? `${value.waiting[n]} — ждём ответ` : value.waiting[n],173,101+n*15,10,INK,"left");
      }
      c.fillStyle = INK; c.textAlign = "left"; c.font = "700 10px system-ui";
      H.wrap(c, value.log, 21, 161, 276, 12);
    },
  },
  people: {
    fresh: () => ({ wave: 0, posts: [null,null], last: null }),
    controls(m, parent, actions) {
      const value = m.state.value, crowd = OPENING_CROWD[value.wave];
      for (const [i,name] of TEAM_NAMES.entries()) {
        const opts = practiceGroup(parent, `Куда поставить ${name === "Саша" ? "Сашу" : "Дашу"}?`);
        OPENING_POSTS.forEach((post,j) => {
          const b = mgBtn(opts, post, "seg-btn", () => {
            if (value.posts[1-i] === j) value.posts[1-i] = null;
            value.posts[i] = j; value.last = null; m.state.note = ""; blip(); save(); m.renderOpening();
            optsFocus();
          });
          b.setAttribute("aria-pressed", value.posts[i] === j);
        });
        const optsFocus = () => parent.querySelectorAll("button")[i * OPENING_POSTS.length + value.posts[i]]?.focus();
      }
      const clue = document.createElement("p"); clue.className = "situ"; clue.textContent = crowd.text; parent.prepend(clue);
      mgBtn(actions, `Принять группу ${value.wave+1} из 3`, "big", () => {
        if (value.posts.includes(null)) { mgMsg("Назначь место обоим помощникам."); return; }
        const missed = crowd.needed.find(post => !value.posts.includes(post));
        if (missed != null) {
          value.last = { ok: false, missed };
          m.animationStart = t;
          openingFeedback(m, false, `Точка «${OPENING_POSTS[missed]}» осталась пустой, там задержались гости. Поменяй расстановку для этой группы.`);
          return;
        }
        value.last = { ok: true }; m.animationStart = t;
        if (value.wave === OPENING_CROWD.length-1) openingFeedback(m, true, "Все три группы в зале. У входа свободно, можно начинать.");
        else {
          value.wave++; m.state.note = "Эта группа прошла. Посмотри, где теперь нужна помощь.";
          m.state.warning = false;
          save(); m.renderOpening(true);
        }
      });
    },
    draw(c, m) {
      const value = m.state.value;
      festivalStage(c, `Группа ${value.wave+1} из ${OPENING_CROWD.length}`);
      const needed = OPENING_CROWD[value.wave].needed;
      OPENING_POSTS.forEach((post,i) => {
        const x = 14+i*100, assigned = value.posts.indexOf(i);
        const missed = value.last?.missed === i;
        H.box(c,x,67,92,105,missed ? "#ffc2b5" : needed.includes(i) ? "#ffe9b0" : "#e8dff5",6);
        H.text(c,post,x+46,86,10,INK,"center","900");
        if (assigned >= 0) {
          const who = assigned === 0 ? "sasha" : "dasha";
          drawPerson(c,x+46,145,WORLD_PEOPLE[who].look,{face:"down"},t);
        }
        H.text(c,assigned<0 ? "Свободно" : TEAM_NAMES[assigned],x+46,163,10,INK,"center","800");
      });
      if (value.last) for (let i=0;i<3;i++) {
        const p = reduce ? 1 : clamp((t-(m.animationStart ?? t)-i*.15)*1.5,0,1);
        const dest = value.last.ok ? 260 : 58 + value.last.missed*100;
        openingGuest(c,26+(dest-26)*p-i*12,183,i,p<1);
      }
    },
  },
  craft: {
    fresh: () => ({ pos:[0,2], turn:0, tested:false }),
    controls(m, parent, actions) {
      const group = practiceGroup(parent, "Передвинуть стойку");
      for (const [label, dx, dy] of routeDirections) mgBtn(group,label,"seg-btn",()=>carryStand(m,dx,dy));
      const turn = practiceGroup(parent, "Повернуть вокруг отмеченного края");
      mgBtn(turn,"↶ Повернуть влево","seg-btn",()=>carryStand(m,0,0,-1));
      mgBtn(turn,"↷ Повернуть вправо","seg-btn",()=>carryStand(m,0,0,1));
      mgBtn(turn,"Вернуть к началу","seg-btn",()=>{
        m.state.value = OPENING_PLAY.craft.fresh(); m.state.note = ""; save(); m.renderOpening(true);
      });
      mgBtn(actions,"Проверить проход","big",()=>{
        const value = m.state.value, cells = standCells(value.pos,value.turn);
        value.tested = STAND_GOAL.every(goal=>cells.some(cell=>sameCell(goal,cell)));
        openingFeedback(m,value.tested,value.tested ? "Стойка на месте. Гости проходят мимо, не задевая табличку." : "Поставь оба конца стойки на зелёные клетки. Тогда проход останется свободным.");
      });
    },
    tap(m,x,y) {
      const [cx,cy] = m.state.value.pos;
      const tx = Math.floor((x-STAND_ORIGIN[0])/STAND_CELL), ty = Math.floor((y-STAND_ORIGIN[1])/STAND_CELL);
      if (Math.abs(tx-cx)+Math.abs(ty-cy)===1) carryStand(m,tx-cx,ty-cy);
    },
    draw(c,m) {
      const value = m.state.value, cells = standCells(value.pos,value.turn);
      festivalStage(c, "Путь таблички к новому входу");
      for (let y=0;y<STAND_GRID.length;y++) for (let x=0;x<STAND_GRID[y].length;x++) {
        const left=STAND_ORIGIN[0]+x*STAND_CELL, top=STAND_ORIGIN[1]+y*STAND_CELL;
        const wall=STAND_GRID[y][x]==="#", goal=STAND_GOAL.some(g=>sameCell(g,[x,y]));
        H.box(c,left+1,top+1,STAND_CELL-2,STAND_CELL-2,wall?"#dbc0a0":goal?"#c9f47b":"#fffaf0",4,1);
        if (wall) {
          H.box(c,left+8,top+8,19,19,"#be8d5a",2,1);
          openingPath(c,[[left+9,top+25],[left+25,top+9]],"#e1ba86",2);
        }
        else if(goal) H.icon(c,"flag",left+STAND_CELL/2,top+STAND_CELL/2,16);
      }
      const centers = cells.map(([x,y])=>[STAND_ORIGIN[0]+(x+.5)*STAND_CELL,STAND_ORIGIN[1]+(y+.5)*STAND_CELL]);
      openingPath(c,centers,"#2a2350",28); openingPath(c,centers,"#a98bff",23);
      H.circle(c,centers[0][0],centers[0][1],5,"#ffd166",1);
      H.icon(c,"poster",centers[1][0],centers[1][1],19);
      if (value.tested) H.icon(c,"check",289,109,25);
    },
  },
};

const SHOW_PADS = [
  { label: "Свет", icon: "bulb", color: "#ffd166" },
  { label: "Звук", icon: "headphones", color: "#b9a2ff" },
  { label: "Занавес", icon: "film", color: "#ff9fc4" },
];
const SHOW_CUES = {
  open: { pad: 2, label: "Открой занавес" },
  close: { pad: 2, label: "Закрой занавес" },
  track: { label: "Удержи луч на танцоре", track: true },
  beat: { pad: 1, label: "Нажимай «Звук» на каждом ударе", beat: true },
  hold: { pad: 0, label: "Держи свет, пока артисты кланяются", hold: 1.4 },
};
const SHOW_VERSION = 2, SHOW_WARNING = 3, SHOW_WINDOW = 3.8, SHOW_INTERVAL = 8.6;
const SHOW_BEATS = [0,1.15,2.3], SHOW_BEAT_TOLERANCE = .44;
const SHOW_ROUNDS = [
  { title: "Репетиция", intro: "Попробуй вести прожектор ползунком и сыграть три удара на кнопке «Звук». Перед каждым действием будет обратный отсчёт.",
    cues: ["track","beat"] },
  { title: "Свет, звук, занавес", intro: "Пять действий за один номер. Открой занавес, поймай танцора лучом, сыграй три удара, подсвети поклон и закрой сцену. Клавиши пульта — 1, 2 и 3.",
    cues: ["open","track","beat","hold","close"] },
];
const showCueTime = (round, index) => SHOW_WARNING + index * SHOW_INTERVAL;
const showElapsed = run => run.elapsed + (run.paused ? 0 : (performance.now() - run.start) / 1000);
const showTarget = elapsed => 160 + Math.sin(elapsed * .78 + 1) * 62;

function initStageShow(m) {
  if (S.drafts?.show?.version !== SHOW_VERSION && S.drafts) delete S.drafts.show;
  m.state = draftFor(m.sid, { scores: [], version: SHOW_VERSION });
  m.run = null;
  showRoundScreen(m);
}

function showRoundScreen(m, completedRound = null) {
  const completed = m.state.scores.length;
  const finished = completed === SHOW_ROUNDS.length;
  const next = SHOW_ROUNDS[completed];
  const score = m.state.scores[completed - 1];
  $("mg").classList.remove("show-live");
  $("mgCtl").replaceChildren(); $("mgAct").replaceChildren();
  $("mgKicker").textContent = "Пульт сцены";
  $("mgTitle").textContent = finished ? "Зал аплодирует!" : (SHOW_ROUNDS[completedRound]?.title || next.title);
  $("mgBrief").parentElement.hidden = false;
  $("mgBrief").previousElementSibling.hidden = true;
  $("mgBrief").textContent = finished ? "Номер окончен. Артисты кланяются зрителям." :
    completedRound === null ? next.intro : "Репетиция закончилась. Можно выйти на сцену.";
  if (finished) {
    const scores = m.state.scores.slice(1);
    const summary = {
      version: SHOW_VERSION,
      hits: scores.reduce((sum, item) => sum + item.hits, 0),
      total: SHOW_ROUNDS.slice(1).reduce((sum, round) => sum + round.cues.length, 0),
      best: Math.max(...scores.map(item => item.best)),
    };
    mgMsg(`Сигналы ${summary.hits} из ${summary.total} · Лучшая серия ${summary.best}`, "good");
    const button = mgBtn($("mgAct"), "Вернуться в холл", "big", () => finishCareer(summary));
    button.focus({ preventScroll: true });
    return;
  }
  mgMsg(completedRound === null ? "" : `Сигналы: ${score.hits} из ${SHOW_ROUNDS[completedRound].cues.length}`, "good");
  const start = () => {
    if (completedRound === null) { startShowRound(m, completed); return; }
    m.run = null; showRoundScreen(m);
    $("mgAct").querySelector("button").focus({ preventScroll: true });
  };
  const label = completedRound !== null ? "К выступлению" : completed === 0 ? "Начать репетицию" : "Начать выступление";
  const button = mgBtn($("mgAct"), label, "big", start);
  if (completedRound !== null) mgBtn($("mgAct"), "Повторить номер", "big alt", () => {
    m.state.scores.pop(); save(); startShowRound(m, completedRound);
  });
  if (completed === 0) mgBtn($("mgAct"), "Сразу к выступлению", "big alt", () => {
    m.state.scores.push({hits: 0, best: 0}); save(); showRoundScreen(m);
    $("mgAct").querySelector("button").focus({preventScroll:true});
  });
  if (completedRound !== null) button.focus({ preventScroll: true });
}

function startShowRound(m, index) {
  const round = SHOW_ROUNDS[index];
  const run = m.run = {
    round, index, cue: 0, start: performance.now(), elapsed: 0, paused: false, done: false,
    hits: 0, streak: 0, best: 0, held: null, feedback: "", feedbackUntil: 0,
    curtain: index === 0 ? 0 : 1, curtainGoal: index === 0 ? 0 : 1,
    lightUntil: 0, musicUntil: 0, nextNote: 0, note: 0, aim: 160, lockedAt: null, beats: new Set(),
  };
  $("mg").classList.add("show-live");
  $("mg").querySelector(".mg-card").scrollTop = 0;
  $("mgKicker").textContent = "Пульт сцены";
  $("mgTitle").textContent = round.title;
  $("mgBrief").parentElement.hidden = true;
  $("mgCtl").replaceChildren(); $("mgAct").replaceChildren(); mgMsg("");
  const cueBox = document.createElement("div");
  cueBox.className = "show-cue";
  cueBox.setAttribute("role", "status");
  cueBox.innerHTML = '<div class="show-cue-strip"><span class="show-cue-status"></span><span class="show-countdown" aria-hidden="true"></span></div><strong></strong><div class="show-meter" aria-hidden="true"></div><div class="show-beats" aria-hidden="true" hidden><span>1</span><span>2</span><span>3</span></div>';
  const padRow = document.createElement("div");
  padRow.className = "show-pads";
  $("mgCtl").append(cueBox, padRow);
  const pads = SHOW_PADS.map(({ label, icon, color }, pad) => {
    const b = mgBtn(padRow, "", "show-pad", e => {
      if (e.detail === 0) hitShowCue(run, pad, "click");
    });
    b.style.setProperty("--pad", color);
    b.innerHTML = `${KB_ICONS.svg(icon)}<span>${label}</span><kbd>${pad + 1}</kbd>`;
    b.addEventListener("pointerdown", e => {
      if (e.button !== 0 || !e.isPrimary || run.paused) return;
      b.setPointerCapture(e.pointerId);
      hitShowCue(run, pad, e.pointerId);
    });
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
      b.addEventListener(event, e => releaseShowCue(run, e.pointerId));
    }
    return b;
  });
  const aiming = document.createElement("label");
  aiming.className = "show-aim";
  aiming.hidden = true;
  aiming.innerHTML = `${KB_ICONS.svg("bulb")}<span>Двигай прожектор</span><input type="range" min="65" max="255" value="160" aria-label="Положение прожектора">`;
  const slider = aiming.querySelector("input");
  slider.addEventListener("input", () => { run.aim = Number(slider.value); run.aimMoved = true; });
  $("mgCtl").appendChild(aiming);
  const pause = mgBtn($("mgAct"), "Пауза", "show-pause", () => toggleShowPause(run));
  const status = document.createElement("span");
  status.className = "show-score";
  $("mgAct").prepend(status);
  const rhythm = cueBox.querySelector(".show-beats");
  run.ui = { cueBox, tempo: cueBox.querySelector(".show-cue-status"), countdown: cueBox.querySelector(".show-countdown"), text: cueBox.querySelector("strong"), meter: cueBox.querySelector(".show-meter"), rhythm, beats: [...rhythm.children], pads, padRow, aiming, slider, pause, status };
  pause.focus({ preventScroll: true });
  updateStageShow(m);
}

function toggleShowPause(run) {
  if (!run || run.done) return;
  if (!run.paused) {
    run.elapsed = showElapsed(run);
    run.held = null; run.lockedAt = null;
  } else run.start = performance.now();
  run.paused = !run.paused;
}

function hitShowCue(run, pad, input) {
  if (run.paused || run.done || run.held) return;
  const cue = SHOW_CUES[run.round.cues[run.cue]];
  if (!cue || cue.pad !== pad) return;
  const now = showElapsed(run), at = showCueTime(run.round, run.cue);
  if (now < at || now > at + SHOW_WINDOW) return;
  if (cue.beat) {
    const beat = SHOW_BEATS.findIndex(offset => Math.abs(now-at-offset) <= SHOW_BEAT_TOLERANCE);
    if (beat >= 0 && !run.beats.has(beat)) {
      run.beats.add(beat);
      run.musicUntil = now + .52; run.nextNote = now;
      if (run.beats.size === SHOW_BEATS.length) resolveShowCue(run, true, now);
    }
    return;
  }
  if (cue.hold) {
    run.held = { input, since: now };
    beep(540, .09, "sine", .055);
  } else resolveShowCue(run, true, now);
}

function releaseShowCue(run, input) {
  if (run.held?.input !== input) return;
  const now = showElapsed(run);
  if (now - run.held.since >= SHOW_CUES[run.round.cues[run.cue]].hold) resolveShowCue(run, true, now);
  else run.held = null;
}

function resolveShowCue(run, hit, now) {
  const cue = run.round.cues[run.cue++];
  run.held = null; run.lockedAt = null;
  if (hit) {
    run.hits++;
    run.best = Math.max(run.best, ++run.streak);
    run.feedback = run.streak > 2 ? `Серия ×${run.streak}!` : "Вовремя!";
  } else { run.streak = 0; run.feedback = "Сигнал пропущен"; }
  run.feedbackUntil = now + .95;
  if (cue === "track" && hit) run.lightUntil = now + 2.2;
  if (cue === "hold" && hit) run.lightUntil = now + 1;
  if (cue === "beat" && hit) {
    run.musicUntil = now + 2.2; run.nextNote = now; run.note = 0;
  }
  if (cue === "open" || cue === "close") run.curtainGoal = cue === "open" ? 0 : 1;
  if (hit && cue !== "beat") beep(740, .12, "sine", .065);
}

function updateStageShow(m) {
  const run = m.run;
  if (!run || run.done) return;
  const { round, ui } = run, now = showElapsed(run);
  const cue = SHOW_CUES[round.cues[run.cue]], at = showCueTime(round, run.cue);
  if (!run.paused && cue) {
    if (cue.track && now >= at && now <= at + SHOW_WINDOW) {
      const onTarget = run.aimMoved && Math.abs(run.aim - showTarget(now)) <= 21;
      run.lockedAt = onTarget ? (run.lockedAt ?? now) : null;
      if (run.lockedAt !== null && now - run.lockedAt >= .85) resolveShowCue(run, true, now);
    }
    if (run.held && now - run.held.since >= cue.hold) resolveShowCue(run, true, now);
    else if (!run.held && now > at + SHOW_WINDOW) resolveShowCue(run, cue.beat && run.beats.size >= 2, now);
  }
  if (!run.paused && run.nextNote <= now && now < run.musicUntil) {
    const melody = [392,494,587,494,440,523,659,523];
    beep(melody[run.note++ % melody.length], .16, "triangle", .045); run.nextNote = now + .225;
  }
  if (!run.paused && run.cue === round.cues.length && now > run.feedbackUntil + .55) {
    run.done = true;
    m.state.scores.push({ hits: run.hits, best: run.best });
    save(); chime(); showRoundScreen(m, run.index); return;
  }
  const current = SHOW_CUES[round.cues[run.cue]], due = showCueTime(round, run.cue);
  const approaching = current && now >= due - SHOW_WARNING;
  const active = approaching && now >= due;
  const mode = run.paused ? "pause" : active ? "now" : approaching ? "soon" : now < run.feedbackUntil ? "feedback" : "wait";
  const beat = active && current.beat ? SHOW_BEATS.findIndex(offset => Math.abs(now-due-offset) <= SHOW_BEAT_TOLERANCE) : -1;
  const marker = { pause: "Пауза", now: beat < 0 && current?.beat ? "Смотри на ритм" : "Сейчас!", soon: "Приготовься", feedback: run.feedback, wait: "Скоро на сцене" }[mode];
  const countdown = mode === "soon" ? `${Math.ceil(due-now)} сек.` : active && current.beat ? `${run.beats.size} / 3` : "";
  const label = run.paused ? "Нажми «Продолжить»" : current?.label || "Номер окончен";
  if (ui.text.textContent !== label) ui.text.textContent = label;
  if (ui.tempo.textContent !== marker) ui.tempo.textContent = marker;
  if (ui.countdown.textContent !== countdown) ui.countdown.textContent = countdown;
  ui.cueBox.dataset.mode = mode;
  const progress = run.held ? (now - run.held.since) / current.hold : run.lockedAt !== null ? (now-run.lockedAt)/.85 :
    active ? 1 - (now - due) / SHOW_WINDOW :
    approaching ? 1 - (due-now)/SHOW_WARNING : 0;
  const rhythmVisible = active && current.beat && !run.paused;
  ui.rhythm.hidden = !rhythmVisible;
  ui.meter.hidden = !!rhythmVisible;
  if (rhythmVisible) ui.beats.forEach((dot,index) => {
    const remaining = due + SHOW_BEATS[index] - now;
    dot.dataset.state = run.beats.has(index) ? "hit" : index === beat ? "now" : remaining > 0 && remaining < .7 ? "soon" : remaining < 0 ? "miss" : "";
  });
  ui.meter.style.setProperty("--fill", String(clamp(progress,0,1)));
  const tracking = Boolean(approaching && current.track);
  if (!tracking && document.activeElement === ui.slider) ui.pause.focus({preventScroll:true});
  ui.padRow.hidden = tracking;
  ui.aiming.hidden = !tracking;
  ui.slider.disabled = run.paused;
  ui.pads.forEach((pad,i) => {
    pad.dataset.active = !run.paused && approaching && i === current.pad ?
      (current.beat && active && (beat < 0 || run.beats.has(beat)) ? "soon" : mode) : "";
    pad.disabled = run.paused;
  });
  const pauseLabel = run.paused ? "Продолжить" : "Пауза";
  const score = `${run.hits} из ${round.cues.length} сигналов`;
  if (ui.pause.textContent !== pauseLabel) ui.pause.textContent = pauseLabel;
  if (ui.status.textContent !== score) ui.status.textContent = score;
}

const activeShow = () => MG?.sid === "show" && MG.run && !MG.run.done ? MG.run : null;
const showKey = code => /^(?:Digit|Numpad)[1-3]$/.test(code) ? Number(code.slice(-1)) - 1 : -1;
addEventListener("keydown", e => {
  const run = activeShow();
  if (!run) return;
  let pad = showKey(e.code);
  if (e.code === "Enter" || e.code === "Space") pad = run.ui.pads.indexOf(e.target);
  if (pad < 0) return;
  e.preventDefault();
  if (!e.repeat) hitShowCue(run, pad, e.code);
});
addEventListener("keyup", e => { const run = activeShow(); if (run) releaseShowCue(run, e.code); });
function pauseStageShow() { const run = activeShow(); if (run && !run.paused) toggleShowPause(run); }
addEventListener("blur", pauseStageShow);
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseStageShow(); });

function drawStageShow(c, m) {
  updateStageShow(m);
  const run = m.run, elapsed = run ? showElapsed(run) : 0;
  const encore = m.state.scores.length === SHOW_ROUNDS.length;
  const playing = run && !run.done;
  const music = playing && elapsed < run.musicUntil;
  const tracking = playing && run.round.cues[run.cue] === "track" && elapsed >= showCueTime(run.round,run.cue)-SHOW_WARNING;
  const lit = encore || playing && (tracking || run.held || elapsed < run.lightUntil);
  const colors = ["#ffd166","#c0a3ff","#ff8fb8"];
  H.sky(c, 320, 200, "#23203f", "#3c285f");
  H.box(c, 13, 11, 294, 149, "#322457", 11, 2.5);
  const backdrop = run?.index === 1 ? "#604071" : "#513a7b";
  H.box(c, 27, 24, 266, 121, backdrop, 6);
  for (let i=0;i<11;i++) {
    H.circle(c, 35+i*25, 16, 2.7, colors[i%3], 1);
    H.icon(c,"sparkle",46+(i*59)%228,38+(i*27)%61,i%3 ? 9 : 15);
  }
  H.box(c, 27, 124, 266, 28, "#c78f6b", 5);
  for (let i=0;i<7;i++) H.fill(c,30,128+i*3,260,1,"rgba(71,36,49,.24)");
  for (const x of [37,268]) {
    H.box(c,x,101,15,28,"#29233f",3,1.5);
    H.circle(c,x+7.5,109,3,music?"#ff8fb8":"#765a90",1);
    H.circle(c,x+7.5,120,4,music?"#ffd166":"#765a90",1);
  }
  const shift = reduce ? 0 : Math.sin(elapsed * (music ? 3.4 : 1.18)) * (music ? 28 : 15);
  const center = tracking ? showTarget(elapsed) : 160 + shift;
  const beamX = tracking ? run.aim : center;
  if (lit) {
    const beam = c.createLinearGradient(0,27,0,138);
    beam.addColorStop(0,"#ffeb9d"); beam.addColorStop(1,"rgba(255,224,116,.22)");
    const radius = tracking ? 24 : 57;
    c.beginPath(); c.moveTo(145,26); c.lineTo(175,26); c.lineTo(beamX+radius,137); c.lineTo(beamX-radius,137); c.closePath();
    c.fillStyle=beam; c.fill();
    c.fillStyle=run?.lockedAt != null ? "#c9f47b" : "#ffdf944d"; c.beginPath(); c.ellipse(beamX,137,radius,9,0,0,Math.PI*2); c.fill();
  }
  const cast = tracking ? [WORLD_PEOPLE.dasha.look] : encore || run?.index > 0 ? [WORLD_PEOPLE.dasha.look, WORLD_PEOPLE.sasha.look, WORLD_PEOPLE.lera.look] : [WORLD_PEOPLE.sasha.look];
  cast.forEach((look,i) => {
    const x = center + (i-(cast.length-1)/2)*54;
    const bow = run?.held && !reduce ? Math.sin(clamp((elapsed-run.held.since)/1.4,0,1)*Math.PI)*6 : 0;
    c.save(); c.globalAlpha = lit ? 1 : .72;
    drawPerson(c, x, 139+bow, look, { face:"down", moving: music && !reduce, walk:elapsed*15+i, phase:i }, t);
    c.restore();
  });
  if (music) for (let i=0;i<4;i++) H.text(c,i%2 ? "♪" : "♫", 62+i*65, 75-(elapsed*21+i*12)%28, 17, colors[i%3], "center", "900");
  if (run) run.curtain += (run.curtainGoal-run.curtain)*(reduce ? 1 : .17);
  const closed = encore ? 0 : run ? run.curtain : .27;
  const width = 24 + closed*110;
  for (const right of [false,true]) {
    const x = right ? 293-width : 27;
    H.box(c,x,24,width,118,"#b03566",4,1.5);
    for (let i=1;i<=5;i++) H.fill(c,x+i*width/6,27,Math.max(1,width/24),109,i%2?"#862d58":"#d25380",2);
    H.fill(c,right?x:x+width-4,30,4,103,"#e5809d",1);
  }
  H.fill(c,21,21,278,9,"#f594b1",4);
  for (let i=0;i<9;i++) {
    const x=22+i*34, y=186+(i%2)*7;
    const jump=encore && !reduce ? Math.abs(Math.sin(t*7+i))*8 : 0;
    H.fill(c,x-11,y-jump,22,22,"#221b37",9);
    H.circle(c,x,y-jump-4,i%2?8:9,["#3b2b58","#4a3568","#654379"][i%3],1);
  }
  if (encore) for(let i=0;i<16;i++) {
    H.fill(c,50+i*61%223,39+(i*23+(reduce?0:t*22))%87,4,5,colors[i%3],1);
  }
}

const TEMPLATES = {
  "stage-show": { init: initStageShow, draw: drawStageShow },
  "festival-opening": {
    init(m) {
      const direction = S.target, play = OPENING_PLAY[direction];
      const draft = m.state = draftFor(m.sid, { phase: "play", value: play.fresh(), note: "", warning: false, mistakes: 0 });
      m.mistakes = draft.mistakes;
      m.animationStart = t;
      const controls = $("mgCtl"), actions = $("mgAct");
      const brief = $("mgBrief"), briefLabel = brief.previousElementSibling;
      m.renderOpening = (moveFocus = false) => {
        controls.replaceChildren(); actions.replaceChildren();
        $("mgKicker").textContent = "Фестиваль начался";
        $("mgTitle").textContent = draft.phase === "finished" ? "Фестиваль открыт!" : m.sp.title;
        if (briefLabel) briefLabel.textContent = draft.phase === "question" ? "Саша:" : draft.phase === "finished" ? "Итог:" : "Задание:";
        brief.textContent = draft.phase === "question" ? m.sp.question :
          draft.phase === "finished" ? m.sp.evidence : m.sp.brief;
        $("mgHow").hidden = true;
        mgMsg(draft.note, draft.note ? (draft.warning ? "bad" : "good") : "");
        if (draft.phase === "play") play.controls(m, controls, actions);
        else if (draft.phase === "ready") {
          mgBtn(actions, "Обсудить с Сашей", "big", () => {
            draft.phase = "question"; draft.note = ""; save(); m.renderOpening(true);
          });
        } else if (draft.phase === "question") {
          const options = document.createElement("div"); options.className = "pick-col"; controls.appendChild(options);
          m.sp.answers.forEach((text, index) => mgBtn(options, text, "pick", () => {
            draft.answer = index; draft.phase = "finished";
            draft.note = m.sp.feedback; draft.warning = false; m.animationStart = t;
            chime(); save(); m.renderOpening(true);
          }));
        } else {
          mgBtn(actions, "Вернуться в холл", "big", () => finishCareer({ dir: direction, answer: draft.answer }));
        }
        if (moveFocus) (actions.querySelector("button") || controls.querySelector("button"))?.focus();
      };
      m.renderOpening();
    },
    draw(c, m) {
      if (m.state.phase !== "finished") { OPENING_PLAY[S.target].draw(c,m); return; }
      festivalStage(c);
      const colors = ["#ff8fb8", "#ffd166", "#a98bff", "#c9f47b"];
      const elapsed = clamp((t-(m.animationStart ?? t))*1.6,0,1);
      for (let i=0;i<20;i++) {
        const x = 25 + i*47%270, y = 62 + i*27%75, dy = reduce ? 0 : elapsed*12;
        H.fill(c,x,y+dy,4,7,colors[i%colors.length],2);
      }
      H.icon(c,"party",160,108,58);
      for (let i=0;i<3;i++) openingGuest(c,108+i*52,172,i,false);
    },
  },
  "order-work": {
    init(m) {
      const direction = S.target;
      const levels = FESTIVAL_GAMES[direction], game = FESTIVAL_PLAY[direction];
      const draft = m.state = draftFor("festival", { round: 0, phase: "play", value: game.fresh(levels[0], 0), practice: [], mistakes: 0 });
      m.mistakes = draft.mistakes;
      const ctl = $("mgCtl"), act = $("mgAct");
      const changePhase = phase => { draft.phase = phase; save(); render(true); };
      const render = (moveFocus = false) => {
        const level = levels[draft.round];
        ctl.replaceChildren(); act.replaceChildren(); mgMsg("");
        m.updatePractice = null;
        $("mgTitle").textContent = level.title;
        $("mgBrief").textContent = draft.phase === "play" ? level.brief : level.question;
        $("mgKicker").textContent = `${m.sp.name} · ${draft.round + 1} из ${levels.length}`;
        $("mgHow").innerHTML = KB_ICONS.svg(draft.phase === "play" ? "tap" : "chat") +
          (draft.phase === "play" ? "Выполни задачу и проверь результат" : "Один вопрос перед следующей сценой");
        if (draft.phase === "play") {
          m.updatePractice = game.controls(ctl, draft.value, level, draft.round);
          mgBtn(act, direction === "craft" ? "Испытать" : "Проверить", "big", () => {
            const issue = game.check(draft.value, level);
            if (issue) { mgFail(issue); draft.mistakes = m.mistakes; save(); return; }
            changePhase("question");
          });
        } else if (draft.phase === "question") {
          const options = document.createElement("div"); options.className = "pick-col"; ctl.appendChild(options);
          level.answers.forEach((answer, index) => mgBtn(options, answer, "pick", () => {
            draft.practice[draft.round] = { value: draft.value, answer: index };
            if (index !== level.good) { m.mistakes++; draft.mistakes = m.mistakes; }
            changePhase("feedback");
          }));
        } else {
          const correct = draft.practice[draft.round].answer === level.good;
          mgMsg(level.feedback, correct ? "good" : "");
          const last = draft.round === levels.length - 1;
          mgBtn(act, last ? "Передать работу наставнику" : "К следующей мини-игре", "big", () => {
            if (last) {
              mgSuccess(m.sp.passed, { dir: direction, practice: draft.practice });
              return;
            }
            draft.round++;
            draft.value = game.fresh(levels[draft.round], draft.round);
            changePhase("play");
          });
        }
        if (moveFocus) (ctl.querySelector("button") || act.querySelector("button"))?.focus();
      };
      render();
    },
    draw(c, m) { FESTIVAL_PLAY[S.target].draw(c, m.state.value, FESTIVAL_GAMES[S.target][m.state.round], m.state.round); },
  },
  "offer-chat": {
    init(m) {
      const draft = m.state = draftFor(m.sid, { asked: [], mistakes: 0 });
      m.mistakes = draft.mistakes;
      const ctl = $("mgCtl");
      const note = document.createElement("p"); note.className = "situ"; ctl.appendChild(note);
      const history = document.createElement("div"); history.className = "vac-list"; history.setAttribute("aria-live", "polite"); ctl.appendChild(history);
      const questions = document.createElement("div"); questions.className = "pick-col"; ctl.appendChild(questions);
      const names = ["Компания «Старт»", "Команда «Первый выход»"];
      const render = () => {
        note.textContent = draft.asked.length < 2 ? `Вопросы работодателям: ${draft.asked.length} из 2` : "У тебя есть ответы двух работодателей. Что сделаешь?";
        history.replaceChildren();
        draft.asked.forEach(index => {
          const topic = OFFER_TOPICS[index], entry = document.createElement("div"); entry.className = "vac";
          entry.innerHTML = `<b>${esc(topic.ask)}</b>${topic.replies.map((reply,i) => `<p><strong>${names[i]}.</strong> ${esc(reply)}</p>`).join("")}`;
          history.appendChild(entry);
        });
        const decide = (accepted, note) => {
          mgSuccess(note, { accepted, asked: [...draft.asked] });
        };
        questions.replaceChildren();
        if (draft.asked.length < 2) {
          OFFER_TOPICS.forEach((topic,index) => {
            const b = mgBtn(questions, topic.ask, "pick", () => {
              draft.asked.push(index); blip(); mgMsg(""); save(); render();
              questions.querySelector("button:not([disabled])")?.focus();
            });
            b.disabled = draft.asked.includes(index);
          });
          return;
        }
        mgBtn(questions, "Попросить «Старт» прислать условия письменно", "pick", () => decide(true, "«Старт» прислал условия для обсуждения. На собеседовании сможешь задать оставшиеся вопросы."));
        mgBtn(questions, "Сразу согласиться на условия «Первого выхода»", "pick", () => {
          mgFail("Тебя торопят и не дают условий заранее. В таком случае лучше ничего не переводить и прекратить переписку. Выбери, как продолжить.");
          draft.mistakes = m.mistakes; save();
        });
        mgBtn(questions, "Пока отказаться от обоих предложений", "pick", () => decide(false, "Ты взял паузу. Можно обсудить вопросы дома, а дальше потренироваться на учебном собеседовании."));
      };
      render();
    },
    draw(c, m) {
      H.sky(c, 320, 200, "#efe7ff", "#d9cbf7");
      H.box(c, 43, 21, 234, 63, "#fffaf0", 9);
      H.box(c, 43, 103, 234, 63, "#fffaf0", 9);
      H.icon(c, "chat", 69, 52, 26); H.icon(c, "chat", 69, 133, 26);
      H.text(c, "Старт", 91, 47, 14, INK, "left", "900");
      H.text(c, "Первый выход", 91, 129, 14, INK, "left", "900");
      const status = m.state.asked.length ? `Ответов: ${m.state.asked.length}` : "Ждёт твоего вопроса";
      H.text(c, status, 91, 65, 10, "#584676", "left");
      H.text(c, status, 91, 147, 10, "#584676", "left");
    },
  },
  judge: {
    init(m) {
      const cards = m.sp.build(m.ctx); m.state = { cards, marks: cards.map(() => null), checked: false };
      const ctl = $("mgCtl"); const list = document.createElement("div"); list.className = "vac-list"; ctl.appendChild(list);
      cards.forEach((cd, i) => {
        const el = document.createElement("div"); el.className = "vac";
        el.innerHTML = `<b>${esc(cd.title)}</b><p>${esc(cd.text)}</p><div class="vac-btns"><button type="button" class="vbtn" data-v="0">${KB_ICONS.svg("check")}Настоящая</button><button type="button" class="vbtn" data-v="1">${KB_ICONS.svg("flag")}Подозрительная</button></div><p class="vac-why" hidden></p>`;
        el.querySelectorAll(".vbtn").forEach(b => b.addEventListener("click", () => { if (m.state.checked) return; m.state.marks[i] = b.dataset.v === "1"; el.querySelectorAll(".vbtn").forEach(x => x.setAttribute("aria-pressed", x === b)); blip(); }));
        list.appendChild(el);
      });
      mgBtn($("mgAct"), "Проверить", "big", () => {
        if (m.state.checked) return;
        const left = m.state.marks.filter(x => x === null).length;
        if (left) { mgMsg(`Отметь все вакансии: осталось ${left}.`); return; }
        m.state.checked = true;
        let ok = 0;
        list.querySelectorAll(".vac").forEach((el, i) => { const right = m.state.marks[i] === cards[i].fake; if (right) ok++; else m.mistakes++; el.classList.add(right ? "right" : "wrong"); const w = el.querySelector(".vac-why"); w.hidden = false; w.innerHTML = KB_ICONS.svg(right ? "check" : "cross") + esc((right ? "Верно. " : `На самом деле ${cards[i].fake ? "подозрительная" : "настоящая"}. `) + cards[i].why); });
        mgSuccess(`Верно ${ok} из ${cards.length}. ${m.sp.done}`, { correct: ok, total: cards.length });
      });
    },
    draw(c, m) {
      H.sky(c, 320, 200, "#efe7ff", "#e1d4fb");
      H.box(c, 30, 14, 260, 172, "#c9915a", 8); H.box(c, 38, 22, 244, 156, "#e9c99a", 4, 1.5);
      m.state.cards.forEach((cd, i) => {
        const x = 46 + (i % 3) * 78, y = 30 + Math.floor(i / 3) * 72, mk = m.state.marks[i];
        const col = !m.state.checked ? (mk === null ? "#fffaf0" : mk ? "#ffd6cf" : "#dff7c9") : (mk === cd.fake ? "#dff7c9" : "#ffd6cf");
        c.save(); c.translate(x + 34, y + 30); c.rotate((i % 2 ? 1 : -1) * .03); H.box(c, -34, -30, 68, 62, col, 3, 1.5);
        H.circle(c, 0, -28, 3, "#e05a4f", 1.2);
        for (let k = 0; k < 4; k++) H.fill(c, -26, -16 + k * 8, 52 - k * 8, 3, "#9aa0ad");
        if (mk !== null) H.icon(c, mk ? "flag" : "check", 22, 20, 16);
        c.restore();
      });
    },
  },
  cv: {
    init(m) {
      const slots = m.sp.build(m.ctx); m.state = { slots, ch: {} };
      const ctl = $("mgCtl");
      slots.forEach(sl => {
        const row = document.createElement("div"); row.className = "seg"; row.innerHTML = `<span class="seg-name">${esc(sl.label)}</span>`;
        const opts = document.createElement("div"); opts.className = "seg-opts"; row.appendChild(opts);
        sl.options.forEach((op, i) => {
          const sug = sl.multi && m.ctx.suggested.has(op);
          const b = mgBtn(opts, op, "seg-btn", () => {
            if (sl.multi) { const cur = new Set(m.state.ch[sl.key] || []); if (cur.has(i)) cur.delete(i); else { if (cur.size >= sl.max) { mgMsg(`Можно выбрать не больше ${sl.max}.`); return; } cur.add(i); } m.state.ch[sl.key] = [...cur]; opts.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", cur.has(j))); }
            else { m.state.ch[sl.key] = i; opts.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", j === i)); }
            blip();
          });
          b.setAttribute("aria-pressed", "false"); if (sug) { b.title = "Это ты показал в пробах"; b.insertAdjacentHTML("afterbegin", KB_ICONS.svg("star")); }
        });
        if (sl.multi) { const n = document.createElement("small"); n.className = "seg-note"; n.innerHTML = KB_ICONS.svg("star") + "то, что ты показал в пробах"; row.appendChild(n); }
        ctl.appendChild(row);
      });
      mgBtn($("mgAct"), "Готово", "big", () => {
        const st = m.state;
        for (const sl of slots) { const v = st.ch[sl.key]; if (sl.multi ? !(v && v.length >= sl.min) : v == null) { mgMsg(sl.multi ? `Выбери хотя бы ${sl.min} навыка.` : `Заполни строку «${sl.label}».`); return; } }
        const bad = slots.filter(sl => !sl.multi && !sl.good.includes(st.ch[sl.key]));
        if (bad.length) { mgFail(bad[0].why[st.ch[bad[0].key]]); return; }
        const data = { pos: slots[0].options[st.ch.pos], skills: st.ch.skills.map(i => slots[2].options[i]), about: slots[3].options[st.ch.about] };
        mgSuccess(m.sp.done, { data });
      });
    },
    draw(c, m) {
      const st = m.state, sl = st.slots, ch = st.ch;
      H.sky(c, 320, 200, "#e9eef8", "#dfe6f5");
      H.box(c, 70, 8, 180, 186, "#ffffff", 4);
      const ph = ch.photo; H.box(c, 80, 18, 40, 48, ph === 1 ? "#dfe6f5" : ph === 0 ? "#ff8fb8" : ph === 2 ? "#ffd166" : "#f2f2f6", 3, 1.5);
      if (ph === 1) { H.circle(c, 100, 36, 9, "#f1c6a2", 1.2); H.fill(c, 88, 48, 24, 16, "#7a4ee8", 6); }
      if (ph === 0) H.icon(c, "face-party", 100, 42, 24); if (ph === 2) H.icon(c, "face-silly", 100, 42, 24);
      H.text(c, m.ctx.name || "Имя Фамилия", 128, 30, 9, INK, "left", "800");
      c.font = "7px system-ui"; c.fillStyle = "#7a4ee8"; c.textAlign = "left";
      if (ch.pos != null) H.wrap(c, sl[0].options[ch.pos], 128, 42, 112, 9);
      H.text(c, "НАВЫКИ", 80, 80, 6.5, "#9aa0ad", "left", "800");
      (ch.skills || []).forEach((i, k) => { const t2 = sl[2].options[i]; c.font = "bold 6.5px system-ui"; const w = c.measureText(t2).width + 8; H.fill(c, 80, 85 + k * 12, w, 10, "#c9f47b", 5); H.text(c, t2, 84, 92 + k * 12, 6.5, INK, "left", "700"); });
      H.text(c, "О СЕБЕ", 80, 132, 6.5, "#9aa0ad", "left", "800");
      if (ch.about != null) { c.font = "6.5px system-ui"; c.fillStyle = INK; c.textAlign = "left"; H.wrap(c, sl[3].options[ch.about], 80, 142, 160, 8); }
      if (ch.check === 1) H.text(c, "✓ проверено", 240, 186, 7, "#3fae6a", "right", "800");
    },
  },
  tune: {
    init(m) {
      m.state = {}; const ctl = $("mgCtl");
      m.sp.params.forEach(p => {
        m.state[p.key] = p.val;
        const row = document.createElement("label"); row.className = "slider";
        row.innerHTML = `<span class="sl-name">${esc(p.label)}</span><input type="range" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.val}"><output>${p.val}${p.unit ? " " + p.unit : ""}</output>`;
        const inp = row.querySelector("input"), out = row.querySelector("output");
        inp.addEventListener("input", () => { m.state[p.key] = +inp.value; out.textContent = inp.value + (p.unit ? " " + p.unit : ""); });
        ctl.appendChild(row);
      });
      mgBtn($("mgAct"), "Проверить", "big", () => { const r = m.sp.check(m.state); if (r.ok) mgSuccess(r.msg); else mgFail(r.msg); });
    },
  },
  order: {
    init(m) {
      m.state = []; const ctl = $("mgCtl"); const ids = m.sp.items.map(i => i.id);
      let sh = [...ids]; do sh.sort(() => Math.random() - .5); while (sh.join() === ids.join());
      const grid = document.createElement("div"); grid.className = "pick-grid"; ctl.appendChild(grid);
      const lbl = document.createElement("div"); lbl.className = "order-line"; ctl.appendChild(lbl);
      const upd = () => lbl.innerHTML = m.state.length ? m.state.map((id, i) => `<span>${i + 1}. ${esc(m.sp.items.find(x => x.id === id).label)}</span>`).join("") : "<em>Твой порядок появится здесь</em>";
      sh.forEach(id => {
        const it = m.sp.items.find(x => x.id === id);
        const b = mgBtn(grid, it.label, "pick", () => {
          const need = ids[m.state.length];
          if (id === need) { m.state.push(id); b.disabled = true; b.classList.add("done"); beep(520 + m.state.length * 90, .08); upd(); if (m.state.length === ids.length) mgSuccess(m.sp.done); else mgMsg("Верно! Какой шаг следующий?", "good"); }
          else mgFail(m.sp.hints[id] || "Этот шаг позже.");
        });
      });
      upd();
      mgBtn($("mgAct"), "Подсказка", "big alt", () => { m.hints++; const need = ids[m.state.length]; mgMsg(m.sp.hints[need]); });
    },
  },
  compose: {
    init(m) {
      m.state = {}; const ctl = $("mgCtl");
      m.sp.slots.forEach(sl => {
        const row = document.createElement("div"); row.className = "seg"; row.innerHTML = `<span class="seg-name">${esc(sl.label)}</span>`;
        const opts = document.createElement("div"); opts.className = "seg-opts"; row.appendChild(opts);
        sl.options.forEach((op, i) => { const b = mgBtn(opts, op, "seg-btn", () => { m.state[sl.key] = i; opts.querySelectorAll("button").forEach((x, j) => x.setAttribute("aria-pressed", j === i)); blip(); }); b.setAttribute("aria-pressed", "false"); });
        ctl.appendChild(row);
      });
      mgBtn($("mgAct"), "Готово", "big", () => {
        const miss = m.sp.slots.find(sl => m.state[sl.key] == null);
        if (miss) { mgMsg(`Выбери вариант в строке «${miss.label}».`); return; }
        const bad = m.sp.slots.filter(sl => !sl.good.includes(m.state[sl.key]));
        if (!bad.length) mgSuccess(m.sp.done); else mgFail(bad[0].why[m.state[bad[0].key]] || "Что-то тут не так. Посмотри на картинку.");
      });
    },
  },
  choose: {
    init(m) { m.state = { step: 0, score: 0, mood: 1, last: null }; this.step(m); },
    step(m) {
      const ctl = $("mgCtl"), st = m.sp.steps[m.state.step]; ctl.innerHTML = ""; $("mgAct").innerHTML = "";
      const p = document.createElement("p"); p.className = "situ"; p.textContent = `${m.state.step + 1}/${m.sp.steps.length}. ${st.text}`; ctl.appendChild(p);
      const box = document.createElement("div"); box.className = "pick-col"; ctl.appendChild(box);
      st.options.forEach(op => mgBtn(box, op.t, "pick", () => {
        box.querySelectorAll("button").forEach(b => b.disabled = true);
        m.state.score += op.s; if (op.s === 0) m.mistakes++; m.state.mood = op.s; m.state.last = op.s;
        beep(op.s === 2 ? 880 : op.s === 1 ? 600 : 220, .1, op.s ? "square" : "sawtooth", .035);
        mgMsg(op.r, op.s === 2 ? "good" : op.s === 0 ? "bad" : "");
        const last = m.state.step === m.sp.steps.length - 1;
        mgBtn($("mgAct"), last ? "Закончить" : "Дальше ▸", "big", () => {
          if (!last) { m.state.step++; m.state.last = null; this.step(m); return; }
          if (m.sid === "interview") { const sc = m.state.score, max = m.sp.steps.length * 2, ok = sc >= max * .7; mgSuccess(ok ? `${sc} из ${max}. В учебном собеседовании тебе предложили стажировку.` : `${sc} из ${max}. Возьми с собой один пример из работы и попробуй рассказать о нём ещё раз.`, { score: sc, max, offer: ok }); }
          else mgSuccess(m.sp.done);
        });
      }));
      mgMsg("");
    },
    draw(c, m) {
      const sid = m.sid, mood = m.state.mood;
      if (sid === "interview") {
        const order = m.ctx.order;
        if (order && m.sp.steps[m.state.step]?.work) {
          if (order.practice?.length) {
            const round = order.practice.length - 1;
            FESTIVAL_PLAY[order.dir].draw(c, order.practice[round].value, FESTIVAL_GAMES[order.dir][round], round);
          } else drawOrder(c, order.dir, order, order.choices, true);
          return;
        }
        H.sky(c, 320, 200, "#efe7ff", "#d9cbf7");
        c.fillStyle = "#bfa8ec"; c.fillRect(0, 120, 320, 80);
        H.box(c, 60, 20, 56, 40, "#fffaf0", 3); H.text(c, "МЫ", 88, 38, 8, "#7a4ee8", "center", "900"); H.text(c, "РАСТЁМ", 88, 50, 7, INK, "center", "800");
        const ml = S.target ? WORLD_PEOPLE[WORLD_DIRECTIONS[S.target].mentor].look : WORLD_PEOPLE.sasha.look;
        drawPerson(c, 160, 108, ml, { face: "down", talking: true, phase: 1 }, t);
        H.box(c, 80, 100, 160, 30, "#8a5a2b", 5); H.box(c, 70, 96, 180, 10, "#a8743f", 4);
        H.box(c, 100, 86, 26, 12, "#fff", 1, 1.2); H.fill(c, 190, 84, 16, 12, "#4fd1ff", 2);
        drawPerson(c, 160, 196, HEROES[S.resume?.hero || 0], { face: "up" }, t);
        H.icon(c, m.state.last == null ? "face-ok" : ["face-meh", "face-ok", "face-happy"][mood], 214, 44, 30);
        H.text(c, `${m.state.score} / ${m.state.step * 2 + (m.state.last != null ? 2 : 0)}`, 30, 190, 10, INK, "left", "800");
        return;
      }
      if (sid === "auto") {
        H.sky(c, 320, 200, "#e9edf3", "#c9ced8"); c.fillStyle = "#9aa3b5"; c.fillRect(0, 160, 320, 40);
        H.box(c, 60, 100, 150, 50, "#e05a4f", 14); H.box(c, 90, 76, 90, 30, "#bfe8ff", 10); H.circle(c, 95, 150, 14, "#2b2b36"); H.circle(c, 180, 150, 14, "#2b2b36");
        if (m.state.step >= 1) { H.box(c, 150, 112, 26, 18, "#3b3a4a", 3); H.text(c, m.state.step >= 2 ? "12.6V" : "9.1V", 163, 125, 7, m.state.step >= 2 ? "#7ee08f" : "#ff6b6b"); }
        drawPerson(c, 260, 165, WORLD_PEOPLE.misha.look, { face: "left", phase: 1 }, t);
        H.icon(c, ["face-angry", "face-meh", "face-happy"][mood], 262, 92, 30);
        return;
      }
      if (sid === "teach") {
        H.sky(c, 320, 200, "#d9f3ff", "#bfe8ff"); c.fillStyle = "#9fd8a8"; c.fillRect(0, 120, 320, 80);
        const looks = [HEROES[0], HEROES[1], HEROES[2], HEROES[3], HEROES[1]];
        looks.forEach((L, i) => { const x = 60 + i * 40, y = 175 + (i % 2) * 8, jit = mood === 0 && !reduce ? Math.sin(t * 9 + i) * 4 : 0; c.save(); c.translate(x + jit, y); c.scale(.7, .7); drawPerson(c, 0, 0, L, { face: "up", moving: mood === 0, walk: t * 10 + i }, t); c.restore(); });
        drawPerson(c, 160, 120, HEROES[(S.resume?.hero) || 0], { face: "down", talking: true }, t);
        H.icon(c, ["face-dizzy", "face-ok", "face-happy"][mood], 160, 32, 28);
        return;
      }
      H.sky(c, 320, 200, "#fff4e6", "#ffe6cc");
      H.box(c, 40, 120, 240, 40, "#e0703a", 6); H.box(c, 36, 114, 248, 10, "#f5f0ff", 4);
      drawPerson(c, 110, 116, HEROES[(S.resume?.hero) || 0], { face: "down" }, t);
      drawPerson(c, 220, 190, WORLD_PEOPLE.timur.look, { face: "up", talking: true }, t);
      H.icon(c, ["face-angry", "face-meh", "face-happy"][mood], 220, 60, 32);
    },
  },
  grid: {
    init(m) {
      const g = m.sp.grid; m.state = { prog: [], run: null, pos: [...g.start], dir: g.dir, crashed: false };
      const ctl = $("mgCtl");
      const prog = document.createElement("div"); prog.className = "prog"; ctl.appendChild(prog);
      const pad = document.createElement("div"); pad.className = "pad"; ctl.appendChild(pad);
      const upd = () => prog.innerHTML = m.state.prog.length ? m.state.prog.map((c, i) => `<span class="${m.state.run && m.state.run.i === i ? "cur" : ""}">${{ F: "↑", L: "↶", R: "↷" }[c]}</span>`).join("") : "<em>Программа пустая: добавь команды</em>";
      m.state.upd = upd;
      const add = cmd => { if (m.state.run) return; if (m.state.prog.length >= 14) { mgMsg("Слишком длинная программа, максимум 14 команд."); return; } m.state.prog.push(cmd); blip(); upd(); };
      mgBtn(pad, "↑ Вперёд", "pick", () => add("F"));
      mgBtn(pad, "↶ Налево", "pick", () => add("L"));
      mgBtn(pad, "↷ Направо", "pick", () => add("R"));
      mgBtn(pad, "⌫ Стереть", "pick ghost", () => { if (m.state.run) return; m.state.prog.pop(); upd(); });
      mgBtn($("mgAct"), "▶ Запуск", "big", () => this.run(m));
      upd(); mgMsg("Робот смотрит вправо →. «Вперёд» — шаг на клетку, повороты — на месте.");
    },
    run(m) {
      const s = m.state, g = m.sp.grid;
      if (s.run || !s.prog.length) { if (!s.prog.length) mgMsg("Сначала добавь команды."); return; }
      s.pos = [...g.start]; s.dir = g.dir; s.crashed = false; s.run = { i: 0 };
      const D = [[1, 0], [0, -1], [-1, 0], [0, 1]];
      const step = () => {
        if (!MG || MG.state !== s) return;
        const cmd = s.prog[s.run.i]; s.upd();
        if (cmd === "L") s.dir = (s.dir + 1) % 4; else if (cmd === "R") s.dir = (s.dir + 3) % 4;
        else { const nx = s.pos[0] + D[s.dir][0], ny = s.pos[1] + D[s.dir][1];
          if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h || g.walls.some(w => w[0] === nx && w[1] === ny)) { const at = s.run.i + 1; s.crashed = true; s.run = null; s.upd(); mgFail(`Бум! На команде №${at} робот врезался${nx < 0 || ny < 0 || nx >= g.w || ny >= g.h ? " в край поля" : " в коробку"}. Поправь программу и запусти снова.`); return; }
          s.pos = [nx, ny]; beep(440, .04, "triangle", .03); }
        s.run.i++;
        if (s.run.i >= s.prog.length) { s.run = null; s.upd(); if (s.pos[0] === g.goal[0] && s.pos[1] === g.goal[1]) mgSuccess(m.sp.done); else mgFail("Программа закончилась, а до флажка не доехали. Добавь команды."); return; }
        setTimeout(step, reduce ? 120 : 340);
      };
      setTimeout(step, 200);
    },
    draw(c, m) {
      const g = m.sp.grid, s = m.state, cs = 34, ox = (320 - g.w * cs) / 2, oy = (200 - g.h * cs) / 2;
      H.sky(c, 320, 200, "#1f2440", "#2f3866");
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) H.box(c, ox + i * cs, oy + j * cs, cs - 2, cs - 2, (i + j) % 2 ? "#e9edf3" : "#dfe4ee", 4, 1);
      g.walls.forEach(([i, j]) => { H.box(c, ox + i * cs + 4, oy + j * cs + 4, cs - 10, cs - 10, "#c48a4a", 3); c.strokeStyle = INK; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ox + i * cs + 6, oy + j * cs + 6); c.lineTo(ox + i * cs + cs - 8, oy + j * cs + cs - 8); c.stroke(); });
      H.flag(c, ox + g.goal[0] * cs + cs / 2, oy + g.goal[1] * cs + cs - 6);
      const x = ox + s.pos[0] * cs + cs / 2 - 1, y = oy + s.pos[1] * cs + cs / 2 - 1;
      c.save(); c.translate(x, y); c.rotate(-s.dir * Math.PI / 2);
      H.box(c, -11, -9, 22, 18, s.crashed ? "#ff6b6b" : "#4fd1ff", 5); H.fill(c, 6, -6, 4, 4, INK, 1); H.fill(c, 6, 2, 4, 4, INK, 1);
      c.fillStyle = "#fff"; c.beginPath(); c.moveTo(13, 0); c.lineTo(8, -4); c.lineTo(8, 4); c.fill();
      c.restore();
      if (s.crashed) H.icon(c, "boom", x + 14, y - 12, 20);
    },
  },
};

/* ---------------- итог ---------------- */
function resultData() {
  const r = S.resume;
  const tdir = S.target && dirStats(S.target).n ? S.target : topDir();
  const ts = topSpec(tdir) || topSpec(null);
  const allTop = topDir();
  const p = S.probas[ts];
  const rows = Object.keys(S.probas).map(sid => ({ sid, sp: SPECS[sid], p: S.probas[sid] })).sort((a, b) => probaScore(b.p) - probaScore(a.p));
  const want = p ? ["пробу ты оценил как «не моё», но справился лучше всего", "пробу ты оценил как «нормально»", "эту пробу ты отметил как «интересно»"][p.rating] : "";
  const can = p ? (p.mistakes === 0 ? "справился без единой ошибки" : p.mistakes <= 2 ? "справился, ошибок совсем немного: для первого раза отлично" : "было непросто, но ты дошёл до конца, а это главное") : "";
  let note = "";
  if (r.dir && allTop && allTop !== r.dir && dirStats(allTop).avg > dirStats(r.dir).avg + 1) note = `В резюме ты написал «${r.roleLabel}», но больше всего зацепило направление «${WORLD_DIRECTIONS[allTop].name}». Так бывает часто: попробуй и то, и другое в жизни.`;
  else if (r.dir && tdir === r.dir && ts && r.spec === ts) note = `Ты пришёл как «${r.roleLabel}», и пробы это подтвердили: эта специализация зашла тебе больше остальных.`;
  else if (r.dir && tdir === r.dir && ts && r.spec) note = `Ты пришёл как «${r.roleLabel}», но больше всего зашла соседняя специализация — «${SPECS[ts].name}». Присмотрись к ней.`;
  else if (r.dir && tdir === r.dir && ts) note = `Ты пришёл как «${r.roleLabel}», а теперь понятнее, что именно тебе ближе: ${SPECS[ts].name.toLowerCase()}.`;
  else if (!r.dir && ts) note = "Ты пришёл, пока не определившись, и это нормально. Вот с чего можно начать.";
  return { r, tdir, ts, p, rows, want, can, note };
}
function showResult() {
  const R0 = resultData();
  if (!R0.ts) { toast("Сначала сделай хотя бы одну пробу"); return; }
  S.finished = true; save();
  const sp = SPECS[R0.ts], d = WORLD_DIRECTIONS[sp.dir], info = SPEC_INFO[R0.ts];
  $("resKicker").textContent = d.name;
  $("resTitle").textContent = `${R0.r.name ? R0.r.name + ", тебе" : "Тебе"} ближе всего: ${sp.name}`;
  $("resRole").textContent = `Профессия: ${sp.role}`;
  $("resNote").textContent = R0.note; $("resNote").hidden = !R0.note;
  $("resWant").textContent = R0.want[0].toUpperCase() + R0.want.slice(1) + ".";
  $("resCan").textContent = R0.can[0].toUpperCase() + R0.can.slice(1) + ".";
  $("resNeed").textContent = info.need;
  $("resTask").textContent = info.task;
  $("resImg").src = `${WORLD_PEOPLE[d.mentor].portrait.replace("-talk", "")}.png`;
  $("resRows").innerHTML = R0.rows.map(({ sp: s, p }) => `<tr><td>${esc(s.name)}<small>${esc(WORLD_DIRECTIONS[s.dir].name)}</small></td><td>${KB_ICONS.svg(["face-meh", "face-ok", "face-love"][p.rating])}</td><td>${p.mistakes === 0 ? "без ошибок" : "ошибок: " + p.mistakes}</td></tr>`).join("");
  const c0 = C(), v = c0.vacancies, cv = c0.cv, iv = c0.interview;
  const work = c0.order && FESTIVAL_ORDERS[c0.order.dir];
  const opening = c0.opening && FESTIVAL_OPENING[c0.opening.dir];
  const show = c0.show;
  const reply = c0.reply ? (c0.reply.accepted ? "запросил(а) условия письменно" : "взял(а) паузу") : "";
  $("resCareer").innerHTML = [
    `<li class="ok"><i>${KB_ICONS.svg("target")}</i><div><b>Профессия выбрана</b><small>${esc(sp.role)}${work ? " · " + esc(work.name) : ""}</small></div></li>`,
    opening ? `<li class="ok"><i>${KB_ICONS.svg("party")}</i><div><b>Открытие фестиваля</b><small>${esc(opening.evidence)}</small></div></li>` : "",
    show ? `<li class="ok"><i>${KB_ICONS.svg("bulb")}</i><div><b>Пульт сцены</b><small>Сигналы ${show.hits} из ${show.total} · серия ${show.best}</small></div></li>` : "",
    `<li class="${v ? "ok" : ""}"><i>${KB_ICONS.svg("clipboard")}</i><div><b>Вакансии</b><small>${v ? `верно ${v.correct} из ${v.total}${reply ? " · " + reply : ""}` : "не пройдено"}</small></div></li>`,
    `<li class="${cv ? "ok" : ""}"><i>${KB_ICONS.svg("doc")}</i><div><b>Резюме</b><small>${cv ? esc(cv.data.pos) : "не пройдено"}</small></div></li>`,
    `<li class="${iv ? "ok" : ""}"><i>${KB_ICONS.svg("handshake")}</i><div><b>Собеседование</b><small>${iv ? `${iv.score} из ${iv.max}${iv.offer ? " · есть оффер" : ""}` : "не пройдено"}</small></div></li>`,
  ].join("");
  $("resOffer").hidden = !(iv && iv.offer);
  $("resCvBox").hidden = !cv; if (cv) $("resCv").textContent = cvText();
  $("result").hidden = false; $("result").scrollTop = 0;
  setTimeout(() => $("resClose").focus(), 60);
}
function cvText() {
  const cv = C().cv; if (!cv) return "";
  const r = S.resume;
  return `${r.name || "Имя Фамилия"}${r.email ? "\n" + r.email : ""}\n\nЖелаемая должность: ${cv.data.pos}\n\nОбразование: ученик(ца) школы\n\nНавыки: ${cv.data.skills.join(", ")}\n\nО себе: ${cv.data.about}`;
}
$("resCopyCv").addEventListener("click", async () => { try { await navigator.clipboard.writeText(cvText()); toast("Резюме скопировано"); } catch (e) { toast("Не получилось скопировать — выдели текст вручную"); } });
function reportHtml() {
  const R0 = resultData(), sp = SPECS[R0.ts], info = SPEC_INFO[R0.ts];
  const work = C().order && FESTIVAL_ORDERS[C().order.dir];
  const opening = C().opening && FESTIVAL_OPENING[C().opening.dir];
  const rows = R0.rows.map(({ sp: s, p }) => `<tr><td>${esc(s.name)}</td><td>${esc(WORLD_DIRECTIONS[s.dir].name)}</td><td>${["не моё", "нормально", "интересно"][p.rating]}</td><td>${p.mistakes}</td></tr>`).join("");
  return `<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Отчёт «Кем быть?»</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#211e31;line-height:1.5}h1{font-size:26px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px 8px;text-align:left}.card{background:#f5f0ff;border-radius:12px;padding:12px 16px;margin:12px 0}</style>
<h1>«Кем быть?» — отчёт</h1><p>${esc(R0.r.name || "Участник")}${R0.r.email ? " · " + esc(R0.r.email) : ""} · ${new Date().toLocaleDateString("ru-RU")}</p>
<p>Желаемая профессия в резюме: <b>${esc(R0.r.roleLabel || "пока не определился")}</b></p>
<div class="card"><h2>${esc(sp.name)}</h2><p>Профессия: ${esc(sp.role)}</p>${R0.note ? `<p>${esc(R0.note)}</p>` : ""}
<p><b>Хочу:</b> ${esc(R0.want)}.</p><p><b>Могу:</b> ${esc(R0.can)}.</p><p><b>Надо:</b> ${esc(info.need)}</p><p><b>Первое задание:</b> ${esc(info.task)}</p></div>
${C().cv ? `<h3>Моё резюме</h3><pre style="white-space:pre-wrap;background:#fff;border:1px solid #ddd;border-radius:10px;padding:12px">${esc(cvText())}</pre>` : ""}
${work ? `<p><b>Заказ для фестиваля:</b> ${esc(work.name)}. ${esc(work.evidence)}</p>` : ""}
${opening ? `<p><b>Открытие фестиваля:</b> ${esc(opening.evidence)}</p>` : ""}
${C().show ? `<p><b>Пульт сцены:</b> ${C().show.hits} из ${C().show.total} сигналов, лучшая серия ${C().show.best}.</p>` : ""}
${C().reply ? `<p><b>Ответ работодателю:</b> ${C().reply.accepted ? "Запросил(а) условия письменно." : "Взял(а) паузу."}</p>` : ""}
${C().interview ? `<p><b>Собеседование:</b> ${C().interview.score} из ${C().interview.max}${C().interview.offer ? " — оффер на стажировку" : ""}</p>` : ""}
${C().vacancies ? `<p><b>Вакансии:</b> верно ${C().vacancies.correct} из ${C().vacancies.total}</p>` : ""}
<h3>Все пробы</h3><table><tr><th>Специализация</th><th>Направление</th><th>Впечатление</th><th>Ошибок</th></tr>${rows}</table>
<p>Модуль «Старт карьеры»: <a href="${PROJECT_LINK}">${PROJECT_LINK}</a><br>Официальный тест: <a href="${TEST_LINK}">${TEST_LINK}</a><br>Программы и площадки: <a href="${PROGRAM_LINK}">${PROGRAM_LINK}</a></p><p>Результаты игры — подсказка для пробы профессии, а не тест.</p></html>`;
}
$("resDownload").addEventListener("click", () => { const blob = new Blob([reportHtml()], { type: "text/html" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "kem-byt-report.html"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); });
$("resMail").addEventListener("click", () => {
  const R0 = resultData(), sp = SPECS[R0.ts];
  const body = `Мой результат в игре «Кем быть?»:\n${sp.name} (${sp.role})\n\nХочу: ${R0.want}.\nМогу: ${R0.can}.\nПервое задание: ${SPEC_INFO[R0.ts].task}\n\nПолный отчёт можно скачать в игре и приложить к письму.`;
  location.href = `mailto:${encodeURIComponent(R0.r.email || "")}?subject=${encodeURIComponent("Мой результат «Кем быть?»")}&body=${encodeURIComponent(body)}`;
});
$("resClose").addEventListener("click", () => { $("result").hidden = true; });
function twoStep(btn, label, fn) { btn.addEventListener("click", () => { if (btn.dataset.armed) { fn(); return; } btn.dataset.armed = "1"; const old = btn.textContent; btn.textContent = label; setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; }, 3500); }); }
const wipe = () => { try { localStorage.removeItem(STORE); } catch (e) {} location.reload(); };
twoStep($("resRestart"), "Точно? Нажми ещё раз — прогресс удалится", wipe);

/* ---------------- резюме ---------------- */
function resumeInit() {
  let old = null; try { old = JSON.parse(localStorage.getItem(OLD_STORE) || "null")?.resume; } catch (e) {}
  const st = { role: null, roleText: "", likes: new Set(), hero: 0 };
  if (old) { $("rName").value = old.name || ""; $("rEmail").value = old.email || ""; if (old.role) { const m = RESUME_ROLES.find(x => x.label.toLowerCase() === old.role.toLowerCase()); if (m) st.role = m.label; else if (!/не знаю/i.test(old.role)) { st.roleText = old.role; $("rRoleText").value = old.role; } } }
  const roles = $("rRoles");
  RESUME_ROLES.forEach(ro => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = ro.label; b.setAttribute("aria-pressed", st.role === ro.label); b.onclick = () => { st.role = st.role === ro.label ? null : ro.label; st.roleText = ""; $("rRoleText").value = ""; roles.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x.textContent === st.role)); detect(); }; roles.appendChild(b); });
  $("rRoleText").addEventListener("input", e => { st.roleText = e.target.value.trim(); if (st.roleText) { st.role = null; roles.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", "false")); } detect(); });
  const likes = $("rLikes");
  RESUME_LIKES.forEach(l => { const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = l.label; b.setAttribute("aria-pressed", "false"); b.onclick = () => { st.likes.has(l.label) ? st.likes.delete(l.label) : st.likes.add(l.label); b.setAttribute("aria-pressed", st.likes.has(l.label)); }; likes.appendChild(b); });
  const heroes = $("rHeroes");
  HEROES.forEach((L, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "hero-btn"; b.setAttribute("aria-label", `Герой ${i + 1}`); b.setAttribute("aria-pressed", i === 0); const hc = document.createElement("canvas"); hc.width = 96; hc.height = 128; const x = hc.getContext("2d"); x.scale(1.75, 1.75); drawPerson(x, 27.4, 68, L, { face: "down", phase: i }, 1); b.appendChild(hc); b.onclick = () => { st.hero = i; heroes.querySelectorAll(".hero-btn").forEach((h, j) => h.setAttribute("aria-pressed", j === i)); }; heroes.appendChild(b); });
  function detect() {
    const out = $("rDetect");
    if (st.role) { const ro = RESUME_ROLES.find(x => x.label === st.role); out.textContent = ro.dir ? `Направление: ${WORLD_DIRECTIONS[ro.dir].name}. В игре уточним, что именно тебе ближе.` : "Ничего страшного! Игра поможет определиться."; return; }
    if (st.roleText) { const d = DIRS.find(k => WORLD_DIRECTIONS[k].match.test(st.roleText)); out.textContent = d ? `Похоже на направление «${WORLD_DIRECTIONS[d].name}».` : "Такую профессию мы пока не знаем. Начнём с проб во всех комнатах."; return; }
    out.textContent = "Можно выбрать подсказку, вписать свою профессию или нажать «Пока не определился».";
  }
  detect();
  $("rForm").addEventListener("submit", e => {
    e.preventDefault();
    let dir = null, spec = null, roleLabel = "";
    if (st.role) { const ro = RESUME_ROLES.find(x => x.label === st.role); dir = ro.dir; spec = ro.spec || null; roleLabel = ro.dir ? ro.label : ""; }
    else if (st.roleText) { dir = DIRS.find(k => WORLD_DIRECTIONS[k].match.test(st.roleText)) || null; roleLabel = st.roleText; if (dir) { const sm = { games: /игр|геймдев/i, web: /сайт|верст|веб/i, apps: /приложен/i, robots: /робот/i, cook: /повар|кондит|пекар/i, auto: /механ|авто/i, electric: /электр/i, wood: /столяр|плотн/i, ui: /интерфейс|ux|ui/i, interior: /интерьер/i, anim: /аниматор|моушн/i, events: /организ|ивент/i, teach: /педагог|учител|вожат/i, sales: /продав|менедж/i, media: /smm|журнал|блог/i }; spec = Object.keys(sm).find(k => sm[k].test(st.roleText) && SPECS[k].dir === dir) || null; } }
    S = fresh();
    S.resume = { name: $("rName").value.trim().slice(0, 40), email: $("rEmail").value.trim().slice(0, 80), roleLabel, roleText: st.roleText, dir, spec, likes: [...st.likes], hero: st.hero };
    S.mode = dir ? "decided" : "undecided"; S.target = dir;
    $("resume").hidden = true; startWorld(true);
  });
}

/* ---------------- частицы ---------------- */
let dust = [], sparks = [];
function initDust() {
  const n = [0, 14, 36][level]; dust = [];
  const w = room.window;
  for (let i = 0; i < n; i++) dust.push({ x: Math.random() * room.LW, y: 2.4 * T + Math.random() * (room.LH - 3 * T), vx: (Math.random() - .5) * 4, vy: -2 - Math.random() * 4, a: Math.random() * Math.PI * 2, s: .6 + Math.random() * 1.2, inBeam: !!w && i < n * .6 });
  if (w) dust.forEach(d => { if (d.inBeam) { d.x = w.x - 30 + Math.random() * (w.w + 20); d.y = w.y + w.h + Math.random() * 110; } });
  sparks = [];
}
function updParticles(dt) {
  if (!level) return;
  for (const d of dust) { d.a += dt; d.x += (d.vx + Math.sin(d.a) * 3) * dt; d.y += d.vy * dt * .5; if (d.y < 2.4 * T) { d.y = room.LH - T; } if (d.x < 0) d.x = room.LW; if (d.x > room.LW) d.x = 0; }
  if (room.sparks && Math.random() < dt * 1.2) for (let i = 0; i < 6; i++) sparks.push({ x: room.sparks.x, y: room.sparks.y, vx: (Math.random() - .5) * 80, vy: -40 - Math.random() * 60, life: .5 + Math.random() * .4 });
  for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 220 * dt; s.life -= dt; }
  sparks = sparks.filter(s => s.life > 0);
}

/* ---------------- цикл ---------------- */
function update(dt) {
  updParticles(dt);
  updNpcs(dt);
  if (busy || overlayOpen()) { cur = null; $("act").disabled = true; P.moving = false; return; }
  let vx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), vy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0);
  if (vx || vy) { target = null; pending = null; route = []; }
  else if (target && route.length) { const wp = route[0], dx = wp.x - P.x, dy = wp.y - P.y, d = Math.hypot(dx, dy); if (d < 3) { route.shift(); stuck = 0; if (!route.length) arrive(); } else { vx = dx / d; vy = dy / d; } }
  else if (target) arrive();
  if (vx || vy) {
    const l = Math.hypot(vx, vy); vx /= l; vy /= l;
    const sp = 128 * dt, m = move(vx * sp, vy * sp);
    P.moving = m > .01; P.walk += dt * 11;
    P.face = Math.abs(vx) > Math.abs(vy) ? (vx > 0 ? "right" : "left") : (vy > 0 ? "down" : "up");
    if (target) { if (m < sp * .25) { stuck += dt; if (stuck > .25) arrive(); } else stuck = 0; }
    if (P.moving && Math.floor(P.walk / Math.PI) !== Math.floor((P.walk - dt * 11) / Math.PI)) beep(140 + Math.random() * 30, .025, "triangle", .012);
  } else P.moving = false;
  cur = near(); $("act").disabled = !cur;
  if (cur) $("actLabel").textContent = cur.kind === "npc" ? "Говорить" : cur.kind === "door" || cur.kind === "back" ? "Войти" : cur.kind === "station" ? "Пробовать" : cur.kind === "career" ? "Начать" : "Смотреть";
  if (P.moving) save();
}
function arrive() { target = null; stuck = 0; route = []; if (pending) { const o = pending; pending = null; if (distTo(o) < 38) { P.face = o.rect.y + o.rect.h / 2 < P.y ? "up" : "down"; interact(o); } } }

const peopleState = {};
/* наставники прохаживаются рядом со своим местом */
function npcHits(o, x, y) {
  const bx = x - o.rect.w / 2, by = y - o.rect.h;
  for (const s2 of room.solids) { if (s2 === o.rect) continue; if (bx < s2.x + s2.w && bx + o.rect.w > s2.x && by < s2.y + s2.h && by + o.rect.h > s2.y) return true; }
  const px = P.x - 7, py = P.y - 8; if (bx < px + 14 && bx + o.rect.w > px && by < py + 8 && by + o.rect.h > py) return true;
  return false;
}
function initWander(o) {
  if (o.w) return;
  const hx = o.rect.x + o.rect.w / 2, hy = o.rect.y + o.rect.h;
  const offs = o.who === "sasha" ? [[0, 0], [-2, 0], [2, 0], [-1, .7], [1, .7]] : [[0, 0], [-1.6, 0], [1.6, 0], [0, .6]];
  o.w = { home: { x: hx, y: hy }, pts: offs.map(([dx, dy]) => ({ x: hx + dx * T, y: hy + dy * T })), i: 0, wait: 1 + Math.random() * 2, walk: 0, moving: false, face: "down" };
}
function updNpcs(dt) {
  for (const o of room.objs) {
    if (o.kind !== "npc") continue;
    initWander(o); const w = o.w;
    const cx = o.rect.x + o.rect.w / 2, cy = o.rect.y + o.rect.h;
    const near = Math.hypot(P.x - cx, P.y - cy) < 95 || pending === o || talking === o.who || (busy && overlayOpen()) || (busy && cur === o);
    w.moving = false;
    if (near) { w.wait = Math.max(w.wait, .6); continue; }
    if (w.wait > 0) { w.wait -= dt; continue; }
    const tg = w.pts[w.i], dx = tg.x - cx, dy = tg.y - cy, d = Math.hypot(dx, dy);
    if (d < 1.5) { w.i = (w.i + 1 + Math.floor(Math.random() * (w.pts.length - 1))) % w.pts.length; w.wait = 1.5 + Math.random() * 2.5; continue; }
    const sp = Math.min(d, 38 * dt), nx = cx + dx / d * sp, ny = cy + dy / d * sp;
    if (npcHits(o, nx, ny)) { w.i = 0; w.wait = .8; continue; }
    o.rect.x = nx - o.rect.w / 2; o.rect.y = ny - o.rect.h;
    o.spot.x = nx; o.spot.y = ny + .7 * T;
    w.moving = true; w.walk += dt * 9;
    w.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    room.grid = null;
  }
}
function npcFace(o) {
  const cx = o.rect.x + o.rect.w / 2, fy = o.rect.y + o.rect.h;
  const dx = P.x - cx, dy = P.y - fy;
  if (Math.hypot(dx, dy) > 140) return "down";
  return Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
}
function isHot(o) {
  if (o.kind === "npc") { if (o.who === "sasha") return !S.talked.sasha || needsOpening() || needsShow() || (!S.target && triedDirs().length >= 3); return !S.talked[o.who] || (S.target === room.id && ((step() === 2 && !S.talked[o.who + "_job"]) || step() === 4)); }
  if (o.kind === "door") return S.talked.sasha && S.target === o.dir && (step() === 1 || step() === 4 || step() === 2 && needsOrder());
  return false;
}
function goalObj() { if (!goalCache || goalCache.room !== room.id) goalCache = { room: room.id, o: goal() }; return goalCache.o; }
function navArrow(c, x, y, up) {
  c.save(); c.translate(x, y); if (up) c.scale(1, -1);
  c.beginPath(); c.moveTo(0, 0); c.lineTo(-11, -12); c.lineTo(-5, -12); c.lineTo(-5, -24); c.lineTo(5, -24); c.lineTo(5, -12); c.lineTo(11, -12); c.closePath();
  c.fillStyle = "#c9f47b"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.lineJoin = "round"; c.stroke();
  c.fillStyle = "rgba(255,255,255,.6)"; c.fillRect(-3, -22, 2.5, 9);
  c.restore();
}
function drawGoalPath(c) {
  const g = goalObj(); if (!g || !g.spot) return;
  if (distTo(g) < 34) return;
  goalT -= 1 / 60;
  if (goalT <= 0 || !goalPath.length) { goalT = .4; const pth = findPath(g.spot.x, g.spot.y); goalPath = [{ x: P.x, y: P.y }, ...pth]; }
  const pts = []; let acc = (t * 18) % 14;
  for (let i = 1; i < goalPath.length; i++) {
    const a = goalPath[i - 1], b = goalPath[i], d = Math.hypot(b.x - a.x, b.y - a.y);
    for (; acc < d; acc += 14) pts.push({ x: a.x + (b.x - a.x) * acc / d, y: a.y + (b.y - a.y) * acc / d });
    acc -= d;
  }
  c.save();
  pts.forEach((p, i) => { if (i < 1) return; const a = Math.min(1, i / 3) * .85; c.globalAlpha = a; c.beginPath(); c.ellipse(p.x, p.y - 2, 3.2, 2, 0, 0, 7); c.fillStyle = "#c9f47b"; c.fill(); c.lineWidth = 1.2; c.strokeStyle = "rgba(33,30,49,.6)"; c.stroke(); });
  c.restore();
}
function render() {
  const c = ctx, ct = camTarget(), k = reduce ? 1 : .14;
  camX += (ct.x - camX) * k; camY += (ct.y - camY) * k;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.imageSmoothingEnabled = true;
  c.setTransform(rs, 0, 0, rs, -camX * rs, -camY * rs);
  c.drawImage(staticCv, 0, 0, room.LW, room.LH);
  // луч из окна
  if (room.window && level >= 1) {
    const w = room.window; c.save(); const g = c.createLinearGradient(0, w.y + w.h, 0, w.y + w.h + 150);
    g.addColorStop(0, "rgba(255,250,220,.22)"); g.addColorStop(1, "rgba(255,250,220,0)"); c.fillStyle = g;
    c.beginPath(); c.moveTo(w.x, w.y + w.h); c.lineTo(w.x + w.w, w.y + w.h); c.lineTo(w.x + w.w - 50, w.y + w.h + 150); c.lineTo(w.x - 70, w.y + w.h + 150); c.closePath(); c.fill(); c.restore();
  }
  // подсветка двери-цели
  for (const o of room.objs) if (o.kind === "door" && isHot(o)) { const pulse = reduce ? .5 : .5 + Math.sin(t * 4) * .3; c.save(); c.globalAlpha = pulse; H.glow(c, o.rect.x + o.rect.w / 2, o.rect.y + o.rect.h, 60, WORLD_DIRECTIONS[o.dir].color); c.restore(); c.strokeStyle = WORLD_DIRECTIONS[o.dir].color; c.lineWidth = 3; c.globalAlpha = pulse + .2; c.strokeRect(o.rect.x - 5, o.rect.y - 5, o.rect.w + 10, o.rect.h + 5); c.globalAlpha = 1; }
  // следы к цели
  if (!busy && !overlayOpen()) drawGoalPath(c);
  // точка назначения
  if (target) { c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 2; c.beginPath(); c.ellipse(target.x, target.y, 8 + Math.sin(t * 8), 3.5, 0, 0, 7); c.stroke(); }
  // объекты и люди по глубине
  const list = [];
  for (const o of room.objs) {
    const sp = sprites.get(o.id);
    if (sp) list.push({ y: o.rect.y + o.rect.h, f: () => c.drawImage(sp.cv, sp.b.x, sp.b.y, sp.b.w, sp.b.h) });
    if (o.kind === "npc") { const L = WORLD_PEOPLE[o.who].look; list.push({ y: o.rect.y + o.rect.h, f: () => drawPerson(c, o.rect.x + o.rect.w / 2, o.rect.y + o.rect.h, L, { face: o.w && o.w.moving ? o.w.face : npcFace(o), moving: !!(o.w && o.w.moving), walk: o.w ? o.w.walk : 0, phase: (o.w ? o.w.home.x : o.rect.x) * .01, talking: talking === o.who, mouth: mouth.who === o.who && mouth.open, hop: mouth.who === o.who ? mouth.hop : 0 }, t) }); }
  }
  if (room.id === "hall" && needsOpening()) {
    [[6.7,7.3],[11.3,7.8],[10.7,8.6]].forEach(([x,y],i) =>
      list.push({ y: y*T, f: () => openingGuest(c,x*T,y*T,i,false) }));
  }
  list.push({ y: P.y, f: () => drawPerson(c, P.x, P.y, HEROES[S.resume?.hero || 0], { face: P.face, walk: P.walk, moving: P.moving }, t) });
  list.sort((a, b) => a.y - b.y).forEach(d => d.f());
  // экраны в IT-комнате мерцают
  if (room.id === "code" && level >= 1) for (const o of room.objs) if (o.kind === "station") { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .25 + Math.sin(t * 3 + o.rect.x) * .08; H.glow(c, o.rect.x + o.rect.w / 2, o.rect.y - 8, 34, "rgba(79,209,255,.6)"); c.restore(); }
  // свет
  if (level >= 1) {
    const lk = lightCv.width / cv.width, L = lctx;
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = "source-over"; L.clearRect(0, 0, lightCv.width, lightCv.height);
    const [ar, ag, ab, aa] = room.theme.ambient; L.fillStyle = `rgba(${ar},${ag},${ab},${aa})`; L.fillRect(0, 0, lightCv.width, lightCv.height);
    L.setTransform(rs * lk, 0, 0, rs * lk, -camX * rs * lk, -camY * rs * lk);
    L.globalCompositeOperation = "destination-out";
    const lights = [...room.lights, { x: P.x, y: P.y - 18, r: 70 }];
    for (const li of lights) { const f = li.flicker && !reduce ? .9 + Math.sin(t * 7 + li.x) * .1 : 1; const g = L.createRadialGradient(li.x, li.y, 0, li.x, li.y, li.r * f); g.addColorStop(0, "rgba(0,0,0,.95)"); g.addColorStop(.55, "rgba(0,0,0,.55)"); g.addColorStop(1, "rgba(0,0,0,0)"); L.fillStyle = g; L.beginPath(); L.arc(li.x, li.y, li.r * f, 0, 7); L.fill(); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(lightCv, 0, 0, cv.width, cv.height); c.restore();
    if (level >= 2) { c.save(); c.globalCompositeOperation = "lighter"; for (const li of room.lights) if (li.col) H.glow(c, li.x, li.y, li.r * .8, li.col); c.restore(); }
    // частицы
    c.save(); c.globalCompositeOperation = "lighter";
    for (const d of dust) { c.fillStyle = `rgba(255,245,210,${d.inBeam ? .55 : .22})`; c.fillRect(d.x, d.y, d.s, d.s); }
    for (const s of sparks) { c.fillStyle = `rgba(255,${180 + Math.random() * 60 | 0},80,${clamp(s.life * 2, 0, 1)})`; c.fillRect(s.x, s.y, 1.6, 1.6); }
    c.restore();
  }
  // таблички над местами проб
  for (const o of room.objs) if (o.kind === "station" || o.kind === "career") {
    const sp = SPECS[o.spec || o.task], done = o.kind === "career" ? C()[o.task] : S.probas[o.spec];
    const bx = o.rect.x + o.rect.w / 2, by = o.rect.y - (o.rect.y < 3 * T ? 48 : 44);
    const label = sp.short, isGoal = goalCache && goalCache.o === o && !busy;
    c.font = "800 10px system-ui, sans-serif"; const tw = c.measureText(label).width + 30;
    const k = isGoal && !reduce ? 1 + Math.abs(Math.sin(t * 3.2)) * .08 : 1;
    c.save(); c.translate(bx, by - 6.5); c.scale(k, k);
    H.box(c, -tw / 2, -8.5, tw, 17, done ? "#c9f47b" : isGoal ? "#ffd166" : "#fffaf0", 8.5, isGoal ? 2.4 : 1.8);
    H.text(c, label, 8, 3.5, 10, INK, "center", "800");
    H.icon(c, done ? "check" : sp.icon, -tw / 2 + 4, 0, 18);
    c.restore();
  }
  // навигатор: стрелка над целью (у верхних мест — снизу, остриём вверх)
  const gl = !busy && !overlayOpen() ? goalObj() : null;
  if (gl) {
    const fl = reduce ? 0 : Math.abs(Math.sin(t * 3.2)) * 6;
    let ax = gl.rect.x + gl.rect.w / 2, ay, up = false;
    if (gl.kind === "npc") ay = gl.rect.y - 68;
    else if (gl.kind === "station" && gl.rect.y < 3 * T) { ay = gl.rect.y + gl.rect.h + 6; up = true; }
    else if (gl.kind === "station" || gl.kind === "career") ay = gl.rect.y - 66;
    else if (gl.kind === "door") ay = gl.rect.y + gl.rect.h + 4, up = true;
    else if (gl.kind === "back") ay = gl.rect.y - 4;
    else ay = gl.rect.y - 16;
    if (!(gl.id === "npc_sasha" && !S.talked.sasha)) navArrow(c, ax, up ? ay + fl : ay - fl, up);
    const tx = gl.rect.x + gl.rect.w / 2 - camX, ty = gl.rect.y + gl.rect.h / 2 - camY;
    if (tx < 0 || tx > viewW || ty < 0 || ty > viewH) {
      const cx = clamp(tx, 26, viewW - 26) + camX, cy = clamp(ty, 26, viewH - 26) + camY, ang = Math.atan2(ty + camY - cy, tx + camX - cx);
      c.save(); c.translate(cx, cy); c.rotate(ang); c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -11); c.lineTo(-3, 0); c.lineTo(-8, 11); c.closePath();
      c.fillStyle = "#c9f47b"; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.restore();
    }
  }
  // реплика Саши в начале
  if (!S.talked.sasha && room.id === "hall" && !busy && !overlayOpen()) {
    const s0 = room.objs.find(o => o.id === "npc_sasha"), bx = s0.rect.x + s0.rect.w / 2, fl = reduce ? 0 : Math.abs(Math.sin(t * 3.2)) * 4, by = s0.rect.y - 68 - fl;
    const msg = coarse ? "Нажми на меня!" : "Подойди ко мне!";
    c.font = "800 11px system-ui, sans-serif"; const tw = c.measureText(msg).width + 34;
    H.box(c, bx - tw / 2, by - 24, tw, 24, "#c9f47b", 12, 2.2);
    c.fillStyle = "#c9f47b"; c.beginPath(); c.moveTo(bx - 6, by - 1.5); c.lineTo(bx, by + 7); c.lineTo(bx + 6, by - 1.5); c.fill(); c.strokeStyle = INK; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx - 6, by); c.lineTo(bx, by + 7); c.lineTo(bx + 6, by); c.stroke();
    H.text(c, msg, bx + 8, by - 8, 11, INK, "center", "800"); H.icon(c, coarse ? "tap" : "chat", bx - tw / 2 + 12, by - 13, 18);
  }
  // подсказка над интерактивным объектом рядом
  if (cur && !busy && !overlayOpen() && cur.kind !== "station" && cur.kind !== "career") {
    let bx = cur.rect.x + cur.rect.w / 2, by;
    if (cur.kind === "npc") by = cur.rect.y - 64; else if (cur.wall) by = cur.rect.y + cur.rect.h + 34; else if (!cur.flat) by = cur.rect.y - 40; else by = cur.rect.y - 4;
    if (gl === cur) by -= 2;
    c.font = "800 10px system-ui, sans-serif"; const tw = c.measureText(cur.name).width + 14;
    if (gl !== cur) { H.box(c, bx - tw / 2, by - 18, tw, 17, "#fffaf0", 8.5, 1.8); H.text(c, cur.name, bx, by - 6, 10, INK, "center", "800"); }
  }
  // виньетка
  if (level >= 2) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(vignette, 0, 0, cv.width, cv.height); c.restore(); }
}

let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsWarm = 0;
function loop(now) {
  const dtRaw = (now - last) / 1000, dt = Math.min(.05, dtRaw); last = now; t += dt;
  if (!document.hidden && $("resume").hidden) {
    try { update(dt); render(); renderMg(); } catch (err) { if (!loop.warned) { loop.warned = true; console.error(err); } }
    // автопонижение качества
    if (prefs.quality === "auto") { fpsWarm += dtRaw; if (fpsWarm > 2) { fpsAcc += dtRaw; fpsN++; if (fpsAcc > 2.5) { const fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; if (fps < 42 && level > 0) { level--; fit(); toast(`Графика: ${LEVEL_NAME[level]} качество для плавности`); updSettings(); } } } }
  }
  requestAnimationFrame(loop);
}

/* ---------------- настройки ---------------- */
function updSettings() {
  document.querySelectorAll("[name=q]").forEach(r => r.checked = r.value === prefs.quality);
  $("qNow").textContent = `Сейчас: ${LEVEL_NAME[level]}`;
  $("sndBtn").setAttribute("aria-pressed", prefs.sound); $("sndBtn").textContent = prefs.sound ? "Звук: вкл" : "Звук: выкл";
}
$("setBtn").addEventListener("click", () => { updSettings(); $("settings").hidden = false; setTimeout(() => $("setClose").focus(), 40); });
$("setClose").addEventListener("click", () => { $("settings").hidden = true; });
document.querySelectorAll("[name=q]").forEach(r => r.addEventListener("change", () => { prefs.quality = r.value; savePrefs(); level = r.value === "auto" ? autoLevel() : { low: 0, mid: 1, high: 2 }[r.value]; fpsAcc = fpsN = fpsWarm = 0; fit(); updSettings(); }));
$("sndBtn").addEventListener("click", () => { prefs.sound = !prefs.sound; savePrefs(); updSettings(); });
twoStep($("setReset"), "Точно? Нажми ещё раз — прогресс удалится", wipe);
$("setResult").addEventListener("click", () => { $("settings").hidden = true; if (totalProbas()) showResult(); else toast("Сначала сделай хотя бы одну пробу"); });

/* ---------------- миссия (первый экран после резюме) ---------------- */
function showMission(cb) {
  const dec = !!S.target;
  $("misStep2").textContent = dec ? "Выбери профессию" : "Выбери профессию";
  $("misStep2s").textContent = dec ? `2 пробы в «${WORLD_DIRECTIONS[S.target].room}», затем заказ для фестиваля` : "пробы в трёх комнатах, затем заказ для фестиваля";
  $("misLead").textContent = dec ? `Узнать, кем именно тебе быть: «${S.resume.roleLabel}» — это много разных профессий` : "Узнать, какая профессия тебе подходит";
  $("misKeys").hidden = coarse; $("misTouch").hidden = !coarse;
  $("mission").hidden = false;
  $("misGo").onclick = () => { $("mission").hidden = true; S.missionSeen = true; save(); cb && cb(); cv.focus({ preventScroll: true }); };
  setTimeout(() => $("misGo").focus(), 60);
}
$("helpBtn").addEventListener("click", () => showMission());
$("resultBtn").addEventListener("click", () => { if (totalProbas()) showResult(); });

/* ---------------- старт ---------------- */
function startWorld(isNew) {
  room = getRoom(isNew ? "hall" : (S.room || "hall"));
  if (!isNew && S.pos) { P.x = S.pos.x; P.y = S.pos.y; } else { P.x = room.spawn.x; P.y = room.spawn.y; P.face = "up"; }
  if (hits(P.x, P.y)) { P.x = room.spawn.x; P.y = room.spawn.y; }
  $("roomTitle").textContent = room.id === "hall" ? "Холл «Первой профессии»" : WORLD_DIRECTIONS[room.id].room;
  $("app").hidden = false;
  fit(); refreshHud(); save();
  cv.focus({ preventScroll: true });
  if (isNew || !S.missionSeen) showMission();
}
/* ---------------- помощник Профик ---------------- */
function drawBot(c, t, mouthOpen, wave) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 320, 320); c.setTransform(2, 0, 0, 2, 0, 0);
  const bob = reduce ? 0 : Math.sin(t * 2.4) * 3, cx = 80, cy = 86 + bob;
  H.shadow(c, 80, 150, 42, 9, .3);
  // антенна
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy - 46); c.lineTo(cx, cy - 62); c.stroke();
  H.circle(c, cx, cy - 66, 7, (Math.floor(t * 2) % 2 && !reduce) ? "#c9f47b" : "#ff6b9a", 2.5);
  // ручки
  const wa = wave && !reduce ? Math.sin(t * 9) * .5 : 0;
  c.save(); c.translate(cx - 32, cy + 26); c.rotate(.35); H.box(c, -6, -2, 12, 24, "#9aa3b5", 6, 2.5); H.circle(c, 0, 24, 7, "#c9ced8", 2.5); c.restore();
  // тело
  H.box(c, cx - 30, cy + 18, 60, 42, "#7a4ee8", 14, 2.8); H.box(c, cx - 16, cy + 28, 32, 18, "#c9f47b", 6, 2.2);
  H.text(c, "1", cx, cy + 43, 15, INK, "center", "900");
  // голова
  H.box(c, cx - 44, cy - 46, 88, 66, "#e9edf3", 22, 2.8);
  H.box(c, cx - 34, cy - 36, 68, 46, "#1f2440", 14, 2.2);
  const blink = !reduce && (t % 3.6) < .14;
  for (const s2 of [-1, 1]) { const ex = cx + s2 * 15, ey = cy - 18; if (blink) { c.strokeStyle = "#4fd1ff"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(ex - 7, ey); c.lineTo(ex + 7, ey); c.stroke(); } else { H.circle(c, ex, ey, 8, "#4fd1ff", 0); H.dot(c, ex + 2, ey - 3, 2.6, "#fff"); } }
  if (mouthOpen) { H.box(c, cx - 9, cy - 4, 18, 10, "#ff6b9a", 5, 2); }
  else { c.strokeStyle = "#4fd1ff"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy - 6, 8, .3, Math.PI - .3); c.stroke(); }
  c.fillStyle = "rgba(255,110,140,.5)"; c.beginPath(); c.arc(cx - 26, cy, 4, 0, 7); c.arc(cx + 26, cy, 4, 0, 7); c.fill();
  H.fill(c, cx - 38, cy - 42, 18, 6, "rgba(255,255,255,.7)", 3);
  c.save(); c.translate(cx + 30, cy + 28); c.rotate(wave ? .75 + wa : -.35); H.box(c, -6, -26, 12, 28, "#9aa3b5", 6, 2.5); H.circle(c, 0, -28, 8, "#c9ced8", 2.5); c.restore();
}
function runGuide(done) {
  const cvG = $("guideCv"), gx = cvG.getContext("2d");
  let line = 0, open = false, waving = true, raf = 0, typingG = null;
  const t0 = performance.now();
  const frame = () => { drawBot(gx, (performance.now() - t0) / 1000, open, waving); raf = requestAnimationFrame(frame); };
  frame();
  $("guide").hidden = false;
  const dots = $("guideDots");
  dots.innerHTML = GUIDE_BOT.lines.map(() => "<i></i>").join("");
  const finish = () => { cancelAnimationFrame(raf); clearTimeout(typingG); $("guide").hidden = true; try { localStorage.setItem("kem-byt.world.guide", "1"); } catch (e) {} done(); };
  const show = i => {
    const text = GUIDE_BOT.lines[i], el = $("guideTxt"), v = GUIDE_BOT.voice;
    dots.querySelectorAll("i").forEach((d, k) => d.classList.toggle("on", k <= i));
    $("guideSr").textContent = text; el.textContent = "";
    $("guideNext").textContent = i === GUIDE_BOT.lines.length - 1 ? "Поехали! ▸" : "Дальше ▸";
    let k = 0, last = 0; waving = i === 0 || i === GUIDE_BOT.lines.length - 1;
    const tick = () => {
      if (k >= text.length) { typingG = null; open = false; return; }
      const ch = text[k++]; el.textContent = text.slice(0, k);
      const now = performance.now(), vowel = VOWEL[ch.toLowerCase()] !== undefined;
      if (/[a-zа-яё]/i.test(ch) && ((vowel && now - last > v.gap) || now - last > v.gap * 1.9)) { last = now; voiceBlip(v, ch); open = true; setTimeout(() => open = false, 80); }
      let d = v.speed; if (/[.!?]/.test(ch)) d = 240; else if (/[,:—]/.test(ch)) d = 120;
      typingG = setTimeout(tick, d);
    };
    tick();
    show.skip = () => { clearTimeout(typingG); typingG = null; open = false; el.textContent = text; };
  };
  $("guideGo").onclick = () => { beep(523, .06); $("guideStart").hidden = true; $("guideTalk").hidden = false; show(0); setTimeout(() => $("guideNext").focus(), 50); };
  $("guideNext").onclick = () => { if (typingG) { show.skip(); return; } line++; if (line >= GUIDE_BOT.lines.length) finish(); else show(line); };
  $("guideTxt").onclick = () => typingG && show.skip();
  $("guideSkip").onclick = finish;
  setTimeout(() => $("guideGo").focus(), 60);
}

const saved = load();
let guideSeen = false; try { guideSeen = !!localStorage.getItem("kem-byt.world.guide"); } catch (e) {}
if (!saved && !guideSeen) runGuide(() => setTimeout(() => $("rName").focus(), 60));
if (saved) {
  $("cont").hidden = false;
  $("contText").textContent = `${saved.resume.name ? saved.resume.name + ", ты" : "Ты"} уже начинал игру: проб пройдено ${Object.keys(saved.probas).length}.`;
  $("contYes").onclick = () => { S = saved; $("cont").hidden = true; $("resume").hidden = true; startWorld(false); };
  $("contNo").onclick = () => { try { localStorage.removeItem(STORE); } catch (e) {} $("cont").hidden = true; };
  setTimeout(() => $("contYes").focus(), 60);
}
KB_ICONS.fill();
preloadPortraits();
resumeInit();
requestAnimationFrame(loop);

/* отладка: world.html?debug */
if (/[?&]debug/.test(location.search)) window.__kb = {
  get S() { return S; }, get room() { return room.id; }, P, level: () => level,
  go: (id, x, y) => goRoom(id, P2(x, y)), tp: (x, y) => { P.x = x * T; P.y = y * T; }, interact: id => interact(room.objs.find(o => o.id === id)),
  mg: () => MG, result: showResult, roomObj: id => room.objs.find(o => o.id === id),
};
})();
