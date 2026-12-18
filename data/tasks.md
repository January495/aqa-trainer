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
