## [J] Что такое Playwright и чем он отличается от Selenium?
Фреймворк от Microsoft для автоматизации Chromium, Firefox и WebKit через один API. Главные отличия от Selenium: работает через собственный протокол напрямую с браузером (а не через WebDriver), встроенное автоожидание элементов, изоляция через browser context, перехват сети, трейсы, кодоген, встроенный API-клиент. Поддерживает Python, JS/TS, Java, .NET.

## [J] Как установить Playwright для Python и запустить первый тест?
```bash
pip install pytest-playwright
playwright install --with-deps chromium
pytest --headed --browser chromium
```
```python
from playwright.sync_api import Page, expect

def test_title(page: Page):
    page.goto("https://example.com")
    expect(page).to_have_title("Example Domain")
```

## [J] Что такое Browser, BrowserContext и Page?
`Browser` это запущенный процесс браузера (дорого создавать). `BrowserContext` это изолированная сессия, как профиль инкогнито: свои cookies, localStorage, кеш (дёшево). `Page` это вкладка внутри контекста. Обычно один браузер на прогон и новый контекст на каждый тест, это даёт изоляцию без затрат на запуск браузера.

## [J] Какие локаторы рекомендует Playwright?
В порядке приоритета: `get_by_role` (по роли и доступному имени), `get_by_label`, `get_by_placeholder`, `get_by_text`, `get_by_alt_text`, `get_by_title`, `get_by_test_id`. CSS и XPath допустимы, но хрупче. Пользовательские локаторы отражают то, как человек видит страницу, и переживают рефакторинг вёрстки.

## [J] Что такое автоожидание (auto-waiting)?
Перед действием Playwright сам ждёт, пока элемент станет actionable: прикреплён к DOM, видим, стабилен (не анимируется), получает события (не перекрыт), доступен (enabled), для ввода ещё и editable. Поэтому явные `sleep` не нужны.

## [J] Как сделать скриншот?
`page.screenshot(path="page.png", full_page=True)` для страницы, `page.locator("#chart").screenshot(path="chart.png")` для элемента. В pytest-playwright есть флаг `--screenshot only-on-failure`.

## [J] Что такое codegen?
`playwright codegen https://site.com` открывает браузер и записывает действия в код с рекомендуемыми локаторами. Полезен для быстрого поиска локатора, но сгенерированный код не готов для фреймворка: нет Page Object, нет проверок, данные захардкожены.

## [J] Чем `locator.click()` отличается от `page.click(selector)`?
`page.click(selector)` старый API на селекторах. Локаторы (`page.locator(...)`, `get_by_*`) ленивые: элемент ищется заново при каждом действии, поэтому нет stale element. Рекомендуется всегда использовать локаторы.

## [M] Что такое web-first assertions (`expect`)?
`expect(locator).to_be_visible()`, `to_have_text`, `to_have_count`, `to_have_url` и т.д. Они ретраятся до таймаута (по умолчанию 5 секунд), пока условие не выполнится. Обычный `assert locator.is_visible()` проверяет один раз, мгновенно, и даёт флаки.

```python
# плохо
assert page.locator(".toast").inner_text() == "Сохранено"
# хорошо
expect(page.locator(".toast")).to_have_text("Сохранено")
```

## [M] Что такое strict mode у локаторов?
Если локатор нашёл больше одного элемента, действие (`click`, `fill`) упадёт с ошибкой strict mode violation. Это защищает от клика не по тому элементу. Решения: уточнить локатор, использовать `filter(has_text=...)`, цепочку от родителя, или явно `first`, `nth(i)` (последнее только когда порядок действительно важен).

## [M] Как фильтровать и комбинировать локаторы?
```python
row = page.get_by_role("row").filter(has_text="Egor")
row.get_by_role("button", name="Удалить").click()

page.get_by_role("listitem").filter(has=page.get_by_text("Активен"))
page.get_by_role("button").and_(page.get_by_title("Сохранить"))
page.get_by_text("Логин").or_(page.get_by_text("Login"))
```

## [M] Как работать с iframe?
`page.frame_locator("#payment").get_by_label("Номер карты").fill("4242...")`. Также `page.frame(name=...)` для объекта Frame. Через `locator.content_frame` можно перейти от локатора iframe к его содержимому.

## [M] Как обработать новую вкладку или всплывающее окно?
```python
with context.expect_page() as new_page_info:
    page.get_by_text("Открыть в новой вкладке").click()
new_page = new_page_info.value
new_page.wait_for_load_state()
```
Для `window.open` из страницы можно использовать `page.expect_popup()`.

## [M] Как обработать alert, confirm, prompt?
По умолчанию Playwright автоматически закрывает диалоги (dismiss). Чтобы обработать:

```python
page.once("dialog", lambda d: d.accept())
page.get_by_role("button", name="Удалить").click()
```
Обработчик надо повесить до действия, которое вызывает диалог.

## [M] Как загрузить и скачать файл?
Загрузка: `page.get_by_label("Файл").set_input_files("report.pdf")`. Скачивание:

```python
with page.expect_download() as d:
    page.get_by_text("Скачать").click()
d.value.save_as("downloads/" + d.value.suggested_filename)
```

## [M] Как перехватить или замокать сетевой запрос?
```python
def handle(route):
    route.fulfill(status=200, json={"items": []})

page.route("**/api/orders*", handle)
```
Также `route.abort()` (например, блокировать картинки и аналитику), `route.continue_(headers=...)`, `route.fetch()` для модификации реального ответа. Применение: пустые состояния, ошибки 500, медленный бэкенд, изоляция UI-теста от нестабильных сервисов.

## [M] Как дождаться ответа API после действия?
```python
with page.expect_response(lambda r: "/api/save" in r.url and r.status == 200) as resp:
    page.get_by_role("button", name="Сохранить").click()
assert resp.value.json()["id"]
```
Это лучше, чем `wait_for_timeout`, и заодно проверяет контракт.

## [M] Как переиспользовать авторизацию между тестами?
Залогиниться один раз (лучше через API), сохранить состояние: `context.storage_state(path="auth.json")`. Затем создавать контексты с `browser.new_context(storage_state="auth.json")`. В pytest-playwright можно переопределить фикстуру `browser_context_args`. Для разных ролей держат несколько файлов состояния.

## [M] Что такое Trace Viewer и когда его использовать?
Трейс записывает каждое действие со снимком DOM до и после, скриншоты, сетевые запросы, консоль и исходник. `--tracing retain-on-failure` в pytest-playwright, открыть: `playwright show-trace trace.zip` или trace.playwright.dev. Главный инструмент для разбора падений в CI, где нельзя посмотреть глазами.

## [M] Чем `fill` отличается от `press_sequentially` (ранее `type`)?
`fill` очищает поле и устанавливает значение сразу, одним событием input. `press_sequentially` печатает посимвольно с событиями клавиатуры, нужен для полей с автодополнением, масками и обработчиками keydown. `fill` быстрее, использовать по умолчанию.

## [M] Как настроить таймауты в Playwright?
`page.set_default_timeout(ms)` для действий, `page.set_default_navigation_timeout(ms)` для навигации, `expect.set_options(timeout=...)` или аргумент `timeout=` в конкретном `expect`. Таймаут pytest на весь тест задаётся отдельно (`pytest-timeout`). Увеличивать таймауты глобально, чтобы «починить» флаки, плохая идея.

## [M] Как запускать тесты в разных браузерах и на мобильных устройствах?
`pytest --browser chromium --browser firefox --browser webkit`. Эмуляция устройства: `--device "iPhone 13"` или `browser.new_context(**playwright.devices["Pixel 7"])`. Эмуляция не заменяет реальное устройство полностью, но покрывает viewport, user agent, touch, DPR.

## [M] Как в Playwright делать API-запросы?
```python
def test_api(playwright):
    ctx = playwright.request.new_context(base_url="https://api.site.com",
        extra_http_headers={"Authorization": f"Bearer {token}"})
    resp = ctx.get("/users/1")
    assert resp.ok
    assert resp.json()["name"] == "Egor"
```
`page.request` делит cookies с контекстом браузера. Удобно подготавливать данные через API, а проверять через UI.

## [S] Как бы вы боролись с флаки-тестами в Playwright?
1. Собрать данные: ретраи с `--reruns` только для диагностики, трейсы `retain-on-failure`, статистика падений по тестам.
2. Типичные причины: `sleep` и проверки без ретрая (`assert x.is_visible()`), зависимость тестов друг от друга, общие данные при параллельном запуске, гонки с сетью, анимации, нестабильное окружение.
3. Лечение: web-first assertions, ожидание ответа API, уникальные тестовые данные, изоляция контекста, моки внешних сервисов, отключение анимаций.
4. Процесс: карантин с тикетом и сроком, а не вечный skip.

## [S] Как вы бы построили Page Object в Playwright на Python?
```python
class LoginPage:
    def __init__(self, page: Page):
        self.page = page
        self.email = page.get_by_label("Email")
        self.password = page.get_by_label("Пароль")
        self.submit = page.get_by_role("button", name="Войти")

    def open(self):
        self.page.goto("/login")
        return self

    def login(self, email, password):
        self.email.fill(email)
        self.password.fill(password)
        self.submit.click()
```
Принципы: локаторы и действия в странице, проверки в тестах (или отдельные методы `expect_*`), компоненты (хедер, таблица) отдельными классами, страницы отдаются через фикстуры.

## [S] Как отладить тест, который падает только в CI?
Трейсы и видео из артефактов CI, сравнить окружение: headless vs headed, размер окна, шрифты и локаль, таймзона, ресурсы машины, параллельность, данные. Повторить локально в том же Docker-образе (`mcr.microsoft.com/playwright/python`). `PWDEBUG=1` и `page.pause()` для пошаговой отладки локально. Часто причина в скорости: в CI медленнее, и вылезают гонки.

## [S] Как организовать визуальное тестирование?
В Python нет встроенного `toHaveScreenshot` как в JS, поэтому используют плагины (`pytest-playwright-visual`, сравнение через Pillow/pixelmatch) или внешние сервисы (Applitools, Percy). Правила: стабильное окружение (Docker), маскирование динамических зон (даты, аватарки), отключение анимаций, порог различий, эталоны хранятся в репозитории и обновляются осознанно.

## [S] Как ускорить прогон большого набора UI-тестов?
Параллельность (`pytest -n auto`), шардирование по машинам в CI, логин через `storage_state`, подготовка данных через API, блокировка ненужных ресурсов (аналитика, картинки), отказ от UI там, где хватает API-теста, разбиение на smoke, регресс и ночной полный прогон, запуск только затронутых тестов на PR.

## [S] Чем sync API отличается от async API в Playwright Python?
Sync API проще и подходит для pytest-тестов (используется pytest-playwright). Async API (`async_playwright`, `await page.click()`) нужен, когда весь код асинхронный, например краулеры или параллельная работа с множеством страниц в одном процессе. Смешивать их в одном потоке нельзя.

## [L] Как бы вы аргументировали переход команды с Selenium на Playwright?
Измеримые причины: меньше флаков за счёт автоожидания, быстрее прогон (контексты вместо новых браузеров), встроенные трейсы сокращают время разбора падений, перехват сети без прокси, API-тесты в том же инструменте. План: пилот на одном модуле, сравнение метрик (время, flaky rate, время на поддержку), постепенная миграция новых тестов, старые переписываются при касании, обучение команды. Риски: время на миграцию, экспертиза, интеграции с Selenium Grid или облачными фермами.

## [M] Как отлавливать JavaScript-ошибки на странице в тестах?
```python
errors = []
page.on("pageerror", lambda exc: errors.append(str(exc)))
page.on("console", lambda msg: msg.type == "error" and errors.append(msg.text))
page.goto("/dashboard")
assert not errors, errors
```
Удобно вынести в autouse-фикстуру, чтобы любой тест падал при необработанной ошибке JS.

## [M] Как эмулировать геолокацию, таймзону и локаль?
```python
context = browser.new_context(
    geolocation={"latitude": 13.75, "longitude": 100.50},
    permissions=["geolocation"],
    locale="th-TH",
    timezone_id="Asia/Bangkok",
)
```
Так можно стабильно тестировать форматы дат и валют и логику по регионам независимо от того, где запущен CI.

## [M] Как записать видео прохождения теста?
`pytest --video retain-on-failure` в pytest-playwright или `browser.new_context(record_video_dir="videos/")`. Видео сохраняется после закрытия контекста. В CI видео лучше хранить только для упавших тестов, иначе быстро закончится место.
