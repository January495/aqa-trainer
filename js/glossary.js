// Глоссарий: термины в текстах становятся кликабельными, по тапу открывается подсказка
(function () {
  let terms = [], byId = {}, re = null, aliasToId = new Map(), prefixes = [], strict = new Map();

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  // ## Заголовок
  // aliases: a, b, фикстур*      (необязательно; * = любое окончание)
  // lesson: group: Название урока (необязательно)
  // текст объяснения в Markdown
  function parse(text) {
    const out = [];
    let cur = null, inFence = false;
    for (const line of text.replace(/\r/g, "").split("\n")) {
      if (line.startsWith("```")) inFence = !inFence;
      const m = !inFence && line.match(/^## (.+)$/);
      if (m) { cur = { title: m[1].trim(), aliases: [], lesson: null, body: [] }; out.push(cur); continue; }
      if (!cur) continue;
      if (!inFence && !cur.body.length && line.startsWith("aliases:")) {
        cur.aliases = line.slice(8).split(",").map((s) => s.trim()).filter(Boolean); continue;
      }
      if (!inFence && !cur.body.length && line.startsWith("lesson:")) { cur.lesson = line.slice(7).trim(); continue; }
      cur.body.push(line);
    }
    return out.map((t) => ({
      id: "t" + hash(t.title), title: t.title, body: t.body.join("\n").trim(),
      aliases: t.aliases.length ? t.aliases : [t.title.replace(/\s*\(.*\)$/, "")],
      lesson: t.lesson,
    }));
  }

  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  function init(text) {
    terms = parse(text);
    ensureSheet();
    byId = Object.fromEntries(terms.map((t) => [t.id, t]));
    aliasToId = new Map(); prefixes = []; strict = new Map();
    const parts = [];
    for (const t of terms) for (const a of t.aliases) {
      if (a.includes("*")) {
        const pat = a.split("*").map(escRe).join("[\\p{L}]*");
        prefixes.push([new RegExp("^" + pat + "$", "iu"), t.id, a.length]);
        parts.push(pat);
      } else {
        aliasToId.set(a.toLowerCase(), t.id);
        if (/^[A-Z0-9\/-]{2,5}$/.test(a)) strict.set(a.toLowerCase(), a); // короткие аббревиатуры: только точный регистр
        parts.push(escRe(a));
      }
    }
    prefixes.sort((a, b) => b[2] - a[2]);
    parts.sort((a, b) => b.length - a.length);
    re = parts.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(${parts.join("|")})(?![\\p{L}\\p{N}_])`, "giu") : null;
    return terms;
  }

  function idFor(word) {
    const w = word.toLowerCase();
    if (aliasToId.has(w)) return strict.has(w) && strict.get(w) !== word ? null : aliasToId.get(w);
    for (const [rx, id] of prefixes) if (rx.test(word)) return id;
    return null;
  }

  const SKIP = new Set(["CODE", "PRE", "A", "BUTTON", "H1", "H2", "H3", "TEXTAREA", "INPUT"]);

  // Размечает термины внутри элемента. Каждый термин подсвечивается один раз на абзац.
  function link(root, exceptId) {
    if (!re) return;
    const seen = new Set(exceptId ? [exceptId] : []);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(n) {
        for (let p = n.parentNode; p && p !== root; p = p.parentNode) if (SKIP.has(p.nodeName) || (p.classList && p.classList.contains("term"))) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    let block = null;
    for (const node of nodes) {
      // термин подсвечивается один раз на абзац (прямой потомок root)
      let top = node;
      while (top.parentNode && top.parentNode !== root) top = top.parentNode;
      if (top !== block) { block = top; seen.clear(); if (exceptId) seen.add(exceptId); }
      const text = node.nodeValue;
      re.lastIndex = 0;
      let m, last = 0, frag = null;
      while ((m = re.exec(text))) {
        const id = idFor(m[1]);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        const b = document.createElement("button");
        b.className = "term"; b.dataset.term = id; b.textContent = m[1];
        frag.appendChild(b);
        last = m.index + m[1].length;
      }
      if (frag) {
        frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      }
    }
  }

  // ---------- Подсказка (нижняя шторка) ----------
  let sheet = null;
  function ensureSheet() {
    if (sheet) return sheet;
    sheet = document.createElement("div");
    sheet.className = "term-sheet";
    sheet.hidden = true;
    document.body.appendChild(sheet);
    document.addEventListener("click", (e) => {
      const b = e.target.closest(".term");
      if (b) { e.preventDefault(); e.stopPropagation(); show(b.dataset.term); return; }
      if (!sheet.hidden && !e.target.closest(".term-sheet")) hide();
    }, true);
    window.addEventListener("hashchange", hide);
    return sheet;
  }

  function show(id) {
    const t = byId[id];
    if (!t) return;
    const s = ensureSheet();
    const lessonHref = t.lesson && window.GLOSSARY.lessonHref ? window.GLOSSARY.lessonHref(t.lesson) : null;
    s.innerHTML = `
      <div class="spread"><b class="term-title">${MD.esc(t.title)}</b><button class="btn sm ghost" data-close>✕</button></div>
      <div class="md">${MD.render(t.body)}</div>
      <div class="row mt">
        ${lessonHref ? `<a class="btn sm" href="${lessonHref}">📖 Урок</a>` : ""}
        <a class="btn sm ghost" href="#/glossary/${t.id}">Все термины</a>
      </div>`;
    link(s.querySelector(".md"), id);
    s.querySelector("[data-close]").onclick = hide;
    s.hidden = false;
    s.scrollTop = 0;
  }
  function hide() { if (sheet) sheet.hidden = true; }

  window.GLOSSARY = { init, link, show, hide, get terms() { return terms; }, byId: (id) => byId[id], lessonHref: null };
})();
