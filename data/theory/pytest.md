## Запуск
```bash
pytest                          # всё
pytest tests/test_login.py::test_ok
pytest -k "login and not slow"  # по имени
pytest -m smoke                 # по маркеру
pytest --lf                     # упавшие в прошлый раз
pytest -x                       # стоп на первом падении
pytest -n auto                  # параллельно (xdist)
pytest --durations=10           # самые медленные
pytest -s -v                    # вывод print и подробно
```

## Фикстуры
```python
@pytest.fixture(scope="session")
def api_client(settings):
    client = ApiClient(settings.base_url, token=settings.token)
    yield client
    client.close()
```
- scope: `function` → `class` → `module` → `package` → `session`.
- Код после `yield` это teardown, выполняется в обратном порядке.
- `conftest.py` делает фикстуры доступными без импорта.
- `autouse=True` применяет ко всем тестам в зоне видимости.
- Фабрика фикстур возвращает функцию-создатель и чистит созданное.

## Параметризация
```python
@pytest.mark.parametrize("a, b, expected", [
    (1, 2, 3),
    pytest.param(0, 0, 0, id="zeros"),
    pytest.param(-1, 1, 0, marks=pytest.mark.xfail(reason="BUG-123")),
])
def test_sum(a, b, expected):
    assert a + b == expected
```

## Маркеры
`skip`, `skipif`, `xfail(strict=True)`, `parametrize`, `usefixtures`, свои маркеры регистрируются в `pyproject.toml`:
```toml
[tool.pytest.ini_options]
markers = ["smoke: быстрые проверки", "regress: полный регресс"]
addopts = "--strict-markers"
```

## Хуки
| Хук | Зачем |
|---|---|
| `pytest_addoption` | свои флаги CLI (`--env`) |
| `pytest_configure` | настройка при старте |
| `pytest_collection_modifyitems` | фильтр и сортировка тестов |
| `pytest_runtest_makereport` | скриншот при падении |

## Встроенные фикстуры
`tmp_path`, `monkeypatch`, `capsys`, `caplog`, `request`, `pytestconfig`.

## Полезные плагины
pytest-xdist, pytest-playwright, pytest-rerunfailures, pytest-timeout, allure-pytest, pytest-split, pytest-randomly (ловит зависимость от порядка).
