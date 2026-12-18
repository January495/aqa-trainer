// Минимальный рендер Markdown: заголовки, абзацы, списки, таблицы, блоки кода, inline code, жирный.
(function () {
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const PY_KW = new Set(("False None True and as assert async await break class continue def del elif else except finally for from " +
    "global if import in is lambda nonlocal not or pass raise return try while with yield self").split(" "));

  // Простая подсветка Python: строки, комментарии, ключевые слова, числа, вызовы функций.
  function highlight(code, lang) {
    if (lang && !["python", "py", ""].includes(lang)) return esc(code);
    const re = /("""[\s\S]*?"""|'''[\s\S]*?'''|[rbfu]*"(?:\\.|[^"\\\n])*"|[rbfu]*'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b(?=\s*\()|\b([A-Za-z_]\w*)\b/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index));
      const [t, str, com, num, fn, word] = m;
      if (str) out += `<span class="str">${esc(t)}</span>`;
      else if (com) out += `<span class="com">${esc(t)}</span>`;
      else if (num) out += `<span class="num">${t}</span>`;
      else if (fn) out += PY_KW.has(fn) ? `<span class="kw">${fn}</span>` : `<span class="fn">${fn}</span>`;
      else if (word) out += PY_KW.has(word) ? `<span class="kw">${word}</span>` : word;
      last = m.index + t.length;
    }
    return out + esc(code.slice(last));
  }

  function inline(s) {
    const parts = s.split(/(`[^`]+`)/g);
    return parts.map((p) => {
      if (p.startsWith("`") && p.endsWith("`") && p.length > 1) return `<code>${esc(p.slice(1, -1))}</code>`;
      return esc(p).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
    }).join("");
  }

  function render(src) {
    const lines = src.replace(/\r/g, "").split("\n");
    let html = "", i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (line.startsWith("```")) {
        const lang = line.slice(3).trim();
        const buf = [];
        i++;
        while (i < lines.length && !lines[i].startsWith("```")) buf.push(lines[i++]);
        i++;
        html += `<pre><code>${highlight(buf.join("\n"), lang)}</code></pre>`;
        continue;
      }
      if (/^###\s/.test(line)) { html += `<h3>${inline(line.slice(4))}</h3>`; i++; continue; }
      if (/^##\s/.test(line)) { html += `<h2>${inline(line.slice(3))}</h2>`; i++; continue; }
      if (line.startsWith("|")) {
        const rows = [];
        while (i < lines.length && lines[i].startsWith("|")) rows.push(lines[i++]);
        const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        const head = cells(rows[0]);
        const body = rows.slice(1).filter((r) => !/^\|[\s\-:|]+\|?$/.test(r.trim()));
        html += "<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>" +
          body.map((r) => "<tr>" + cells(r).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>").join("") + "</tbody></table>";
        continue;
      }
      if (/^\s*[-*]\s/.test(line) || /^\s*\d+\.\s/.test(line)) {
        const ordered = /^\s*\d+\.\s/.test(line);
        const items = [];
        while (i < lines.length && (ordered ? /^\s*\d+\.\s/ : /^\s*[-*]\s/).test(lines[i])) {
          items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s/, ""));
          i++;
        }
        const tag = ordered ? "ol" : "ul";
        html += `<${tag}>` + items.map((t) => `<li>${inline(t)}</li>`).join("") + `</${tag}>`;
        continue;
      }
      if (!line.trim()) { i++; continue; }
      const buf = [lines[i++]];
      while (i < lines.length && lines[i].trim() && !/^(```|##|\||\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])) buf.push(lines[i++]);
      html += `<p>${inline(buf.join(" "))}</p>`;
    }
    return html;
  }

  window.MD = { render, esc, highlight };
})();
