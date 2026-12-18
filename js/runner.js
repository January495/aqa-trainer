// Управление воркером Python: загрузка, запуск тестов, таймаут на бесконечные циклы
(function () {
  const BASE = window.PYODIDE_URL || "https://cdn.jsdelivr.net/npm/pyodide@314.0.8/";
  const RUN_TIMEOUT = 8000;
  const PYTEST_TIMEOUT = 30000;
  let worker = null, ready = false, seq = 0;
  const pending = new Map();

  function spawn() {
    worker = new Worker("js/py-worker.js", { type: "module" });
    ready = false;
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === "ready") { ready = true; return; }
      const p = pending.get(m.id);
      if (!p) return;
      if (m.type === "started") { p.onStart && p.onStart(); p.armTimeout(); return; }
      pending.delete(m.id);
      clearTimeout(p.timer);
      if (m.type === "result") p.resolve(m.result);
      else p.reject(new Error(m.error));
    };
    worker.onerror = (e) => {
      for (const [, p] of pending) { clearTimeout(p.timer); p.reject(new Error(e.message || "Ошибка воркера")); }
      pending.clear();
    };
  }

  function run(code, tests, onStart) {
    return call({ type: "run", code, tests }, RUN_TIMEOUT, onStart);
  }

  // Тесты пользователя (pytest) против кода и мутантов
  function runPytest(app, code, mutants, onStart) {
    return call({ type: "pytest", app, code, mutants }, PYTEST_TIMEOUT, onStart);
  }

  function call(payload, limit, onStart) {
    if (!worker) spawn();
    const id = ++seq;
    return new Promise((resolve, reject) => {
      const p = { resolve, reject, onStart, timer: null };
      p.armTimeout = () => {
        p.timer = setTimeout(() => {
          pending.delete(id);
          worker.terminate();
          worker = null;
          reject(new Error(`Код выполнялся дольше ${limit / 1000} с. Похоже на бесконечный цикл. Python будет перезапущен.`));
        }, limit);
      };
      pending.set(id, p);
      worker.postMessage({ ...payload, id, baseUrl: BASE });
    });
  }

  function warmup() {
    if (!worker) spawn();
    if (!ready) worker.postMessage({ type: "warmup", baseUrl: BASE });
  }

  window.RUNNER = { run, runPytest, warmup, get ready() { return ready; } };
})();
