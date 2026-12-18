# Задачи «Напиши тесты»

Формат: `=== id | название | уровень`, затем описание, `--- code` (код модуля app, который тестируем),
`--- starter` (заготовка тестов), `--- mutants` (баги: `+++ описание`, затем пары `<<< было` / `>>> стало`),
`--- hint`, `--- solution` (тесты, которые ловят всех мутантов).

=== wt-adult | Граничные значения: совершеннолетие | J
Функция `is_adult(age)` возвращает `True`, если человеку 18 лет или больше. На отрицательный возраст она бросает `ValueError`.

Напишите тесты, которые поймают типичные баги на границах. Вспомните анализ граничных значений: проверяйте значения прямо на границе и рядом с ней (17, 18, 0, -1).

Как проверить исключение:

```python
import pytest
with pytest.raises(ValueError):
    is_adult(-1)
```
--- code
def is_adult(age):
    if age < 0:
        raise ValueError("возраст не может быть отрицательным")
    return age >= 18
--- starter
import pytest
from app import is_adult


def test_adult_30():
    assert is_adult(30) is True


# Допишите тесты на границы: 17, 18, 0 и отрицательный возраст
--- mutants
+++ граница сдвинута: > 18 вместо >= 18
<<< age >= 18
>>> age > 18
+++ граница сдвинута: >= 17
<<< age >= 18
>>> age >= 17
+++ нет проверки на отрицательный возраст
<<< if age < 0:
>>> if age < -1000:
+++ ноль считается ошибкой
<<< if age < 0:
>>> if age <= 0:
+++ всегда True
<<< return age >= 18
>>> return True
--- hint
Нужно минимум четыре проверки: `is_adult(18) is True`, `is_adult(17) is False`, `is_adult(0) is False` (ноль допустим), и `pytest.raises(ValueError)` для `-1`.
--- solution
import pytest
from app import is_adult


def test_adult_30():
    assert is_adult(30) is True


def test_exactly_18_is_adult():
    assert is_adult(18) is True


def test_17_is_not_adult():
    assert is_adult(17) is False


def test_zero_is_valid_and_not_adult():
    assert is_adult(0) is False


def test_negative_age_raises():
    with pytest.raises(ValueError):
        is_adult(-1)

=== wt-discount | Классы эквивалентности: скидка | J
Функция `discount(total)` считает скидку по сумме заказа:

- меньше 1000: скидки нет (0);
- от 1000 до 4999: 5%;
- от 5000: 10%;
- отрицательная сумма: `ValueError`.

Функция возвращает сумму скидки в рублях, округлённую до 2 знаков.

Разбейте входы на классы эквивалентности и проверьте каждый класс и каждую границу. Удобно сделать это одним параметризованным тестом:

```python
@pytest.mark.parametrize("total, expected", [(999, 0), (1000, 50)])
def test_discount(total, expected):
    assert discount(total) == expected
```
--- code
def discount(total):
    if total < 0:
        raise ValueError("сумма не может быть отрицательной")
    if total >= 5000:
        rate = 0.10
    elif total >= 1000:
        rate = 0.05
    else:
        rate = 0
    return round(total * rate, 2)
--- starter
import pytest
from app import discount


@pytest.mark.parametrize("total, expected", [
    (500, 0),
])
def test_discount(total, expected):
    assert discount(total) == expected
--- mutants
+++ граница 5000 сдвинута: > 5000
<<< total >= 5000
>>> total > 5000
+++ граница 1000 сдвинута: > 1000
<<< total >= 1000
>>> total > 1000
+++ перепутаны проценты
<<< rate = 0.10
>>> rate = 0.05
+++ скидка 5% вместо 10% для крупных и 10% для средних
<<< rate = 0.05
>>> rate = 0.10
+++ отрицательная сумма не проверяется
<<< if total < 0:
>>> if total < -10**9:
--- hint
Классы: [0..999], [1000..4999], [5000..∞), отрицательные. Границы: 999, 1000, 4999, 5000. Ожидания: `discount(1000) == 50`, `discount(4999) == 249.95`, `discount(5000) == 500`. Плюс отдельный тест на `pytest.raises(ValueError)`.
--- solution
import pytest
from app import discount


@pytest.mark.parametrize("total, expected", [
    (0, 0),
    (999, 0),
    (1000, 50),
    (4999, 249.95),
    (5000, 500),
    (10000, 1000),
])
def test_discount(total, expected):
    assert discount(total) == expected


def test_negative_total_raises():
    with pytest.raises(ValueError):
        discount(-1)

=== wt-slugify | Параметризация: slug для URL | J
Функция `slugify(title)` делает из заголовка кусок URL: приводит к нижнему регистру, обрезает пробелы по краям, заменяет пробелы и подряд идущие пробелы на один дефис, выкидывает всё, кроме латиницы, цифр и дефиса.

Примеры: `"Hello World"` → `"hello-world"`, `"  Python   3  "` → `"python-3"`, `"Hi!"` → `"hi"`.

Напишите параметризованный тест с разными входами.
--- code
import re


def slugify(title):
    s = title.strip().lower()
    s = re.sub(r"\s+", "-", s)
    s = re.sub(r"[^a-z0-9-]", "", s)
    return s
--- starter
import pytest
from app import slugify


@pytest.mark.parametrize("title, expected", [
    ("Hello World", "hello-world"),
])
def test_slugify(title, expected):
    assert slugify(title) == expected
--- mutants
+++ нет приведения к нижнему регистру
<<< title.strip().lower()
>>> title.strip()
+++ пробелы по краям не обрезаются
<<< title.strip().lower()
>>> title.lower()
+++ несколько пробелов дают несколько дефисов
<<< r"\s+"
>>> r"\s"
+++ цифры выкидываются
<<< [^a-z0-9-]
>>> [^a-z-]
+++ спецсимволы не удаляются
<<< s = re.sub(r"[^a-z0-9-]", "", s)
>>> s = s
--- hint
Нужны входы, где каждое правило что-то меняет: заглавные буквы (`"ABC"`), пробелы по краям (`"  a  "`), несколько пробелов подряд (`"a   b"`), цифры (`"Python 3"`), спецсимволы (`"Hi!"`).
--- solution
import pytest
from app import slugify


@pytest.mark.parametrize("title, expected", [
    ("Hello World", "hello-world"),
    ("ABC", "abc"),
    ("  trim me  ", "trim-me"),
    ("a   b", "a-b"),
    ("Python 3", "python-3"),
    ("Hi!", "hi"),
])
def test_slugify(title, expected):
    assert slugify(title) == expected

=== wt-cart | Фикстуры: корзина магазина | J
Класс `Cart` хранит товары: `add(name, price, qty=1)`, `remove(name)`, `total()` и `count()` (сколько всего штук). Удаление отсутствующего товара бросает `KeyError`. Цена и количество должны быть положительными, иначе `ValueError`.

Чтобы не создавать корзину в каждом тесте, сделайте фикстуру:

```python
@pytest.fixture
def cart():
    return Cart()
```

Тест получает её, просто указав имя в аргументах: `def test_x(cart): ...`
--- code
class Cart:
    def __init__(self):
        self.items = {}

    def add(self, name, price, qty=1):
        if price <= 0 or qty <= 0:
            raise ValueError("цена и количество должны быть > 0")
        if name in self.items:
            self.items[name]["qty"] += qty
        else:
            self.items[name] = {"price": price, "qty": qty}

    def remove(self, name):
        if name not in self.items:
            raise KeyError(name)
        del self.items[name]

    def total(self):
        return sum(i["price"] * i["qty"] for i in self.items.values())

    def count(self):
        return sum(i["qty"] for i in self.items.values())
--- starter
import pytest
from app import Cart


@pytest.fixture
def cart():
    return Cart()


def test_empty_cart_total_is_zero(cart):
    assert cart.total() == 0
--- mutants
+++ total не учитывает количество
<<< i["price"] * i["qty"] for
>>> i["price"] for
+++ повторное добавление перезаписывает количество
<<< self.items[name]["qty"] += qty
>>> self.items[name]["qty"] = qty
+++ count считает позиции, а не штуки
<<< return sum(i["qty"] for i in self.items.values())
>>> return len(self.items)
+++ удаление несуществующего товара молча проходит
<<<             raise KeyError(name)
>>>             return
+++ нулевое количество разрешено
<<< qty <= 0
>>> qty < 0
+++ remove ничего не удаляет
<<< del self.items[name]
>>> pass
--- hint
Проверьте: товар с `qty=3` (total и count), добавление того же товара дважды, `remove` и после него total, `pytest.raises(KeyError)` для удаления отсутствующего, `pytest.raises(ValueError)` для `qty=0`.
--- solution
import pytest
from app import Cart


@pytest.fixture
def cart():
    return Cart()


def test_empty_cart_total_is_zero(cart):
    assert cart.total() == 0


def test_total_and_count_respect_qty(cart):
    cart.add("milk", 100, qty=3)
    assert cart.total() == 300
    assert cart.count() == 3


def test_adding_same_item_increases_qty(cart):
    cart.add("milk", 100)
    cart.add("milk", 100, qty=2)
    assert cart.count() == 3


def test_remove_item(cart):
    cart.add("milk", 100)
    cart.add("bread", 50)
    cart.remove("milk")
    assert cart.total() == 50


def test_remove_missing_raises(cart):
    with pytest.raises(KeyError):
        cart.remove("nothing")


@pytest.mark.parametrize("price, qty", [(0, 1), (100, 0), (-5, 1)])
def test_invalid_price_or_qty(cart, price, qty):
    with pytest.raises(ValueError):
        cart.add("x", price, qty)

=== wt-parse-age | Негативные тесты: разбор возраста из формы | J
Функция `parse_age(text)` разбирает возраст, введённый в форму: убирает пробелы по краям и возвращает `int`. Ошибкой (`ValueError` с понятным текстом) считаются пустая строка, не число и возраст вне диапазона 0–150.

Хороший автоматизатор проверяет не только «счастливый путь», но и плохие входы. Проверить текст ошибки можно так:

```python
with pytest.raises(ValueError, match="пуст"):
    parse_age("")
```
--- code
def parse_age(text):
    text = text.strip()
    if not text:
        raise ValueError("поле пустое")
    if not text.isdigit():
        raise ValueError("нужно целое число")
    age = int(text)
    if age > 150:
        raise ValueError("слишком большой возраст")
    return age
--- starter
import pytest
from app import parse_age


def test_valid_age():
    assert parse_age("25") == 25
--- mutants
+++ пробелы по краям не обрезаются
<<< text = text.strip()
>>> text = text
+++ пустая строка даёт другую ошибку
<<<         raise ValueError("поле пустое")
>>>         raise ValueError("нужно целое число")
+++ возвращает строку, а не число
<<< return age
>>> return text
+++ граница 150 сдвинута
<<< age > 150
>>> age >= 150
+++ нет верхней границы
<<< age > 150
>>> age > 10**9
--- hint
Нужны: `parse_age(" 42 ") == 42` (пробелы), `parse_age("150") == 150` (граница), `pytest.raises(ValueError, match="пуст")` для пустой строки и `pytest.raises(ValueError)` для `"abc"` и `"151"`. Сравнение `== 25` заодно проверяет тип: строка `"25"` не равна числу `25`.
--- solution
import pytest
from app import parse_age


def test_valid_age():
    assert parse_age("25") == 25


def test_spaces_are_trimmed():
    assert parse_age("  42 ") == 42


def test_upper_bound_is_allowed():
    assert parse_age("150") == 150


def test_empty_field():
    with pytest.raises(ValueError, match="пуст"):
        parse_age("   ")


@pytest.mark.parametrize("text", ["abc", "-5", "12.5", "151"])
def test_invalid_values(text):
    with pytest.raises(ValueError):
        parse_age(text)

=== wt-paginate | Крайние случаи: пагинация | M
Функция `paginate(items, page, size)` возвращает элементы страницы номер `page` (нумерация с 1). Страница за пределами списка возвращает `[]`. `page < 1` или `size < 1` бросают `ValueError`.

Подумайте о крайних случаях: первая и последняя страница, неполная последняя страница, страница сразу за концом, пустой список.
--- code
def paginate(items, page, size):
    if page < 1 or size < 1:
        raise ValueError("page и size должны быть >= 1")
    start = (page - 1) * size
    return items[start:start + size]
--- starter
import pytest
from app import paginate

ITEMS = list(range(1, 11))  # 10 элементов


def test_first_page():
    assert paginate(ITEMS, 1, 3) == [1, 2, 3]
--- mutants
+++ нумерация страниц с нуля
<<< start = (page - 1) * size
>>> start = page * size
+++ теряется последний элемент страницы
<<< items[start:start + size]
>>> items[start:start + size - 1]
+++ page = 0 разрешён
<<< page < 1
>>> page < 0
+++ size = 0 разрешён
<<< size < 1
>>> size < 0
--- hint
Достаточно: вторая страница (`[4, 5, 6]`), последняя неполная (`paginate(ITEMS, 4, 3) == [10]`), страница за концом (`[]`) и `pytest.raises(ValueError)` для `page=0` и `size=0` (лучше через parametrize).
--- solution
import pytest
from app import paginate

ITEMS = list(range(1, 11))  # 10 элементов


def test_first_page():
    assert paginate(ITEMS, 1, 3) == [1, 2, 3]


def test_second_page():
    assert paginate(ITEMS, 2, 3) == [4, 5, 6]


def test_last_partial_page():
    assert paginate(ITEMS, 4, 3) == [10]


def test_page_after_end_is_empty():
    assert paginate(ITEMS, 5, 3) == []


def test_empty_list():
    assert paginate([], 1, 10) == []


@pytest.mark.parametrize("page, size", [(0, 3), (1, 0), (-1, 3)])
def test_invalid_args(page, size):
    with pytest.raises(ValueError):
        paginate(ITEMS, page, size)

=== wt-greeting | monkeypatch: приветствие по времени суток | M
Функция `greeting()` берёт текущий час из `current_hour()` и возвращает:

- 5–11: «Доброе утро»;
- 12–17: «Добрый день»;
- 18–22: «Добрый вечер»;
- 23–4: «Доброй ночи».

Тест не может ждать нужного часа. Поэтому подменим `current_hour` встроенной фикстурой `monkeypatch`:

```python
import app

def test_morning(monkeypatch):
    monkeypatch.setattr(app, "current_hour", lambda: 9)
    assert app.greeting() == "Доброе утро"
```

Важно: подменяем атрибут модуля `app` и вызываем `app.greeting()`. После теста pytest сам вернёт оригинал.
--- code
from datetime import datetime


def current_hour():
    return datetime.now().hour


def greeting():
    h = current_hour()
    if 5 <= h < 12:
        return "Доброе утро"
    if 12 <= h < 18:
        return "Добрый день"
    if 18 <= h < 23:
        return "Добрый вечер"
    return "Доброй ночи"
--- starter
import pytest
import app


def test_morning(monkeypatch):
    monkeypatch.setattr(app, "current_hour", lambda: 9)
    assert app.greeting() == "Доброе утро"
--- mutants
+++ утро начинается с 6
<<< 5 <= h < 12
>>> 6 <= h < 12
+++ день начинается в 13
<<< 12 <= h < 18
>>> 13 <= h < 18
+++ вечер до 23 включительно
<<< 18 <= h < 23
>>> 18 <= h < 24
+++ вечер начинается в 17
<<< 12 <= h < 18:
>>> 12 <= h < 17:
+++ ночью «Добрый вечер»
<<<     return "Доброй ночи"
>>>     return "Добрый вечер"
--- hint
Проверьте каждую границу: 4 и 5, 11 и 12, 17 и 18, 22 и 23, плюс 0. Это 9 значений, удобно через `@pytest.mark.parametrize("hour, expected", [...])` и `monkeypatch.setattr(app, "current_hour", lambda: hour)`.
--- solution
import pytest
import app


@pytest.mark.parametrize("hour, expected", [
    (0, "Доброй ночи"),
    (4, "Доброй ночи"),
    (5, "Доброе утро"),
    (11, "Доброе утро"),
    (12, "Добрый день"),
    (17, "Добрый день"),
    (18, "Добрый вечер"),
    (22, "Добрый вечер"),
    (23, "Доброй ночи"),
])
def test_greeting(monkeypatch, hour, expected):
    monkeypatch.setattr(app, "current_hour", lambda: hour)
    assert app.greeting() == expected

=== wt-api-client | Моки: клиент API без реального сервера | M
Функция `get_user_name(client, user_id)` ходит в API через переданный клиент: делает `client.get(f"/users/{user_id}")`. Ответ это объект с `status_code` и методом `json()`.

- 200: вернуть `json()["name"]`;
- 404: бросить `UserNotFound`;
- любой другой код: бросить `RuntimeError`.

Реального сервера нет, и не нужен. Подсуньте фейковый клиент. Проще всего через `unittest.mock.Mock`:

```python
from unittest.mock import Mock
client = Mock()
client.get.return_value = Mock(status_code=200, json=lambda: {"name": "Ann"})
...
client.get.assert_called_once_with("/users/1")
```
--- code
class UserNotFound(Exception):
    pass


def get_user_name(client, user_id):
    resp = client.get(f"/users/{user_id}")
    if resp.status_code == 404:
        raise UserNotFound(user_id)
    if resp.status_code != 200:
        raise RuntimeError(f"unexpected status {resp.status_code}")
    return resp.json()["name"]
--- starter
from unittest.mock import Mock
import pytest
from app import get_user_name, UserNotFound


def make_client(status, body=None):
    client = Mock()
    client.get.return_value = Mock(status_code=status, json=lambda: body)
    return client


def test_returns_name():
    client = make_client(200, {"name": "Ann"})
    assert get_user_name(client, 1) == "Ann"
--- mutants
+++ неправильный URL
<<< f"/users/{user_id}"
>>> f"/user/{user_id}"
+++ 404 не превращается в UserNotFound
<<< if resp.status_code == 404:
>>> if resp.status_code == 410:
+++ ошибки 500 молча игнорируются
<<< if resp.status_code != 200:
>>> if resp.status_code == 418:
+++ 404 даёт RuntimeError
<<<         raise UserNotFound(user_id)
>>>         raise RuntimeError("404")
--- hint
Тестов нужно три-четыре: имя на 200 плюс `client.get.assert_called_once_with("/users/1")`, `pytest.raises(UserNotFound)` на 404, `pytest.raises(RuntimeError)` на 500.
--- solution
from unittest.mock import Mock
import pytest
from app import get_user_name, UserNotFound


def make_client(status, body=None):
    client = Mock()
    client.get.return_value = Mock(status_code=status, json=lambda: body)
    return client


def test_returns_name():
    client = make_client(200, {"name": "Ann"})
    assert get_user_name(client, 1) == "Ann"
    client.get.assert_called_once_with("/users/1")


def test_404_raises_user_not_found():
    with pytest.raises(UserNotFound):
        get_user_name(make_client(404), 7)


@pytest.mark.parametrize("status", [500, 403])
def test_other_errors_raise_runtime_error(status):
    with pytest.raises(RuntimeError):
        get_user_name(make_client(status), 7)

=== wt-retry | Тестируем декоратор retry | M
Декоратор `retry(times)` повторяет вызов функции, если она упала, до `times` попыток всего. Если все попытки упали, пробрасывает последнее исключение. Если вызов успешен, сразу возвращает результат.

Такой декоратор часто пишут в фреймворках для нестабильных внешних вызовов. Как его протестировать? Сделайте «флаки»-функцию, которая падает первые N раз, и считайте вызовы:

```python
calls = []

@retry(times=3)
def flaky():
    calls.append(1)
    if len(calls) < 3:
        raise ConnectionError("нет сети")
    return "ok"
```
--- code
import functools


def retry(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            last = None
            for _ in range(times):
                try:
                    return func(*args, **kwargs)
                except Exception as e:
                    last = e
            raise last
        return wrapper
    return decorator
--- starter
import pytest
from app import retry


def test_success_first_try():
    @retry(times=3)
    def ok():
        return 42
    assert ok() == 42
--- mutants
+++ на одну попытку меньше
<<< range(times)
>>> range(times - 1)
+++ на одну попытку больше
<<< range(times)
>>> range(times + 1)
+++ после неудач возвращает None вместо исключения
<<<             raise last
>>>             return None
+++ теряются аргументы функции
<<<                     return func(*args, **kwargs)
>>>                     return func()
+++ не сохраняет имя функции (нет functools.wraps)
<<<         @functools.wraps(func)
>>>
--- hint
Проверьте: функция, которая падает 2 раза, при `times=3` вернёт результат и будет вызвана ровно 3 раза; при постоянных падениях `times=3` даёт ровно 3 вызова и `pytest.raises`; аргументы доходят до функции; `__name__` сохраняется.
--- solution
import pytest
from app import retry


def test_success_first_try():
    @retry(times=3)
    def ok():
        return 42
    assert ok() == 42


def test_succeeds_on_last_attempt():
    calls = []

    @retry(times=3)
    def flaky():
        calls.append(1)
        if len(calls) < 3:
            raise ConnectionError("нет сети")
        return "ok"

    assert flaky() == "ok"
    assert len(calls) == 3


def test_gives_up_after_all_attempts():
    calls = []

    @retry(times=3)
    def broken():
        calls.append(1)
        raise ConnectionError("нет сети")

    with pytest.raises(ConnectionError):
        broken()
    assert len(calls) == 3


def test_passes_arguments():
    @retry(times=2)
    def add(a, b=0):
        return a + b
    assert add(2, b=3) == 5


def test_keeps_function_name():
    @retry(times=2)
    def my_func():
        return 1
    assert my_func.__name__ == "my_func"

=== wt-login-page | Page Object без браузера: страница логина | M
В настоящем фреймворке Page Object работает с Playwright. Здесь браузера нет, поэтому `LoginPage` получает фейковую «страницу» `FakePage`: она хранит поля формы и имитирует сервер. Логика та же, что в реальном проекте: тест говорит с Page Object, а не с локаторами.

Методы: `open()`, `login(user, password)`, `error_text()`, `is_logged_in()`. Пользователь `admin` / `secret` проходит. Неверный пароль даёт ошибку «Неверный логин или пароль». Пустое поле даёт «Заполните все поля».

Напишите фикстуру, которая возвращает открытую `LoginPage`, и тесты на сценарии логина.
--- code
class FakePage:
    USERS = {"admin": "secret"}

    def __init__(self):
        self.url = None
        self.fields = {}
        self.error = ""
        self.logged_in = False

    def goto(self, url):
        self.url = url

    def fill(self, field, value):
        self.fields[field] = value

    def click_submit(self):
        user = self.fields.get("user", "")
        pwd = self.fields.get("password", "")
        if not user or not pwd:
            self.error = "Заполните все поля"
        elif self.USERS.get(user) == pwd:
            self.error, self.logged_in = "", True
        else:
            self.error = "Неверный логин или пароль"


class LoginPage:
    URL = "/login"

    def __init__(self, page):
        self.page = page

    def open(self):
        self.page.goto(self.URL)
        return self

    def login(self, user, password):
        self.page.fill("user", user)
        self.page.fill("password", password)
        self.page.click_submit()

    def error_text(self):
        return self.page.error

    def is_logged_in(self):
        return self.page.logged_in
--- starter
import pytest
from app import FakePage, LoginPage


@pytest.fixture
def login_page():
    return LoginPage(FakePage()).open()


def test_valid_login(login_page):
    login_page.login("admin", "secret")
    assert login_page.is_logged_in()
--- mutants
+++ open() не переходит на страницу логина
<<<         self.page.goto(self.URL)
>>>         self.page.goto("/")
+++ поля перепутаны местами
<<<         self.page.fill("user", user)
        self.page.fill("password", password)
>>>         self.page.fill("user", password)
        self.page.fill("password", user)
+++ error_text всегда пустой
<<<         return self.page.error
>>>         return ""
+++ неверный пароль тоже пускает
<<<         elif self.USERS.get(user) == pwd:
>>>         elif user in self.USERS:
+++ пустой пароль не проверяется
<<<         if not user or not pwd:
>>>         if not user:
--- hint
Сценарии: успешный вход (и нет текста ошибки), неверный пароль (не вошли и текст «Неверный логин или пароль»), пустой пароль («Заполните все поля»). И проверьте, что после `open()` `login_page.page.url == "/login"`.

Обратите внимание: мутант «поля перепутаны» с логином admin/secret ведёт себя как неверный пароль, так что его поймает успешный вход.
--- solution
import pytest
from app import FakePage, LoginPage


@pytest.fixture
def login_page():
    return LoginPage(FakePage()).open()


def test_open_goes_to_login_url(login_page):
    assert login_page.page.url == "/login"


def test_valid_login(login_page):
    login_page.login("admin", "secret")
    assert login_page.is_logged_in()
    assert login_page.error_text() == ""


def test_wrong_password(login_page):
    login_page.login("admin", "wrong")
    assert not login_page.is_logged_in()
    assert login_page.error_text() == "Неверный логин или пароль"


@pytest.mark.parametrize("user, password", [("", "secret"), ("admin", "")])
def test_empty_fields(login_page, user, password):
    login_page.login(user, password)
    assert not login_page.is_logged_in()
    assert login_page.error_text() == "Заполните все поля"

=== wt-schema | Проверка ответа API: схема пользователя | M
В API-тестах мало проверить статус. Нужно убедиться, что тело ответа правильной формы. Функция `validate_user(data)` возвращает список ошибок (пустой список, если всё хорошо):

- обязательные поля: `id` (int > 0), `email` (строка с `@`), `role` (одно из `admin`, `user`, `guest`);
- для отсутствующего поля ошибка `"<поле>: обязательное поле"`;
- лишние поля допустимы.

Напишите тесты: валидный объект, каждый тип ошибки, несколько ошибок сразу.
--- code
ROLES = {"admin", "user", "guest"}


def validate_user(data):
    errors = []
    for field in ("id", "email", "role"):
        if field not in data:
            errors.append(f"{field}: обязательное поле")
    if "id" in data and (not isinstance(data["id"], int) or isinstance(data["id"], bool) or data["id"] <= 0):
        errors.append("id: должно быть положительным целым")
    if "email" in data and (not isinstance(data["email"], str) or "@" not in data["email"]):
        errors.append("email: неверный формат")
    if "role" in data and data["role"] not in ROLES:
        errors.append("role: недопустимое значение")
    return errors
--- starter
import pytest
from app import validate_user

VALID = {"id": 1, "email": "a@b.c", "role": "user"}


def test_valid_user_has_no_errors():
    assert validate_user(VALID) == []
--- mutants
+++ id = 0 считается валидным
<<< data["id"] <= 0
>>> data["id"] < 0
+++ id строкой проходит
<<< not isinstance(data["id"], int) or isinstance(data["id"], bool) or
>>> isinstance(data["id"], bool) or
+++ email без @ проходит
<<< or "@" not in data["email"])
>>> )
+++ роль не проверяется
<<<     if "role" in data and data["role"] not in ROLES:
>>>     if False:
+++ не сообщает об отсутствии email
<<<     for field in ("id", "email", "role"):
>>>     for field in ("id", "role"):
+++ лишние поля считаются ошибкой
<<<     return errors
>>>     return errors + [f"{k}: лишнее поле" for k in data if k not in ("id", "email", "role")]
--- hint
Используйте `{**VALID, "id": 0}` чтобы испортить одно поле, и `{k: v for k, v in VALID.items() if k != "email"}` чтобы убрать поле. Проверьте `"id": "1"`, `"email": "abc"`, `"role": "root"`, отсутствие каждого поля и объект с лишним полем `"name"`.
--- solution
import pytest
from app import validate_user

VALID = {"id": 1, "email": "a@b.c", "role": "user"}


def test_valid_user_has_no_errors():
    assert validate_user(VALID) == []


def test_extra_fields_are_allowed():
    assert validate_user({**VALID, "name": "Ann"}) == []


@pytest.mark.parametrize("field", ["id", "email", "role"])
def test_missing_field(field):
    data = {k: v for k, v in VALID.items() if k != field}
    assert f"{field}: обязательное поле" in validate_user(data)


@pytest.mark.parametrize("patch, error", [
    ({"id": 0}, "id: должно быть положительным целым"),
    ({"id": "1"}, "id: должно быть положительным целым"),
    ({"email": "abc"}, "email: неверный формат"),
    ({"role": "root"}, "role: недопустимое значение"),
])
def test_invalid_field(patch, error):
    assert validate_user({**VALID, **patch}) == [error]

=== wt-rate-limiter | Время в тестах: rate limiter | S
`RateLimiter(limit, period, clock)` разрешает не больше `limit` запросов за скользящее окно в `period` секунд. `allow()` возвращает `True` и запоминает запрос, либо `False`. Время берётся из переданной функции `clock` (по умолчанию `time.monotonic`).

`time.sleep` в тестах это медленно и ненадёжно. Поэтому код спроектирован тестируемым: время можно подменить. Сделайте фейковые часы:

```python
class FakeClock:
    def __init__(self): self.now = 0.0
    def __call__(self): return self.now
```

и двигайте `clock.now` вручную.
--- code
import time
from collections import deque


class RateLimiter:
    def __init__(self, limit, period, clock=time.monotonic):
        self.limit = limit
        self.period = period
        self.clock = clock
        self.calls = deque()

    def allow(self):
        now = self.clock()
        while self.calls and now - self.calls[0] >= self.period:
            self.calls.popleft()
        if len(self.calls) < self.limit:
            self.calls.append(now)
            return True
        return False
--- starter
import pytest
from app import RateLimiter


class FakeClock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now


@pytest.fixture
def clock():
    return FakeClock()


def test_first_request_allowed(clock):
    rl = RateLimiter(limit=2, period=10, clock=clock)
    assert rl.allow() is True
--- mutants
+++ пропускает на один запрос больше
<<< len(self.calls) < self.limit
>>> len(self.calls) <= self.limit
+++ окно не освобождается ровно на границе периода
<<< now - self.calls[0] >= self.period
>>> now - self.calls[0] > self.period
+++ отказанные запросы тоже занимают место
<<<         return False
>>>         self.calls.append(now)
        return False
+++ окно никогда не освобождается
<<<         while self.calls and now - self.calls[0] >= self.period:
>>>         while False:
--- hint
Сценарии: `limit` запросов проходят, следующий нет; ровно через `period` секунд после первого запроса место освобождается; после серии отказов и сдвига времени лимит снова доступен в полном объёме (проверит, что отказы не записываются).
--- solution
import pytest
from app import RateLimiter


class FakeClock:
    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now


@pytest.fixture
def clock():
    return FakeClock()


def test_first_request_allowed(clock):
    rl = RateLimiter(limit=2, period=10, clock=clock)
    assert rl.allow() is True


def test_blocks_after_limit(clock):
    rl = RateLimiter(limit=2, period=10, clock=clock)
    assert rl.allow() and rl.allow()
    assert rl.allow() is False


def test_window_frees_exactly_after_period(clock):
    rl = RateLimiter(limit=1, period=10, clock=clock)
    assert rl.allow()
    clock.now = 9.9
    assert rl.allow() is False
    clock.now = 10.0
    assert rl.allow() is True


def test_rejected_requests_do_not_count(clock):
    rl = RateLimiter(limit=2, period=10, clock=clock)
    clock.now = 0
    assert rl.allow()
    clock.now = 5
    assert rl.allow()
    clock.now = 6
    assert rl.allow() is False
    clock.now = 10
    assert rl.allow() is True
    clock.now = 15
    assert rl.allow() is True
