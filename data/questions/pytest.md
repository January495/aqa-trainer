## [J] Как pytest находит тесты?
По умолчанию ищет файлы `test_*.py` или `*_test.py`, в них функции `test_*` и методы `test_*` в классах `Test*` (без `__init__`). Правила можно поменять в `pytest.ini` / `pyproject.toml` через `python_files`, `python_classes`, `python_functions`.

## [J] Чем `assert` в pytest лучше `self.assertEqual` из unittest?
pytest переписывает `assert` на уровне AST и при падении показывает подробный дифф: значения обеих частей, разницу в списках и словарях. Код короче и читается как обычный Python.

## [J] Что такое фикстура в pytest?
Функция с `@pytest.fixture`, которая готовит данные или ресурсы для теста. Тест получает её, просто указав имя в аргументах. Код после `yield` выполняется как teardown:

```python
@pytest.fixture
def user(api):
    u = api.create_user()
    yield u
    api.delete_user(u.id)
```

## [J] Как запустить только один тест или группу тестов?
`pytest tests/test_login.py::test_valid_login`, `pytest -k "login and not slow"` по подстроке имени, `pytest -m smoke` по маркеру, `pytest --lf` только упавшие в прошлый раз.

## [J] Что такое `pytest.mark.parametrize`?
Запускает один тест с разными наборами данных, каждый набор это отдельный тест в отчёте:

```python
@pytest.mark.parametrize("email, valid", [
    ("a@b.com", True),
    ("no-at-sign", False),
], ids=["valid", "no_at"])
def test_email(email, valid):
    assert is_valid(email) is valid
```

## [J] Как проверить, что код выбрасывает исключение?
```python
with pytest.raises(ValueError, match="negative"):
    withdraw(-10)
```
`match` проверяет текст сообщения регулярным выражением.

## [M] Какие бывают scope у фикстур?
`function` (по умолчанию), `class`, `module`, `package`, `session`. Чем шире scope, тем реже создаётся ресурс, но тем выше риск, что тесты начнут влиять друг на друга через общее состояние. Браузер обычно `session`, контекст и страница `function`.

## [M] Что такое conftest.py?
Файл с фикстурами и хуками, которые автоматически доступны всем тестам в его папке и подпапках без импорта. Может быть несколько conftest на разных уровнях, ближайший переопределяет фикстуры с тем же именем.

## [M] Что делает `autouse=True`?
Фикстура применяется ко всем тестам в зоне видимости без явного запроса. Подходит для сквозных вещей: очистка cookies, логирование, скриншот при падении. Злоупотреблять не стоит: неявные зависимости усложняют понимание теста.

## [M] Как работают маркеры и зачем их регистрировать?
`@pytest.mark.smoke`, `@pytest.mark.skip(reason=...)`, `@pytest.mark.skipif(cond, reason=...)`, `@pytest.mark.xfail`. Свои маркеры регистрируют в конфиге (`markers = smoke: ...`), а с `--strict-markers` опечатка в маркере станет ошибкой, а не молча проигнорированным тестом.

## [M] Чем `skip` отличается от `xfail`?
`skip` вообще не выполняет тест. `xfail` выполняет и ожидает падения: если тест упал, это XFAIL, если неожиданно прошёл, это XPASS (а при `strict=True` уже провал). `xfail` удобен для известного бага с ссылкой на тикет.

## [M] Что такое фабрика фикстур (factory as fixture)?
Фикстура возвращает функцию, которая создаёт объекты с нужными параметрами, и запоминает их для очистки:

```python
@pytest.fixture
def make_user(api):
    created = []
    def _make(**kwargs):
        u = api.create_user(**kwargs)
        created.append(u)
        return u
    yield _make
    for u in created:
        api.delete_user(u.id)
```

## [M] Как параметризовать фикстуру?
`@pytest.fixture(params=["chromium", "firefox"])` и `request.param` внутри. Все тесты, использующие фикстуру, запустятся для каждого значения. Есть ещё косвенная параметризация: `parametrize(..., indirect=True)` передаёт значения в фикстуру.

## [M] Как запускать тесты параллельно?
Плагин `pytest-xdist`: `pytest -n auto` или `-n 4`. Тесты распределяются по процессам-воркерам. Требования: тесты независимы, нет общих изменяемых данных, уникальные тестовые сущности. `--dist loadscope` группирует тесты по модулю или классу на одном воркере.

## [M] Что делает фикстура `monkeypatch`?
Временно подменяет атрибуты, переменные окружения, элементы словарей, и откатывает всё после теста:

```python
def test_env(monkeypatch):
    monkeypatch.setenv("ENV", "stage")
    monkeypatch.setattr("app.client.get", lambda *a: FakeResp())
```

## [M] Какие встроенные фикстуры pytest вы знаете?
`tmp_path` (временная папка), `monkeypatch`, `capsys`/`capfd` (перехват вывода), `caplog` (логи), `request` (информация о текущем тесте), `pytestconfig`. Плагин pytest-playwright добавляет `page`, `context`, `browser`, `browser_name`, `playwright`.

## [S] Что такое хуки pytest? Приведите пример полезного хука.
Функции с именами `pytest_*` в conftest или плагине, которые вызываются на этапах работы pytest. Классический пример: сделать скриншот при падении теста.

```python
@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    outcome = yield
    rep = outcome.get_result()
    if rep.when == "call" and rep.failed:
        page = item.funcargs.get("page")
        if page:
            page.screenshot(path=f"artifacts/{item.name}.png")
```
Ещё полезные: `pytest_addoption` (свои CLI-флаги), `pytest_collection_modifyitems` (фильтрация и сортировка тестов), `pytest_configure`.

## [S] Как добавить свой параметр командной строки?
```python
def pytest_addoption(parser):
    parser.addoption("--env", default="stage")

@pytest.fixture(scope="session")
def env(pytestconfig):
    return pytestconfig.getoption("--env")
```

## [S] Как работать с session-фикстурами при pytest-xdist?
Каждый воркер это отдельный процесс, поэтому session-фикстура создаётся в каждом воркере отдельно. Если ресурс должен создаваться один раз на весь прогон (например, общий тестовый тенант), используют файловую блокировку (`filelock`) и `tmp_path_factory.getbasetemp().parent` как общую папку, или выносят подготовку в шаг CI перед тестами.

## [S] Как устроен порядок выполнения и teardown фикстур?
Фикстуры создаются в порядке зависимостей и scope (сначала шире), teardown выполняется в обратном порядке. Если setup фикстуры упал, тест помечается как error, а не failed. `request.addfinalizer` позволяет регистрировать очистку, если `yield` неудобен.

## [L] Как организовать отчётность для команды и менеджмента?
Allure (`allure-pytest`) с шагами, вложениями (скриншоты, трейсы Playwright, логи запросов), историей и категориями дефектов. Публикация отчёта из CI на постоянный URL. Для менеджмента дашборд с трендами: процент прохождения, стабильность (flaky rate), время прогона, покрытие критичных сценариев. Уведомления в Slack только с полезной сводкой, а не на каждый прогон.
