## Установка
```bash
pip install pytest-playwright
playwright install --with-deps chromium
pytest --headed --browser chromium --slowmo 200
```

## Иерархия
`Playwright` → `Browser` (процесс, дорого) → `BrowserContext` (изолированный профиль, дёшево) → `Page` (вкладка). Новый контекст на каждый тест даёт изоляцию.

## Локаторы (по приоритету)
```python
page.get_by_role("button", name="Войти")
page.get_by_label("Email")
page.get_by_placeholder("Поиск")
page.get_by_text("Добро пожаловать")
page.get_by_test_id("submit")
page.locator("css=.card >> text=Заказ")  # крайний случай
```
Фильтры и цепочки:
```python
page.get_by_role("row").filter(has_text="Egor").get_by_role("button", name="Удалить")
page.get_by_role("listitem").filter(has=page.get_by_text("Активен"))
```
Strict mode: действие над локатором, нашедшим несколько элементов, падает.

## Автоожидание
Перед действием Playwright ждёт: attached, visible, stable, receives events, enabled (и editable для ввода).

## Web-first assertions
```python
from playwright.sync_api import expect
expect(page).to_have_url(re.compile("/dashboard"))
expect(page.get_by_role("alert")).to_have_text("Сохранено")
expect(page.get_by_role("row")).to_have_count(5)
expect(locator).to_be_visible() / to_be_hidden() / to_be_enabled()
expect(locator).to_have_value("qa") / to_have_attribute("href", "/x")
```
Ретраятся до таймаута (5 с по умолчанию). Обычный `assert` проверяет один раз.

## События
```python
with page.expect_response("**/api/save") as r:
    page.get_by_role("button", name="Сохранить").click()

with context.expect_page() as p:       # новая вкладка
    page.get_by_text("Открыть").click()

with page.expect_download() as d:
    page.get_by_text("Скачать").click()

page.once("dialog", lambda dlg: dlg.accept())
```

## Сеть
```python
page.route("**/api/orders", lambda route: route.fulfill(json={"items": []}))
page.route("**/*.{png,jpg}", lambda route: route.abort())
```

## Авторизация один раз
```python
context.storage_state(path="auth.json")
browser.new_context(storage_state="auth.json")
```

## Отладка
- `PWDEBUG=1 pytest -k test_x` или `page.pause()` открывает Inspector.
- `--tracing retain-on-failure`, затем `playwright show-trace trace.zip`.
- `--video retain-on-failure`, `--screenshot only-on-failure`.
- `playwright codegen URL` записывает действия.

## API
```python
api = playwright.request.new_context(base_url=URL)
resp = api.post("/users", data={"name": "qa"})
assert resp.ok
```
