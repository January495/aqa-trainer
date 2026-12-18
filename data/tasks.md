=== reverse-words | Развернуть порядок слов | J
Напишите функцию `reverse_words(s)`, которая возвращает строку с обратным порядком слов. Лишние пробелы между словами и по краям нужно убрать.

Пример: `"  hello   world qa "` → `"qa world hello"`
--- starter
def reverse_words(s):
    pass
--- tests
reverse_words("hello world") ==> "world hello"
reverse_words("  hello   world qa ") ==> "qa world hello"
reverse_words("one") ==> "one"
reverse_words("   ") ==> ""
--- hint
`str.split()` без аргументов сам убирает лишние пробелы.
--- solution
def reverse_words(s):
    return " ".join(reversed(s.split()))

=== is-palindrome | Палиндром | J
Функция `is_palindrome(s)` возвращает `True`, если строка читается одинаково в обе стороны. Регистр, пробелы и знаки препинания игнорируются.
--- starter
def is_palindrome(s):
    pass
--- tests
is_palindrome("А роза упала на лапу Азора") ==> True
is_palindrome("Was it a car or a cat I saw?") ==> True
is_palindrome("playwright") ==> False
is_palindrome("") ==> True
--- hint
Оставьте только символы, для которых `ch.isalnum()`, и приведите к нижнему регистру.
--- solution
def is_palindrome(s):
    clean = [ch.lower() for ch in s if ch.isalnum()]
    return clean == clean[::-1]

=== count-statuses | Подсчёт статусов тестов | J
Дан список результатов вида `{"name": ..., "status": ...}`. Функция `count_statuses(results)` возвращает словарь «статус → количество».
--- starter
def count_statuses(results):
    pass
--- tests
count_statuses([{"name": "a", "status": "passed"}, {"name": "b", "status": "failed"}, {"name": "c", "status": "passed"}]) ==> {"passed": 2, "failed": 1}
count_statuses([]) ==> {}
count_statuses([{"name": "x", "status": "skipped"}]) ==> {"skipped": 1}
--- hint
Подойдёт `collections.Counter` или `dict.get(key, 0) + 1`.
--- solution
from collections import Counter

def count_statuses(results):
    return dict(Counter(r["status"] for r in results))

=== fizzbuzz | FizzBuzz | J
Функция `fizzbuzz(n)` возвращает список строк от 1 до n: кратные 3 заменяются на `"Fizz"`, кратные 5 на `"Buzz"`, кратные 15 на `"FizzBuzz"`.
--- starter
def fizzbuzz(n):
    pass
--- tests
fizzbuzz(5) ==> ["1", "2", "Fizz", "4", "Buzz"]
fizzbuzz(15)[-1] ==> "FizzBuzz"
fizzbuzz(0) ==> []
--- solution
def fizzbuzz(n):
    out = []
    for i in range(1, n + 1):
        s = ("Fizz" if i % 3 == 0 else "") + ("Buzz" if i % 5 == 0 else "")
        out.append(s or str(i))
    return out

=== unique-keep-order | Убрать дубли с сохранением порядка | J
Функция `unique(items)` убирает повторы из списка и сохраняет порядок первого появления.
--- starter
def unique(items):
    pass
--- tests
unique([3, 1, 3, 2, 1]) ==> [3, 1, 2]
unique(["chromium", "firefox", "chromium"]) ==> ["chromium", "firefox"]
unique([]) ==> []
--- hint
`set()` не сохраняет порядок, а `dict.fromkeys()` сохраняет.
--- solution
def unique(items):
    return list(dict.fromkeys(items))

=== validate-email | Простая валидация email | J
Функция `is_valid_email(s)` возвращает `True`, если в строке ровно один `@`, перед ним хотя бы один символ, после него домен с точкой, а сама строка не содержит пробелов. Точка не может быть первым или последним символом домена.
--- starter
def is_valid_email(s):
    pass
--- tests
is_valid_email("qa@teramind.co") ==> True
is_valid_email("no-at-sign.com") ==> False
is_valid_email("a@b@c.com") ==> False
is_valid_email("@site.com") ==> False
is_valid_email("user@site") ==> False
is_valid_email("user@.com") ==> False
is_valid_email("us er@site.com") ==> False
--- solution
def is_valid_email(s):
    if " " in s or s.count("@") != 1:
        return False
    local, domain = s.split("@")
    if not local or "." not in domain:
        return False
    return not domain.startswith(".") and not domain.endswith(".")

=== parse-log | Разбор лога | M
Каждая строка лога имеет вид `"2026-12-18 10:00:01 LEVEL message"`. Функция `count_levels(log)` получает многострочный текст и возвращает словарь с количеством строк по уровням. Пустые строки пропускаются.
--- starter
def count_levels(log):
    pass
--- tests
count_levels("2026-12-18 10:00:01 INFO started\n2026-12-18 10:00:02 ERROR boom\n2026-12-18 10:00:03 INFO ok") ==> {"INFO": 2, "ERROR": 1}
count_levels("") ==> {}
count_levels("\n2026-12-18 10:00:01 WARN slow request\n\n") ==> {"WARN": 1}
--- hint
`line.split(maxsplit=3)` даст дату, время, уровень и сообщение.
--- solution
def count_levels(log):
    result = {}
    for line in log.splitlines():
        if not line.strip():
            continue
        level = line.split(maxsplit=3)[2]
        result[level] = result.get(level, 0) + 1
    return result

=== flatten-json | Развернуть вложенный JSON | M
Функция `flatten(d)` превращает вложенный словарь в плоский с ключами через точку. Списки не разворачиваются.

Пример: `{"user": {"id": 1, "role": {"name": "qa"}}}` → `{"user.id": 1, "user.role.name": "qa"}`
--- starter
def flatten(d, prefix=""):
    pass
--- tests
flatten({"a": 1}) ==> {"a": 1}
flatten({"user": {"id": 1, "role": {"name": "qa"}}}) ==> {"user.id": 1, "user.role.name": "qa"}
flatten({"tags": [1, 2], "meta": {}}) ==> {"tags": [1, 2]}
--- hint
Рекурсия: если значение словарь, вызываем `flatten` с новым префиксом.
--- solution
def flatten(d, prefix=""):
    out = {}
    for k, v in d.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        else:
            out[key] = v
    return out

=== diff-dicts | Сравнить ожидаемый и фактический ответ | M
Функция `diff(expected, actual)` возвращает словарь с тремя ключами: `missing` (ключи, которых нет в actual), `extra` (лишние ключи в actual), `changed` (ключи с разными значениями). Списки ключей отсортированы. Сравниваем только верхний уровень.
--- starter
def diff(expected, actual):
    pass
--- tests
diff({"a": 1, "b": 2}, {"a": 1, "b": 2}) ==> {"missing": [], "extra": [], "changed": []}
diff({"a": 1, "b": 2}, {"a": 1, "c": 3}) ==> {"missing": ["b"], "extra": ["c"], "changed": []}
diff({"id": 1, "name": "x"}, {"id": 2, "name": "x"}) ==> {"missing": [], "extra": [], "changed": ["id"]}
--- hint
Операции над множествами ключей: `expected.keys() - actual.keys()`.
--- solution
def diff(expected, actual):
    e, a = expected.keys(), actual.keys()
    return {
        "missing": sorted(e - a),
        "extra": sorted(a - e),
        "changed": sorted(k for k in e & a if expected[k] != actual[k]),
    }

=== brackets | Сбалансированные скобки | M
Функция `is_balanced(s)` проверяет, что скобки `()`, `[]`, `{}` в строке правильно сбалансированы. Остальные символы игнорируются.
--- starter
def is_balanced(s):
    pass
--- tests
is_balanced("page.locator('div[data-x]').filter(has={})") ==> True
is_balanced("([)]") ==> False
is_balanced("((") ==> False
is_balanced("") ==> True
is_balanced("}{") ==> False
--- hint
Используйте стек: открывающие кладём, на закрывающей проверяем вершину.
--- solution
def is_balanced(s):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in s:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack

=== group-by-suite | Сгруппировать тесты по модулю | M
Дан список node id pytest вида `"tests/ui/test_login.py::test_ok"`. Функция `group_by_file(ids)` возвращает словарь «файл → список имён тестов» в исходном порядке.
--- starter
def group_by_file(ids):
    pass
--- tests
group_by_file(["tests/a.py::test_1", "tests/b.py::test_2", "tests/a.py::test_3"]) ==> {"tests/a.py": ["test_1", "test_3"], "tests/b.py": ["test_2"]}
group_by_file([]) ==> {}
group_by_file(["t.py::TestX::test_y"]) ==> {"t.py": ["TestX::test_y"]}
--- hint
`id.split("::", 1)` и `dict.setdefault(key, [])`.
--- solution
def group_by_file(ids):
    out = {}
    for node in ids:
        path, name = node.split("::", 1)
        out.setdefault(path, []).append(name)
    return out

=== parse-query | Разобрать query-строку | M
Функция `parse_query(url)` возвращает словарь параметров из URL. Если параметр повторяется, значение становится списком. Параметр без `=` получает пустую строку. Без стандартной `urllib` (на собесе часто просят руками).
--- starter
def parse_query(url):
    pass
--- tests
parse_query("https://site.com/search?q=playwright&page=2") ==> {"q": "playwright", "page": "2"}
parse_query("https://site.com/?tag=a&tag=b&debug") ==> {"tag": ["a", "b"], "debug": ""}
parse_query("https://site.com/path") ==> {}
--- solution
def parse_query(url):
    if "?" not in url:
        return {}
    query = url.split("?", 1)[1]
    out = {}
    for part in query.split("&"):
        if not part:
            continue
        key, _, value = part.partition("=")
        if key in out:
            if not isinstance(out[key], list):
                out[key] = [out[key]]
            out[key].append(value)
        else:
            out[key] = value
    return out

=== flaky-detector | Найти флаки-тесты | M
Дана история прогонов: список словарей `{"test": имя, "commit": хеш, "status": "passed" | "failed"}`. Флаки-тест это тест, который на одном и том же коммите и проходил, и падал. Функция `find_flaky(runs)` возвращает отсортированный список имён флаки-тестов.
--- starter
def find_flaky(runs):
    pass
--- tests
find_flaky([{"test": "a", "commit": "1", "status": "passed"}, {"test": "a", "commit": "1", "status": "failed"}, {"test": "b", "commit": "1", "status": "failed"}, {"test": "b", "commit": "2", "status": "passed"}]) ==> ["a"]
find_flaky([]) ==> []
find_flaky([{"test": "z", "commit": "9", "status": "failed"}, {"test": "z", "commit": "9", "status": "passed"}, {"test": "y", "commit": "9", "status": "passed"}, {"test": "y", "commit": "9", "status": "failed"}]) ==> ["y", "z"]
--- hint
Соберите множество статусов для пары (тест, коммит).
--- solution
def find_flaky(runs):
    seen = {}
    for r in runs:
        seen.setdefault((r["test"], r["commit"]), set()).add(r["status"])
    return sorted({t for (t, _), st in seen.items() if len(st) > 1})

=== retry-decorator | Декоратор retry | S
Напишите декоратор `retry(times)`, который повторяет вызов функции при исключении до `times` попыток и пробрасывает последнее исключение, если все попытки неудачны. Без пауз.

Тест использует функцию `make_flaky(n)`, которая падает первые `n` вызовов, а потом возвращает `"ok"`.
--- starter
def retry(times):
    pass


def make_flaky(n):
    state = {"calls": 0}
    def f():
        state["calls"] += 1
        if state["calls"] <= n:
            raise RuntimeError("fail")
        return "ok"
    return f
--- tests
retry(3)(make_flaky(2))() ==> "ok"
retry(1)(make_flaky(0))() ==> "ok"
retry(2)(make_flaky(5))() ==> RAISES RuntimeError
--- hint
Три уровня вложенности: `retry(times)` → `decorator(func)` → `wrapper(*args, **kwargs)`.
--- solution
import functools

def retry(times):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except Exception:
                    if attempt == times:
                        raise
        return wrapper
    return decorator


def make_flaky(n):
    state = {"calls": 0}
    def f():
        state["calls"] += 1
        if state["calls"] <= n:
            raise RuntimeError("fail")
        return "ok"
    return f

=== chunks | Разбить тесты на шарды | S
Функция `shard(tests, n)` раскладывает список тестов на `n` шардов по очереди (round-robin): первый тест в шард 0, второй в шард 1 и так далее. Вернуть список из `n` списков.
--- starter
def shard(tests, n):
    pass
--- tests
shard(["a", "b", "c", "d", "e"], 2) ==> [["a", "c", "e"], ["b", "d"]]
shard(["a"], 3) ==> [["a"], [], []]
shard([], 2) ==> [[], []]
--- hint
`tests[i::n]` для каждого i.
--- solution
def shard(tests, n):
    return [tests[i::n] for i in range(n)]

=== balanced-shards | Сбалансировать шарды по времени | S
Дан словарь «тест → время выполнения в секундах». Функция `balance(durations, n)` раскладывает тесты на `n` шардов так, чтобы суммы были как можно ближе: жадно, самые долгие тесты первыми, каждый в шард с минимальной текущей суммой (при равенстве в шард с меньшим индексом). Вернуть список сумм по шардам.
--- starter
def balance(durations, n):
    pass
--- tests
balance({"a": 10, "b": 7, "c": 5, "d": 3}, 2) ==> [13, 12]
balance({"a": 1, "b": 1, "c": 1}, 3) ==> [1, 1, 1]
balance({}, 2) ==> [0, 0]
--- hint
Сортируем значения по убыванию, на каждом шаге ищем индекс минимальной суммы.
--- solution
def balance(durations, n):
    sums = [0] * n
    for t in sorted(durations.values(), reverse=True):
        i = sums.index(min(sums))
        sums[i] += t
    return sums

=== wait-until | Поллинг с таймаутом | S
Напишите `wait_until(condition, timeout, interval, clock)`. Функция вызывает `condition()` пока он не вернёт truthy-значение и возвращает его. Если время вышло, выбрасывает `TimeoutError`. Время берётся из объекта `clock`: `clock.now()` текущее время, `clock.sleep(sec)` пауза. Так функцию можно тестировать без реального ожидания.

Проверьте условие хотя бы один раз, даже при `timeout=0`.
--- starter
def wait_until(condition, timeout, interval, clock):
    pass


class FakeClock:
    def __init__(self):
        self.t = 0
    def now(self):
        return self.t
    def sleep(self, sec):
        self.t += sec


def ready_after(clock, sec, value="ready"):
    return lambda: value if clock.now() >= sec else None
--- tests
(lambda c: wait_until(ready_after(c, 3), 10, 1, c))(FakeClock()) ==> "ready"
(lambda c: (wait_until(ready_after(c, 3), 10, 1, c), c.t)[1])(FakeClock()) ==> 3
(lambda c: wait_until(ready_after(c, 0), 0, 1, c))(FakeClock()) ==> "ready"
(lambda c: wait_until(ready_after(c, 50), 5, 1, c))(FakeClock()) ==> RAISES TimeoutError
--- solution
def wait_until(condition, timeout, interval, clock):
    deadline = clock.now() + timeout
    while True:
        result = condition()
        if result:
            return result
        if clock.now() >= deadline:
            raise TimeoutError(f"condition not met in {timeout}s")
        clock.sleep(interval)


class FakeClock:
    def __init__(self):
        self.t = 0
    def now(self):
        return self.t
    def sleep(self, sec):
        self.t += sec


def ready_after(clock, sec, value="ready"):
    return lambda: value if clock.now() >= sec else None

=== lru-cache | LRU-кеш | S
Реализуйте класс `LRUCache(capacity)` с методами `get(key)` (возвращает значение или `-1`) и `put(key, value)`. При переполнении удаляется ключ, к которому дольше всего не обращались. Классика собеседований.

Тест вызывает функцию `run(ops)`, которая уже написана и прогоняет операции через ваш класс.
--- starter
class LRUCache:
    def __init__(self, capacity):
        pass

    def get(self, key):
        pass

    def put(self, key, value):
        pass


def run(ops):
    cache = LRUCache(ops[0])
    out = []
    for op in ops[1:]:
        if op[0] == "put":
            cache.put(op[1], op[2])
        else:
            out.append(cache.get(op[1]))
    return out
--- tests
run([2, ["put", 1, 1], ["put", 2, 2], ["get", 1], ["put", 3, 3], ["get", 2], ["get", 3]]) ==> [1, -1, 3]
run([1, ["put", "a", 1], ["put", "a", 2], ["get", "a"]]) ==> [2]
run([2, ["get", 5]]) ==> [-1]
--- hint
`collections.OrderedDict` и `move_to_end` / `popitem(last=False)`.
--- solution
from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)


def run(ops):
    cache = LRUCache(ops[0])
    out = []
    for op in ops[1:]:
        if op[0] == "put":
            cache.put(op[1], op[2])
        else:
            out.append(cache.get(op[1]))
    return out

=== schema-check | Мини-валидатор схемы ответа | S
Функция `validate(data, schema)` проверяет словарь по схеме вида `{"id": int, "name": str, "tags": list}` и возвращает отсортированный список ошибок в формате `"field: missing"` или `"field: expected int, got str"`. Лишние поля разрешены. Учтите, что `bool` это подкласс `int` в Python, и `True` не должен проходить как `int`.
--- starter
def validate(data, schema):
    pass
--- tests
validate({"id": 1, "name": "qa"}, {"id": int, "name": str}) ==> []
validate({"id": "1"}, {"id": int, "name": str}) ==> ["id: expected int, got str", "name: missing"]
validate({"id": True}, {"id": int}) ==> ["id: expected int, got bool"]
validate({"tags": [], "extra": 1}, {"tags": list}) ==> []
--- hint
Сравнивайте `type(value) is expected` или отдельно отсекайте bool.
--- solution
def validate(data, schema):
    errors = []
    for field, expected in schema.items():
        if field not in data:
            errors.append(f"{field}: missing")
            continue
        value = data[field]
        if type(value) is not expected:
            errors.append(f"{field}: expected {expected.__name__}, got {type(value).__name__}")
    return sorted(errors)

=== top-slowest | Самые медленные тесты | M
Дан список `(имя, длительность)`. Функция `slowest(results, k)` возвращает имена `k` самых медленных тестов по убыванию длительности, при равенстве по алфавиту.
--- starter
def slowest(results, k):
    pass
--- tests
slowest([("a", 1.5), ("b", 3.0), ("c", 0.2)], 2) ==> ["b", "a"]
slowest([("x", 2), ("a", 2), ("m", 1)], 2) ==> ["a", "x"]
slowest([], 3) ==> []
--- hint
`sorted(results, key=lambda r: (-r[1], r[0]))`.
--- solution
def slowest(results, k):
    return [name for name, _ in sorted(results, key=lambda r: (-r[1], r[0]))[:k]]

=== mask-secrets | Маскирование секретов в логах | S
Функция `mask(text)` заменяет на `***` значения токенов и паролей в логах. Маскировать нужно значения после `password=`, `token=` и после `Bearer ` (до пробела, `&` или конца строки). Регистр ключей не важен.
--- starter
def mask(text):
    pass
--- tests
mask("GET /login?user=egor&password=secret123&x=1") ==> "GET /login?user=egor&password=***&x=1"
mask("Authorization: Bearer eyJhbGciOi.abc.def") ==> "Authorization: Bearer ***"
mask("TOKEN=abc def") ==> "TOKEN=*** def"
mask("nothing here") ==> "nothing here"
--- hint
Модуль `re`: `re.sub(r"(?i)(password=|token=|Bearer )[^\s&]+", r"\1***", text)`.
--- solution
import re

def mask(text):
    return re.sub(r"(?i)(password=|token=|bearer )[^\s&]+", r"\1***", text)

=== compose-word | Составить слово из букв другого | J
Встречалась на собесах в RU-компаниях. Функция `can_compose(source, target)` возвращает `True`, если слово `target` можно составить из букв слова `source`. Каждую букву можно использовать не больше раз, чем она встречается в `source`. Регистр не важен.
--- starter
def can_compose(source, target):
    pass
--- tests
can_compose("автоматизация", "тест") ==> False
can_compose("автоматизация", "тома") ==> True
can_compose("Playwright", "wrap") ==> True
can_compose("aab", "aaa") ==> False
can_compose("abc", "") ==> True
--- hint
`collections.Counter` умеет вычитать: `Counter(target) - Counter(source)` пуст, если букв хватает.
--- solution
from collections import Counter

def can_compose(source, target):
    return not (Counter(target.lower()) - Counter(source.lower()))

=== lucky-ticket | Счастливый билет | J
Классика RU-собесов. Билет из 6 цифр счастливый, если сумма первых трёх цифр равна сумме последних трёх. Функция `is_lucky(ticket)` принимает строку или число (ведущие нули у числа теряются, дополните до 6 знаков) и возвращает `True` или `False`.
--- starter
def is_lucky(ticket):
    pass
--- tests
is_lucky("123006") ==> True
is_lucky("123456") ==> False
is_lucky(1001) ==> True
is_lucky("000000") ==> True
--- hint
`str(ticket).zfill(6)`.
--- solution
def is_lucky(ticket):
    s = str(ticket).zfill(6)
    return sum(map(int, s[:3])) == sum(map(int, s[3:]))

=== password-check | Валидация пароля | J
Функция `password_errors(pwd)` возвращает список нарушенных правил в таком порядке: `"length"` (меньше 8 символов), `"digit"` (нет цифры), `"upper"` (нет заглавной буквы), `"lower"` (нет строчной), `"space"` (есть пробел). Пустой список значит, что пароль валиден.
--- starter
def password_errors(pwd):
    pass
--- tests
password_errors("Qwerty123") ==> []
password_errors("qwerty") ==> ["length", "digit", "upper"]
password_errors("QWERTY 12") ==> ["lower", "space"]
password_errors("") ==> ["length", "digit", "upper", "lower"]
--- solution
def password_errors(pwd):
    errors = []
    if len(pwd) < 8:
        errors.append("length")
    if not any(c.isdigit() for c in pwd):
        errors.append("digit")
    if not any(c.isupper() for c in pwd):
        errors.append("upper")
    if not any(c.islower() for c in pwd):
        errors.append("lower")
    if " " in pwd:
        errors.append("space")
    return errors

=== framed-word | Слово в рамке | J
Задача с live-coding в RU-компании. Функция `frame(word, width, height)` возвращает список строк: рамка из `*` заданной ширины и высоты, слово стоит в средней строке по центру (используйте `str.center`, при нечётной высоте средняя строка это `height // 2`). Если слово не помещается, выбросьте `ValueError`.
--- starter
def frame(word, width, height):
    pass
--- tests
frame("qa", 6, 3) ==> ["******", "* qa *", "******"]
frame("hi", 7, 5) ==> ["*******", "*     *", "*  hi *", "*     *", "*******"]
frame("toolong", 5, 3) ==> RAISES ValueError
--- hint
Внутренняя ширина `width - 2`, строка: `"*" + word.center(width - 2) + "*"`.
--- solution
def frame(word, width, height):
    inner = width - 2
    if len(word) > inner or height < 3:
        raise ValueError("word does not fit")
    lines = ["*" * width]
    for i in range(1, height - 1):
        text = word if i == height // 2 else ""
        lines.append("*" + text.center(inner) + "*")
    lines.append("*" * width)
    return lines

=== longest-run | Самая длинная серия одинаковых символов | M
Функция `longest_run(s)` возвращает кортеж `(символ, длина)` для самой длинной подряд идущей серии одинаковых символов. При равенстве берётся первая серия. Для пустой строки верните `("", 0)`.
--- starter
def longest_run(s):
    pass
--- tests
longest_run("aabbbcc") ==> ("b", 3)
longest_run("abc") ==> ("a", 1)
longest_run("") ==> ("", 0)
longest_run("zzzxxxx") ==> ("x", 4)
--- solution
def longest_run(s):
    best = ("", 0)
    i = 0
    while i < len(s):
        j = i
        while j < len(s) and s[j] == s[i]:
            j += 1
        if j - i > best[1]:
            best = (s[i], j - i)
        i = j
    return best

=== anagrams | Сгруппировать анаграммы | M
Частая задача на coding-раундах big tech. Функция `group_anagrams(words)` группирует слова-анаграммы. Порядок групп соответствует первому появлению, внутри группы исходный порядок.
--- starter
def group_anagrams(words):
    pass
--- tests
group_anagrams(["eat", "tea", "tan", "ate", "nat", "bat"]) ==> [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]
group_anagrams([]) ==> []
group_anagrams(["a"]) ==> [["a"]]
--- hint
Ключ группы: `"".join(sorted(word))`. Словарь сохраняет порядок вставки.
--- solution
def group_anagrams(words):
    groups = {}
    for w in words:
        groups.setdefault("".join(sorted(w)), []).append(w)
    return list(groups.values())

=== rotate | Циклический сдвиг массива | M
Функция `rotate(items, k)` сдвигает список вправо на `k` позиций и возвращает новый список. `k` может быть больше длины и отрицательным (сдвиг влево).
--- starter
def rotate(items, k):
    pass
--- tests
rotate([1, 2, 3, 4, 5], 2) ==> [4, 5, 1, 2, 3]
rotate([1, 2, 3], 4) ==> [3, 1, 2]
rotate([1, 2, 3], -1) ==> [2, 3, 1]
rotate([], 3) ==> []
--- hint
`k % len(items)` и два среза. Не забудьте пустой список.
--- solution
def rotate(items, k):
    if not items:
        return []
    k %= len(items)
    return items[-k:] + items[:-k] if k else items[:]

=== binary-search | Бинарный поиск | M
Функция `search(nums, target)` ищет `target` в отсортированном списке и возвращает индекс или `-1`. Сложность должна быть O(log n), без `list.index` и `in`.
--- starter
def search(nums, target):
    pass
--- tests
search([1, 3, 5, 7, 9, 11], 7) ==> 3
search([1, 3, 5], 4) ==> -1
search([], 1) ==> -1
search([2], 2) ==> 0
search([1, 2, 3, 4, 5, 6, 7, 8], 1) ==> 0
--- solution
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1

=== gas-station | Заправки по кругу (Amazon) | S
Задача из DSA-раунда Amazon SDET II (LeetCode 134). По кругу стоят заправки: `gas[i]` топлива можно взять на станции `i`, `cost[i]` нужно, чтобы доехать до следующей. Бак изначально пуст. Верните индекс станции, с которой можно проехать полный круг, или `-1`. Если ответ есть, он единственный.
--- starter
def can_complete_circuit(gas, cost):
    pass
--- tests
can_complete_circuit([1, 2, 3, 4, 5], [3, 4, 5, 1, 2]) ==> 3
can_complete_circuit([2, 3, 4], [3, 4, 3]) ==> -1
can_complete_circuit([5], [4]) ==> 0
can_complete_circuit([3, 1, 1], [1, 2, 2]) ==> 0
--- hint
Если суммарного топлива меньше суммарной стоимости, ответа нет. Иначе идите жадно: если бак ушёл в минус на станции i, старт точно после i.
--- solution
def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    start, tank = 0, 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:
            start, tank = i + 1, 0
    return start

=== zigzag | Зигзаг-преобразование (Amazon) | S
Тоже из раунда Amazon SDET II (LeetCode 6). Строку записывают зигзагом в `rows` строк и читают построчно. Для `"PAYPALISHIRING"` и 3 строк:
```text
P   A   H   N
A P L S I I G
Y   I   R
```
Результат: `"PAHNAPLSIIGYIR"`. Напишите `convert(s, rows)`.
--- starter
def convert(s, rows):
    pass
--- tests
convert("PAYPALISHIRING", 3) ==> "PAHNAPLSIIGYIR"
convert("PAYPALISHIRING", 4) ==> "PINALSIGYAHRPI"
convert("A", 1) ==> "A"
convert("AB", 1) ==> "AB"
--- hint
Идите по строке, кладите символ в текущую строку, меняйте направление на первой и последней строке.
--- solution
def convert(s, rows):
    if rows == 1 or rows >= len(s):
        return s
    lines = [""] * rows
    row, step = 0, 1
    for ch in s:
        lines[row] += ch
        if row == 0:
            step = 1
        elif row == rows - 1:
            step = -1
        row += step
    return "".join(lines)

=== merge-intervals | Объединить интервалы времени | S
Популярная задача на собесах в big tech. Дан список окон обслуживания стенда `[start, end]`. Функция `merge(intervals)` объединяет пересекающиеся и соприкасающиеся интервалы и возвращает их отсортированными.
--- starter
def merge(intervals):
    pass
--- tests
merge([[1, 3], [2, 6], [8, 10], [15, 18]]) ==> [[1, 6], [8, 10], [15, 18]]
merge([[1, 4], [4, 5]]) ==> [[1, 5]]
merge([[5, 7], [1, 2]]) ==> [[1, 2], [5, 7]]
merge([]) ==> []
--- hint
Отсортировать по началу и идти одним проходом, расширяя последний интервал.
--- solution
def merge(intervals):
    out = []
    for s, e in sorted(intervals):
        if out and s <= out[-1][1]:
            out[-1][1] = max(out[-1][1], e)
        else:
            out.append([s, e])
    return out
