// Состояние в localStorage + интервальное повторение (упрощённый SM-2, как в Anki)
(function () {
  const KEY = "aqa-trainer-v1";
  const DAY = 86400000;
  const MIN = 60000;

  const defaults = () => ({
    cards: {},       // id -> { ease, ivl, due, reps, lapses, scores: [0..1], last }
    fav: {},         // id -> true
    snoozed: {},     // id -> timestamp до которого карточка отложена
    tasks: {},       // id -> { solved, attempts, code }
    academy: {},     // lessonId -> { best: 0..1, passed, last }
    interviews: [],  // история собеседований
    days: {},        // "YYYY-MM-DD" -> число ответов
    settings: { groups: [], levels: [], favOnly: false, newPerDay: 15, mode: "anki" },
    daily: { date: "", newCount: 0 },
  });

  let state;
  try {
    state = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || "{}"));
    state.settings = Object.assign(defaults().settings, state.settings);
  } catch (e) {
    state = defaults();
  }

  const save = () => localStorage.setItem(KEY, JSON.stringify(state));
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  function markActivity() {
    const t = today();
    state.days[t] = (state.days[t] || 0) + 1;
  }

  function streak() {
    let n = 0;
    const d = new Date();
    if (!state.days[today()]) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (!state.days[k]) break;
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  // Оценки: 0 = Не знаю, 1 = Трудно, 2 = Хорошо, 3 = Легко
  const GRADE_SCORE = [0, 0.5, 0.85, 1];

  function nextState(c, grade, now = Date.now()) {
    c = Object.assign({ ease: 2.5, ivl: 0, reps: 0, lapses: 0, scores: [] }, c);
    let ivl;
    if (grade === 0) {
      c.lapses++;
      c.reps = 0;
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.ivl = 0;
      c.due = now + 10 * MIN;
      return c;
    }
    if (grade === 1) {
      ivl = c.reps === 0 ? 0.5 : Math.max(1, c.ivl * 1.2);
      c.ease = Math.max(1.3, c.ease - 0.15);
    } else if (grade === 2) {
      ivl = c.reps === 0 ? 1 : c.reps === 1 ? 3 : c.ivl * c.ease;
    } else {
      ivl = c.reps === 0 ? 4 : Math.max(c.ivl * c.ease * 1.3, 4);
      c.ease += 0.15;
    }
    c.reps++;
    c.ivl = Math.min(ivl, 365);
    c.due = now + c.ivl * DAY;
    return c;
  }

  function previewInterval(id, grade) {
    const c = nextState(state.cards[id], grade, 0);
    const ms = c.due;
    if (ms < 60 * MIN) return Math.round(ms / MIN) + " мин";
    if (ms < DAY) return Math.round(ms / 3600000) + " ч";
    const d = ms / DAY;
    if (d < 30) return Math.round(d) + " дн";
    return Math.round(d / 30) + " мес";
  }

  function answer(id, grade) {
    const wasNew = !state.cards[id];
    const c = nextState(state.cards[id], grade);
    c.scores = [...(c.scores || []), GRADE_SCORE[grade]].slice(-6);
    c.last = Date.now();
    state.cards[id] = c;
    if (wasNew) {
      if (state.daily.date !== today()) state.daily = { date: today(), newCount: 0 };
      state.daily.newCount++;
    }
    markActivity();
    save();
  }

  // Результат с собеседования тоже влияет на карточку
  function interviewGrade(id, score) {
    const grade = score >= 1 ? 2 : score > 0 ? 1 : 0;
    const c = nextState(state.cards[id], grade);
    c.scores = [...(c.scores || []), score].slice(-6);
    c.last = Date.now();
    state.cards[id] = c;
    markActivity();
    save();
  }

  // Оценка знания карточки: null = не изучалась, иначе 0..1 (последние ответы весят больше)
  function mastery(id) {
    const c = state.cards[id];
    if (!c || !c.scores || !c.scores.length) return null;
    const s = c.scores.slice(-3);
    let sum = 0, w = 0;
    s.forEach((v, i) => { sum += v * (i + 1); w += i + 1; });
    return sum / w;
  }
  const masteryClass = (m) => (m === null ? "" : m >= 0.75 ? "good" : m >= 0.45 ? "mid" : "bad");

  function isSnoozed(id, now = Date.now()) {
    const t = state.snoozed[id];
    if (!t) return false;
    if (t <= now) { delete state.snoozed[id]; save(); return false; }
    return true;
  }
  function snooze(id, days) {
    const d = new Date();
    d.setHours(4, 0, 0, 0);
    state.snoozed[id] = d.getTime() + days * DAY;
    save();
  }
  function unsnooze(id) { delete state.snoozed[id]; save(); }
  function toggleFav(id) {
    if (state.fav[id]) delete state.fav[id]; else state.fav[id] = true;
    save();
    return !!state.fav[id];
  }

  function newLeftToday() {
    if (state.daily.date !== today()) return state.settings.newPerDay;
    return Math.max(0, state.settings.newPerDay - state.daily.newCount);
  }

  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Очередь на сегодня: сначала просроченные, потом новые (от простых к сложным)
  function buildQueue(questions) {
    const s = state.settings, now = Date.now();
    const pool = questions.filter((q) =>
      (!s.groups.length || s.groups.includes(q.group)) &&
      (!s.levels.length || s.levels.includes(q.level)) &&
      (!s.favOnly || state.fav[q.id]) &&
      !isSnoozed(q.id, now));
    const due = pool.filter((q) => state.cards[q.id] && state.cards[q.id].due <= now)
      .sort((a, b) => state.cards[a.id].due - state.cards[b.id].due);
    const order = { J: 0, M: 1, S: 2, L: 3 };
    const fresh = shuffle(pool.filter((q) => !state.cards[q.id])).sort((a, b) => order[a.level] - order[b.level]);
    return { due, fresh, newQuota: newLeftToday() };
  }

  function lessonResult(id, score) {
    const prev = state.academy[id] || { best: 0, passed: false };
    state.academy[id] = { best: Math.max(prev.best, score), passed: prev.passed || score >= 0.75, last: Date.now() };
    markActivity();
    save();
  }

  function exportJSON() { return JSON.stringify(state, null, 1); }
  function importJSON(text) {
    const data = JSON.parse(text);
    if (typeof data !== "object" || !data.cards) throw new Error("Это не файл прогресса");
    state = Object.assign(defaults(), data);
    save();
  }
  function reset() { state = defaults(); save(); }

  window.STORE = {
    get state() { return state; }, save, answer, interviewGrade, previewInterval, mastery, masteryClass,
    isSnoozed, snooze, lessonResult, unsnooze, toggleFav, buildQueue, newLeftToday, streak, markActivity, shuffle,
    exportJSON, importJSON, reset, today,
  };
})();
