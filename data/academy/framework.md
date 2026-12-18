# Урок: Page Object и компоненты
## Проблема: селекторы повсюду
Представьте 200 тестов, и в каждом есть строчка `page.locator("#login-btn").click()`. Разработчик переименовал id. Теперь нужно править 200 мест. А ещё тест читается как набор технических заклинаний, а не как сценарий.

## Решение: Page Object
Каждая страница описывается классом. Внутри локаторы и действия. Тест общается со страницей через понятные методы.
```python
from playwright.sync_api import Page

class LoginPage:
    URL = "/login"

    def __init__(self, page: Page):
        self.page = page
        self.email = page.get_by_label("Email")
        self.password = page.get_by_label("Пароль")
        self.submit = page.get_by_role("button", name="Войти")
        self.error = page.get_by_role("alert")

    def open(self):
        self.page.goto(self.URL)
        return self

    def login(self, email: str, password: str):
        self.email.fill(email)
        self.password.fill(password)
        self.submit.click()
```
Тест:
```python
def test_wrong_password(login_page):
    login_page.open().login("qa@site.com", "wrong")
    expect(login_page.error).to_have_text("Неверный пароль")
```
Теперь id поменялся? Правим одну строку в `LoginPage`. А тест читается почти как текст на русском.

## Где проверки?
Классический подход: **действия в Page Object, проверки в тесте**. Почему: метод `login()` используется и в позитивном, и в негативном тесте. Если внутри `login()` будет `expect(dashboard).to_be_visible()`, негативный тест сломается.

Допустимое исключение: методы вида `expect_loaded()`, которые прячут сложную проверку состояния страницы, но вызываются явно.

## Page Component
Хедер, модальное окно, таблица, датапикер повторяются на многих страницах. Их выносят в отдельные классы, которые получают корневой локатор:
```python
from playwright.sync_api import Locator

class Table:
    def __init__(self, root: Locator):
        self.root = root

    def row(self, text: str) -> Locator:
        return self.root.get_by_role("row").filter(has_text=text)

    def delete(self, text: str):
        self.row(text).get_by_role("button", name="Удалить").click()

class UsersPage:
    def __init__(self, page):
        self.page = page
        self.table = Table(page.get_by_role("table"))
```
Страница собирается из компонентов, как из кубиков. Таблица одна и та же на десяти страницах, и описана она один раз.

## Отдаём страницы через фикстуры
```python
@pytest.fixture
def login_page(page):
    return LoginPage(page)
```

## data-testid
Если у элемента нет понятной роли и текста (иконка, ячейка), попросите разработчиков добавить `data-testid`. Хорошая практика: договориться об этом на груминге, до разработки фичи.

?? Главная выгода Page Object?
- [ ] Тесты выполняются быстрее
- [x] Локаторы и действия в одном месте: изменения вёрстки правятся в одном классе, тесты читаются как сценарии
- [ ] Не нужен pytest
- [ ] Можно не писать проверки
> Это снижает стоимость поддержки и повышает читаемость.

?? Почему не стоит класть `expect(...)` внутрь метода `login()`?
- [ ] Так нельзя по синтаксису
- [x] Метод используется и в позитивных, и в негативных сценариях, скрытая проверка сломает часть тестов
- [ ] expect работает только в тестах
- [ ] Это замедлит тест
> Проверки в тесте делают метод переиспользуемым.

?? Что такое Page Component?
- [ ] Компонент React
- [x] Класс для повторяющейся части UI (таблица, модалка), который принимает корневой локатор
- [ ] Отдельная страница сайта
- [ ] Плагин pytest
> Компоненты избавляют от дублирования локаторов на разных страницах.

?? Когда лучше договориться о data-testid?
- [ ] После релиза
- [x] На этапе обсуждения фичи, до разработки
- [ ] Никогда, это задача разработчиков
- [ ] Когда тест начнёт флакать
> Shift-left: тестируемость дешевле заложить заранее.

# Урок: Структура фреймворка и тестовые данные
## Скелет проекта
```text
autotests/
  api/              # клиенты и pydantic-модели
    client.py
    users.py
  pages/            # Page Objects
    components/     # таблицы, модалки, хедер
    login_page.py
  data/             # фабрики тестовых данных
  fixtures/         # фикстуры по доменам
  tests/
    api/
    ui/
  config.py         # настройки окружений
  conftest.py
  pyproject.toml    # pytest, ruff, mypy
  Dockerfile
  .github/workflows/tests.yml
```
Главный принцип: **тесты описывают ЧТО проверяем, слои ниже знают КАК**. Тест не знает про URL, заголовки и селекторы.

## Конфигурация окружений
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    base_url: str = "https://stage.site.com"
    api_token: str = ""

settings = Settings()   # значения переопределяются переменными окружения
```
Секреты приходят из переменных окружения CI, а не из репозитория.

## Фабрики данных
Тест должен явно указывать только то, что для него важно. Остальное заполняет фабрика правдоподобными значениями:
```python
from faker import Faker
import uuid

fake = Faker("ru_RU")

def build_user(**overrides):
    user = {
        "name": fake.name(),
        "email": f"qa+{uuid.uuid4().hex[:8]}@test.local",
        "role": "user",
        "is_active": True,
    }
    user.update(overrides)
    return user

build_user(role="admin")   # тест про админа говорит только про роль
```
Библиотеки: `Faker`, `factory_boy`, `polyfactory` (умеет строить данные прямо из pydantic-моделей).

## AAA и читаемость
```python
def test_admin_can_block_user(api, users_page, make_user):
    # Arrange
    target = make_user(role="user")
    # Act
    users_page.open().table.block(target["email"])
    # Assert
    assert api.get_user(target["id"]).json()["is_active"] is False
```

## DRY, но без фанатизма
Инфраструктуру (клиенты, локаторы, логин) не дублируем никогда. А вот внутри теста небольшое повторение допустимо, если благодаря ему сценарий читается целиком, без прыжков по пяти хелперам.

## BDD нужен?
Gherkin (`Дано / Когда / Тогда`) полезен, если сценарии реально читает и обсуждает бизнес. Если feature-файлы пишут только автоматизаторы для себя, это лишний слой поддержки. Альтернатива: читаемые pytest-тесты с шагами `allure.step`.

?? Главный принцип разделения слоёв фреймворка?
- [ ] Каждый тест в отдельной папке
- [x] Тесты описывают что проверяем, нижние слои знают как это сделать
- [ ] Все локаторы в тестах
- [ ] Один файл на весь проект
> Тогда изменения в UI или API правятся в одном слое, а не во всех тестах.

?? Зачем нужна фабрика тестовых данных?
- [ ] Чтобы данные были одинаковыми во всех тестах
- [x] Чтобы создавать валидные объекты, где тест явно задаёт только важные поля
- [ ] Чтобы хранить пароли
- [ ] Чтобы ускорить CI
> Остальные поля заполняются правдоподобными уникальными значениями.

?? Где хранить токены и пароли для фреймворка?
- [ ] В config.py в репозитории
- [x] В переменных окружения и секретах CI
- [ ] В README
- [ ] В названиях тестов
> Секреты не должны попадать в репозиторий.

?? Когда BDD (Gherkin) оправдан?
- [ ] Всегда
- [x] Когда сценарии реально пишут и читают вместе с бизнесом
- [ ] Когда в команде один автоматизатор
- [ ] Когда нет CI
> Иначе это лишний слой без пользы.

# Урок: Масштабирование, SOLID, логи и ревью
## Фреймворк на тысячи тестов
Что ломается при росте и как это предотвратить:
- **Время прогона**: параллельность (`pytest -n auto`) и шардирование с первого дня; данные через API; логин через `storage_state`.
- **Стабильность**: метрика flaky rate, карантин, независимые тесты.
- **Хаос в коде**: слои, шаблоны тестов, линтеры, ревью.
- **Непонятно, что упало**: логи, трейсы, Allure.
- **Мёртвые тесты**: регулярная чистка дублей и тестов на удалённые фичи.

## SOLID на примерах автотестов
- **S** (единственная ответственность): `LoginPage` отвечает за логин, `UsersApi` за пользователей. Нет «бог-класса» BasePage на 2000 строк.
- **O** (открыт для расширения, закрыт для изменения): новые страницы собираются из компонентов, а не правкой базового класса.
- **L** (подстановка Лисков): наследник `BasePage` не ломает поведение родителя.
- **I** (разделение интерфейсов): не заставлять каждую страницу реализовывать ненужные ей методы.
- **D** (инверсия зависимостей): тест получает клиента через фикстуру, а какой это клиент (requests или Playwright API, stage или prod) решает конфигурация.

## Логирование
```python
import logging
log = logging.getLogger("api")

def request(self, method, path, **kw):
    resp = self.session.request(method, self.base_url + path, **kw)
    log.info("%s %s → %s (%.0f ms)", method, path, resp.status_code,
             resp.elapsed.total_seconds() * 1000)
    return resp
```
Хороший лог отвечает на вопрос «что произошло» без перезапуска теста. Пароли и токены маскируем.

## Ревью кода автотестов
Чек-лист ревьюера:
1. Тест проверяет то, что заявлено, и **может упасть**. Тест, который проходит при любом поведении системы, хуже, чем отсутствие теста.
2. Независимость и очистка данных.
3. Нет `sleep`, хрупких локаторов, хардкода данных.
4. Правильный уровень: может, хватило бы API-теста вместо UI.
5. Читаемость и нейминг.
6. Переиспользованы существующие слои.

Повторяющиеся замечания закрепляйте в линтерах и гайдах, чтобы ревью было про логику, а не про отступы.

## Переписать или рефакторить
Почти всегда рефакторить постепенно: работающие тесты продолжают ловить баги. Переписывать с нуля имеет смысл, только если технология мертва или фундаментально не подходит. И даже тогда новый фреймворк растёт рядом, а старые тесты мигрируют по приоритету.

?? Что из этого лучше всего иллюстрирует принцип единственной ответственности?
- [ ] Один BasePage со всеми методами проекта
- [x] Отдельный класс для каждой страницы и отдельный клиент для каждого ресурса API
- [ ] Все тесты в одном файле
- [ ] Один хелпер на всё
> Каждый класс отвечает за одну вещь.

?? Какой самый опасный тип теста на ревью?
- [ ] Длинный тест
- [x] Тест, который проходит при любом поведении системы
- [ ] Тест с параметризацией
- [ ] Тест с фикстурами
> Он создаёт ложное чувство безопасности.

?? Что делать с повторяющимися замечаниями на ревью?
- [ ] Каждый раз писать заново
- [x] Автоматизировать их в линтерах и описать в гайдах
- [ ] Игнорировать
- [ ] Запретить ревью
> Тогда ревью фокусируется на логике тестов.

?? Как правильно мигрировать большой устаревший фреймворк?
- [ ] Удалить старый и писать новый с нуля за месяц
- [x] Растить новый рядом и переносить тесты по приоритету, старые работают до замены
- [ ] Никогда не менять
- [ ] Заморозить тестирование на время миграции
> Так защита от регрессий не пропадает ни на день.

# Урок: Практикум: свой фреймворк на pytest + Playwright с нуля

Этот урок нужно не просто прочитать, а повторить руками на компьютере. За вечер у вас будет рабочий проект с UI- и API-тестами, Page Object, фикстурами, отчётом и CI. Его же можно показать на собеседовании как пример кода.

Тренируемся на публичных демо-сайтах, которые сделаны специально для практики: **saucedemo.com** (интернет-магазин, логин `standard_user`, пароль `secret_sauce`) и **jsonplaceholder.typicode.com** (фейковое REST API). Публичные сайты иногда меняются; если что-то не совпадает, поправьте локатор: это тоже полезная практика.

## Шаг 1. Окружение

```bash
mkdir shop-tests && cd shop-tests
python -m venv .venv
# Windows: .venv\Scripts\activate     macOS/Linux: source .venv/bin/activate
pip install pytest pytest-playwright requests pydantic pytest-xdist allure-pytest
playwright install chromium
pip freeze > requirements.txt
git init
```

`pytest-playwright` это официальный плагин: он даёт готовые фикстуры `browser`, `context`, `page` и опции командной строки `--headed`, `--browser`, `--base-url`, `--tracing`.

## Шаг 2. Структура проекта

```
shop-tests/
├── pytest.ini
├── requirements.txt
├── conftest.py            # общие фикстуры
├── config.py              # настройки из переменных окружения
├── pages/                 # Page Object
│   ├── base_page.py
│   ├── login_page.py
│   └── inventory_page.py
├── api/
│   ├── client.py          # обёртка над requests
│   └── models.py          # pydantic-модели ответов
├── tests/
│   ├── ui/
│   │   ├── test_login.py
│   │   └── test_cart.py
│   └── api/
│       └── test_posts.py
└── .github/workflows/tests.yml
```

Правило: тесты описывают **что** проверяем, Page Object и клиент API знают **как** это сделать.

## Шаг 3. Конфиг

```python
# config.py
import os

BASE_URL = os.getenv("BASE_URL", "https://www.saucedemo.com")
API_URL = os.getenv("API_URL", "https://jsonplaceholder.typicode.com")
USER = os.getenv("SHOP_USER", "standard_user")
PASSWORD = os.getenv("SHOP_PASSWORD", "secret_sauce")
```

Настоящие пароли в коде не хранят: в CI их передают через секреты.

```ini
# pytest.ini
[pytest]
testpaths = tests
addopts = -ra --tracing=retain-on-failure --screenshot=only-on-failure
markers =
    smoke: самые важные проверки
    api: тесты API
```

`--tracing=retain-on-failure` сохраняет трейс только упавших тестов в папку `test-results`. Его потом открывают командой `playwright show-trace`.

## Шаг 4. Page Object

```python
# pages/base_page.py
from playwright.sync_api import Page


class BasePage:
    path = "/"

    def __init__(self, page: Page):
        self.page = page

    def open(self):
        self.page.goto(self.path)
        return self
```

```python
# pages/login_page.py
from playwright.sync_api import expect
from pages.base_page import BasePage


class LoginPage(BasePage):
    path = "/"

    def __init__(self, page):
        super().__init__(page)
        self.username = page.locator("[data-test='username']")
        self.password = page.locator("[data-test='password']")
        self.submit = page.locator("[data-test='login-button']")
        self.error = page.locator("[data-test='error']")

    def login(self, user, password):
        self.username.fill(user)
        self.password.fill(password)
        self.submit.click()
```

```python
# pages/inventory_page.py
from pages.base_page import BasePage


class InventoryPage(BasePage):
    path = "/inventory.html"

    def __init__(self, page):
        super().__init__(page)
        self.title = page.locator("[data-test='title']")
        self.cart_badge = page.locator("[data-test='shopping-cart-badge']")

    def add_to_cart(self, product_name):
        item = self.page.locator("[data-test='inventory-item']").filter(has_text=product_name)
        item.get_by_role("button", name="Add to cart").click()
```

Заметьте: в Page Object нет `assert`. Он возвращает локаторы и выполняет действия, а проверяет тест.

## Шаг 5. Фикстуры

```python
# conftest.py
import pytest
import config
from pages.login_page import LoginPage
from pages.inventory_page import InventoryPage
from api.client import ApiClient


@pytest.fixture(scope="session")
def base_url():
    return config.BASE_URL          # pytest-playwright подставит его в page.goto("/")


@pytest.fixture
def login_page(page):
    return LoginPage(page).open()


@pytest.fixture
def inventory(login_page):
    login_page.login(config.USER, config.PASSWORD)
    return InventoryPage(login_page.page)


@pytest.fixture(scope="session")
def api():
    client = ApiClient(config.API_URL)
    yield client
    client.close()
```

Фикстура `inventory` строится поверх `login_page`: тест корзины сразу получает залогиненного пользователя. Если логин станет медленным, его можно заменить на storage state, не трогая тесты.

## Шаг 6. UI-тесты

```python
# tests/ui/test_login.py
import pytest
from playwright.sync_api import expect
import config


@pytest.mark.smoke
def test_successful_login(inventory):
    expect(inventory.title).to_have_text("Products")


@pytest.mark.parametrize("user, password, message", [
    ("locked_out_user", "secret_sauce", "Sorry, this user has been locked out."),
    ("standard_user", "wrong", "Username and password do not match"),
    ("", "", "Username is required"),
])
def test_login_errors(login_page, user, password, message):
    login_page.login(user, password)
    expect(login_page.error).to_contain_text(message)
```

```python
# tests/ui/test_cart.py
from playwright.sync_api import expect


def test_add_two_items_to_cart(inventory):
    inventory.add_to_cart("Sauce Labs Backpack")
    inventory.add_to_cart("Sauce Labs Bike Light")
    expect(inventory.cart_badge).to_have_text("2")
```

Запуск:

```bash
pytest                     # всё
pytest -m smoke --headed   # только smoke и с окном браузера
pytest -n 4                # параллельно в 4 процесса
```

## Шаг 7. API-клиент, модели и тесты

```python
# api/client.py
import requests


class ApiClient:
    def __init__(self, base_url):
        self.base_url = base_url.rstrip("/")
        self.session = requests.Session()
        self.session.headers["Content-Type"] = "application/json"

    def request(self, method, path, **kwargs):
        kwargs.setdefault("timeout", 10)
        return self.session.request(method, self.base_url + path, **kwargs)

    def get_post(self, post_id):
        return self.request("GET", f"/posts/{post_id}")

    def create_post(self, title, body, user_id):
        return self.request("POST", "/posts", json={"title": title, "body": body, "userId": user_id})

    def close(self):
        self.session.close()
```

```python
# api/models.py
from pydantic import BaseModel


class Post(BaseModel):
    id: int
    userId: int
    title: str
    body: str
```

```python
# tests/api/test_posts.py
import pytest
from api.models import Post

pytestmark = pytest.mark.api


def test_get_post_matches_schema(api):
    resp = api.get_post(1)
    assert resp.status_code == 200
    post = Post.model_validate(resp.json())
    assert post.id == 1


def test_missing_post_returns_404(api):
    assert api.get_post(999999).status_code == 404


def test_create_post(api):
    resp = api.create_post("Привет", "Текст", user_id=1)
    assert resp.status_code == 201
    data = resp.json()
    assert data["title"] == "Привет"
    assert "id" in data
```

JSONPlaceholder только имитирует запись: POST вернёт 201 и id, но данные не сохранятся. Для учебных тестов этого хватает.

## Шаг 8. Отчёт Allure

```bash
pytest --alluredir=allure-results
allure serve allure-results     # нужен установленный Allure CLI
```

Шаги в отчёте:

```python
import allure

def test_checkout(inventory):
    with allure.step("Добавить товар"):
        inventory.add_to_cart("Sauce Labs Backpack")
    with allure.step("Проверить счётчик корзины"):
        expect(inventory.cart_badge).to_have_text("1")
```

## Шаг 9. CI в GitHub Actions

```yaml
# .github/workflows/tests.yml
name: tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements.txt
      - run: playwright install --with-deps chromium
      - run: pytest -n 2
        env:
          SHOP_PASSWORD: ${{ secrets.SHOP_PASSWORD }}
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: traces
          path: test-results/
```

Когда тест упадёт в CI, скачайте артефакт `traces` и откройте трейс: увидите каждый шаг, DOM и сеть.

## Шаг 10. Чек-лист «фреймворк готов»

- ☐ Тесты независимы и проходят в любом порядке и параллельно (`pytest -n 4`).
- ☐ Нет `time.sleep`, только автоожидания и `expect`.
- ☐ Локаторы через `data-test`, роли и подписи, а не через длинный CSS или XPath.
- ☐ Page Object без `assert`; тесты без локаторов.
- ☐ Настройки и секреты из переменных окружения.
- ☐ Упавший тест оставляет трейс и скриншот.
- ☐ Есть маркеры `smoke` и `api`, их можно запускать отдельно.
- ☐ CI гоняет тесты на каждый PR.

## Домашнее задание

1. Добавьте тест оформления заказа целиком (корзина → checkout → «Thank you for your order!»).
2. Вынесите логин в storage state: залогиньтесь один раз в фикстуре со `scope="session"`, сохраните `context.storage_state(path=...)` и создавайте контексты с ним.
3. Добавьте тест сортировки товаров по цене и проверьте, что цены идут по возрастанию.
4. Замокайте через `page.route` ответ с картинками товаров (верните 404) и проверьте, что страница не сломалась.
5. Добавьте фикстуру, которая собирает `page.on("pageerror")` и падает, если на странице были JS-ошибки.

?? Где в этом фреймворке должны быть проверки `expect` и `assert`?
- [ ] В Page Object, чтобы не повторять их в тестах
- [x] В тестах; Page Object только выполняет действия и отдаёт локаторы
- [ ] В conftest.py
- [ ] В config.py
> Page Object знает «как», тест знает «что проверяем». Проверки внутри Page Object прячут смысл теста и мешают переиспользованию.

?? Зачем в pytest.ini опция `--tracing=retain-on-failure`?
- [ ] Чтобы ускорить прогон
- [x] Чтобы сохранять трейсы только упавших тестов для разбора
- [ ] Чтобы перезапускать упавшие тесты
- [ ] Чтобы включить параллельный запуск
> Трейс с каждым шагом, DOM и сетью сохраняется только там, где он нужен, и не занимает место для зелёных тестов.

?? Почему пароль берётся через `os.getenv`, а не пишется в коде?
- [ ] Так тесты работают быстрее
- [x] Секреты не должны попадать в репозиторий; в CI их передают через секреты окружения
- [ ] pytest не умеет читать строки из кода
- [ ] Playwright требует переменные окружения
> Код в репозитории видят многие и он хранится в истории вечно. Переменные окружения позволяют менять стенд и не светить секреты.

?? Тест корзины принимает фикстуру `inventory`. Что произойдёт перед тестом?
- [ ] Ничего, фикстура только объявлена
- [x] Откроется страница логина (фикстура `login_page`), выполнится вход, и тест получит InventoryPage
- [ ] Запустится API-клиент
- [ ] Будет создан новый пользователь
> Фикстуры строятся цепочкой: `inventory` зависит от `login_page`, а та от `page`. pytest вызывает их по порядку.

?? Что делает `pytest -n 4` и что для этого нужно от тестов?
- [ ] Повторяет каждый тест 4 раза; тесты должны быть быстрыми
- [x] Запускает тесты в 4 процесса параллельно; тесты должны быть независимыми
- [ ] Запускает только 4 первых теста
- [ ] Запускает тесты в 4 браузерах
> Плагин pytest-xdist распределяет тесты по процессам. Общие данные и зависимость от порядка сразу превратятся во флаки.
