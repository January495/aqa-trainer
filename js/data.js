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
      if (cur) cur.a.push(line);
    }
    if (cur) out.push(cur);
    return out.map((x) => ({ ...x, a: x.a.join("\n").trim(), id: group + "-" + hash(x.q) }));
  }

  function parseTasks(text) {
    const tasks = [];
    let cur = null, section = "desc";
    for (const line of text.replace(/\r/g, "").split("\n")) {
      const head = line.match(/^=== ([\w-]+) \| (.+?) \| (J|M|S|L)\s*$/);
      if (head) {
        if (cur) tasks.push(cur);
        cur = { id: head[1], title: head[2], level: head[3], desc: [], starter: [], tests: [], hint: [], solution: [] };
        section = "desc";
        continue;
      }
      const sec = line.match(/^--- (starter|tests|hint|solution)\s*$/);
      if (sec && cur) { section = sec[1]; continue; }
      if (cur) cur[section].push(line);
    }
    if (cur) tasks.push(cur);
    const trim = (arr) => arr.join("\n").replace(/^\n+|\s+$/g, "");
    return tasks.map((t) => ({
      id: t.id, title: t.title, level: t.level,
      desc: trim(t.desc), starter: trim(t.starter) + "\n", hint: trim(t.hint), solution: trim(t.solution) + "\n",
      tests: t.tests.map((s) => s.trim()).filter(Boolean),
    }));
  }

  async function fetchText(url) {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error(url + ": " + r.status);
    return r.text();
  }

  async function load() {
    const [qTexts, tTexts, tasksText] = await Promise.all([
      Promise.all(GROUPS.map((g) => fetchText(`data/questions/${g.id}.md`))),
      Promise.all(GROUPS.map((g) => fetchText(`data/theory/${g.id}.md`).catch(() => ""))),
      fetchText("data/tasks.md"),
    ]);
    const questions = GROUPS.flatMap((g, i) => parseQuestions(qTexts[i], g.id));
    const theory = Object.fromEntries(GROUPS.map((g, i) => [g.id, tTexts[i]]));
    const tasks = parseTasks(tasksText);
    return { questions, theory, tasks };
  }

  window.DATA = { GROUPS, LEVELS, load, parseQuestions, parseTasks };
})();
