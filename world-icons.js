"use strict";
/* =====================================================================
   «Кем быть?» — стикеры вместо эмодзи.
   KB_ICONS.svg(name)                — строка <svg> для интерфейса
   KB_ICONS.draw(ctx, name, x, y, s) — то же на холсте (x, y — центр, s — размер)
   Рожицы: имена face-happy, face-ok, face-meh, face-sad, face-angry, face-love,
           face-dizzy, face-party, face-silly.
   Рисунок задаётся слоями в сетке 24×24: { d, fill } — заливка с контуром,
   { d, stroke, w } — только линия, { d, fill, ns: 1 } — деталь без контура.
   ===================================================================== */
const KB_ICONS = (() => {
  const INK = "#211e31";
  const c = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const rr = (x, y, w, h, r) => { r = Math.min(r, w / 2, h / 2); return `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`; };
  const poly = (pts) => "M" + pts.map(p => p.join(" ")).join("L") + "Z";
  const starPts = (cx, cy, R, r, n = 5, rot = -Math.PI / 2) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r : R; p.push([+(cx + Math.cos(a) * q).toFixed(2), +(cy + Math.sin(a) * q).toFixed(2)]); } return poly(p); };
  const gearPts = () => { const p = []; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, q = (i % 4 < 2) ? 10.5 : 8; p.push([+(12 + Math.cos(a) * q).toFixed(2), +(12 + Math.sin(a) * q).toFixed(2)]); } return poly(p); };

  const L = {
    target: [{ d: c(12, 12, 10), fill: "#ff6b6b" }, { d: c(12, 12, 6.6), fill: "#fffaf0" }, { d: c(12, 12, 3.2), fill: "#ff6b6b" }],
    clipboard: [{ d: rr(4.5, 3.5, 15, 18, 2.5), fill: "#c9915a" }, { d: rr(6.5, 6.5, 11, 12.5, 1.2), fill: "#fffaf0" }, { d: rr(8.5, 2, 7, 4, 1.5), fill: "#9aa3b5" },
      { d: rr(8.5, 9.5, 7, 1.6, .8), fill: "#9aa0ad", ns: 1 }, { d: rr(8.5, 12.5, 5, 1.6, .8), fill: "#9aa0ad", ns: 1 }, { d: rr(8.5, 15.5, 6, 1.6, .8), fill: "#9aa0ad", ns: 1 }],
    doc: [{ d: rr(3.5, 2.5, 13, 19, 2), fill: "#ffffff" }, { d: rr(5.5, 5, 5, 5.5, 1), fill: "#c9d6f5" }, { d: rr(5.5, 13, 8, 1.5, .7), fill: "#9aa0ad", ns: 1 }, { d: rr(5.5, 16, 6, 1.5, .7), fill: "#9aa0ad", ns: 1 },
      { d: poly([[13, 20], [20.5, 9.5], [23, 11.3], [15.5, 21.8]]), fill: "#ffd166" }, { d: poly([[13, 20], [15.5, 21.8], [12.3, 23]]), fill: "#3b3a4a" }],
    handshake: [{ d: poly([[1, 9], [6.5, 7], [9.5, 14], [3.5, 16.5]]), fill: "#7dd3ff" }, { d: poly([[23, 9], [17.5, 7], [14.5, 14], [20.5, 16.5]]), fill: "#ffb26b" },
      { d: "M6.5 9.5Q12 6 17.5 9.5L15.5 15Q12 17.5 8.5 15Z", fill: "#f3c9a0" }, { d: "M10 11.5L13 13.5M11.5 10.3L14.5 12.3", stroke: INK, w: 1.1 }],
    trophy: [{ d: "M7 8H4.5Q4.2 12.5 8.5 12.5M17 8H19.5Q19.8 12.5 15.5 12.5", stroke: INK, w: 1.6 }, { d: "M6.5 3.5H17.5V9Q17.5 15 12 15Q6.5 15 6.5 9Z", fill: "#ffd166" },
      { d: rr(10.5, 14.5, 3, 3.5, .5), fill: "#e2a93a" }, { d: rr(7, 18, 10, 3.5, 1.2), fill: "#8a5a2b" }, { d: "M9 6V10", stroke: "#fff6c9", w: 1.4 }],
    chat: [{ d: "M3 5.5Q3 3 5.5 3H18.5Q21 3 21 5.5V13.5Q21 16 18.5 16H10.5L6 20.5V16H5.5Q3 16 3 13.5Z", fill: "#ffffff" }, { d: c(8, 9.5, 1.4), fill: "#7a4ee8", ns: 1 }, { d: c(12, 9.5, 1.4), fill: "#7a4ee8", ns: 1 }, { d: c(16, 9.5, 1.4), fill: "#7a4ee8", ns: 1 }],
    gamepad: [{ d: "M4 9.5Q4 7 6.5 7H17.5Q20 7 20 9.5L21.3 15.5Q21.5 18.5 18.5 17.5L15.5 14.5H8.5L5.5 17.5Q2.5 18.5 2.7 15.5Z", fill: "#7a4ee8" },
      { d: rr(6, 10.5, 5, 1.6, .5), fill: "#fff", ns: 1 }, { d: rr(7.7, 8.8, 1.6, 5, .5), fill: "#fff", ns: 1 }, { d: c(15.5, 10, 1.3), fill: "#ff6b9a" }, { d: c(18, 12, 1.3), fill: "#ffd166" }],
    globe: [{ d: c(12, 12, 9.5), fill: "#4fd1ff" }, { d: "M6 7Q9 6 10 9Q9 12 6.5 12Q4.5 10 6 7ZM13 13Q16 12 18 14Q17 18 14 18.5Q12 16 13 13ZM14 4.5Q17 5 18 7Q15.5 8 14 6.5Z", fill: "#7ee08f", ns: 1 },
      { d: "M2.5 12H21.5M12 2.5Q7.5 7 7.5 12Q7.5 17 12 21.5M12 2.5Q16.5 7 16.5 12Q16.5 17 12 21.5", stroke: "rgba(33,30,49,.45)", w: 1 }],
    phone: [{ d: rr(6.5, 1.5, 11, 21, 2.5), fill: "#2b2e45" }, { d: rr(8, 4, 8, 14.5, 1), fill: "#7dd3ff", ns: 1 }, { d: rr(9.5, 7, 5, 1.5, .7), fill: "#fff", ns: 1 }, { d: rr(9.5, 10, 3.5, 1.5, .7), fill: "#fff", ns: 1 }, { d: c(12, 20.3, 1), fill: "#9aa3b5", ns: 1 }],
    robot: [{ d: "M12 6.5V3.5", stroke: INK, w: 1.6 }, { d: c(12, 3, 1.6), fill: "#ff6b6b" }, { d: rr(4.5, 6.5, 15, 11, 3.5), fill: "#c9ced8" }, { d: rr(2.5, 10, 2.5, 4.5, 1), fill: "#9aa3b5" }, { d: rr(19, 10, 2.5, 4.5, 1), fill: "#9aa3b5" },
      { d: c(9, 11, 2), fill: "#4fd1ff" }, { d: c(15, 11, 2), fill: "#4fd1ff" }, { d: rr(9, 14.3, 6, 1.6, .8), fill: INK, ns: 1 }, { d: rr(7, 18, 10, 4, 1.5), fill: "#9aa3b5" }],
    poster: [{ d: rr(4.5, 2.5, 15, 19, 1.5), fill: "#2a2350" }, { d: rr(7, 5, 10, 2.5, .8), fill: "#ffd166", ns: 1 }, { d: rr(8, 9, 8, 1.5, .7), fill: "#ffd166", ns: 1 }, { d: c(12, 15.5, 3), fill: "#ff8fb8" }],
    ui: [{ d: rr(4, 2.5, 16, 19, 2.5), fill: "#ffffff" }, { d: rr(6.5, 5, 11, 5.5, 1), fill: "#c9d6f5", ns: 1 }, { d: rr(6.5, 12, 7, 1.5, .7), fill: "#c3c6d1", ns: 1 }, { d: rr(7, 15.5, 10, 3.5, 1.7), fill: "#d6457f" }],
    sofa: [{ d: rr(4, 6.5, 16, 8, 3), fill: "#7aa6ff" }, { d: rr(3.5, 12, 17, 6, 2), fill: "#a5c2ff" }, { d: rr(1.5, 10, 4.5, 8.5, 2), fill: "#5a86e0" }, { d: rr(18, 10, 4.5, 8.5, 2), fill: "#5a86e0" }, { d: "M6 18.5V21M18 18.5V21", stroke: INK, w: 1.8 }],
    film: [{ d: rr(3, 9, 18, 12, 1.8), fill: "#2b2e45" }, { d: poly([[3, 5.5], [19.5, 2.5], [20.5, 6.5], [4, 9.3]]), fill: "#ffffff" }, { d: poly([[6.5, 4.9], [9.5, 4.3], [11, 7.7], [8, 8.3]]), fill: INK, ns: 1 }, { d: poly([[12.5, 3.8], [15.5, 3.2], [17, 6.7], [14, 7.3]]), fill: INK, ns: 1 }, { d: c(12, 15, 3), fill: "#ff8fb8" }],
    party: [{ d: poly([[3, 21.5], [8, 7], [17, 16]]), fill: "#ffd166" }, { d: "M5.5 14.5L11 19M7 10.5L14 16.5", stroke: "#ff6b9a", w: 1.6 }, { d: rr(15, 3, 2.5, 2.5, .5), fill: "#4fd1ff" }, { d: rr(19, 8, 2.5, 2.5, .5), fill: "#ff6b9a" }, { d: c(13, 6, 1.2), fill: "#7ee08f" }, { d: c(19.5, 13.5, 1.2), fill: "#a98bff" }],
    kid: [{ d: rr(6.5, 13, 11, 9, 4.5), fill: "#c9f47b" }, { d: c(12, 8.5, 5.3), fill: "#f3c9a0" }, { d: "M6.8 7.5Q7.5 2.5 12 2.8Q16.5 2.5 17.2 7.5Q14 5.5 6.8 7.5Z", fill: "#4b2e1f" }, { d: c(10, 9.5, .8), fill: INK, ns: 1 }, { d: c(14, 9.5, .8), fill: INK, ns: 1 }, { d: "M10.3 11.3Q12 12.8 13.7 11.3", stroke: INK, w: 1 }],
    bag: [{ d: "M9 8Q9 3 12 3Q15 3 15 8", stroke: INK, w: 1.7 }, { d: "M4.5 8H19.5L18.5 21.5H5.5Z", fill: "#ff8fb8" }, { d: c(9, 10.5, .9), fill: INK, ns: 1 }, { d: c(15, 10.5, .9), fill: INK, ns: 1 }],
    megaphone: [{ d: rr(5, 14, 3.5, 6, 1.2), fill: "#3b3a4a" }, { d: poly([[3, 9.5], [12, 7], [12, 17], [3, 14.5]]), fill: "#ffb26b" }, { d: poly([[12, 7], [20.5, 2.5], [20.5, 21.5], [12, 17]]), fill: "#ff6b6b" }, { d: "M22 9.5V14.5", stroke: INK, w: 1.5 }],
    bulb: [{ d: "M12 2Q19 2 19 9Q19 13 15.2 15V17.5H8.8V15Q5 13 5 9Q5 2 12 2Z", fill: "#ffe66b" }, { d: rr(8.8, 17.5, 6.4, 4, 1.2), fill: "#9aa3b5" }, { d: "M9 6.5Q10 4.5 12 4.5", stroke: "#fff", w: 1.5 }, { d: "M10 10.5L12 13L14 10.5", stroke: "#e2a93a", w: 1.2 }],
    pan: [{ d: rr(15, 11, 8, 3, 1.5), fill: "#3b3a4a" }, { d: c(9.5, 12.5, 8), fill: "#3b3a4a" }, { d: c(9.5, 12.5, 5.5), fill: "#e8a948" }, { d: "M7 10.5Q8.5 9 10.5 9.5", stroke: "#ffe0a0", w: 1.3 }],
    car: [{ d: "M1.5 16V12.5L5 11.3L8 7H16L19 11.3L22.5 12.5V16Z", fill: "#e05a4f" }, { d: "M9 8.3H15L17 11.2H7Z", fill: "#bfe8ff" }, { d: c(6.5, 16.5, 2.6), fill: "#2b2b36" }, { d: c(17.5, 16.5, 2.6), fill: "#2b2b36" }, { d: rr(2.5, 12.8, 2.5, 1.5, .6), fill: "#fff3a8", ns: 1 }],
    saw: [{ d: "M2.5 17L16 6.5L18.5 9.5L5 20Z", fill: "#c9ced8" }, { d: "M4 18.5L5 17.2M6.5 16.6L7.5 15.3M9 14.7L10 13.4M11.5 12.8L12.5 11.5", stroke: INK, w: 1 }, { d: rr(15.5, 2.5, 6.5, 8, 2.5), fill: "#e05a4f" }, { d: rr(17.3, 4.5, 2.8, 3.5, 1.2), fill: "#fffaf0", ns: 1 }],
    check: [{ d: c(12, 12, 10), fill: "#7ee08f" }, { d: "M7 12.3L10.5 15.8L17 8.5", stroke: "#ffffff", w: 2.8 }, { d: "M7 12.3L10.5 15.8L17 8.5", stroke: INK, w: .8 }],
    cross: [{ d: c(12, 12, 10), fill: "#ff6b6b" }, { d: "M8 8L16 16M16 8L8 16", stroke: "#ffffff", w: 2.8 }],
    flag: [{ d: rr(5, 2.5, 2.5, 19.5, 1), fill: "#6b4626" }, { d: "M7.5 3.5H19.5L16.5 8L19.5 12.5H7.5Z", fill: "#ff6b6b" }],
    star: [{ d: starPts(12, 12.5, 10.5, 4.6), fill: "#ffd166" }, { d: "M9.5 9.5L11 8", stroke: "#fff6c9", w: 1.3 }],
    arrow: [{ d: "M2.5 9H12.5V4.5L21.5 12L12.5 19.5V15H2.5Z", fill: "#c9f47b" }],
    tap: [{ d: "M4 6Q4 2 8 2", stroke: "#7a4ee8", w: 1.4 }, { d: "M10 3.5Q12 3.5 12 5.5V11L17 12Q20.5 13 19.5 16.5L18.5 21.5H9.5L6 15.5Q5 13.3 7 13.3L8 14V5.5Q8 3.5 10 3.5Z", fill: "#f3c9a0" }],
    book: [{ d: "M2 5Q7 3 12 6Q17 3 22 5V19.5Q17 17.5 12 20.5Q7 17.5 2 19.5Z", fill: "#7dd3ff" }, { d: "M12 6V20.5", stroke: INK, w: 1.4 }, { d: "M4.5 8Q7 7.3 9.5 8.6M4.5 11Q7 10.3 9.5 11.6M14.5 8.6Q17 7.3 19.5 8", stroke: "#fff", w: 1.1 }],
    gear: [{ d: gearPts(), fill: "#c9ced8" }, { d: c(12, 12, 3.5), fill: "#7a4ee8" }],
    sliders: [{ d: "M4 7H20M4 12H20M4 17H20", stroke: INK, w: 1.6 }, { d: c(8, 7, 2.4), fill: "#c9f47b" }, { d: c(16, 12, 2.4), fill: "#ff8fb8" }, { d: c(11, 17, 2.4), fill: "#7dd3ff" }],
    headphones: [{ d: "M4 15V12Q4 4 12 4Q20 4 20 12V15", stroke: INK, w: 2.2 }, { d: rr(2.5, 12.5, 5, 8, 2.2), fill: "#ff6b9a" }, { d: rr(16.5, 12.5, 5, 8, 2.2), fill: "#ff6b9a" }],
    heart: [{ d: "M12 21Q2 14 2.5 8Q3.5 3 8 3.5Q10.5 4 12 7Q13.5 4 16 3.5Q20.5 3 21.5 8Q22 14 12 21Z", fill: "#ff4f7a" }, { d: "M6 7.5Q7 6 8.5 6.3", stroke: "#ffd0dc", w: 1.3 }],
    eye: [{ d: "M2 12Q12 2 22 12Q12 22 2 12Z", fill: "#ffffff" }, { d: c(12, 12, 4), fill: "#4fd1ff" }, { d: c(12, 12, 1.8), fill: INK, ns: 1 }],
    coin: [{ d: c(12, 12, 9.5), fill: "#ffd166" }, { d: c(12, 12, 6.5), fill: "#ffe08a" }, { d: "M10.5 16.5V7.5H13Q15.5 7.5 15.5 10Q15.5 12.5 13 12.5H9M9 14.5H13.5", stroke: "#a8743f", w: 1.5 }],
    people: [{ d: rr(1.5, 13.5, 10, 8, 4), fill: "#7dd3ff" }, { d: c(6.5, 9, 3.6), fill: "#f3c9a0" }, { d: rr(12.5, 13.5, 10, 8, 4), fill: "#ffb26b" }, { d: c(17.5, 9, 3.6), fill: "#eab995" }],
    mic: [{ d: "M7 11Q7 17 12 17Q17 17 17 11M12 17V21M8.5 21.5H15.5", stroke: INK, w: 1.6 }, { d: rr(8.5, 2.5, 7, 12, 3.5), fill: "#9aa3b5" }, { d: "M8.5 7H15.5M8.5 10H15.5", stroke: "#6b7288", w: 1 }],
    bird: [{ d: "M3.5 13Q4 6 11 6Q17 6 18 11L22 12L18 13.5Q17 19 10.5 19Q4 19 3.5 13Z", fill: "#4fd1ff" }, { d: "M7 12Q10 15.5 13 12.5", stroke: "#2a8fc0", w: 1.4 }, { d: c(14.5, 9.8, 1.1), fill: INK, ns: 1 }, { d: poly([[18, 11], [22, 12], [18, 13.5]]), fill: "#ffb26b" }],
    sparkle: [{ d: starPts(10, 12, 9, 2.6, 4), fill: "#ffd166" }, { d: starPts(19, 5.5, 4, 1.2, 4), fill: "#ffffff" }],
    boom: [{ d: starPts(12, 12, 11, 6, 9), fill: "#ffb26b" }, { d: starPts(12, 12, 6.5, 3.5, 7), fill: "#ffe66b" }],
    door: [{ d: rr(5, 2.5, 14, 19.5, 1.5), fill: "#b0703a" }, { d: c(15.5, 12.5, 1.3), fill: "#ffd166" }],
  };

  /* рожицы */
  const FACE_BG = { angry: "#ff9a7a", dizzy: "#ffd8a8" };
  function faceLayers(m) {
    const bg = FACE_BG[m] || "#ffd166", out = [{ d: c(12, 12, 10), fill: bg }];
    const eyes = (l, r = l) => { out.push(l, r); };
    const dot = (x) => ({ d: c(x, 10, 1.4), fill: INK, ns: 1 });
    if (m === "love") { const h = (x) => ({ d: `M${x} 12.5Q${x - 4} 9.5 ${x - 3} 7.8Q${x - 1.6} 6.6 ${x} 8.6Q${x + 1.6} 6.6 ${x + 3} 7.8Q${x + 4} 9.5 ${x} 12.5Z`, fill: "#ff4f7a", ns: 1 }); eyes(h(8), h(16)); out.push({ d: "M7.5 14.5Q12 19.5 16.5 14.5Z", fill: "#8a2f45", ns: 1 }); }
    else if (m === "dizzy") { out.push({ d: "M6.5 8.5L9.5 11.5M9.5 8.5L6.5 11.5M14.5 8.5L17.5 11.5M17.5 8.5L14.5 11.5", stroke: INK, w: 1.5 }, { d: c(12, 16, 2), fill: "#8a2f45", ns: 1 }); }
    else if (m === "silly") { eyes(dot(8.5), { d: "M14 10Q15.5 8.5 17 10", stroke: INK, w: 1.5 }); out.push({ d: "M7.5 14Q12 18 16.5 14", stroke: INK, w: 1.5 }, { d: "M12 15.5Q11 19.5 13.5 19.5Q15.5 19.5 14.5 15.5Z", fill: "#ff6b9a" }); }
    else {
      if (m === "angry") out.push({ d: "M6.5 7L10 8.5M17.5 7L14 8.5", stroke: INK, w: 1.5 });
      eyes(dot(8.5), dot(15.5));
      const mouth = { happy: "M7.5 13.5Q12 19 16.5 13.5Z", party: "M7.5 13.5Q12 19 16.5 13.5Z" }[m];
      if (mouth) out.push({ d: mouth, fill: "#8a2f45", ns: 1 });
      else out.push({ d: { ok: "M8.5 14.5Q12 17 15.5 14.5", meh: "M8.5 15H15.5", sad: "M8.5 16.5Q12 13.5 15.5 16.5", angry: "M8.5 16.8Q12 13.8 15.5 16.8" }[m] || "M8.5 14.5Q12 17 15.5 14.5", stroke: INK, w: 1.5 });
      if (m === "party") out.push({ d: poly([[13, 3.5], [19, 0], [18.5, 6.5]]), fill: "#7a4ee8" }, { d: c(19, 0, 1.3), fill: "#ffd166" });
    }
    if (m !== "angry" && m !== "dizzy") out.push({ d: c(5.8, 13, 1.6), fill: "rgba(255,110,110,.45)", ns: 1 }, { d: c(18.2, 13, 1.6), fill: "rgba(255,110,110,.45)", ns: 1 });
    return out;
  }
  const layers = name => name.startsWith("face-") ? faceLayers(name.slice(5)) : (L[name] || L.star);

  /* SVG для интерфейса */
  const svgCache = {};
  function svg(name, cls = "ico") {
    const key = name + "|" + cls; if (svgCache[key]) return svgCache[key];
    const ly = layers(name);
    const base = ly.map(l => `<path d="${l.d}"/>`).join("");
    const body = ly.map(l => l.stroke ? `<path d="${l.d}" fill="none" stroke="${l.stroke}" stroke-width="${l.w || 1.6}"/>` : `<path d="${l.d}" fill="${l.fill}"${l.ns ? "" : ` stroke="${INK}" stroke-width="1.5"`}/>`).join("");
    return (svgCache[key] = `<svg class="${cls}" viewBox="-2.5 -2.5 29 29" aria-hidden="true" focusable="false"><g stroke-linejoin="round" stroke-linecap="round"><g transform="translate(.7 1)" fill="rgba(33,30,49,.22)" stroke="rgba(33,30,49,.22)" stroke-width="4.4">${base}</g><g fill="#fff" stroke="#fff" stroke-width="4.4">${base}</g>${body}</g></svg>`);
  }

  /* то же на холсте */
  const P = {}; const path = d => P[d] || (P[d] = new Path2D(d));
  function draw(ctx, name, x, y, size = 20, opts = {}) {
    const ly = layers(name);
    ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 24, size / 24);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    if (!opts.flat) {
      ctx.save(); ctx.translate(.7, 1); ctx.fillStyle = ctx.strokeStyle = "rgba(33,30,49,.22)"; ctx.lineWidth = 4.4; for (const l of ly) { const p = path(l.d); ctx.stroke(p); ctx.fill(p); } ctx.restore();
      ctx.fillStyle = ctx.strokeStyle = "#fff"; ctx.lineWidth = 4.4; for (const l of ly) { const p = path(l.d); ctx.stroke(p); ctx.fill(p); }
    }
    for (const l of ly) {
      const p = path(l.d);
      if (l.stroke) { ctx.strokeStyle = l.stroke; ctx.lineWidth = l.w || 1.6; ctx.stroke(p); continue; }
      ctx.fillStyle = l.fill; ctx.fill(p);
      if (!l.ns) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(p); }
    }
    ctx.restore();
  }
  function fill(root = document) { root.querySelectorAll("[data-ic]").forEach(el => { el.innerHTML = svg(el.dataset.ic); }); }
  return { svg, draw, fill, names: () => Object.keys(L) };
})();
