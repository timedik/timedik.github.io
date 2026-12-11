"use strict";
/* =====================================================================
   «Кем быть?» — мир. Весь текст и настройки проб здесь.
   Правка фраз, вопросов и вариантов не требует сборки: сохрани файл и обнови страницу.
   Порядок специализаций внутри направления = порядок мест в комнате (A, B, C, D).
   ===================================================================== */

const WORLD_DIRECTIONS = {
  code: {
    name: "Программирование", mentor: "timur", room: "IT-лаборатория",
    color: "#4fd1ff", door: "#2e6fd8",
    match: /программ|разработ|кодер|верст|айти|^it$|it-|геймдев|игр|сайт|приложен|робот/i,
    intro: "Это IT-лаборатория. Тут четыре рабочих места, и на каждом своё программирование: игры, сайты, приложения и роботы.",
    poster: "Программисты пишут инструкции для компьютеров: от игр и сайтов до роботов на заводе. Главное в работе — разбираться, почему что-то не работает, и терпеливо пробовать снова.",
  },
  design: {
    name: "Дизайн", mentor: "lera", room: "Студия дизайна",
    color: "#ff8fb8", door: "#d6457f",
    match: /дизайн|иллюстр|художн|оформ|аниматор|рисова|интерьер|моушн/i,
    intro: "Добро пожаловать в студию! Дизайн бывает очень разным: афиши, экраны приложений, комнаты и даже движение.",
    poster: "Дизайнер делает так, чтобы вещи были понятными и приятными: афиша читалась издалека, кнопку было легко найти, а в комнате хотелось остаться.",
  },
  people: {
    name: "Работа с людьми", mentor: "dasha", room: "Зал мероприятий",
    color: "#ffb26b", door: "#e0703a",
    match: /организ|менедж|педагог|учител|вожат|журналист|маркет|психолог|ведущ|продав|smm|блог|админ/i,
    intro: "Привет! Здесь всё про людей: праздники, дети, покупатели и соцсети. Везде нужно слышать человека напротив.",
    poster: "Профессии про людей: организатор, вожатый, продавец-консультант, SMM-специалист. Им важно договариваться, объяснять и замечать, что чувствует другой.",
  },
  craft: {
    name: "Практическая работа", mentor: "misha", room: "Мастерская",
    color: "#ffd166", door: "#c98a1e",
    match: /повар|механ|мастер|сварщ|монтаж|кондит|столяр|электр|слесар|швея|парикмах|строит|пекар|автосл/i,
    intro: "Это мастерская! Тут работают руками: проводка, кухня, машины и дерево. Результат сразу видно и можно потрогать.",
    poster: "Рабочие профессии: электромонтажник, повар, автомеханик, столяр. Хорошие мастера всегда нужны, а свою работу они видят в конце каждого дня.",
  },
};

/* Персонажи: внешний вид спрайта в мире и портрет в диалоге (файлы из assets/) */
const WORLD_PEOPLE = {
  sasha: { name: "Саша", voice: { base: 250, wave: "square", spread: 4, speed: 30, gap: 70 }, portrait: "sasha-talk", look: { skin: "#d99868", hair: "#a3401f", hairStyle: "curly", top: "#7a4ee8", topType: "jacket", inner: "#c9f47b", pants: "#2f3150", shoes: "#ffffff", eyes: "#3a2010" } },
  timur: { name: "Тимур", voice: { base: 175, wave: "square", spread: 3, speed: 32, gap: 76 }, portrait: "timur-talk", look: { skin: "#d99a6c", hair: "#4a35b0", hairStyle: "short", top: "#2fa6e0", topType: "hoodie", strings: "#ff7a3a", pants: "#2b2e45", shoes: "#f2f2f2", eyes: "#2a1a10", acc: "glasses" } },
  lera:  { name: "Лера",  voice: { base: 480, wave: "triangle", spread: 5, speed: 28, gap: 64 }, portrait: "lera-talk",  look: { skin: "#d9876a", hair: "#7e3cc8", hairStyle: "bob", top: "#5fd49a", topType: "jacket", inner: "#8a2f7a", pants: "#2f3150", shoes: "#211e31", eyes: "#2a1a10" } },
  dasha: { name: "Даша",  voice: { base: 410, wave: "square", spread: 5, speed: 27, gap: 62 }, portrait: "dasha-talk", look: { skin: "#e3a07a", hair: "#a3401f", hairStyle: "pony", top: "#f0703a", topType: "jacket", inner: "#f3e6d2", pants: "#3a4a7a", shoes: "#ffffff", eyes: "#2a1a10" } },
  misha: { name: "Миша",  voice: { base: 118, wave: "sawtooth", spread: 3, speed: 36, gap: 84 }, portrait: "misha-talk", look: { skin: "#d99a6c", hair: "#e2b44f", hairStyle: "buzz", top: "#f2b632", topType: "jacket", inner: "#a8327a", pants: "#6a4b2a", shoes: "#3a2a1a", eyes: "#2a1a10" } },
};

/* Помощник Профик — встречает игрока в самом начале */
const GUIDE_BOT = {
  name: "Профик",
  voice: { base: 340, wave: "square", spread: 6, speed: 26, gap: 58 },
  lines: [
    "Привет! Я Профик — помощник игры «Кем быть?».",
    "Здесь ты попробуешь разные профессии и поймёшь, какая подходит именно тебе.",
    "Сначала ответишь на 3 коротких вопроса. Потом попадёшь в холл к наставнику Саше.",
    "Дальше 4 шага, как во взрослой жизни: выбрать профессию, найти работу, составить резюме и пройти собеседование.",
    "Не бойся заблудиться: зелёная стрелка всегда покажет, куда идти. Погнали!",
  ],
};

/* Голос рассказчика (предметы, двери, доски) */
const NARRATOR_VOICE = { base: 720, wave: "triangle", spread: 2, speed: 22, gap: 90, vol: .45 };

/* Варианты в резюме. dir — направление, spec — специализация, с которой начать. */
const RESUME_ROLES = [
  { label: "Программист", dir: "code" },
  { label: "Разработчик игр", dir: "code", spec: "games" },
  { label: "Дизайнер", dir: "design" },
  { label: "Организатор мероприятий", dir: "people", spec: "events" },
  { label: "Повар", dir: "craft", spec: "cook" },
  { label: "Автомеханик", dir: "craft", spec: "auto" },
  { label: "Электрик", dir: "craft", spec: "electric" },
  { label: "Пока не определился", dir: null },
];
const RESUME_LIKES = [
  { label: "Сидеть за компьютером", dir: "code" },
  { label: "Играть в игры", dir: "code" },
  { label: "Рисовать и оформлять", dir: "design" },
  { label: "Фотографировать", dir: "design" },
  { label: "Общаться и знакомиться", dir: "people" },
  { label: "Помогать младшим", dir: "people" },
  { label: "Делать руками", dir: "craft" },
  { label: "Готовить", dir: "craft" },
];

/* =====================================================================
   Специализации и пробы.
   type: tune | order | choose | grid | compose — шаблон мини-игры (см. world.js).
   preview(c, w, h, state, t, H) — рисует живую картинку пробы (холст 320×200).
   need — блок «Надо» в итоге, task — первое задание после игры.
   ===================================================================== */
const SPECS = {
  /* ---------------- ПРОГРАММИРОВАНИЕ ---------------- */
  games: {
    dir: "code", name: "Разработка игр", role: "Разработчик игр", furniture: "arcade",
    station: "Игровой автомат",
    short: "Игры", icon: "gamepad",
    brief: "Герой не допрыгивает до флажка. Настрой прыжок!",
    type: "tune",
    params: [
      { key: "jump", label: "Сила прыжка", min: 2, max: 14, step: 1, val: 4 },
      { key: "grav", label: "Гравитация", min: 3, max: 14, step: 1, val: 10 },
    ],
    sim(v) {
      const vy = v.jump * 40, g = v.grav * 60, rise = 20;
      const peak = vy * vy / (2 * g);
      if (peak <= rise) return { land: false, peak, t: 2 * vy / g, dist: 120 * 2 * vy / g };
      const t = (vy + Math.sqrt(vy * vy - 2 * g * rise)) / g;
      return { land: true, peak, t, dist: 120 * t };
    },
    check(v) {
      const s = SPECS.games.sim(v);
      if (!s.land || s.dist < 80) return { ok: false, msg: "Не долетает. Прыгай сильнее или сделай гравитацию слабее." };
      if (s.peak > 110) return { ok: false, msg: "Улетает под потолок. Игроку будет сложно целиться: убавь прыжок." };
      if (s.t > 1.1) return { ok: false, msg: "Долетает, но висит в воздухе, как на Луне. Добавь гравитации." };
      return { ok: true, msg: "Прыжок ощущается упругим, и герой точно приземляется. Так и настраивают игры: по чуть-чуть, много раз." };
    },
    preview(c, w, h, v, t, H) {
      const s = SPECS.games.sim(v);
      H.sky(c, w, h, "#25204a", "#4a3a8f");
      for (let i = 0; i < 18; i++) H.dot(c, (i * 53) % w, (i * 37) % 120, 1, "rgba(255,255,255,.6)");
      H.box(c, -4, 150, 124, 60, "#3fae6a", 0); H.box(c, -4, 150, 124, 8, "#7ee08f", 0);
      H.box(c, 200, 130, 130, 80, "#3fae6a", 0); H.box(c, 200, 130, 130, 8, "#7ee08f", 0);
      H.flag(c, 290, 130);
      const cycle = 2.6, tt = (t % cycle);
      let x = 20 + tt * 120, y = 150;
      const ok = s.land && s.dist >= 80;
      if (x > 120) {
        const ta = (x - 120) / 120, vy = v.jump * 40, g = v.grav * 60;
        y = 150 - (vy * ta - g * ta * ta / 2);
        if (ok && ta >= s.t) y = 130;
        if (!ok && y > 150) y = Math.min(230, y);
        if (!ok && x > 120 + s.dist && x > 200 && y > 125) y = Math.max(y, 150);
      }
      H.hero(c, Math.min(x, 300), y, t);
      c.fillStyle = "rgba(255,255,255,.75)"; c.font = "bold 11px system-ui"; c.textAlign = "left";
      c.fillText(`высота прыжка: ${Math.round(s.peak)} px   в воздухе: ${s.t.toFixed(2)} с`, 10, 18);
    },
  },
  web: {
    dir: "code", name: "Сайты", role: "Веб-разработчик", furniture: "pc",
    station: "Компьютер с сайтом",
    short: "Сайты", icon: "globe",
    brief: "Собери страницу записи на кружок: что сверху, что снизу?",
    type: "order",
    items: [
      { id: "head", label: "Шапка с названием" },
      { id: "about", label: "Фото и описание кружка" },
      { id: "time", label: "Расписание" },
      { id: "form", label: "Форма записи" },
      { id: "foot", label: "Подвал с контактами" },
    ],
    hints: {
      head: "Шапка всегда первая: человек сразу видит, куда попал.",
      about: "Сначала человек хочет понять, что это за кружок.",
      time: "Расписание смотрят, когда уже интересно: после описания.",
      form: "Записываются, когда всё поняли: после расписания.",
      foot: "Контакты и мелкий текст обычно в самом низу.",
    },
    done: "Страница собрана в понятном порядке: что это → когда → записаться → контакты. Веб-разработчики думают и о коде, и о человеке, который читает.",
    preview(c, w, h, placed, t, H) {
      H.sky(c, w, h, "#e9eef8", "#dfe6f5");
      H.box(c, 70, 8, 180, 186, "#ffffff", 10);
      H.box(c, 70, 8, 180, 16, "#d6dbe8", 10); [80, 90, 100].forEach((x, i) => H.dot(c, x, 16, 3, ["#ff6b6b", "#ffd166", "#7ee08f"][i]));
      const look = {
        head: ["#3a8fd0", 22, "Робототехника"], about: ["#ffe7a8", 40, "Фото + описание"], time: ["#c9f47b", 26, "Пн, Ср 16:00"],
        form: ["#ffd6e5", 40, "Имя ___  [Записаться]"], foot: ["#2b2e45", 18, "тел. · адрес"],
      };
      let y = 30;
      placed.forEach(id => {
        const [col, hh, txt] = look[id];
        H.box(c, 78, y, 164, hh, col, 5);
        c.fillStyle = id === "foot" || id === "head" ? "#fff" : "#211e31"; c.font = "bold 10px system-ui"; c.textAlign = "center";
        c.fillText(txt, 160, y + hh / 2 + 4); y += hh + 4;
      });
      if (placed.length < 5) { c.strokeStyle = "#9aa3b5"; c.setLineDash([4, 4]); c.strokeRect(78, y, 164, 22); c.setLineDash([]); }
    },
  },
  apps: {
    dir: "code", name: "Мобильные приложения", role: "Разработчик приложений", furniture: "phones",
    station: "Стенд с телефонами",
    short: "Приложения", icon: "phone",
    brief: "Настрой напоминалку, чтобы она не бесила и не опаздывала.",
    type: "compose",
    slots: [
      { key: "when", label: "Когда напоминать", options: ["За неделю", "За 2 часа", "За 5 минут"], good: [1], why: ["За неделю все забудут снова.", "", "За 5 минут уже не успеть дойти."] },
      { key: "freq", label: "Сколько раз", options: ["Каждый час до занятия", "Один раз", "Каждые 5 минут"], good: [1], why: ["Так приложение быстро удалят.", "", "Это уже спам, телефон будет пищать без конца."] },
      { key: "text", label: "Текст", options: ["Напоминание!!!", "Робототехника в 16:00, каб. 12", "Не забудь"], good: [1], why: ["Непонятно, о чём напоминание.", "", "Не забыть что?"] },
    ],
    done: "Одно понятное уведомление в нужное время. Хорошее приложение — то, которое не раздражает. Программисты приложений постоянно смотрят на отзывы и улучшают такие мелочи.",
    preview(c, w, h, ch, t, H) {
      H.sky(c, w, h, "#1f2440", "#384275");
      H.phone(c, 110, 6, 100, 188);
      const sl = SPECS.apps.slots, good = sl.filter(s => s.good.includes(ch[s.key])).length;
      c.fillStyle = "#fff"; c.font = "bold 22px system-ui"; c.textAlign = "center"; c.fillText(ch.when === 2 ? "15:55" : ch.when === 1 ? "14:00" : "Пн", 160, 52);
      if (ch.text != null) {
        H.box(c, 116, 70, 88, 40, "rgba(255,255,255,.92)", 8);
        c.fillStyle = "#211e31"; c.font = "bold 7.5px system-ui"; c.textAlign = "left"; c.fillText("КРУЖОК · сейчас", 122, 82);
        c.font = "8px system-ui"; H.wrap(c, sl[2].options[ch.text], 122, 94, 78, 10);
        if (ch.freq === 0 || ch.freq === 2) { H.box(c, 120, 114, 80, 8, "rgba(255,255,255,.6)", 4); H.box(c, 124, 125, 72, 7, "rgba(255,255,255,.4)", 4); }
      }
      H.icon(c, ["face-angry", "face-meh", "face-ok", "face-happy"][good], 262, 108, 40);
      c.font = "bold 10px system-ui"; c.fillStyle = "#fff"; c.fillText("ученик", 262, 140);
    },
  },
  robots: {
    dir: "code", name: "Роботы и устройства", role: "Программист роботов", furniture: "robotTable",
    station: "Полигон для робота",
    short: "Роботы", icon: "robot",
    brief: "Доставь посылку к флажку и не врежься в коробки.",
    type: "grid",
    grid: { w: 6, h: 4, start: [0, 3], dir: 0, goal: [5, 0], walls: [[2, 2], [2, 3], [4, 1], [4, 2]] },
    done: "Посылка доставлена! Ты только что написал настоящую программу: последовательность команд. Роботы на складах работают так же, только команд там тысячи.",
  },

  /* ---------------- ДИЗАЙН ---------------- */
  graphic: {
    dir: "design", name: "Графический дизайн", role: "Графический дизайнер", furniture: "easel",
    station: "Мольберт с афишей",
    short: "Афиши", icon: "poster",
    brief: "Сделай афишу, которую видно с другого конца коридора.",
    type: "compose",
    slots: [
      { key: "bg", label: "Фон", options: ["Пёстрый узор", "Спокойный тёмный", "Белый"], good: [1], why: ["На пёстром фоне текст теряется.", "", "Белый можно, но тогда текст должен быть очень контрастным, а сейчас он серый."] },
      { key: "font", label: "Шрифт названия", options: ["Тонкий рукописный", "Жирный крупный", "Мелкий строгий"], good: [1], why: ["Тонкий рукописный издалека не прочитать.", "", "Мелкий не видно с другого конца коридора."] },
      { key: "date", label: "Дата", options: ["Внизу мелко", "Крупно под названием", "Не писать"], good: [1], why: ["Дату будут искать глазами и не найдут.", "", "Без даты афиша бесполезна."] },
    ],
    done: "Афиша читается с трёх метров: контраст, крупное название, дата на виду. Графический дизайнер сначала думает, где и как будут смотреть, и только потом выбирает красоту.",
    preview(c, w, h, ch, t, H) {
      H.sky(c, w, h, "#efe3d0", "#e3d2b8");
      const pw = 156, ph = 180, radius = 7;
      const center = w / 2, x = center - pw / 2, y = (h - ph) / 2;
      const textWidth = pw - 24;
      const bg = ch.bg ?? 2;
      H.box(c, x, y, pw, ph, ["#ffd166", "#2a2350", "#ffffff"][bg], radius);

      c.save();
      if (bg === 0) {
        c.beginPath();
        if (c.roundRect) c.roundRect(x + 1, y + 1, pw - 2, ph - 2, radius - 1);
        else c.rect(x + radius, y + radius, pw - 2 * radius, ph - 2 * radius);
        c.clip();
        const colors = ["#ff6b6b", "#4fd1ff", "#7ee08f", "#a98bff"];
        for (let i = 0; i < 40; i++) {
          H.dot(c, x + (i * 37) % pw, y + (i * 53) % ph, 6 + (i % 3) * 3, colors[i % colors.length]);
        }
      }

      c.fillStyle = ["#ffffff", "#ffd166", "#9aa0ad"][bg];
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.font = ["italic 13px Georgia, serif", "900 20px system-ui", "9px system-ui"][ch.font ?? 0];
      c.fillText("ФЕСТИВАЛЬ", center, y + 49, textWidth);
      c.fillText("ТАЛАНТОВ", center, y + 72, textWidth);
      if (ch.date === 1) {
        c.font = "800 13px system-ui";
        c.fillText("20 МАЯ · 15:00", center, y + 100, textWidth);
      } else if (ch.date === 0) {
        c.font = "6px system-ui";
        c.fillText("20 мая, 15:00, актовый зал", center, y + ph - 9, textWidth);
      }
      if (ch.venue != null) {
        const venue = ch.venue;
        if (venue !== 2) {
          c.font = venue === 1 ? "800 10px system-ui" : "7px system-ui";
          c.fillText("Актовый зал · 2 этаж", center, y + (venue === 1 ? 117 : 169), textWidth);
        }
      }
      H.circle(c, center, y + 137, 19, bg === 1 ? "#ff8fb8" : "#a98bff");
      H.icon(c, "star", center, y + 137, 25);
      c.restore();
    },
  },
  ui: {
    dir: "design", name: "Дизайн интерфейсов", role: "UX/UI-дизайнер", furniture: "tablet",
    station: "Стол с планшетом",
    short: "Интерфейсы", icon: "ui",
    brief: "Кнопку «Записаться» никто не находит. Сделай её заметной.",
    type: "tune",
    params: [
      { key: "size", label: "Размер кнопки", min: 20, max: 80, step: 2, val: 26, unit: "px" },
      { key: "contrast", label: "Контраст", min: 0, max: 100, step: 5, val: 15, unit: "%" },
    ],
    check(v) {
      if (v.size < 44) return { ok: false, msg: "Палец больше кнопки: по ней будут промахиваться. Нужно хотя бы 44 px." };
      if (v.size > 70) return { ok: false, msg: "Кнопка закрыла пол-экрана, остальное потерялось." };
      if (v.contrast < 60) return { ok: false, msg: "Кнопка сливается с фоном. Добавь контраста." };
      return { ok: true, msg: "Кнопку видно сразу, и по ней удобно попадать пальцем. Дизайнеры интерфейсов проверяют такое на живых людях: дают телефон и смотрят, где человек ошибается." };
    },
    preview(c, w, h, v, t, H) {
      H.sky(c, w, h, "#fde7f0", "#f7d4e3");
      H.phone(c, 105, 6, 110, 188, "#f4f5f8");
      c.fillStyle = "#211e31"; c.font = "bold 11px system-ui"; c.textAlign = "left"; c.fillText("Робототехника", 116, 40);
      H.box(c, 116, 48, 88, 50, "#d8dbe6", 6);
      for (let i = 0; i < 3; i++) H.box(c, 116, 106 + i * 9, 80 - i * 14, 5, "#c9ccd8", 2);
      const s = v.size, k = v.contrast / 100;
      const col = `rgb(${Math.round(222 - 150 * k)},${Math.round(224 - 200 * k)},${Math.round(232 - 30 * k)})`;
      const bw = Math.min(100, s * 2.2), bh = s * .62;
      H.box(c, 160 - bw / 2, 150 - bh / 2, bw, bh, col, 8);
      c.fillStyle = k > .5 ? "#fff" : "#9aa0ad"; c.font = `bold ${Math.max(6, s * .2)}px system-ui`; c.textAlign = "center"; c.fillText("Записаться", 160, 150 + s * .07);
      H.icon(c, "tap", 200 + Math.sin(t * 2) * 4, 176, 28);
    },
  },
  interior: {
    dir: "design", name: "Дизайн интерьера", role: "Дизайнер интерьера", furniture: "model",
    station: "Макет комнаты",
    short: "Интерьер", icon: "sofa",
    brief: "Обустрой комнату отдыха: тут и болтают, и делают уроки.",
    type: "compose",
    slots: [
      { key: "light", label: "Свет", options: ["Одна яркая лампа", "Тёплые лампы по зонам", "Только окно"], good: [1], why: ["Одна лампа — и в комнате как в кабинете у врача.", "", "Вечером и зимой будет темно."] },
      { key: "furn", label: "Мебель", options: ["Ряды стульев", "Диваны и столы у окна", "Пустая комната"], good: [1], why: ["Ряды стульев — это класс, а не комната отдыха.", "", "Сидеть будет негде."] },
      { key: "wall", label: "Стены", options: ["Ярко-красные", "Светлые с цветным акцентом", "Тёмно-серые"], good: [1], why: ["Красный быстро утомляет, делать домашку тяжело.", "", "Тёмно-серые стены сделают комнату мрачной."] },
    ],
    done: "Зоны для разговоров и для тишины, мягкий свет, спокойные стены с акцентом. Дизайнер интерьера сначала спрашивает, что люди будут делать в комнате, и только потом выбирает диваны.",
    preview(c, w, h, ch, t, H) {
      const wall = ["#e0524f", "#f3ece2", "#4a4d58"][ch.wall ?? 1];
      H.box(c, 30, 10, 260, 180, "#d9b48a", 8);
      c.fillStyle = wall; c.fillRect(30, 10, 260, 22);
      if (ch.wall === 1) { c.fillStyle = "#7fe0c3"; c.fillRect(150, 10, 60, 22); }
      H.box(c, 220, 10, 50, 20, "#bfe8ff", 3);
      const f = ch.furn;
      if (f === 0) for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) H.box(c, 60 + i * 34, 70 + r * 36, 16, 16, "#8a6a4a", 3);
      if (f === 1) { H.box(c, 200, 50, 70, 26, "#7aa6ff", 8); H.box(c, 210, 84, 50, 26, "#e8d3a8", 4); H.box(c, 50, 120, 70, 26, "#ff8fb8", 8); H.box(c, 60, 154, 50, 22, "#e8d3a8", 4); H.box(c, 150, 130, 30, 30, "#7ee08f", 15); }
      const L = ch.light;
      if (L === 1) [[90, 120], [235, 75], [165, 145]].forEach(([x, y]) => H.glow(c, x, y, 60, "rgba(255,210,120,.45)"));
      if (L === 0) H.glow(c, 160, 100, 140, "rgba(255,255,255,.35)");
      if (L === 2) { c.fillStyle = "rgba(20,20,40,.35)"; c.fillRect(30, 32, 260, 158); H.glow(c, 245, 40, 70, "rgba(190,230,255,.4)"); }
    },
  },
  anim: {
    dir: "design", name: "Анимация и моушн", role: "Моушн-дизайнер", furniture: "animDesk",
    station: "Стол аниматора",
    short: "Анимация", icon: "film",
    brief: "Мячик падает как кирпич. Оживи его!",
    type: "tune",
    params: [
      { key: "bounce", label: "Упругость", min: 0, max: 95, step: 5, val: 0, unit: "%" },
      { key: "squash", label: "Сплющивание", min: 0, max: 45, step: 5, val: 0, unit: "%" },
    ],
    check(v) {
      if (v.bounce < 40) return { ok: false, msg: "Мяч почти не отскакивает. Добавь упругости." };
      if (v.bounce > 85) return { ok: false, msg: "Прыгает бесконечно, как на батуте. Чуть меньше упругости." };
      if (v.squash < 10) return { ok: false, msg: "Похоже на камень. Пусть мяч слегка сплющится при ударе." };
      if (v.squash > 35) return { ok: false, msg: "Расплющивается в блин, слишком мультяшно." };
      return { ok: true, msg: "Мяч живой! Это один из главных приёмов анимации: «сжатие и растяжение». Аниматоры подбирают такие мелочи покадрово." };
    },
    preview(c, w, h, v, t, H) {
      H.sky(c, w, h, "#2a2350", "#463a86");
      c.fillStyle = "#6c5bc4"; c.fillRect(0, 168, w, 32);
      const e = v.bounce / 100, g = 900, h0 = 130;
      let tt = t % 3.2, hgt = h0, vel = 0, y = 0, squash = 0;
      let seg = Math.sqrt(2 * h0 / g), amp = h0, time = tt;
      while (time > seg * (amp === h0 ? 1 : 2) && amp > 1) { time -= seg * (amp === h0 ? 1 : 2); amp *= e * e; seg = Math.sqrt(2 * amp / g); if (e === 0) { amp = 0; break; } }
      if (amp === h0) y = h0 - g * time * time / 2; else if (amp > 1) { const tv = time - seg; y = amp - g * tv * tv / 2; } else y = 0;
      y = Math.max(0, y);
      if (y < 6) squash = v.squash / 100 * (1 - y / 6);
      const r = 18;
      H.shadow(c, 160, 170, r * (1 + squash) , 4);
      c.save(); c.translate(160, 168 - r * (1 - squash) - y); c.scale(1 + squash, 1 - squash);
      H.circle(c, 0, 0, r, "#ff8fb8"); c.fillStyle = "rgba(255,255,255,.5)"; c.beginPath(); c.arc(-6, -7, 5, 0, 7); c.fill();
      c.restore();
    },
  },

  /* ---------------- РАБОТА С ЛЮДЬМИ ---------------- */
  events: {
    dir: "people", name: "Организация мероприятий", role: "Организатор мероприятий", furniture: "board",
    station: "Доска с планом",
    short: "Праздники", icon: "party",
    brief: "Праздник через месяц. Расставь шаги плана по порядку.",
    type: "order",
    items: [
      { id: "ask", label: "Узнать, чего хотят ребята" },
      { id: "money", label: "Посчитать бюджет" },
      { id: "roles", label: "Распределить роли" },
      { id: "rehearse", label: "Провести репетицию" },
      { id: "party", label: "Праздник!" },
    ],
    hints: {
      ask: "Начинают с людей: зачем делать праздник, который никому не нужен?",
      money: "Когда идеи понятны, считают, на что хватит денег.",
      roles: "Роли раздают, когда понятно, что именно и на какие деньги делаем.",
      rehearse: "Репетиция — когда все знают свои роли.",
      party: "Праздник, конечно, в самом конце.",
    },
    done: "План как у профи: люди → деньги → роли → репетиция → праздник. Организаторы мероприятий большую часть времени не веселятся, а договариваются и проверяют детали.",
    preview(c, w, h, placed, t, H) {
      H.sky(c, w, h, "#fff4e6", "#ffe6cc");
      c.strokeStyle = "#e0703a"; c.lineWidth = 3; c.beginPath(); c.moveTo(20, 110); c.lineTo(300, 110); c.stroke();
      const em = { ask: "chat", money: "coin", roles: "people", rehearse: "mic", party: "party" };
      for (let i = 0; i < 5; i++) {
        const x = 40 + i * 60, id = placed[i];
        H.circle(c, x, 110, 14, id ? "#ffb26b" : "#fff");
        if (id) H.icon(c, em[id], x, 110, 22);
        c.fillStyle = "#211e31"; c.font = "bold 9px system-ui"; c.textAlign = "center"; c.fillText(["4 нед.", "3 нед.", "2 нед.", "1 нед.", "день X"][i], x, 140);
      }
      if (placed.length === 5) for (let i = 0; i < 14; i++) H.dot(c, 290 - (i * 23) % 60, 30 + ((t * 60 + i * 37) % 70), 3, ["#ff6b6b", "#4fd1ff", "#7ee08f", "#ffd166"][i % 4]);
    },
  },
  teach: {
    dir: "people", name: "Вожатый и педагог", role: "Вожатый, педагог", furniture: "kids",
    station: "Детский уголок",
    short: "Вожатый", icon: "kid",
    brief: "Объясни малышам новую игру. Как поступишь?",
    type: "choose",
    steps: [
      { text: "Малыши бегают и шумят. Ты стоишь в центре площадки.", options: [
        { t: "Кричу громче всех: «ТИХО!»", s: 0, r: "Кто-то затих, кто-то испугался. Работает, но ненадолго." },
        { t: "Поднимаю руку: «Кто видит руку — поднимает свою»", s: 2, r: "Через полминуты все стоят с поднятыми руками и смотрят на тебя." },
        { t: "Начинаю объяснять: кто услышит, тот услышит", s: 1, r: "Половина пропустила правила." } ] },
      { text: "Теперь правила игры «Светофор».", options: [
        { t: "Читаю правила с листа, все 10 пунктов", s: 0, r: "На пятом пункте малыши начали зевать." },
        { t: "Показываю на себе и сразу пробуем", s: 2, r: "«Зелёный — бежим, красный — замерли!» Поняли с первого раза и смеются." },
        { t: "Объясняю одному, пусть расскажет остальным", s: 1, r: "Рассказал, но немного по-своему." } ] },
      { text: "Мальчика «поймали» первым, и он плачет.", options: [
        { t: "«Не плачь, это же игра»", s: 1, r: "Плакать перестал, но в игру не вернулся." },
        { t: "Отвожу в сторону и предлагаю ему стать «светофором»", s: 2, r: "Он гордо командует всей группой." },
        { t: "Продолжаем без него, сам успокоится", s: 0, r: "Он просидел всю игру на скамейке." } ] },
    ],
    done: "С малышами важно не только объяснить, но и заметить каждого. Вожатые и педагоги учатся этому годами, и у кого-то это получается почти само.",
  },
  sales: {
    dir: "people", name: "Продажи и сервис", role: "Продавец-консультант", furniture: "counter",
    station: "Касса магазина",
    short: "Продажи", icon: "bag",
    brief: "К тебе идёт недовольный покупатель. Как поступишь?",
    type: "choose",
    steps: [
      { text: "«Наушники сломались через неделю! Вы продаёте мусор!»", options: [
        { t: "«Это не я их делал»", s: 0, r: "Покупатель злится ещё сильнее." },
        { t: "«Обидно, понимаю. Давайте посмотрим, что с ними»", s: 2, r: "Он выдыхает и протягивает коробку." },
        { t: "Молча зову старшего продавца", s: 1, r: "Помощь пришла, но покупатель решил, что ты его игнорируешь." } ] },
      { text: "Оказалось, сломан провод. Гарантия есть.", options: [
        { t: "Объясняю про гарантию: обмен или ремонт, на выбор", s: 2, r: "«О, так можно было?» Он выбирает обмен." },
        { t: "«Сами, наверное, сломали»", s: 0, r: "Разговор закончился жалобой." },
        { t: "Сразу предлагаю купить подороже", s: 1, r: "Он насторожился: похоже, тебе просто нужно продать." } ] },
      { text: "Пока оформляешь обмен, он спрашивает про чехол для телефона.", options: [
        { t: "Показываю два варианта и честно говорю, чем отличаются", s: 2, r: "Купил тот, что дешевле, но ушёл довольный и обещал вернуться." },
        { t: "Советую самый дорогой", s: 1, r: "Купил, но засомневался, не развели ли его." },
        { t: "«Это не мой отдел»", s: 0, r: "Ушёл без чехла." } ] },
    ],
    done: "Злой покупатель ушёл довольным. В продажах и сервисе ценят тех, кто не обижается, а решает проблему. Это умение пригодится вообще везде.",
  },
  media: {
    dir: "people", name: "Медиа и SMM", role: "SMM-специалист", furniture: "media",
    station: "Стол со светом и камерой",
    short: "Соцсети", icon: "megaphone",
    brief: "Позови ребят на субботник постом в школьной группе.",
    type: "compose",
    slots: [
      { key: "title", label: "Заголовок", options: ["«Информация»", "«В субботу делаем двор красивым»", "«СРОЧНО ВСЕМ ПРОЧИТАТЬ»"], good: [1], why: ["Такой пост пролистают, не читая.", "", "Капс раздражает: похоже на спам."] },
      { key: "photo", label: "Картинка", options: ["Без картинки", "Фото прошлого субботника с ребятами", "Случайная картинка из интернета"], good: [1], why: ["Пост без картинки в ленте почти не видно.", "", "Чужая картинка не цепляет, а иногда её и нельзя брать."] },
      { key: "time", label: "Когда выложить", options: ["В 3 часа ночи", "За 2–3 дня, вечером", "Утром в субботу"], good: [1], why: ["Ночью все спят, к утру пост утонет в ленте.", "", "Слишком поздно, все уже заняты своими делами."] },
    ],
    done: "Понятный заголовок, живое фото, вовремя. SMM-специалисты смотрят на цифры: сколько людей увидело пост и сколько пришло. Это работа про людей и немножко про аналитику.",
    preview(c, w, h, ch, t, H) {
      H.sky(c, w, h, "#fff1e6", "#ffe0cc");
      H.phone(c, 105, 6, 110, 188, "#ffffff");
      H.circle(c, 122, 32, 7, "#ffb26b"); c.fillStyle = "#211e31"; c.font = "bold 8px system-ui"; c.textAlign = "left"; c.fillText("Школа №1", 133, 30);
      c.font = "6.5px system-ui"; c.fillStyle = "#888"; c.fillText(["03:00", "чт 19:00", "сб 09:00"][ch.time ?? 1], 133, 39);
      if (ch.title != null) { c.fillStyle = "#211e31"; c.font = "bold 8px system-ui"; H.wrap(c, SPECS.media.slots[0].options[ch.title].replace(/[«»]/g, ""), 114, 54, 92, 10); }
      if (ch.photo === 1) { H.box(c, 114, 74, 92, 64, "#9fd8a8", 4); for (let i = 0; i < 4; i++) { H.circle(c, 128 + i * 20, 112, 6, "#f1c6a2"); H.box(c, 122 + i * 20, 118, 12, 14, ["#ff8fb8", "#4fd1ff", "#ffd166", "#a98bff"][i], 3); } }
      if (ch.photo === 2) { H.box(c, 114, 74, 92, 64, "#c6c9d6", 4); c.fillStyle = "#fff"; c.font = "bold 9px system-ui"; c.textAlign = "center"; c.fillText("stock image", 160, 110); }
      const sl = SPECS.media.slots, good = sl.filter(s => s.good.includes(ch[s.key])).length;
      const likes = [3, 11, 27, 64][good];
      H.icon(c, "heart", 120, 157, 11, { flat: true }); H.icon(c, "eye", 156, 157, 12, { flat: true });
      c.fillStyle = "#e0703a"; c.font = "bold 10px system-ui"; c.textAlign = "left"; c.fillText(`${likes}`, 128, 160); c.fillText(`${likes * 9}`, 164, 160);
      c.fillStyle = "#211e31"; c.font = "8px system-ui"; c.fillText(`придут: ~${[1, 4, 12, 30][good]} чел.`, 114, 176);
    },
  },

  /* ---------------- ПРАКТИЧЕСКАЯ РАБОТА ---------------- */
  electric: {
    dir: "craft", name: "Электромонтаж", role: "Электромонтажник", furniture: "panel",
    station: "Электрощит",
    short: "Электрика", icon: "bulb",
    brief: "Собери цепь, чтобы зажглась лампочка.",
    type: "order",
    items: [
      { id: "bat", label: "Батарейка" },
      { id: "w1", label: "Провод от «+»" },
      { id: "sw", label: "Выключатель" },
      { id: "lamp", label: "Лампочка" },
      { id: "w2", label: "Провод обратно к «−»" },
    ],
    hints: {
      bat: "Сначала источник тока: без батарейки нечему течь.",
      w1: "От «плюса» батарейки идёт первый провод.",
      sw: "Выключатель ставят сразу после батарейки, чтобы можно было разорвать цепь.",
      lamp: "Лампа — после выключателя.",
      w2: "Цепь должна замкнуться: провод возвращается к «минусу».",
    },
    done: "Лампа горит! Цепь замкнута, а выключатель стоит там, где положено. Электромонтажники собирают так целые дома, и главное правило у них: сначала безопасность, потом всё остальное.",
    preview(c, w, h, placed, t, H) {
      H.sky(c, w, h, "#2b2f45", "#3b4166");
      const has = id => placed.includes(id);
      c.lineWidth = 4; c.lineCap = "round";
      const wire = (pts, on) => { c.strokeStyle = on ? "#ffd166" : "#c96b3b"; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
      const done = placed.length === 5;
      if (has("w1")) wire([[90, 150], [90, 50], [150, 50]], done);
      if (has("sw")) { H.box(c, 150, 42, 30, 16, "#d6d9e3", 4); c.strokeStyle = "#211e31"; c.beginPath(); c.moveTo(154, 50); c.lineTo(176, done ? 50 : 40); c.stroke(); }
      if (has("sw") && has("lamp")) wire([[180, 50], [240, 50], [240, 80]], done);
      if (has("lamp")) { if (done) H.glow(c, 240, 95, 70, "rgba(255,220,120,.6)"); H.circle(c, 240, 95, 15, done ? "#fff3a8" : "#e6e9f0"); H.box(c, 232, 108, 16, 10, "#9aa3b5", 2); }
      if (has("w2")) wire([[240, 118], [240, 160], [130, 160]], done);
      if (has("bat")) { H.box(c, 70, 140, 60, 30, "#3b3a4a", 5); H.box(c, 70, 140, 20, 30, "#e05a4f", 5); c.fillStyle = "#fff"; c.font = "bold 12px system-ui"; c.textAlign = "center"; c.fillText("+   −", 100, 160); }
    },
  },
  cook: {
    dir: "craft", name: "Повар и кондитер", role: "Повар", furniture: "stove",
    station: "Плита",
    short: "Кухня", icon: "pan",
    brief: "Испеки блины: золотистые, не сырые и не угольки.",
    type: "tune",
    params: [
      { key: "fire", label: "Огонь", min: 1, max: 10, step: 1, val: 10 },
      { key: "time", label: "Время на сторону", min: 10, max: 120, step: 5, val: 15, unit: "с" },
    ],
    heat(v) { return v.fire * v.time; },
    check(v) {
      const q = v.fire * v.time;
      if (v.fire >= 8 && q >= 200) return { ok: false, msg: "Снаружи подгорел, а внутри сырой: огонь слишком сильный." };
      if (q < 200) return { ok: false, msg: "Бледный и сырой. Нужно дольше или чуть сильнее огонь." };
      if (q > 520) return { ok: false, msg: "Пахнет гарью! Уменьши время." };
      if (v.fire <= 2) return { ok: false, msg: "На таком слабом огне блин сохнет и становится резиновым." };
      return { ok: true, msg: "Золотистые и мягкие! У поваров всё решают такие детали: огонь, время, порядок. И, конечно, пробовать то, что готовишь." };
    },
    preview(c, w, h, v, t, H) {
      H.sky(c, w, h, "#fff3e0", "#ffe3bf");
      H.box(c, 60, 140, 200, 50, "#c9ced8", 8);
      const fire = v.fire;
      for (let i = 0; i < fire; i++) { const fx = 120 + (i % 5) * 20, fh = 6 + fire * 1.6 + Math.sin(t * 12 + i) * 3; c.fillStyle = i % 2 ? "#ff9f1c" : "#ff6b3b"; c.beginPath(); c.moveTo(fx - 6, 140); c.quadraticCurveTo(fx, 140 - fh * 2, fx + 6, 140); c.fill(); }
      H.box(c, 90, 118, 140, 18, "#3b3a4a", 9); H.box(c, 228, 122, 60, 8, "#3b3a4a", 4);
      const q = v.fire * v.time;
      const k = Math.min(1, q / 600);
      const col = q < 200 ? "#f6e7b4" : q <= 520 && v.fire < 8 ? "#e8a948" : q <= 520 ? "#9a5a24" : "#4a2a14";
      c.save(); c.beginPath(); c.ellipse(160, 120, 58, 9, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = "#211e31"; c.lineWidth = 2; c.stroke(); c.restore();
      if (q > 520 || (v.fire >= 8 && q >= 200)) for (let i = 0; i < 6; i++) { const yy = 100 - ((t * 30 + i * 18) % 80); c.fillStyle = `rgba(80,80,90,${.4 * (1 - (100 - yy) / 80)})`; c.beginPath(); c.arc(140 + i * 8 + Math.sin(t * 2 + i) * 6, yy, 8, 0, 7); c.fill(); }
      c.fillStyle = "#211e31"; c.font = "bold 11px system-ui"; c.textAlign = "left"; c.fillText(q < 200 ? "сырой" : q <= 520 && v.fire < 8 && v.fire > 2 ? "золотистый" : q > 520 ? "горит!" : v.fire <= 2 ? "резиновый" : "снаружи горит", 12, 22);
      void k;
    },
  },
  auto: {
    dir: "craft", name: "Автомеханик", role: "Автомеханик", furniture: "car",
    station: "Машина на подъёмнике",
    short: "Автосервис", icon: "car",
    brief: "Машина не заводится. Найди причину.",
    type: "choose",
    steps: [
      { text: "«Утром не завелась. Поворачиваю ключ — тишина, даже приборы еле горят».", options: [
        { t: "Сразу разбираю двигатель", s: 0, r: "Три часа работы, а дело было не в нём." },
        { t: "Проверяю аккумулятор тестером", s: 2, r: "Напряжение очень низкое. Похоже, вот оно." },
        { t: "Спрашиваю, не оставлял ли он что-то включённым", s: 1, r: "«Кажется, фары…» Полезная подсказка, но проверить всё равно надо." } ] },
      { text: "Аккумулятор разряжен. Что дальше?", options: [
        { t: "Заряжаю и проверяю, держит ли он заряд", s: 2, r: "Держит. Деталь целая, клиент сэкономил." },
        { t: "Сразу меняю на новый", s: 1, r: "Работает, но клиент заплатил за деталь, которая, может, была в порядке." },
        { t: "«Прикурите от соседа»", s: 0, r: "Клиент уехал и вернулся через день с той же проблемой." } ] },
      { text: "Клиент спрашивает, как не повторить.", options: [
        { t: "Объясняю просто: фары, мороз, проверка раз в год", s: 2, r: "Он записал советы в телефон и пообещал приезжать только на ТО." },
        { t: "«Это сложно, вам не понять»", s: 0, r: "Клиент обиделся и в следующий раз поехал в другой сервис." },
        { t: "«Приезжайте, если снова сломается»", s: 1, r: "Ну… тоже вариант." } ] },
    ],
    done: "Нашёл причину за минуты и не потратил лишнего. Автомеханик — это наполовину детектив: сначала проверить простое, потом сложное.",
  },
  wood: {
    dir: "craft", name: "Столярное дело", role: "Столяр", furniture: "workbench",
    station: "Столярный верстак",
    short: "Столярка", icon: "saw",
    brief: "Сделай скворечник. Расставь шаги по порядку.",
    type: "order",
    items: [
      { id: "mark", label: "Разметить доски по чертежу" },
      { id: "saw", label: "Распилить" },
      { id: "sand", label: "Ошкурить края" },
      { id: "build", label: "Собрать на саморезы" },
      { id: "paint", label: "Покрыть защитой от дождя" },
    ],
    hints: {
      mark: "«Семь раз отмерь — один отрежь». Сначала разметка.",
      saw: "Пилят по разметке.",
      sand: "Края шкурят до сборки, пока до них легко добраться.",
      build: "Собирают из уже гладких деталей.",
      paint: "Покрывают защитой в конце, когда скворечник собран.",
    },
    done: "Скворечник готов, и птицы не занозят лапки. Столяры работают по чертежам и очень ценят точность: ошибка в миллиметр — и детали не сойдутся.",
    preview(c, w, h, placed, t, H) {
      H.sky(c, w, h, "#e9f6ff", "#d3ecff");
      c.fillStyle = "#c99a5c"; c.fillRect(0, 170, w, 30);
      const n = placed.length;
      if (n >= 1) { for (let i = 0; i < 3; i++) { H.box(c, 30, 120 + i * 14, 90, 10, "#e8c48f", 2); if (n === 1) { c.strokeStyle = "#3a6fd8"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(60, 120 + i * 14); c.lineTo(60, 130 + i * 14); c.stroke(); c.setLineDash([]); } } }
      if (n >= 2) { for (let i = 0; i < 4; i++) H.box(c, 30 + (i % 2) * 48, 60 + Math.floor(i / 2) * 24, 40, 18, n >= 3 ? "#f0d3a0" : "#d9b07a", 3); }
      if (n >= 4) { const col = n >= 5 ? "#7aa36a" : "#e8c48f"; H.box(c, 190, 80, 70, 80, col, 4); c.fillStyle = n >= 5 ? "#5a7a4a" : "#c99a5c"; c.beginPath(); c.moveTo(180, 84); c.lineTo(225, 50); c.lineTo(270, 84); c.closePath(); c.fill(); c.strokeStyle = "#211e31"; c.lineWidth = 2; c.stroke(); H.circle(c, 225, 110, 10, "#3b2a1a"); H.box(c, 222, 126, 6, 14, "#8a5a2b", 2); if (n >= 5) H.icon(c, "bird", 225 + Math.sin(t * 3) * 3, 40, 22); }
      if (n === 3) H.icon(c, "sparkle", 120, 56, 24);
    },
  },
};

/* В каждой комнате: какая проба «первая» (её предлагает наставник, если игрок не определился) */
const ROOM_SPECS = {
  code: ["games", "web", "apps", "robots"],
  design: ["graphic", "ui", "interior", "anim"],
  people: ["events", "teach", "sales", "media"],
  craft: ["electric", "cook", "auto", "wood"],
};

/* Блок «Надо» и первое задание после игры */
const SPEC_INFO = {
  games: { need: "Разработчику игр нужны логика, терпение и привычка тестировать: игру проверяют сотни раз. Начать можно с бесплатных движков и школьного кружка.", task: "Скачай бесплатный конструктор игр (например, Scratch) и сделай уровень с одним прыжком через яму. Дай пройти другу и посмотри, где он застрянет." },
  web: { need: "Веб-разработчик пишет код страниц и думает о том, кто будет ими пользоваться. Пригодятся внимательность и английский на базовом уровне.", task: "Сделай страницу о своём хобби в бесплатном онлайн-редакторе: шапка, текст, фото, контакты. Покажи двоим и спроси, всё ли понятно." },
  apps: { need: "Разработчик приложений делает программы для телефонов. Важно уметь смотреть на приложение глазами пользователя и читать отзывы без обиды.", task: "Выбери приложение, которым пользуешься каждый день, и запиши три вещи, которые бесят. Придумай, как исправить каждую." },
  robots: { need: "Программисту роботов нужна связка кода и «железа»: датчики, моторы, немного физики. Хороший старт — кружок робототехники.", task: "Напиши на бумаге «программу» для друга: как дойти от двери класса до твоей парты. Пусть он выполнит её буквально, шаг за шагом." },
  graphic: { need: "Графический дизайнер делает афиши, логотипы и упаковку. Важны насмотренность, чувство композиции и умение слышать заказчика.", task: "Переделай афишу любого школьного события в двух вариантах. Повесь рядом и спроси троих, где дату видно быстрее." },
  ui: { need: "UX/UI-дизайнер проектирует экраны приложений и сайтов. Главное умение — наблюдать за людьми и замечать, где им неудобно.", task: "Дай другу свой телефон и попроси найти в любом приложении настройки звука. Молча смотри, где он запутается, и запиши." },
  interior: { need: "Дизайнер интерьера планирует, как будет устроено пространство: свет, мебель, цвета. Нужны вкус, аккуратность в размерах и общение с людьми.", task: "Нарисуй план своей комнаты на листе в клетку и придумай, как переставить мебель, чтобы появилось место для любимого занятия." },
  anim: { need: "Моушн-дизайнер и аниматор оживляют картинки для игр, рекламы и мультиков. Нужны терпение и внимание к движению.", task: "Сделай флипбук: нарисуй на уголках 20 страниц тетради прыгающий мячик и пролистай. Добавь сплющивание при ударе." },
  events: { need: "Организатор мероприятий собирает людей, деньги и время в один план. Важны ответственность и умение договариваться.", task: "Возьми маленькое событие (день рождения друга, классный час) и составь план из пяти шагов с ответственными." },
  teach: { need: "Вожатый и педагог работают с детьми: объясняют, поддерживают, следят за безопасностью. Нужны терпение и внимание к каждому.", task: "Объясни младшему брату, сестре или соседу правила любой игры за одну минуту. Потом спроси, что он запомнил." },
  sales: { need: "Продавец-консультант и специалист сервиса помогают людям выбрать и решают их проблемы. Важно спокойствие и честность.", task: "Вспомни, когда тебя хорошо обслужили в магазине. Запиши, что именно сделал продавец, и попробуй так же помочь кому-то дома." },
  media: { need: "SMM-специалист ведёт соцсети: пишет посты, снимает, смотрит на статистику. Нужны грамотность, фантазия и интерес к людям.", task: "Сделай пост о школьном событии для группы класса: заголовок, фото, короткий текст. Через день посмотри, сколько человек отреагировало." },
  electric: { need: "Электромонтажник прокладывает проводку и подключает оборудование. Главное — внимательность и строгое соблюдение правил безопасности.", task: "Найди дома электрощиток (не открывай его!) и попроси взрослого рассказать, какой автомат за что отвечает." },
  cook: { need: "Повар и кондитер работают быстро, чисто и точно по технологии. Важны выносливость, вкус и аккуратность.", task: "Приготовь дома простое блюдо по рецепту, точно соблюдая граммы и время. Запиши, что получилось и что изменишь в следующий раз." },
  auto: { need: "Автомеханик находит и устраняет неисправности. Нужны технический интерес, логика «от простого к сложному» и аккуратность.", task: "Попроси взрослого с машиной показать, где аккумулятор, масло и омывайка. Узнай, как проверить уровень масла." },
  wood: { need: "Столяр делает мебель и деревянные изделия по чертежам. Нужны точность, терпение и бережное отношение к инструменту.", task: "Сделай из картона макет скворечника по своему чертежу. Проверь, сходятся ли детали с первого раза." },
};

/* Холл */
const HALL_TEXT = {
  board: "Как устроен проект «Первая профессия»: 1) старт — выбор программы и группа 15–20 человек; 2) обучение в колледже или техникуме 3–4 месяца; 3) модуль «Старт карьеры» — резюме и собеседование; 4) квалификационный экзамен и удостоверение.",
  formula: "Формула выбора профессии: ХОЧУ (что интересно) + МОГУ (что получается) + НАДО (где учат и есть ли работа). Эта игра поможет с первыми двумя.",
};
const PROJECT_LINK = "https://1profession.tilda.ws/";
const PROGRAM_LINK = "https://copp-18.udmr.ru/pervaya_professiya";
const TEST_LINK = "https://copp-18.udmr.ru/start-test";

/* =====================================================================
   Шаги 2–4 — как в модуле «Старт карьеры» на сайте:
   поиск вакансий → резюме → собеседование.
   Компании выдуманные. build(ctx) получает { role, name, skills } из прохождения.
   ===================================================================== */
const FESTIVAL_ORDERS = {
  design: {
    name: "Афиша для фестиваля", icon: "poster",
    brief: "Фестиваль 20 мая в 15:00. Вход в актовый зал на втором этаже. Завтра афишу увидят ребята, которые раньше здесь не были.",
    handoff: "Вариант для школьного коридора", check: "Показать афишу гостю",
    rows: [
      { key: "bg", label: "Фон", choices: ["Яркий узор", "Тёмный фон", "Белый фон"], good: 1, miss: "Гость остановился в проходе. Заголовок слился с фоном, и издалека он не понял, что рекламирует афиша." },
      { key: "font", label: "Заголовок", choices: ["Рукописный", "Крупный жирный", "Мелкий"], good: 1, miss: "Гость видит пятно цвета, но разобрать заголовок с другого конца коридора не может." },
      { key: "venue", label: "Куда идти", choices: ["Мелко внизу", "Под датой", "Оставить только дату"], good: 1, miss: "Гость понял, когда фестиваль, и остался у входа. На афише ему не удалось найти зал." },
    ],
    passed: "Гость прочитал название с конца коридора, нашёл время и сам дошёл до зала.",
    evidence: "Сделал(а) афишу фестиваля и проверил(а), может ли гость найти время и зал.",
    why: "Гость должен заметить название, время и зал с первого взгляда.",
    newCase: "Фотографию афиши прислали в общий чат. На маленьком экране адрес снова потерялся.",
    next: "Открыть афишу на телефоне и проверить, находится ли адрес без увеличения.",
  },
  code: {
    name: "Запись на фестиваль", icon: "doc",
    brief: "В форме регистрации осталось одно место. Тимуру нужен черновик, на котором можно проверить, что увидят гость и организатор.",
    handoff: "Поведение формы", check: "Прогнать пробную запись",
    rows: [
      { key: "duplicate", label: "Первый гость нажал дважды", choices: ["Добавить две записи", "Посчитать как одну запись", "Отменить обе записи"], good: 1, miss: "Первый гость нажал дважды, и организатор увидел неверное количество заявок." },
      { key: "full", label: "Второй гость пришёл после него", choices: ["Показать «Мест нет»", "Оставить кнопку записи", "Молча закрыть форму"], good: 0, miss: "Второй гость не понял, закончились ли места или просто не сработала форма." },
      { key: "confirmation", label: "Что видит записавшийся гость", choices: ["Главную страницу", "Пустой экран", "Подтверждение и время"], good: 2, miss: "Первый гость не увидел подтверждения и решил попробовать записаться ещё раз." },
    ],
    passed: "Первый гость записан один раз, получил подтверждение, а второму показана понятная причина отказа.",
    evidence: "Продумал(а) регистрацию на фестиваль и проверил(а) повторное нажатие и отсутствие мест.",
    why: "У организатора должен остаться точный список, а гость должен понимать, принята ли его заявка.",
    newCase: "Появилось одно свободное место. Два человека пытаются записаться почти одновременно.",
    next: "Проверить две одновременные заявки и убедиться, что подтверждение получает только один человек.",
  },
  people: {
    name: "Встреча гостей", icon: "flag",
    brief: "До открытия пять минут. Саша может остаться в холле, Даша готовит сцену, а родители и ребята уже подходят к зданию.",
    handoff: "План встречи гостей", check: "Проверить маршрут первого гостя",
    rows: [
      { key: "entrance", label: "Кто у входа", choices: ["Оба наставника на сцене", "Саша встречает, Даша ведёт", "Даша оставляет сцену"], good: 1, miss: "У входа скопилась очередь. Часть гостей не знает, к кому обращаться, а на сцене уже ждут ведущего." },
      { key: "update", label: "Зал поменялся", choices: ["Сказать только ведущему", "Объявить после начала", "Обновить схему и предупредить встречающего"], good: 2, miss: "Гость пошёл к старому залу. Новое место знала команда, но на входе осталась прежняя информация." },
      { key: "late", label: "Гость пришёл после начала", choices: ["Показать, как тихо пройти", "Отправить искать зал самого", "Попросить подождать до конца"], good: 0, miss: "Опоздавший гость остался в коридоре и так и не узнал, как попасть в зал." },
    ],
    passed: "Команда открыла фестиваль вовремя. Первый гость нашёл новый зал, а опоздавший спокойно присоединился.",
    evidence: "Распределил(а) роли при встрече гостей и проверил(а) маршрут после переноса зала.",
    why: "Ведущий остаётся на сцене, а гости получают понятный маршрут у входа.",
    newCase: "В холле шумно, и половина гостей не слышит объявление о переносе зала.",
    next: "Поставить указатель и попросить встречающего проверить, куда идут первые гости.",
  },
  craft: {
    name: "Подставка для таблички", icon: "star",
    brief: "Мише нужна подставка для таблички у входа. Её будут переставлять, пока гости идут в зал. Собери план маленького настольного образца.",
    handoff: "План сборки подставки", check: "Испытать подставку",
    rows: [
      { key: "base", label: "Основание", choices: ["Широкое и ровное", "Узкое, чтобы не мешало", "Одна высокая ножка"], good: 0, miss: "При лёгком толчке высокая табличка опрокинулась. Основание держалось только пока её никто не задевал." },
      { key: "joint", label: "Крепление таблички", choices: ["Просто прислонить", "Поставить в подходящий паз", "Зажать за один угол"], good: 1, miss: "Основание осталось на месте, но при переносе сама табличка съехала." },
      { key: "test", label: "Проверка", choices: ["Осмотреть издалека", "Проверить без таблички", "Проверить с табличкой и перенести"], good: 2, miss: "Пустая подставка стояла ровно, а с табличкой вес распределился иначе. Проблема обнаружилась только у входа." },
    ],
    passed: "Подставка выдержала проверку с настоящей табличкой и осталась устойчивой после переноса.",
    evidence: "Спланировал(а) подставку для таблички и проверил(а) крепление и устойчивость при переносе.",
    why: "Хороший образец должен выдерживать те действия, которые с ним будут делать на фестивале.",
    newCase: "Организаторы заменили табличку на более высокую прямо перед открытием.",
    next: "Испытать подставку с новой табличкой и проверить, нужна ли более широкая опора.",
  },
};

const FESTIVAL_GAMES = {
  design: [
    { title: "Собери афишу", brief: "Выбери карточку и поставь её на афишу. Сначала должно читаться название, потом время и зал.",
      layout: ["title", "time", "place"], question: "Зачем держать время и зал рядом?",
      answers: ["Чтобы гостю не пришлось искать их в разных местах", "Чтобы на афише осталось меньше свободного места"], good: 0,
      feedback: "Когда время и адрес стоят рядом, их можно найти одним взглядом." },
    { title: "Афиша в школьном чате", brief: "В чате видно только два верхних ряда. Поставь зал сразу под названием, а время оставь третьим.",
      layout: ["title", "place", "time"], question: "Что стоит проверить перед отправкой?",
      answers: ["Размер листа для печати", "Как картинка читается в чате без увеличения"], good: 1,
      feedback: "Предпросмотр на телефоне покажет, что на самом деле увидят получатели." },
  ],
  code: [
    { title: "Поймай повторную запись", brief: "Отправь пробные заявки и сравни список с карточками гостей. Исправь форму, если одно имя попало в список дважды.",
      guests: ["Аня", "Аня", "Илья"], capacity: 3, expected: ["Аня", "Илья"], question: "Что именно показал этот тест?",
      answers: ["Два нажатия могут создать две записи одного гостя", "Любая форма должна выключаться после первой заявки"], good: 0,
      feedback: "Тест показал конкретный сбой. Второе нажатие того же человека не должно занимать ещё одно место." },
    { title: "Осталось одно место", brief: "Прогони три заявки по порядку. Список должен принять одного гостя, а остальным показать, что мест больше нет.",
      guests: ["Илья", "Аня", "Даша"], capacity: 1, expected: ["Илья"], question: "Что показать гостю, если форма не приняла заявку?",
      answers: ["Оставить пустой экран", "Сказать, что мест нет, и дать понятный следующий шаг"], good: 1,
      feedback: "Понятное сообщение помогает человеку понять, что произошло и что делать дальше." },
  ],
  people: [
    { title: "Проводи гостя до зала", brief: "Веди гостя по клеткам. Сначала зайди к стойке информации, потом проведи его к двери зала.",
      start: [0,2], desk: [1,1], exit: [4,0], blocked: [[1,2],[3,1],[3,2]],
      question: "Что помогло бы следующему гостю пройти самому?",
      answers: ["Указатель с названием зала на развилке", "Объявление только уже сидящим в зале"], good: 0,
      feedback: "На развилке человеку нужен понятный выбор, а у входа — кто-то, у кого можно уточнить." },
    { title: "Открылась другая дверь", brief: "Прямой проход закрыли. Зайди к стойке и найди новый маршрут по свободным плиткам.",
      start: [0,0], desk: [2,0], exit: [4,2], blocked: [[1,1],[2,1],[3,0],[4,1]],
      question: "Кого первым предупредить о новом проходе?",
      answers: ["Только ведущего на сцене", "Встречающего у входа и тех, кто обновляет указатели"], good: 1,
      feedback: "Встречающий сможет сразу направить гостей в обход, а указатель поможет тем, кто идёт сам." },
  ],
  craft: [
    { title: "Удержи табличку", brief: "Передвигай стойку и меняй ширину основания. При испытании табличку качнёт в обе стороны.",
      initial: [40,24], swing: 15, limit: 96, question: "Зачем испытывать подставку с табличкой?",
      answers: ["С грузом меняется устойчивость. Пустая подставка может стоять ровно", "Если пустая держится, с грузом она точно выдержит"], good: 0,
      feedback: "Проверять стоит в тех условиях, в которых вещь будет работать." },
    { title: "Узкий стол у входа", brief: "Теперь основание должно поместиться в жёлтой зоне. Удержи более тяжёлую табличку при сильном толчке.",
      initial: [84,-24], swing: 24, limit: 68, question: "Что сделать, если ставят табличку повыше?",
      answers: ["Оставить всё по старому чертежу", "Снова проверить устойчивость с новой нагрузкой"], good: 1,
      feedback: "Изменились габариты и нагрузка. Новый вариант нужно испытать ещё раз." },
  ],
};

const FESTIVAL_OPENING = {
  design: {
    title: "Указатели срочно меняются",
    brief: "Кружок занял старый зал. Поставь стрелки на трёх развилках так, чтобы гости прошли по коридору и повернули у нового зала.",
    call: "Первых гостей уже пустили! Они идут по твоей афише, а организаторы перенесли фестиваль в соседний зал. Проверь указатели в холле.",
    question: "Афиша уже разошлась по чатам. Что обновишь вместе с указателями?",
    answers: ["Отправлю в тот же чат короткое сообщение с новым залом", "Поменяю цвет заголовка на старой картинке"],
    feedback: "Сообщение в том же чате поможет найти зал тем, кто ещё в пути. В холле им помогут указатели.",
    evidence: "Гости дошли по новым указателям.",
  },
  code: {
    title: "Место освободилось",
    brief: "Илья не придёт. Освободи его место и по очереди предложи его людям из списка ожидания. Всего в зале два места.",
    call: "Регистрация прошла, но один гость только что отменил заявку. Пока начинается фестиваль, разберись со списком ожидания.",
    question: "Почему следующее приглашение отправили только после ответа Ани?",
    answers: ["Все люди из списка должны получить приглашения одновременно", "Одно свободное место нельзя пообещать сразу нескольким людям"],
    feedback: "Если написать двоим сразу, оба могут согласиться, а место всего одно. Поэтому система дождалась ответа Ани.",
    evidence: "Свободное место досталось следующему гостю по очереди.",
  },
  people: {
    title: "На входе уже очередь",
    brief: "У тебя Саша и Даша. Перед каждым приходом гостей посмотри, какие две точки открываются, и расставь команду.",
    call: "Один помощник не пришёл, а у входа уже гости. Помоги Саше и Даше принять три группы.",
    question: "Почему состав команды оставался тем же, а роли менялись?",
    answers: ["В разные минуты помощь нужна в разных местах", "Гости лучше слушают тех, кто постоянно меняет место"],
    feedback: "Первая группа искала вход в здание, а последняя уже была внутри. Ты двигал помощников туда, где их ждали.",
    evidence: "Команда встретила все три группы.",
  },
  craft: {
    title: "Табличка за поворотом",
    brief: "Перевези стойку через узкий коридор. Она занимает две клетки, поэтому в повороте её нужно развернуть. Поставь её на две зелёные клетки.",
    call: "Зал перенесли. Твоя табличка нужна у нового входа. Придётся обойти коробки и оставить свободным проход для гостей.",
    question: "Что стоит проверить, когда стойка уже стоит на новом месте?",
    answers: ["Красиво ли она выглядит из мастерской", "Устойчива ли она и свободен ли проход"],
    feedback: "Гости смотрят на табличку на ходу. Лучше проверить её прямо у входа: не качается ли она и хватает ли людям места.",
    evidence: "Табличка на новом месте, проход свободен.",
  },
};

const OFFER_TOPICS = [
  { ask: "Что делать на первой смене?", replies: ["Поможешь подготовить фестиваль. Наставник покажет первую задачу, потом вместе проверите результат.", "Задание объясним на месте. Сначала нужно подтвердить, что ты серьёзно настроен."] },
  { ask: "Какой график?", replies: ["Начало после уроков. Время и обязанности заранее запишем, сможешь спокойно обсудить их дома.", "Время сообщаем в день выхода. Нужно быть на связи и решить прямо сейчас."] },
  { ask: "Нужно ли что-нибудь оплачивать?", replies: ["Запись и материалы бесплатные. До начала обсудим условия и оформление.", "Переведи 990 рублей за бронь места. Потом вернём их вместе с оплатой."] },
  { ask: "Можно заранее посмотреть условия?", replies: ["Да, пришлём условия письменно. Посмотри их дома, а потом подтверди решение.", "Договорённости потом. У нас ещё несколько кандидатов, перевод нужен сегодня."] },
];

const CAREER_TASKS = {
  vacancies: {
    intro: { title: "Как найти работу и не попасться на обман", points: [
      ["clipboard", "На доске 6 объявлений о работе. Некоторые из них — обман."],
      ["check", "<b>Настоящая</b> вакансия: есть адрес компании, понятный график, договор, честно указан возраст."],
      ["flag", "<b>Подозрительная</b>: просят деньги вперёд, паспорт или данные карты, обещают огромную зарплату без опыта, нет адреса."],
      ["tap", "Прочитай каждое объявление и нажми «Настоящая» или «Подозрительная». Потом — «Проверить»."] ] },
    career: true, step: 2, name: "Поиск вакансий", short: "Вакансии", icon: "clipboard", station: "Доска вакансий",
    brief: "Некоторые вакансии — обман. Отметь каждую: настоящая или подозрительная.",
    type: "judge",
    build: ctx => [
      { title: `Стажёр: ${ctx.role.toLowerCase()}`, text: "Компания «Старт», ул. Советская, 5. Для школьников от 14 лет, 3 часа после уроков, нужно согласие родителей. Есть наставник.", fake: false, why: "Есть адрес, понятный график, учтён возраст и согласие родителей." },
      { title: "Заработок от 5000 ₽ в день!", text: "Опыт не нужен. Подробности только в личных сообщениях. Нужно оплатить «стартовый набор» — 990 ₽.", fake: true, why: "Просят деньги вперёд и прячут подробности. Настоящий работодатель сам платит тебе." },
      { title: "Промоутер на выходные", text: "Раздача листовок в торговом центре, 4 часа в день. Оформление по договору, с 14 лет, оплата в конце смены.", fake: false, why: "Понятная работа, договор, возраст указан честно." },
      { title: "Курьер, срочно!", text: "Пришли фото паспорта и данные банковской карты родителей — и сразу выходи на работу.", fake: true, why: "Никогда не отправляй паспорт и данные карты незнакомым. Это могут быть мошенники." },
      { title: "Оператор, работа из дома", text: "Зарплата 150 000 ₽ в месяц, опыт не нужен, работать 1 час в день.", fake: true, why: "Слишком хорошо, чтобы быть правдой. Огромные деньги без опыта — главный признак обмана." },
      { title: "Помощник мастера (практика)", text: "Мастерская «Добрые руки», ул. Пушкина, 12. Ученический договор, график по согласованию со школой, обучение на месте.", fake: false, why: "Адрес, договор, обучение — всё прозрачно." },
    ],
    done: "Ты отличаешь честную вакансию от обмана! Признаки подвоха: просят деньги, паспорт или данные карты, обещают огромную зарплату без опыта, не называют адрес.",
  },
  cv: {
    intro: { title: "Что такое резюме", points: [
      ["doc", "Резюме — короткий рассказ о тебе для работодателя. Его читают около минуты."],
      ["check", "Пиши <b>честно и коротко</b>, укажи конкретную должность. Опыт работы не обязателен."],
      ["star", "Звёздочкой отмечены навыки, которые ты уже показал в мини-играх."],
      ["tap", "Выбери вариант в каждой строке и нажми «Готово». Справа видно, как выглядит твоё резюме."] ] },
    career: true, step: 3, name: "Резюме", short: "Резюме", icon: "doc", station: "Стол для резюме",
    brief: "Составь своё первое резюме. Работодатель тратит на него около минуты — сделай понятно и честно.",
    type: "cv",
    build: ctx => [
      { key: "pos", label: "Желаемая должность", options: [`Стажёр: ${ctx.role.toLowerCase()}`, "Любая работа", "Директор"], good: [0], why: ["", "Работодатель должен понять, чего ты хочешь. Напиши конкретную должность.", "Честно оценивай опыт: первая работа — это стажёр или помощник."] },
      { key: "photo", label: "Фото", options: ["Селфи с вечеринки", "Спокойное фото на светлом фоне", "Мем вместо фото"], good: [1], why: ["Фото с вечеринки в резюме не подходит.", "", "Мем покажет, что ты несерьёзно относишься к работе."] },
      { key: "skills", label: "Навыки — выбери 2 или 3", multi: true, min: 2, max: 3, options: ctx.skills },
      { key: "about", label: "О себе", options: ["Я крутой и всё умею!!!", ctx.order ? `Учусь в школе. ${ctx.order.evidence}` : `Учусь в школе. Попробовал(а) профессию «${ctx.role}», понравилось. Ответственно отношусь к делу, быстро учусь.`, "Длинный рассказ на страницу про хобби, питомцев и сериалы"], good: [1], why: ["Хвастовство без фактов настораживает.", "", "Резюме должно быть коротким: 1–2 страницы, только по делу."] },
      { key: "check", label: "Перед отправкой", options: ["Отправить сразу", "Перечитать и исправить ошибки", "Попросить друга написать за меня"], good: [1], why: ["Ошибки в резюме — частая причина отказа.", "", "Резюме должно быть твоим и правдивым."] },
    ],
    done: "Резюме готово! Коротко, честно, с конкретной должностью и навыками. Даже без опыта работы можно рассказать о школьных проектах, кружках и пробах.",
  },
  interview: {
    intro: { title: "Как пройдёт собеседование", points: [
      ["handshake", "Наставник сыграет работодателя и задаст 5 вопросов."],
      ["chat", "Отвечай так, как ответил бы на настоящем собеседовании: <b>честно и по делу</b>."],
      ["trophy", "Наберёшь 7 баллов из 10 — получишь оффер на стажировку."],
      ["tap", "Выбери ответ, прочитай разбор и нажми «Дальше»."] ] },
    career: true, step: 4, name: "Собеседование", short: "Собеседование", icon: "handshake", station: "Собеседование",
    brief: "Наставник — твой работодатель. Отвечай так, как ответил бы на настоящем собеседовании.",
    type: "choose",
    steps: [
      { text: "Завтра собеседование. Что сделаешь сегодня?", options: [
        { t: "Ничего, разберусь на месте", s: 0, r: "Можно опоздать, растеряться и не знать, что сказать." },
        { t: "Узнаю о компании, проложу маршрут, заряжу телефон", s: 2, r: "Именно так советуют готовиться. Ты придёшь спокойным и вовремя." },
        { t: "Выучу наизусть чужой рассказ из интернета", s: 1, r: "Чужой текст слышно сразу. Лучше подготовить свой короткий рассказ." } ] },
      { text: "«Расскажи о себе».", options: [
        { t: "«Ну… я обычный, ничего особенного»", s: 0, r: "Работодатель так ничего о тебе и не узнал." },
        { t: "Коротко: кто я, где учусь, что умею и почему хочу к вам", s: 2, r: "Отличная самопрезентация: коротко и по делу." },
        { t: "Рассказываю 15 минут обо всей жизни", s: 1, r: "Слишком долго. Хватит пары минут." } ] },
      { text: "«Какие у тебя недостатки?»", options: [
        { t: "«У меня нет недостатков»", s: 0, r: "Так не бывает, и это звучит нечестно." },
        { t: "«Иногда тороплюсь, поэтому теперь перепроверяю работу»", s: 2, r: "Честно, и видно, что ты над этим работаешь." },
        { t: "«Я ленивый и всё забываю»", s: 1, r: "Честно, но звучит так, будто ты и не хочешь меняться." } ] },
      { text: "«Почему мы должны взять именно тебя?»", options: [
        { t: "«Мне просто нужны деньги»", s: 1, r: "Это понятно, но работодатель хочет услышать и про интерес к делу." },
        { t: "«Я уже попробовал эту работу, мне понравилось, и я быстро учусь»", s: 2, r: "Сильный ответ: есть интерес и опыт пробы." },
        { t: "«Потому что я лучше всех»", s: 0, r: "Звучит самоуверенно и без доказательств." } ] },
      { text: "«Кем видишь себя через 5 лет?»", options: [
        { t: "«Понятия не имею»", s: 0, r: "Работодателю важно, что у тебя есть цель." },
        { t: "«Хочу выучиться и стать хорошим специалистом в этом деле»", s: 2, r: "Отлично: есть план, и он связан с работой." },
        { t: "«На вашем месте»", s: 1, r: "Смело, но лучше говорить о своём развитии." } ] },
    ],
    done: "",
  },
};
const CAREER_SKILLS = {
  code: ["Логика", "Работа с компьютером", "Терпение"], design: ["Творческий подход", "Чувство цвета", "Внимание к деталям"],
  people: ["Общение", "Работа в команде", "Умею объяснять"], craft: ["Аккуратность", "Работа руками", "Соблюдаю технику безопасности"],
  any: ["Ответственность", "Быстро учусь", "Пунктуальность"],
};
