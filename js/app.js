// AQA Trainer: интерфейс
(function () {
  const { GROUPS, LEVELS } = DATA;
  const $app = document.getElementById("app");
  const $title = document.getElementById("title");
  const $back = document.getElementById("backBtn");
  const esc = MD.esc;
  const groupById = Object.fromEntries(GROUPS.map((g) => [g.id, g]));
  const levelTitle = Object.fromEntries(LEVELS.map((l) => [l.id, l.title]));

  let Q = [], QBY = {}, TASKS = [], TBY = {}, THEORY = {}, ACAD = [], ABY = {};
  let session = null;   // сессия повторения
  let iv = null;        // текущее собеседование
  let topicTab = {};    // выбранная вкладка в теме
  let topicLevels = {}; // фильтр уровней в теме

  const S = () => STORE.state;
  const lvl = (l) => `<span class="lvl ${l}">${levelTitle[l]}</span>`;
  const star = (id) => (S().fav[id] ? "★" : "☆");

  function toast(text) {
    const t = document.getElementById("toast");
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.hidden = true), 2200);
  }

  function setHeader(title, back) {
    $title.textContent = title;
    $back.hidden = !back;
    const s = STORE.streak();
    document.getElementById("streak").textContent = s ? `🔥 ${s}` : "";
  }

  function setTab(name) {
    document.querySelectorAll(".tabbar a").forEach((a) => a.classList.toggle("active", a.dataset.tab === name));
  }

  function bar(items) {
    // items: [[value, cls], ...] value 0..1
    return `<div class="bar">${items.map(([v, c]) => `<i class="${c}" style="width:${(v * 100).toFixed(1)}%"></i>`).join("")}</div>`;
  }

  function groupStats(qs) {
    let good = 0, mid = 0, bad = 0, seen = 0, sum = 0;
    for (const q of qs) {
      const m = STORE.mastery(q.id);
      if (m === null) continue;
      seen++; sum += m;
      if (m >= 0.75) good++; else if (m >= 0.45) mid++; else bad++;
    }
    return { total: qs.length, seen, good, mid, bad, avg: seen ? sum / seen : null };
  }

  function statsBar(st) {
    const t = st.total || 1;
    return bar([[st.good / t, "g"], [st.mid / t, "m"], [st.bad / t, "b"]]);
  }


  // ---------- Академия ----------
  let quizState = null; // { id, answers: {qi: optionIndex}, order: [[...]] }

  function lessonStatus(id) {
    const r = S().academy[id];
    if (!r) return { icon: "⬜", cls: "" };
    if (r.passed) return { icon: "✅", cls: "good" };
    return { icon: "🟡", cls: "mid" };
  }

  function moduleStats(gid) {
    const ls = ACAD.filter((l) => l.group === gid);
    const passed = ls.filter((l) => S().academy[l.id] && S().academy[l.id].passed).length;
    return { total: ls.length, passed };
  }

  function viewAcademy() {
    setTab("academy");
    setHeader("Академия", false);
    const total = ACAD.length;
    const passed = ACAD.filter((l) => S().academy[l.id] && S().academy[l.id].passed).length;
    const next = ACAD.find((l) => !(S().academy[l.id] && S().academy[l.id].passed));
    $app.innerHTML = `
      <div class="card">
        <div class="spread"><h3 class="mb0">Пройдено уроков: ${passed} из ${total}</h3></div>
        <div class="mt">${bar([[total ? passed / total : 0, "g"]])}</div>
        <p class="small muted">Каждый урок объясняет тему простым языком с примерами. В конце урока короткий тест: урок засчитывается от 75% правильных ответов.</p>
        ${next ? `<a class="btn primary block" href="#/lesson/${next.id}">${passed ? "Продолжить" : "Начать"}: ${esc(next.title)}</a>` : `<p>🎉 Все уроки пройдены!</p>`}
      </div>
      ${GROUPS.map((g) => {
        const st = moduleStats(g.id);
        if (!st.total) return `<div class="card" style="opacity:.55"><div class="spread"><h3 class="mb0">${g.icon} ${g.title}</h3><span class="small muted">скоро</span></div></div>`;
        return `<a class="card" href="#/module/${g.id}" style="display:block;color:inherit">
          <div class="spread"><h3 class="mb0">${g.icon} ${g.title}</h3><span class="muted small">${st.passed}/${st.total}</span></div>
          <div class="mt">${bar([[st.passed / st.total, "g"]])}</div>
        </a>`;
      }).join("")}`;
  }

  function viewModule(gid) {
    const g = groupById[gid];
    if (!g) return go("#/academy");
    setTab("academy");
    setHeader(`${g.icon} ${g.title}`, true);
    const ls = ACAD.filter((l) => l.group === gid);
    $app.innerHTML = `<div class="card">${ls.map((l, i) => {
      const st = lessonStatus(l.id);
      const r = S().academy[l.id];
      return `<a class="list-item" href="#/lesson/${l.id}">
        <span>${st.icon}</span>
        <span class="grow">${i + 1}. ${esc(l.title)}<br><span class="small muted">${l.quiz.length} вопр. в тесте${r ? ` · лучший результат ${Math.round(r.best * 100)}%` : ""}</span></span>
      </a>`;
    }).join("")}</div>
    <a class="btn block" href="#/topic/${gid}">Карточки по этой теме</a>`;
  }

  function viewLesson(id) {
    const l = ABY[id];
    if (!l) return go("#/academy");
    setTab("academy");
    const ls = ACAD.filter((x) => x.group === l.group);
    const idx = ls.indexOf(l);
    setHeader(`Урок ${idx + 1} из ${ls.length}`, true);
    if (!quizState || quizState.id !== id) {
      quizState = { id, answers: {}, order: l.quiz.map((q) => STORE.shuffle(q.options.map((_, i) => i))) };
    }
    const qs = quizState;
    const answered = Object.keys(qs.answers).length;
    const correct = l.quiz.filter((q, qi) => qs.answers[qi] !== undefined && q.options[qs.answers[qi]].ok).length;
    const finished = answered === l.quiz.length && l.quiz.length > 0;
    const nextLesson = ls[idx + 1];
    const related = Q.filter((q) => q.lesson && q.lesson.id === id);
    const quizHtml = l.quiz.map((q, qi) => {
      const chosen = qs.answers[qi];
      return `<div class="card">
        <div class="small muted">Вопрос ${qi + 1} из ${l.quiz.length}</div>
        <div style="font-weight:600;margin:6px 0 10px">${MD.render(q.q).replace(/^<p>|<\/p>$/g, "")}</div>
        <div style="display:grid;gap:8px">${qs.order[qi].map((oi) => {
          const o = q.options[oi];
          let style = "";
          if (chosen !== undefined) {
            if (o.ok) style = "border-color:var(--good);background:rgba(61,220,151,.15)";
            else if (oi === chosen) style = "border-color:var(--bad);background:rgba(255,93,108,.15)";
          }
          return `<button class="btn" style="justify-content:flex-start;text-align:left;font-weight:500;${style}" data-q="${qi}" data-o="${oi}" ${chosen !== undefined ? "disabled" : ""}>${MD.render(o.text).replace(/^<p>|<\/p>$/g, "")}</button>`;
        }).join("")}</div>
        ${chosen !== undefined ? `<div class="md small mt">${q.options[chosen].ok ? "✅ Верно." : "❌ Неверно."} ${MD.render(q.explain).replace(/^<p>|<\/p>$/g, "")}</div>` : ""}
      </div>`;
    }).join("");
    $app.innerHTML = `
      <div class="card">
        <div class="small muted">${groupById[l.group].icon} ${groupById[l.group].title}</div>
        <h2>${esc(l.title)}</h2>
        <div class="md">${MD.render(l.body)}</div>
      </div>
      ${l.quiz.length ? `<h3 style="margin:18px 4px 10px">🧩 Проверь себя</h3>${quizHtml}` : ""}
      ${finished ? `<div class="card center">
          <div class="big">${Math.round((correct / l.quiz.length) * 100)}%</div>
          <p>${correct / l.quiz.length >= 0.75 ? "Урок пройден!" : "Нужно 75%, чтобы засчитать урок. Перечитайте и попробуйте снова."}</p>
          <div class="row" style="justify-content:center">
            <button class="btn" id="retry">Пройти тест заново</button>
            ${nextLesson ? `<a class="btn primary" href="#/lesson/${nextLesson.id}">Следующий урок →</a>` : `<a class="btn primary" href="#/module/${l.group}">К списку уроков</a>`}
          </div>
        </div>` : ""}
      ${!l.quiz.length && nextLesson ? `<a class="btn primary block" href="#/lesson/${nextLesson.id}">Следующий урок →</a>` : ""}
      ${related.length ? `<div class="card mt">
          <div class="spread"><b>🃏 Вопросы с собесов по этому уроку: ${related.length}</b>
          <button class="btn sm primary" id="drillLesson">Прогнать</button></div>
          <div class="small muted mt">${related.map((q) => `<a href="#/q/${q.id}">${esc(q.q)}</a>`).join("<br>")}</div>
        </div>` : ""}`;
    const drill = $app.querySelector("#drillLesson");
    if (drill) drill.onclick = () => { go("#/learn"); startSession(related); };
    $app.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
      const qi = +b.dataset.q;
      qs.answers[qi] = +b.dataset.o;
      const y = window.scrollY;
      const nowAnswered = Object.keys(qs.answers).length;
      if (nowAnswered === l.quiz.length) {
        const c = l.quiz.filter((q, i) => q.options[qs.answers[i]].ok).length;
        STORE.lessonResult(id, c / l.quiz.length);
      }
      viewLesson(id);
      window.scrollTo(0, y);
    });
    const retry = $app.querySelector("#retry");
    if (retry) retry.onclick = () => { quizState = null; viewLesson(id); };
  }


  // ---------- Режимы: Anki или тест с 4 вариантами ----------
  function modeSwitch() {
    const m = S().settings.mode || "anki";
    return `<div class="seg" id="modeSeg">
      <button data-mode="anki" class="${m === "anki" ? "on" : ""}">🃏 Anki: вспомнить</button>
      <button data-mode="quiz" class="${m === "quiz" ? "on" : ""}">🔘 Тест: 4 варианта</button>
    </div>`;
  }
  function bindModeSwitch(rerender) {
    $app.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { S().settings.mode = b.dataset.mode; STORE.save(); rerender(); });
  }
  const isQuiz = (q) => S().settings.mode === "quiz" && q.mc;
  const mcCache = {};
  function mcOptions(q) {
    if (!mcCache[q.id]) mcCache[q.id] = STORE.shuffle([{ t: q.mc.right, ok: true }, ...q.mc.wrong.map((t) => ({ t, ok: false }))]);
    return mcCache[q.id];
  }
  function mcHtml(q, chosen) {
    const opts = mcOptions(q);
    return `<div style="display:grid;gap:8px;margin-top:6px">${opts.map((o, i) => {
      let style = "";
      if (chosen !== undefined && chosen !== null) {
        if (o.ok) style = "border-color:var(--good);background:rgba(61,220,151,.15)";
        else if (i === chosen) style = "border-color:var(--bad);background:rgba(255,93,108,.15)";
      }
      return `<button class="btn" style="justify-content:flex-start;text-align:left;font-weight:500;${style}" data-mc="${i}" ${chosen !== undefined && chosen !== null ? "disabled" : ""}>${MD.render(o.t).replace(/^<p>|<\/p>$/g, "")}</button>`;
    }).join("")}</div>`;
  }

  // ---------- Учить ----------
  function viewLearn() {
    setTab("learn");
    if (session && session.idx < session.queue.length) return viewFlash();
    if (session && session.idx >= session.queue.length) return viewSessionDone();
    setHeader("Учить", false);
    const st = S().settings;
    const { due, fresh, newQuota } = STORE.buildQueue(Q);
    const newCount = Math.min(fresh.length, newQuota);
    const chipsG = GROUPS.map((g) => `<button class="chip ${st.groups.includes(g.id) ? "on" : ""}" data-g="${g.id}">${g.icon} ${g.title}</button>`).join("");
    const chipsL = LEVELS.map((l) => `<button class="chip ${st.levels.includes(l.id) ? "on" : ""}" data-l="${l.id}">${l.title}</button>`).join("");
    const all = groupStats(Q);
    $app.innerHTML = `
      ${modeSwitch()}
      <div class="card">
        <div class="grid2">
          <div class="stat"><b>${due.length}</b><span>к повторению</span></div>
          <div class="stat"><b>${newCount}</b><span>новых сегодня (лимит ${st.newPerDay})</span></div>
        </div>
        <button class="btn primary block mt" id="start" ${due.length + newCount ? "" : "disabled"}>
          ${due.length + newCount ? `Начать: ${due.length + newCount} карточек` : "На сегодня всё 🎉"}
        </button>
        ${due.length + newCount ? "" : `<button class="btn block mt" id="more">Ещё 10 новых</button>`}
      </div>
      <div class="card">
        <div class="spread"><h3 class="mb0">Изучено</h3><span class="muted small">${all.seen} из ${all.total}</span></div>
        <div class="mt">${statsBar(all)}</div>
        <div class="small muted mt">🟢 знаю ${all.good} · 🟡 плаваю ${all.mid} · 🔴 не знаю ${all.bad}</div>
      </div>
      <div class="card">
        <h3>Фильтр</h3>
        <div class="small muted">Темы (пусто = все)</div>
        <div class="chips">${chipsG}</div>
        <div class="small muted">Уровни (пусто = все)</div>
        <div class="chips">${chipsL}</div>
        <div class="chips">
          <button class="chip ${st.favOnly ? "on" : ""}" id="favOnly">★ Только избранное</button>
        </div>
        <div class="spread small"><span class="muted">Новых карточек в день</span>
          <select id="npd" style="width:auto">${[5, 10, 15, 20, 30, 50].map((n) => `<option ${n === st.newPerDay ? "selected" : ""}>${n}</option>`).join("")}</select>
        </div>
      </div>`;
    $app.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => { toggleIn(st.groups, b.dataset.g); STORE.save(); viewLearn(); });
    $app.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { toggleIn(st.levels, b.dataset.l); STORE.save(); viewLearn(); });
    $app.querySelector("#favOnly").onclick = () => { st.favOnly = !st.favOnly; STORE.save(); viewLearn(); };
    bindModeSwitch(viewLearn);
    $app.querySelector("#npd").onchange = (e) => { st.newPerDay = +e.target.value; STORE.save(); viewLearn(); };
    const startBtn = $app.querySelector("#start");
    if (startBtn) startBtn.onclick = () => startSession([...due, ...fresh.slice(0, newQuota)]);
    const more = $app.querySelector("#more");
    if (more) more.onclick = () => {
      if (!fresh.length) return toast("Новых карточек по этому фильтру нет");
      startSession(fresh.slice(0, 10));
    };
  }

  function toggleIn(arr, v) {
    const i = arr.indexOf(v);
    if (i >= 0) arr.splice(i, 1); else arr.push(v);
  }

  function startSession(qs) {
    session = { queue: qs.map((q) => q.id), idx: 0, shown: false, answered: 0, again: 0, chosen: null };
    viewLearn();
  }

  function cardBody(q, shown) {
    return `
      <div class="spread">
        <div class="row">${lvl(q.level)} <span class="tag">${groupById[q.group].icon} ${groupById[q.group].title}</span></div>
        <button class="star" data-act="fav">${star(q.id)}</button>
      </div>
      <div class="q">${esc(q.q)}</div>
      ${shown ? `<div class="answer md">${MD.render(q.a)}</div>${lessonLink(q)}` : ""}`;
  }

  function lessonLink(q) {
    if (!q.lesson || !ABY[q.lesson.id]) return "";
    return `<a class="btn sm mt lesson-link" href="#/lesson/${q.lesson.id}">📖 Читать в уроке: ${esc(q.lesson.title)}</a>`;
  }

  function snoozeMenu(id) {
    return `<div class="menu" id="snoozeMenu" hidden>
      <button class="btn sm" data-snooze="1">Завтра</button>
      <button class="btn sm" data-snooze="3">Через 3 дня</button>
      <button class="btn sm" data-snooze="7">Через неделю</button>
      <button class="btn sm" data-snooze="30">Через месяц</button>
    </div>`;
  }

  function bindCardActions(id, after) {
    const favBtn = $app.querySelector('[data-act="fav"]');
    if (favBtn) favBtn.onclick = () => {
      const on = STORE.toggleFav(id);
      favBtn.textContent = on ? "★" : "☆";
      toast(on ? "Добавлено в избранное" : "Убрано из избранного");
    };
    const sBtn = $app.querySelector('[data-act="snooze"]');
    if (sBtn) sBtn.onclick = () => { const m = $app.querySelector("#snoozeMenu"); m.hidden = !m.hidden; };
    $app.querySelectorAll("[data-snooze]").forEach((b) => b.onclick = () => {
      STORE.snooze(id, +b.dataset.snooze);
      toast("Карточка отложена");
      after && after();
    });
  }

  function viewFlash() {
    const id = session.queue[session.idx];
    const q = QBY[id];
    if (!q) { session.idx++; return viewLearn(); }
    setHeader(`Карточка ${session.idx + 1} из ${session.queue.length}`, false);
    const pct = (session.idx / session.queue.length) * 100;
    $app.innerHTML = `
      <div class="progress-line"><i style="width:${pct}%"></i></div>
      <div class="card flash">
        ${cardBody(q, session.shown)}
        ${isQuiz(q) ? mcHtml(q, session.chosen) : ""}
        <div style="flex:1"></div>
        ${isQuiz(q) ? (session.chosen === null ? "" : `<div class="row mt"><b>${mcOptions(q)[session.chosen].ok ? "✅ Верно" : "❌ Неверно"}</b></div>
          <div class="grades" style="grid-template-columns:repeat(${mcOptions(q)[session.chosen].ok ? 2 : 1},1fr)">
            ${mcOptions(q)[session.chosen].ok
              ? `<button class="g2" data-grade="2">Дальше<small>${STORE.previewInterval(id, 2)}</small></button><button class="g3" data-grade="3">Было легко<small>${STORE.previewInterval(id, 3)}</small></button>`
              : `<button class="g0" data-grade="0">Дальше<small>повторим через ${STORE.previewInterval(id, 0)}</small></button>`}
          </div>`) : session.shown ? `
          <div class="grades">
            ${["Не знаю", "Трудно", "Хорошо", "Легко"].map((t, g) => `<button class="g${g}" data-grade="${g}">${t}<small>${STORE.previewInterval(id, g)}</small></button>`).join("")}
          </div>` : `<button class="btn primary block mt" id="show">Показать ответ</button>`}
      </div>
      ${S().settings.mode === "quiz" && !q.mc ? `<p class="small muted">У этого вопроса нет вариантов ответа, он показан в режиме Anki.</p>` : ""}
      <div class="row">
        <button class="btn sm ghost" data-act="snooze">⏸ Отложить</button>
        <button class="btn sm ghost" id="skip">Пропустить</button>
        <button class="btn sm ghost" id="stop">Закончить</button>
      </div>
      ${snoozeMenu(id)}`;
    const show = $app.querySelector("#show");
    if (show) show.onclick = () => { session.shown = true; viewFlash(); };
    $app.querySelectorAll("[data-mc]").forEach((b) => b.onclick = () => { session.chosen = +b.dataset.mc; session.shown = true; viewFlash(); });
    $app.querySelectorAll("[data-grade]").forEach((b) => b.onclick = () => {
      const g = +b.dataset.grade;
      STORE.answer(id, g);
      session.answered++;
      if (g === 0) { session.again++; session.queue.push(id); }
      nextCard();
    });
    $app.querySelector("#skip").onclick = nextCard;
    $app.querySelector("#stop").onclick = () => { session.queue.length = session.idx; viewLearn(); };
    bindCardActions(id, nextCard);
    window.scrollTo(0, 0);
  }

  function nextCard() {
    session.idx++;
    session.shown = false;
    session.chosen = null;
    viewLearn();
  }

  function viewSessionDone() {
    setHeader("Готово", false);
    const s = session;
    $app.innerHTML = `
      <div class="card center">
        <div class="big">🎉</div>
        <h2>Сессия закончена</h2>
        <p class="muted">Ответов: ${s.answered}. Повторно показано: ${s.again}.</p>
        <button class="btn primary block" id="again">К началу</button>
        <a class="btn block mt" href="#/progress">Посмотреть прогресс</a>
      </div>`;
    $app.querySelector("#again").onclick = () => { session = null; viewLearn(); };
  }

  // ---------- Темы ----------
  let topicsSeg = "groups";
  let searchText = "";

  function questionRow(q) {
    const m = STORE.mastery(q.id);
    const snoozed = STORE.isSnoozed(q.id);
    return `<a class="list-item" href="#/q/${q.id}">
      <span class="dot ${STORE.masteryClass(m)}"></span>
      <span class="grow">${esc(q.q)}<br><span class="row small" style="margin-top:4px">${lvl(q.level)}
        <span class="tag">${groupById[q.group].title}</span>${S().fav[q.id] ? " <span>★</span>" : ""}${snoozed ? ' <span class="tag">⏸ отложено</span>' : ""}</span></span>
    </a>`;
  }

  function viewTopics() {
    setTab("topics");
    setHeader("Темы и теория", false);
    const favs = Q.filter((q) => S().fav[q.id]);
    const snoozed = Q.filter((q) => STORE.isSnoozed(q.id));
    let body = "";
    if (searchText.trim()) {
      const t = searchText.trim().toLowerCase();
      const found = Q.filter((q) => q.q.toLowerCase().includes(t) || q.a.toLowerCase().includes(t));
      body = `<div class="card">${found.length ? found.slice(0, 80).map(questionRow).join("") : '<p class="muted">Ничего не найдено</p>'}</div>`;
    } else if (topicsSeg === "groups") {
      body = GROUPS.map((g) => {
        const qs = Q.filter((q) => q.group === g.id);
        const st = groupStats(qs);
        const counts = LEVELS.map((l) => qs.filter((q) => q.level === l.id).length);
        return `<a class="card" href="#/topic/${g.id}" style="display:block;color:inherit">
          <div class="spread"><h3 class="mb0">${g.icon} ${g.title}</h3><span class="muted small">${st.seen}/${st.total}</span></div>
          <div class="small muted" style="margin:4px 0 8px">J ${counts[0]} · M ${counts[1]} · S ${counts[2]} · L ${counts[3]}</div>
          ${statsBar(st)}
        </a>`;
      }).join("");
    } else if (topicsSeg === "fav") {
      body = `<div class="card">${favs.length ? favs.map(questionRow).join("") : '<p class="muted">Пока пусто. Нажмите ☆ на карточке, чтобы добавить.</p>'}</div>`;
      if (favs.length) body = `<button class="btn primary block" id="learnFav" style="margin-bottom:12px">Учить избранное (${favs.length})</button>` + body;
    } else {
      body = `<div class="card">${snoozed.length ? snoozed.map((q) => questionRow(q)).join("") : '<p class="muted">Отложенных карточек нет.</p>'}</div>`;
      if (snoozed.length) body = `<button class="btn block" id="unsnoozeAll" style="margin-bottom:12px">Вернуть все в очередь</button>` + body;
    }
    $app.innerHTML = `
      <input class="search" id="search" placeholder="🔍 Поиск по вопросам и ответам" value="${esc(searchText)}">
      <a class="btn block mt" href="#/glossary">📚 Глоссарий: ${GLOSSARY.terms.length} терминов с объяснениями</a>
      <div class="seg mt">
        <button data-seg="groups" class="${topicsSeg === "groups" ? "on" : ""}">Темы</button>
        <button data-seg="fav" class="${topicsSeg === "fav" ? "on" : ""}">★ Избранное ${favs.length || ""}</button>
        <button data-seg="snoozed" class="${topicsSeg === "snoozed" ? "on" : ""}">⏸ Отложено ${snoozed.length || ""}</button>
      </div>
      <div id="topicsBody">${body}</div>`;
    const input = $app.querySelector("#search");
    input.oninput = () => {
      searchText = input.value;
      const pos = input.selectionStart;
      viewTopics();
      const i2 = $app.querySelector("#search");
      i2.focus();
      i2.setSelectionRange(pos, pos);
    };
    $app.querySelectorAll("[data-seg]").forEach((b) => b.onclick = () => { topicsSeg = b.dataset.seg; viewTopics(); });
    const lf = $app.querySelector("#learnFav");
    if (lf) lf.onclick = () => { startSession(STORE.shuffle(favs)); location.hash = "#/learn"; };
    const ua = $app.querySelector("#unsnoozeAll");
    if (ua) ua.onclick = () => { snoozed.forEach((q) => STORE.unsnooze(q.id)); viewTopics(); };
  }

  function viewTopic(gid) {
    const g = groupById[gid];
    if (!g) return go("#/topics");
    setTab("topics");
    setHeader(`${g.icon} ${g.title}`, true);
    const tab = topicTab[gid] || "q";
    const levels = topicLevels[gid] || [];
    const qs = Q.filter((q) => q.group === gid && (!levels.length || levels.includes(q.level)));
    const body = tab === "q"
      ? `<div class="chips">${LEVELS.map((l) => `<button class="chip ${levels.includes(l.id) ? "on" : ""}" data-l="${l.id}">${l.title}</button>`).join("")}</div>
         <button class="btn primary block" id="learnGroup" style="margin-bottom:12px">Учить эти вопросы (${qs.length})</button>
         <div class="card">${qs.map(questionRow).join("")}</div>`
      : theoryHtml(gid);
    $app.innerHTML = `
      <div class="seg">
        <button data-t="q" class="${tab === "q" ? "on" : ""}">Вопросы</button>
        <button data-t="t" class="${tab === "t" ? "on" : ""}">Теория</button>
      </div>${body}`;
    $app.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => { topicTab[gid] = b.dataset.t; viewTopic(gid); });
    $app.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { topicLevels[gid] = levels; toggleIn(levels, b.dataset.l); viewTopic(gid); });
    const lg = $app.querySelector("#learnGroup");
    if (lg) lg.onclick = () => {
      const now = Date.now();
      const pick = qs.filter((q) => !STORE.isSnoozed(q.id)).sort((a, b) => (STORE.mastery(a.id) ?? -1) - (STORE.mastery(b.id) ?? -1));
      startSession(pick);
      go("#/learn");
    };
  }

  function theoryHtml(gid) {
    const src = THEORY[gid] || "";
    if (!src.trim()) return '<p class="muted">Теория для этой темы пока не добавлена.</p>';
    const parts = src.split(/^## /m).filter((p) => p.trim());
    return parts.map((p, i) => {
      const nl = p.indexOf("\n");
      const head = nl >= 0 ? p.slice(0, nl) : p;
      const rest = nl >= 0 ? p.slice(nl + 1) : "";
      return `<details class="theory" ${i === 0 ? "open" : ""}><summary>${esc(head)}</summary><div class="md">${MD.render(rest)}</div></details>`;
    }).join("");
  }

  function viewQuestion(id) {
    const q = QBY[id];
    if (!q) return go("#/topics");
    setTab("topics");
    setHeader(groupById[q.group].title, true);
    const c = S().cards[id];
    const snoozed = STORE.isSnoozed(id);
    $app.innerHTML = `
      <div class="card flash" style="min-height:0">
        ${cardBody(q, true)}
      </div>
      <div class="card">
        <div class="small muted">${c ? `Повторений: ${c.reps}, ошибок: ${c.lapses}, следующее: ${new Date(c.due).toLocaleDateString("ru-RU")}` : "Ещё не изучалась"}</div>
        <div class="small muted mt">Как хорошо вы знаете ответ?</div>
        <div class="grades" style="position:static">
          ${["Не знаю", "Трудно", "Хорошо", "Легко"].map((t, g) => `<button class="g${g}" data-grade="${g}">${t}<small>${STORE.previewInterval(id, g)}</small></button>`).join("")}
        </div>
        <div class="row mt">
          ${snoozed ? `<button class="btn sm" id="unsnooze">▶ Вернуть в очередь</button>` : `<button class="btn sm ghost" data-act="snooze">⏸ Отложить</button>`}
        </div>
        ${snoozeMenu(id)}
      </div>`;
    $app.querySelectorAll("[data-grade]").forEach((b) => b.onclick = () => { STORE.answer(id, +b.dataset.grade); toast("Оценка сохранена"); viewQuestion(id); });
    const un = $app.querySelector("#unsnooze");
    if (un) un.onclick = () => { STORE.unsnooze(id); viewQuestion(id); };
    bindCardActions(id, () => viewQuestion(id));
  }

  // ---------- Задачи ----------
  let taskLevels = [];
  let taskKind = "func";
  function viewTasks() {
    setTab("tasks");
    setHeader("Задачи на Python", false);
    const kindTasks = TASKS.filter((t) => t.kind === taskKind);
    const list = kindTasks.filter((t) => !taskLevels.length || taskLevels.includes(t.level));
    const solved = kindTasks.filter((t) => S().tasks[t.id] && S().tasks[t.id].solved).length;
    $app.innerHTML = `
      <div class="card">
        <div class="seg" id="kindSeg">
          <button data-kind="func" class="${taskKind === "func" ? "on" : ""}">🧮 Алгоритмы</button>
          <button data-kind="pytest" class="${taskKind === "pytest" ? "on" : ""}">🧪 Пишем тесты</button>
        </div>
        <div class="spread mt"><h3 class="mb0">Решено ${solved} из ${kindTasks.length}</h3></div>
        <div class="mt">${bar([[solved / Math.max(1, kindTasks.length), "g"]])}</div>
        <p class="small muted">${taskKind === "pytest"
          ? "Вам дают код, вы пишете на него pytest-тесты. Потом тренажёр подсовывает «мутантов»: копии кода со спрятанными багами. Задача засчитана, когда ваши тесты проходят на нормальном коде и ловят каждого мутанта. Так проверяют, что тесты действительно что-то проверяют."
          : "Код выполняется прямо в браузере (Python через Pyodide). Первый запуск скачивает интерпретатор, примерно 10 МБ, дальше берётся из кеша."}</p>
      </div>
      <div class="chips">${LEVELS.filter((l) => l.id !== "L").map((l) => `<button class="chip ${taskLevels.includes(l.id) ? "on" : ""}" data-l="${l.id}">${l.title}</button>`).join("")}</div>
      <div class="card">${list.map((t) => {
        const st = S().tasks[t.id];
        return `<a class="list-item" href="#/task/${t.id}">
          <span>${st && st.solved ? "✅" : st && st.attempts ? "🟡" : "⬜"}</span>
          <span class="grow">${esc(t.title)}<br><span class="small">${lvl(t.level)}</span></span>
        </a>`;
      }).join("")}</div>`;
    $app.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => { toggleIn(taskLevels, b.dataset.l); viewTasks(); });
    $app.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => { taskKind = b.dataset.kind; viewTasks(); });
  }

  // Общий редактор задачи (используется и в задачах, и в собеседовании)
  function taskEditorHtml(t, code) {
    return `
      <div class="card">
        <div class="row">${lvl(t.level)}<h3 class="mb0">${esc(t.title)}</h3></div>
        <div class="md">${MD.render(t.desc)}</div>
        ${t.kind === "pytest" ? `<div class="small muted mt">Код, который тестируем (модуль <code>app</code>):</div><div class="md">${MD.render("```python\n" + t.code + "```")}</div>` : ""}
      </div>
      ${t.kind === "pytest" ? `<div class="small muted">Ваши тесты (файл <code>test_app.py</code>):</div>` : ""}
      <textarea class="editor" id="code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">${esc(code)}</textarea>
      <div class="row mt">
        <button class="btn primary" id="run">${t.kind === "pytest" ? "▶ Запустить мои тесты" : "▶ Запустить тесты"}</button>
        ${t.hint ? `<button class="btn" id="hint">💡 Подсказка</button>` : ""}
        <button class="btn ghost" id="sol">Решение</button>
        <button class="btn ghost" id="reset">Сбросить</button>
      </div>
      <div id="hintBox"></div>
      <div id="out" class="results mt"></div>`;
  }

  function bindEditor(t, onSave, onResult) {
    const ta = $app.querySelector("#code");
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        insertAt(ta, "    ");
      } else if (e.key === "Enter") {
        e.preventDefault();
        const before = ta.value.slice(0, ta.selectionStart);
        const lineStart = before.lastIndexOf("\n") + 1;
        const line = before.slice(lineStart);
        let indent = line.match(/^\s*/)[0];
        if (/:\s*$/.test(line)) indent += "    ";
        insertAt(ta, "\n" + indent);
      }
      onSave(ta.value);
    });
    ta.addEventListener("input", () => onSave(ta.value));
    const hint = $app.querySelector("#hint");
    if (hint) hint.onclick = () => { $app.querySelector("#hintBox").innerHTML = `<div class="card mt md">${MD.render(t.hint)}</div>`; };
    $app.querySelector("#sol").onclick = () => {
      if (!confirm("Показать решение? Задача не будет засчитана как решённая самостоятельно.")) return;
      ta.value = t.solution;
      onSave(ta.value, true);
    };
    $app.querySelector("#reset").onclick = () => {
      if (!confirm("Вернуть исходный код?")) return;
      ta.value = t.starter;
      onSave(ta.value);
    };
    $app.querySelector("#run").onclick = async () => {
      const out = $app.querySelector("#out");
      const btn = $app.querySelector("#run");
      btn.disabled = true;
      out.innerHTML = `<div class="res">${RUNNER.ready ? "Выполняю…" : "Загружаю Python (первый раз до 20 секунд)…"}</div>`;
      try {
        const onStart = () => { out.innerHTML = `<div class="res">${t.kind === "pytest" ? "Гоняю тесты на коде и на мутантах…" : "Выполняю…"}</div>`; };
        let r, passed;
        if (t.kind === "pytest") {
          if (!RUNNER.ready) out.innerHTML = `<div class="res">Загружаю Python и pytest (первый раз до 30 секунд)…</div>`;
          r = await RUNNER.runPytest(t.code, ta.value, t.mutants, onStart);
          renderPytestResult(out, r, t);
          passed = !r.error && r.tests.length > 0 && r.tests.every((x) => x.ok) && r.mutants.length === t.mutants.length && r.mutants.every((m) => m.killed);
        } else {
          r = await RUNNER.run(ta.value, t.tests, onStart);
          renderResult(out, r);
          passed = !r.error && r.tests.every((x) => x.ok);
        }
        onResult(passed, r);
      } catch (err) {
        out.innerHTML = `<div class="res fail"><b>Ошибка</b><pre>${esc(err.message)}</pre></div>`;
        onResult(false, null);
      } finally {
        btn.disabled = false;
      }
    };
  }

  function insertAt(ta, text) {
    const s = ta.selectionStart, e = ta.selectionEnd;
    ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
    ta.selectionStart = ta.selectionEnd = s + text.length;
  }

  function renderResult(out, r) {
    let html = "";
    if (r.error) html += `<div class="res fail"><b>Код не запустился</b><pre>${esc(r.error)}</pre></div>`;
    else {
      const ok = r.tests.filter((x) => x.ok).length;
      html += `<div class="res ${ok === r.tests.length ? "ok" : "fail"}"><b>${ok === r.tests.length ? "✅ Все тесты прошли" : `❌ Прошло ${ok} из ${r.tests.length}`}</b></div>`;
      html += r.tests.map((x) => `<div class="res ${x.ok ? "ok" : "fail"}">
        ${x.ok ? "✓" : "✗"} <code>${esc(x.expr)}</code>
        ${x.ok ? "" : `<pre>ожидалось: ${esc(x.expected)}\nполучено:  ${esc(x.got)}</pre>`}</div>`).join("");
    }
    if (r.stdout) html += `<div class="res"><b>Вывод print</b><pre>${esc(r.stdout)}</pre></div>`;
    out.innerHTML = html;
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderPytestResult(out, r, t) {
    let html = "";
    if (r.error) html += `<div class="res fail"><b>Тесты не запустились</b><pre>${esc(r.error)}</pre></div>`;
    else {
      const ok = r.tests.filter((x) => x.ok).length;
      const allOk = ok === r.tests.length;
      html += `<div class="res ${allOk ? "ok" : "fail"}"><b>Шаг 1. Нормальный код: ${allOk ? `✅ тесты прошли (${r.tests.length})` : `❌ прошло ${ok} из ${r.tests.length}`}</b>
        ${allOk ? "" : `<div class="small">На правильном коде тесты должны быть зелёными. Значит, ошибка в самом тесте: проверьте ожидаемые значения.</div>`}</div>`;
      html += r.tests.map((x) => `<div class="res ${x.ok ? "ok" : "fail"}">${x.ok ? "✓" : "✗"} <code>${esc(x.name)}</code>
        ${x.ok ? "" : `<pre>${esc(x.msg)}</pre>`}</div>`).join("");
      if (allOk) {
        const killed = r.mutants.filter((m) => m.killed).length;
        const all = killed === r.mutants.length;
        html += `<div class="res ${all ? "ok" : "fail"}"><b>Шаг 2. Мутанты: поймано ${killed} из ${r.mutants.length}</b>
          <div class="small">${all ? "🎉 Ваши тесты ловят все подложенные баги. Задача решена." : "Выживший мутант означает баг, который ваши тесты бы пропустили в прод. Добавьте проверку, которая на нём упадёт."}</div></div>`;
        html += r.mutants.map((m) => `<div class="res ${m.killed ? "ok" : "fail"}">${m.killed ? "💀 пойман" : "🧟 выжил"}: ${esc(m.desc)}
          ${m.killed && m.by.length ? `<div class="small muted">упал тест: ${esc(m.by.join(", "))}</div>` : ""}</div>`).join("");
      }
    }
    if (r.stdout && r.error) html += `<div class="res"><b>Вывод pytest</b><pre>${esc(r.stdout)}</pre></div>`;
    out.innerHTML = html;
    out.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function viewTask(id) {
    const t = TBY[id];
    if (!t) return go("#/tasks");
    taskKind = t.kind;
    setTab("tasks");
    setHeader("Задача", true);
    const st = S().tasks[id] || (S().tasks[id] = { solved: false, attempts: 0, code: t.starter, usedSolution: false });
    $app.innerHTML = taskEditorHtml(t, st.code || t.starter) + (st.solved ? `<p class="small muted">✅ Вы уже решили эту задачу.</p>` : "");
    RUNNER.warmup();
    bindEditor(t, (code, usedSolution) => {
      st.code = code;
      if (usedSolution) st.usedSolution = true;
      STORE.save();
    }, (passed) => {
      st.attempts++;
      if (passed && !st.usedSolution) {
        if (!st.solved) toast("Задача решена! 🎉");
        st.solved = true;
      }
      STORE.markActivity();
      STORE.save();
    });
  }

  // ---------- Собеседование ----------
  const ivCfg = { level: "M", groups: [], count: 10, withTask: true };

  function pickInterview() {
    const order = ["J", "M", "S", "L"];
    const li = order.indexOf(ivCfg.level);
    const pool = Q.filter((q) => (!ivCfg.groups.length || ivCfg.groups.includes(q.group)) && order.indexOf(q.level) <= li);
    // Половина вопросов уровня собеседования, остальные ниже. Внутри приоритет слабым и неизученным.
    const weight = (q) => { const m = STORE.mastery(q.id); return Math.random() + (m === null ? 0.3 : 1 - m); };
    const top = pool.filter((q) => q.level === ivCfg.level).sort((a, b) => weight(b) - weight(a));
    const low = pool.filter((q) => q.level !== ivCfg.level).sort((a, b) => weight(b) - weight(a));
    const nTop = Math.min(top.length, Math.ceil(ivCfg.count / 2));
    let picked = [...top.slice(0, nTop), ...low.slice(0, ivCfg.count - nTop)];
    if (picked.length < ivCfg.count) picked = [...picked, ...top.slice(nTop, nTop + ivCfg.count - picked.length)];
    picked.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
    let task = null;
    if (ivCfg.withTask) {
      const tl = { J: ["J"], M: ["J", "M"], S: ["M", "S"], L: ["M", "S"] }[ivCfg.level];
      const tPool = TASKS.filter((t) => tl.includes(t.level));
      task = tPool[Math.floor(Math.random() * tPool.length)];
    }
    return { questions: picked.map((q) => q.id), task: task && task.id };
  }

  function viewInterview() {
    setTab("interview");
    if (iv && iv.stage === "q") return viewIvQuestion();
    if (iv && iv.stage === "task") return viewIvTask();
    if (iv && iv.stage === "done") return viewIvResult();
    setHeader("Режим собеседования", false);
    const hist = S().interviews.slice(-5).reverse();
    $app.innerHTML = `
      <div class="card">
        <h3>Уровень</h3>
        <div class="chips">${LEVELS.map((l) => `<button class="chip ${ivCfg.level === l.id ? "on" : ""}" data-lv="${l.id}">${l.title}</button>`).join("")}</div>
        <h3>Темы <span class="small muted">(пусто = все)</span></h3>
        <div class="chips">${GROUPS.map((g) => `<button class="chip ${ivCfg.groups.includes(g.id) ? "on" : ""}" data-g="${g.id}">${g.icon} ${g.title}</button>`).join("")}</div>
        <h3>Количество вопросов</h3>
        <div class="chips">${[5, 10, 15, 20].map((n) => `<button class="chip ${ivCfg.count === n ? "on" : ""}" data-n="${n}">${n}</button>`).join("")}</div>
        <div class="chips"><button class="chip ${ivCfg.withTask ? "on" : ""}" id="wt">🐍 + задачка на Python</button></div>
        <h3>Формат ответов</h3>
        ${modeSwitch()}
        <button class="btn primary block mt" id="go">Начать собеседование</button>
        <p class="small muted">Вопросы выбираются с уклоном в ваши слабые места. Ответьте вслух или про себя, затем откройте эталон и честно оцените ответ. Результаты попадут в прогресс.</p>
      </div>
      ${hist.length ? `<div class="card"><h3>Последние собеседования</h3>${hist.map(ivHistRow).join("")}</div>` : ""}`;
    $app.querySelectorAll("[data-lv]").forEach((b) => b.onclick = () => { ivCfg.level = b.dataset.lv; viewInterview(); });
    $app.querySelectorAll("[data-g]").forEach((b) => b.onclick = () => { toggleIn(ivCfg.groups, b.dataset.g); viewInterview(); });
    $app.querySelectorAll("[data-n]").forEach((b) => b.onclick = () => { ivCfg.count = +b.dataset.n; viewInterview(); });
    $app.querySelector("#wt").onclick = () => { ivCfg.withTask = !ivCfg.withTask; viewInterview(); };
    bindModeSwitch(viewInterview);
    $app.querySelector("#go").onclick = () => {
      const p = pickInterview();
      if (!p.questions.length) return toast("Нет вопросов под такой фильтр");
      iv = { ...p, level: ivCfg.level, idx: 0, shown: false, chosen: null, grades: {}, stage: "q", start: Date.now(), taskPassed: false, taskCode: null };
      if (p.task) RUNNER.warmup();
      viewInterview();
    };
  }

  function ivHistRow(h) {
    const d = new Date(h.date);
    return `<div class="list-item"><span class="grow">${d.toLocaleDateString("ru-RU")} · ${levelTitle[h.level]} · ${h.n} вопр.${h.task ? (h.taskPassed ? " · задача ✅" : " · задача ❌") : ""}</span><b>${Math.round(h.score * 100)}%</b></div>`;
  }

  function timerText() {
    const s = Math.floor((Date.now() - iv.start) / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }
  let timerHandle = null;
  function startTimer() {
    clearInterval(timerHandle);
    timerHandle = setInterval(() => {
      const el = document.getElementById("ivTimer");
      if (!el || !iv) return clearInterval(timerHandle);
      el.textContent = "⏱ " + timerText();
    }, 1000);
  }

  function viewIvQuestion() {
    const id = iv.questions[iv.idx];
    const q = QBY[id];
    setHeader(`Собес: вопрос ${iv.idx + 1}/${iv.questions.length}`, false);
    const total = iv.questions.length + (iv.task ? 1 : 0);
    $app.innerHTML = `
      <div class="spread small"><span class="muted">${levelTitle[iv.level]}</span><span class="timer" id="ivTimer">⏱ ${timerText()}</span></div>
      <div class="progress-line"><i style="width:${(iv.idx / total) * 100}%"></i></div>
      <div class="card flash">
        ${cardBody(q, iv.shown)}
        ${isQuiz(q) ? mcHtml(q, iv.chosen) : ""}
        <div style="flex:1"></div>
        ${isQuiz(q) ? (iv.chosen === null ? "" : `<div class="row mt"><b>${mcOptions(q)[iv.chosen].ok ? "✅ Верно" : "❌ Неверно"}</b></div>
          <button class="btn primary block mt" data-s="${mcOptions(q)[iv.chosen].ok ? 1 : 0}">Следующий вопрос</button>`) : iv.shown ? `<div class="grades" style="grid-template-columns:repeat(3,1fr)">
            <button class="g0" data-s="0">Не знал</button>
            <button class="g1" data-s="0.5">Частично</button>
            <button class="g2" data-s="1">Знал</button>
          </div>` : `<button class="btn primary block mt" id="show">Показать эталонный ответ</button>`}
      </div>
      <button class="btn sm ghost" id="quit">Прервать собеседование</button>`;
    startTimer();
    const show = $app.querySelector("#show");
    if (show) show.onclick = () => { iv.shown = true; viewIvQuestion(); };
    $app.querySelectorAll("[data-mc]").forEach((b) => b.onclick = () => { iv.chosen = +b.dataset.mc; iv.shown = true; viewIvQuestion(); });
    $app.querySelectorAll("[data-s]").forEach((b) => b.onclick = () => {
      iv.grades[id] = +b.dataset.s;
      iv.idx++;
      iv.shown = false;
      iv.chosen = null;
      if (iv.idx >= iv.questions.length) iv.stage = iv.task ? "task" : "done";
      if (iv.stage === "done") finishInterview();
      viewInterview();
    });
    $app.querySelector("#quit").onclick = () => { if (confirm("Прервать? Результаты не сохранятся.")) { iv = null; viewInterview(); } };
    bindCardActions(id);
    window.scrollTo(0, 0);
  }

  function viewIvTask() {
    const t = TBY[iv.task];
    setHeader("Собес: задачка", false);
    $app.innerHTML = `
      <div class="spread small"><span class="muted">Последний этап</span><span class="timer" id="ivTimer">⏱ ${timerText()}</span></div>
      ${taskEditorHtml(t, iv.taskCode || t.starter)}
      <button class="btn block mt" id="finish">Завершить собеседование</button>`;
    startTimer();
    bindEditor(t, (code, usedSolution) => { iv.taskCode = code; if (usedSolution) iv.usedSolution = true; }, (passed) => {
      if (passed && !iv.usedSolution) { iv.taskPassed = true; toast("Задача решена! Можно завершать."); }
    });
    $app.querySelector("#finish").onclick = () => { iv.stage = "done"; finishInterview(); viewInterview(); };
  }

  function finishInterview() {
    clearInterval(timerHandle);
    const ids = Object.keys(iv.grades);
    ids.forEach((id) => STORE.interviewGrade(id, iv.grades[id]));
    const qScore = ids.length ? ids.reduce((s, id) => s + iv.grades[id], 0) / ids.length : 0;
    const score = iv.task ? qScore * 0.75 + (iv.taskPassed ? 0.25 : 0) : qScore;
    iv.score = score;
    iv.duration = Date.now() - iv.start;
    if (iv.task && iv.taskPassed) {
      const st = S().tasks[iv.task] || (S().tasks[iv.task] = { solved: false, attempts: 0, code: "" });
      st.solved = true;
    }
    S().interviews.push({
      date: Date.now(), level: iv.level, n: ids.length, score, task: iv.task, taskPassed: iv.taskPassed,
      duration: iv.duration, grades: iv.grades,
    });
    S().interviews = S().interviews.slice(-50);
    STORE.save();
  }

  function viewIvResult() {
    setHeader("Итоги собеседования", false);
    const ids = iv.questions;
    const byGroup = {};
    ids.forEach((id) => {
      const g = QBY[id].group;
      (byGroup[g] = byGroup[g] || []).push(iv.grades[id]);
    });
    const weak = ids.filter((id) => iv.grades[id] < 1);
    const pct = Math.round(iv.score * 100);
    const verdict = pct >= 80 ? "Уверенно. Такой уровень обычно проходит." : pct >= 60 ? "Неплохо, но есть темы, где плаваете." : "Пока рано. Подтяните слабые темы ниже.";
    $app.innerHTML = `
      <div class="card center">
        <div class="big">${pct}%</div>
        <p>${verdict}</p>
        <p class="small muted">${levelTitle[iv.level]} · ${ids.length} вопросов · ${Math.round(iv.duration / 60000)} мин${iv.task ? ` · задача ${iv.taskPassed ? "✅ решена" : "❌ не решена"}` : ""}</p>
      </div>
      <div class="card">
        <h3>По темам</h3>
        ${Object.entries(byGroup).map(([g, arr]) => {
          const avg = arr.reduce((a, b) => a + b, 0) / arr.length;
          return `<div class="mt"><div class="spread small"><span>${groupById[g].icon} ${groupById[g].title}</span><span>${Math.round(avg * 100)}%</span></div>${bar([[avg, avg >= 0.75 ? "g" : avg >= 0.45 ? "m" : "b"]])}</div>`;
        }).join("")}
      </div>
      ${weak.length ? `<div class="card"><h3>Повторить</h3>${weak.map((id) => questionRow(QBY[id])).join("")}
        <button class="btn block mt" id="favWeak">★ Добавить все в избранное</button></div>` : ""}
      <button class="btn primary block" id="newIv">Новое собеседование</button>`;
    const fw = $app.querySelector("#favWeak");
    if (fw) fw.onclick = () => { weak.forEach((id) => { S().fav[id] = true; }); STORE.save(); toast("Добавлено в избранное"); };
    $app.querySelector("#newIv").onclick = () => { iv = null; viewInterview(); };
  }

  // ---------- Прогресс ----------
  function viewProgress() {
    setTab("progress");
    setHeader("Прогресс", false);
    const all = groupStats(Q);
    const cards = S().cards;
    const groupRows = GROUPS.map((g) => ({ g, st: groupStats(Q.filter((q) => q.group === g.id)) }));
    const weakGroups = groupRows.filter((r) => r.st.seen >= 3 && r.st.avg < 0.75).sort((a, b) => a.st.avg - b.st.avg);
    const weakQs = Q.filter((q) => { const m = STORE.mastery(q.id); return m !== null && m < 0.6; })
      .sort((a, b) => (STORE.mastery(a.id) - STORE.mastery(b.id)) || ((cards[b.id].lapses || 0) - (cards[a.id].lapses || 0)))
      .slice(0, 15);
    const levelRows = LEVELS.map((l) => ({ l, st: groupStats(Q.filter((q) => q.level === l.id)) }));
    const solved = TASKS.filter((t) => S().tasks[t.id] && S().tasks[t.id].solved).length;
    const ivs = S().interviews;
    const days = Object.keys(S().days).length;
    // активность за 4 недели
    const cells = [];
    for (let i = 27; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const n = S().days[k] || 0;
      const a = n === 0 ? 0.08 : n < 10 ? 0.35 : n < 25 ? 0.65 : 1;
      cells.push(`<i title="${k}: ${n}" style="display:block;aspect-ratio:1;border-radius:4px;background:rgba(61,220,151,${a})"></i>`);
    }

    $app.innerHTML = `
      <div class="grid2" style="margin-bottom:12px">
        <div class="stat"><b>${all.seen}/${all.total}</b><span>вопросов изучено</span></div>
        <div class="stat"><b>${all.avg === null ? "—" : Math.round(all.avg * 100) + "%"}</b><span>средняя уверенность</span></div>
        <div class="stat"><b>${solved}/${TASKS.length}</b><span>задач решено</span></div>
        <div class="stat"><b>${ACAD.filter((l) => S().academy[l.id] && S().academy[l.id].passed).length}/${ACAD.length}</b><span>уроков академии</span></div>
        <div class="stat"><b>${ivs.length ? Math.round(ivs[ivs.length - 1].score * 100) + "%" : "—"}</b><span>последний собес</span></div>
        <div class="stat"><b>${STORE.streak()}</b><span>дней подряд</span></div>
      </div>
      <div class="card">
        <h3>Где вы плаваете</h3>
        ${weakGroups.length ? weakGroups.slice(0, 3).map((r) => `<div class="mt"><div class="spread small"><a href="#/topic/${r.g.id}">${r.g.icon} ${r.g.title}</a><span>${Math.round(r.st.avg * 100)}%</span></div>${bar([[r.st.avg, r.st.avg >= 0.75 ? "g" : r.st.avg >= 0.45 ? "m" : "b"]])}</div>`).join("")
          : (groupRows.some((r) => r.st.seen >= 3) ? '<p class="muted small">Слабых тем не видно, так держать. Тема попадает сюда, если уверенность ниже 75%.</p>' : '<p class="muted small">Ответьте хотя бы на 3 вопроса в теме, чтобы увидеть слабые места.</p>')}
      </div>
      <div class="card">
        <h3>По темам</h3>
        ${groupRows.map((r) => `<div class="mt"><div class="spread small"><a href="#/topic/${r.g.id}">${r.g.icon} ${r.g.title}</a>
          <span class="muted">🟢${r.st.good} 🟡${r.st.mid} 🔴${r.st.bad} / ${r.st.total}</span></div>${statsBar(r.st)}</div>`).join("")}
      </div>
      <div class="card">
        <h3>По уровням</h3>
        ${levelRows.map((r) => `<div class="mt"><div class="spread small"><span>${lvl(r.l.id)}</span><span class="muted">${r.st.seen}/${r.st.total}${r.st.avg !== null ? ` · ${Math.round(r.st.avg * 100)}%` : ""}</span></div>${statsBar(r.st)}</div>`).join("")}
      </div>
      ${weakQs.length ? `<div class="card"><h3>Самые слабые вопросы</h3>${weakQs.map(questionRow).join("")}
        <button class="btn primary block mt" id="drill">Повторить слабые (${weakQs.length})</button></div>` : ""}
      <div class="card">
        <div class="spread"><h3 class="mb0">Активность</h3><span class="small muted">дней занятий: ${days} · серия: ${STORE.streak()}</span></div>
        <div style="display:grid;grid-template-columns:repeat(14,1fr);gap:4px;margin-top:10px">${cells.join("")}</div>
      </div>
      ${ivs.length ? `<div class="card"><h3>История собеседований</h3>${ivs.slice().reverse().slice(0, 10).map(ivHistRow).join("")}</div>` : ""}
      <div class="card">
        <h3>Данные</h3>
        <p class="small muted">Прогресс хранится в этом браузере. Чтобы перенести его на другое устройство, сохраните файл и загрузите его там.</p>
        <div class="row">
          <button class="btn sm" id="exp">⬇ Сохранить прогресс</button>
          <label class="btn sm">⬆ Загрузить<input type="file" id="imp" accept=".json,application/json" hidden></label>
          <button class="btn sm ghost" id="rst">Сбросить всё</button>
        </div>
      </div>`;
    const dr = $app.querySelector("#drill");
    if (dr) dr.onclick = () => { startSession(weakQs); go("#/learn"); };
    $app.querySelector("#exp").onclick = () => {
      const blob = new Blob([STORE.exportJSON()], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `aqa-trainer-${STORE.today()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    $app.querySelector("#imp").onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try { STORE.importJSON(await f.text()); toast("Прогресс загружен"); viewProgress(); }
      catch (err) { toast("Не получилось: " + err.message); }
    };
    $app.querySelector("#rst").onclick = () => {
      if (confirm("Удалить весь прогресс, избранное и историю? Это нельзя отменить.")) { STORE.reset(); session = null; iv = null; viewProgress(); }
    };
  }

  // ---------- Роутер ----------
  function go(h) { location.hash = h; }

  function route() {
    const h = location.hash || "#/learn";
    const [, name, arg] = h.split("/");
    switch (name) {
      case "academy": return viewAcademy();
      case "module": return viewModule(arg);
      case "lesson": return viewLesson(arg);
      case "learn": return viewLearn();
      case "topics": return viewTopics();
      case "topic": return viewTopic(arg);
      case "q": return viewQuestion(arg);
      case "tasks": return viewTasks();
      case "task": return viewTask(arg);
      case "interview": return viewInterview();
      case "progress": return viewProgress();
      case "glossary": return viewGlossary(arg);
      default: return viewLearn();
    }
  }

  // Термины из глоссария становятся кликабельными во всех текстах
  function linkTerms() {
    $app.querySelectorAll(".md:not([data-g]), .q:not([data-g])").forEach((el) => {
      el.dataset.g = "1";
      if (!el.closest(".glossary-body")) GLOSSARY.link(el);
    });
  }

  let glossSearch = "";
  function viewGlossary(openId) {
    setTab("topics");
    setHeader("Глоссарий", true);
    const t = glossSearch.trim().toLowerCase();
    const all = GLOSSARY.terms.slice().sort((a, b) => a.title.localeCompare(b.title, "ru"));
    const list = t ? all.filter((x) => (x.title + " " + x.aliases.join(" ") + " " + x.body).toLowerCase().includes(t)) : all;
    $app.innerHTML = `
      <input class="search" id="gsearch" placeholder="🔍 Найти термин" value="${esc(glossSearch)}">
      <p class="small muted">Терминов: ${all.length}. В уроках, карточках и теории термины подчёркнуты пунктиром: нажмите, чтобы увидеть объяснение.</p>
      <div class="card">${list.map((x) => `<details class="gloss" id="${x.id}" ${x.id === openId ? "open" : ""}>
          <summary>${esc(x.title)}</summary><div class="md">${MD.render(x.body)}</div>
        </details>`).join("") || '<p class="muted">Ничего не найдено</p>'}</div>`;
    const input = $app.querySelector("#gsearch");
    input.oninput = () => {
      glossSearch = input.value; const pos = input.selectionStart;
      viewGlossary(); const i2 = $app.querySelector("#gsearch"); i2.focus(); i2.setSelectionRange(pos, pos);
    };
    if (openId) { const el = document.getElementById(openId); if (el) setTimeout(() => el.scrollIntoView({ block: "start" }), 0); }
  }

  $back.onclick = () => (history.length > 1 ? history.back() : go("#/topics"));
  window.addEventListener("hashchange", () => { route(); window.scrollTo(0, 0); });

  DATA.load().then((d) => {
    Q = d.questions; TASKS = d.tasks; THEORY = d.theory; ACAD = d.academy;
    ABY = Object.fromEntries(ACAD.map((l) => [l.id, l]));
    QBY = Object.fromEntries(Q.map((q) => [q.id, q]));
    TBY = Object.fromEntries(TASKS.map((t) => [t.id, t]));
    GLOSSARY.init(d.glossary);
    GLOSSARY.lessonHref = (raw) => { const r = DATA.lessonRef(raw, ""); return ABY[r.id] ? "#/lesson/" + r.id : null; };
    new MutationObserver(linkTerms).observe($app, { childList: true, subtree: true });
    route();
  }).catch((e) => {
    $app.innerHTML = `<div class="card"><b>Не удалось загрузить данные</b><p class="muted">${esc(e.message)}</p></div>`;
  });

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
