# Запуск pytest-тестов пользователя против кода и его "мутантов".
# Используется в браузере (Pyodide) и в локальной проверке контента.
import sys, io, os, json, shutil, importlib, traceback

WORK = "/tmp/aqa_work"


def _run_pytest(app_code, test_code):
    import pytest
    sys.dont_write_bytecode = True
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK)
    with open(os.path.join(WORK, "app.py"), "w", encoding="utf-8") as f:
        f.write(app_code)
    with open(os.path.join(WORK, "test_app.py"), "w", encoding="utf-8") as f:
        f.write(test_code)
    for m in ("app", "test_app", "conftest"):
        sys.modules.pop(m, None)
    importlib.invalidate_caches()

    class Collector:
        def __init__(self):
            self.items, self.errors = [], []

        def pytest_runtest_logreport(self, report):
            if report.when == "call" or report.failed:
                name = report.nodeid.split("::", 1)[-1]
                if report.when != "call":
                    name += f" ({report.when})"
                self.items.append({"name": name, "ok": report.passed,
                                   "msg": "" if report.passed else report.longreprtext[-1500:]})

        def pytest_collectreport(self, report):
            if report.failed:
                self.errors.append(report.longreprtext[-2500:])

    col = Collector()
    out = io.StringIO()
    old = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    try:
        pytest.main([WORK, "-q", "-p", "no:cacheprovider", "--capture=sys", "--tb=short",
                     "-W", "ignore", "--rootdir", WORK], plugins=[col])
    finally:
        sys.stdout, sys.stderr = old
    return col, out.getvalue()


def apply_mutant(code, pairs):
    for old, new in pairs:
        if old not in code:
            raise ValueError("мутант не применился: " + old)
        code = code.replace(old, new, 1)
    return code


def __aqa_pytest(app_code, test_code, mutants_json):
    mutants = json.loads(mutants_json)
    res = {"error": None, "tests": [], "mutants": [], "stdout": ""}
    try:
        compile(test_code, "test_app.py", "exec")
    except SyntaxError:
        res["error"] = "".join(traceback.format_exception_only(*sys.exc_info()[:2]))
        return json.dumps(res)
    col, out = _run_pytest(app_code, test_code)
    res["stdout"] = out[-3000:]
    if col.errors:
        res["error"] = col.errors[0]
        return json.dumps(res)
    res["tests"] = col.items
    if not col.items:
        res["error"] = "Не найдено ни одного теста. Имя функции должно начинаться с test_"
        return json.dumps(res)
    if all(t["ok"] for t in col.items):
        for m in mutants:
            c, _ = _run_pytest(apply_mutant(app_code, m["pairs"]), test_code)
            failed = [t["name"] for t in c.items if not t["ok"]]
            res["mutants"].append({"desc": m["desc"], "killed": bool(failed or c.errors), "by": failed[:3]})
    return json.dumps(res)
