// Загрузка и разбор контента из data/*.md
(function () {
  const GROUPS = [
    { id: "python", title: "Python", icon: "🐍" },
    { id: "pytest", title: "pytest", icon: "🧪" },
    { id: "playwright", title: "Playwright", icon: "🎭" },
    { id: "theory", title: "Теория автоматизации", icon: "📐" },
    { id: "api", title: "API и HTTP", icon: "🔌" },
    { id: "framework", title: "Архитектура фреймворка", icon: "🏗️" },
    { id: "cicd", title: "CI/CD, Docker, Git", icon: "⚙️" },
    { id: "network", title: "Сеть, Linux, архитектура", icon: "🌐" },
    { id: "sql", title: "SQL", icon: "🗄️" },
    { id: "systems", title: "Системы и данные", icon: "🧩" },
    { id: "lead", title: "Процессы и лидерство", icon: "🧭" },
    { id: "faang", title: "FAANG и big tech", icon: "🏢" },
  ];
  const LEVELS = [
    { id: "J", title: "Junior" },
    { id: "M", title: "Middle" },
    { id: "S", title: "Senior" },
    { id: "L", title: "Lead" },
  ];

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  // "?> group: Title" or "?> Title" -> { id, group, title } (id совпадает с parseAcademy)
  function lessonRef(raw, group) {
    const m = raw.match(/^([a-z]+): (.+)$/);
    const g = m ? m[1] : group, title = m ? m[2].trim() : raw;
    return { id: "a-" + g + "-" + hash(title), group: g, title };
  }

  function parseQuestions(text, group) {
    const out = [];
    let cur = null, inFence = false;
    for (const line of text.replace(/\r/g, "").split("\n")) {
      if (line.startsWith("```")) inFence = !inFence;
      const m = !inFence && line.match(/^## \[(J|M|S|L)\] (.+)$/);
      if (m) {
        if (cur) out.push(cur);
        cur = { group, level: m[1], q: m[2].trim(), a: [] };
        continue;
      }
      if (cur && !inFence && line.startsWith("?= ")) { cur.right = line.slice(3).trim(); continue; }
      if (cur && !inFence && line.startsWith("?- ")) { (cur.wrong = cur.wrong || []).push(line.slice(3).trim()); continue; }
      if (cur && !inFence && line.startsWith("?> ")) { cur.lesson = line.slice(3).trim(); continue; }
      if (cur) cur.a.push(line);
    }
    if (cur) out.push(cur);
    return out.map((x) => ({
      group: x.group, level: x.level, q: x.q, a: x.a.join("\n").trim(), id: group + "-" + hash(x.q),
      lesson: x.lesson ? lessonRef(x.lesson, group) : null,
      mc: x.right && x.wrong && x.wrong.length >= 3 ? { right: x.right, wrong: x.wrong.slice(0, 3) } : null,
    }));
  }

  function parseTasks(text) {
    const tasks = [];
    let cur = null, section = "desc";
    for (const line of text.replace(/\r/g, "").split("\n")) {
      const head = line.match(/^=== ([\w-]+) \| (.+?) \| (J|M|S|L)\s*$/);
      if (head) {
        if (cur) tasks.push(cur);
        cur = { id: head[1], title: head[2], level: head[3], desc: [], starter: [], tests: [], hint: [], solution: [], code: [], mutants: [] };
        section = "desc";
        continue;
      }
      const sec = line.match(/^--- (starter|tests|hint|solution|code|mutants)\s*$/);
      if (sec && cur) { section = sec[1]; continue; }
      if (cur) cur[section].push(line);
    }
    if (cur) tasks.push(cur);
    const trim = (arr) => arr.join("\n").replace(/^\n+|\s+$/g, "");
    return tasks.map((t) => ({
      id: t.id, title: t.title, level: t.level,
      desc: trim(t.desc), starter: trim(t.starter) + "\n", hint: trim(t.hint), solution: trim(t.solution) + "\n",
      tests: t.tests.map((s) => s.trim()).filter(Boolean),
      kind: t.code.length ? "pytest" : "func",
      code: t.code.length ? trim(t.code) + "\n" : "",
      mutants: parseMutants(t.mutants),
    }));
  }

  // Мутанты: "+++ описание", затем пары "<<< было" / ">>> стало" (замена подстроки)
  function parseMutants(lines) {
    const out = [];
    let cur = null, old = null;
    for (const line of lines) {
      if (line.startsWith("+++ ")) { cur = { desc: line.slice(4).trim(), pairs: [] }; out.push(cur); continue; }
      if (!cur) continue;
      if (line.startsWith("<<< ")) old = line.slice(4);
      else if (line.startsWith(">>> ") || line === ">>>") { cur.pairs.push([old, line.slice(4)]); old = null; }
    }
    return out;
  }

  // Академия: "# Урок: Название", тело урока, затем вопросы "?? текст", варианты "- [ ]"/"- [x]", пояснение "> ..."
  function parseAcademy(text, group) {
    const lessons = [];
    let cur = null, inFence = false, quiz = null;
    for (const line of text.replace(/\r/g, "").split("\n")) {
      if (line.startsWith("```")) inFence = !inFence;
      const head = !inFence && line.match(/^# Урок: (.+)$/);
      if (head) {
        cur = { group, title: head[1].trim(), body: [], quiz: [] };
        lessons.push(cur);
        quiz = null;
        continue;
      }
      if (!cur) continue;
      const q = !inFence && line.match(/^\?\? (.+)$/);
      if (q) { quiz = { q: q[1].trim(), options: [], explain: [] }; cur.quiz.push(quiz); continue; }
      if (quiz) {
        const opt = line.match(/^- \[( |x)\] (.+)$/);
        if (opt) { quiz.options.push({ text: opt[2].trim(), ok: opt[1] === "x" }); continue; }
        if (line.startsWith("> ")) { quiz.explain.push(line.slice(2)); continue; }
        continue;
      }
      cur.body.push(line);
    }
    return lessons.map((l) => ({
      id: "a-" + group + "-" + hash(l.title), group: l.group, title: l.title, body: l.body.join("\n").trim(),
      quiz: l.quiz.map((x) => ({ ...x, explain: x.explain.join(" ") })),
    }));
  }

  async function fetchText(url) {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error(url + ": " + r.status);
    return r.text();
  }

  async function load() {
    const [qTexts, tTexts, tasksText, testingText, glossaryText, aTexts] = await Promise.all([
      Promise.all(GROUPS.map((g) => fetchText(`data/questions/${g.id}.md`))),
      Promise.all(GROUPS.map((g) => fetchText(`data/theory/${g.id}.md`).catch(() => ""))),
      fetchText("data/tasks.md"),
      fetchText("data/testing.md").catch(() => ""),
      fetchText("data/glossary.md").catch(() => ""),
      Promise.all(GROUPS.map((g) => fetchText(`data/academy/${g.id}.md`).catch(() => ""))),
    ]);
    const academy = GROUPS.flatMap((g, i) => parseAcademy(aTexts[i], g.id));
    const questions = GROUPS.flatMap((g, i) => parseQuestions(qTexts[i], g.id));
    const theory = Object.fromEntries(GROUPS.map((g, i) => [g.id, tTexts[i]]));
    const tasks = parseTasks(tasksText).concat(parseTasks(testingText));
    return { questions, theory, tasks, academy, glossary: glossaryText };
  }

  window.DATA = { GROUPS, LEVELS, load, lessonRef, parseQuestions, parseTasks, parseAcademy };
})();
