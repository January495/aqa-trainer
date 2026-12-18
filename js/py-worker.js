// Module Web Worker: Python (Pyodide) прямо в браузере
let pyodide = null;
let runFn = null;
let loading = null;
let pytestFn = null;
let pytestLoading = null;

function ensurePytest() {
  if (!pytestLoading) {
    pytestLoading = (async () => {
      await pyodide.loadPackage("pytest");
      const src = await (await fetch(new URL("pytest_harness.py", import.meta.url))).text();
      pyodide.runPython(src);
      pytestFn = pyodide.globals.get("__aqa_pytest");
    })();
  }
  return pytestLoading;
}

function ensure(baseUrl) {
  if (!loading) {
    loading = (async () => {
      const { loadPyodide } = await import(baseUrl + "pyodide.mjs");
      pyodide = await loadPyodide({ indexURL: baseUrl });
      pyodide.runPython(HARNESS);
      runFn = pyodide.globals.get("__aqa_run");
      self.postMessage({ type: "ready" });
    })();
  }
  return loading;
}

const HARNESS = `
import sys, io, json, traceback

def __aqa_run(code, tests):
    out = io.StringIO()
    old = sys.stdout
    sys.stdout = out
    res = {"tests": [], "error": None}
    g = {"__name__": "__main__"}
    try:
        try:
            exec(compile(code, "solution.py", "exec"), g)
        except SyntaxError:
            res["error"] = "".join(traceback.format_exception_only(*sys.exc_info()[:2]))
            return json.dumps(res)
        except BaseException:
            res["error"] = traceback.format_exc()
            return json.dumps(res)
        for line in tests:
            expr, _, exp = line.rpartition(" ==> ")
            item = {"expr": expr, "expected": exp, "ok": False, "got": ""}
            try:
                if exp.startswith("RAISES "):
                    name = exp[7:].strip()
                    try:
                        val = eval(expr, g)
                        item["got"] = "без исключения, вернула " + repr(val)
                    except Exception as e:
                        item["got"] = type(e).__name__ + ": " + str(e)
                        item["ok"] = type(e).__name__ == name
                else:
                    expected = eval(exp, g)
                    val = eval(expr, g)
                    item["got"] = repr(val)
                    item["ok"] = (val == expected) and (type(val) is type(expected) or not isinstance(expected, bool))
            except Exception as e:
                tb = traceback.extract_tb(e.__traceback__)
                where = ""
                for fr in tb:
                    if fr.filename == "solution.py":
                        where = f" (строка {fr.lineno})"
                item["got"] = type(e).__name__ + ": " + str(e) + where
            res["tests"].append(item)
    finally:
        sys.stdout = old
        res["stdout"] = out.getvalue()[-5000:]
    return json.dumps(res)
`;

self.onmessage = async (e) => {
  const msg = e.data;
  try {
    await ensure(msg.baseUrl);
    if (msg.type === "run") {
      self.postMessage({ type: "started", id: msg.id });
      const json = runFn(msg.code, pyodide.toPy(msg.tests));
      self.postMessage({ type: "result", id: msg.id, result: JSON.parse(json) });
    } else if (msg.type === "pytest") {
      await ensurePytest();
      self.postMessage({ type: "started", id: msg.id });
      const json = pytestFn(msg.app, msg.code, JSON.stringify(msg.mutants));
      self.postMessage({ type: "result", id: msg.id, result: JSON.parse(json) });
    }
  } catch (err) {
    self.postMessage({ type: "fatal", id: msg.id, error: String(err && err.message || err) });
  }
};
