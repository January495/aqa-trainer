## Типы данных
| Тип | Изменяемый | Пример |
|---|---|---|
| int, float, bool, str | нет | `42`, `"qa"` |
| tuple, frozenset | нет | `(1, 2)` |
| list | да | `[1, 2]` |
| dict | да | `{"k": "v"}` |
| set | да | `{1, 2}` |

Хешируемые (неизменяемые) объекты можно использовать как ключи словаря и элементы множества.

## Функции
- `*args` собирает позиционные аргументы в кортеж, `**kwargs` именованные в словарь.
- Значение по умолчанию вычисляется один раз: не используйте `[]` и `{}` по умолчанию, используйте `None`.
- Области видимости LEGB: Local, Enclosing, Global, Built-in. `nonlocal` и `global` для записи.
- Замыкание: внутренняя функция запоминает переменные внешней.

## Декораторы
```python
import functools

def log_step(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print("STEP:", func.__name__)
        return func(*args, **kwargs)
    return wrapper
```
С параметрами нужен ещё один уровень: `def retry(times): def decorator(func): ...`.

## Генераторы и итераторы
- `yield` делает функцию генератором: значения вычисляются лениво.
- Генераторное выражение `(x for x in data)` не создаёт список в памяти.
- Итератор можно пройти только один раз.

## Контекстные менеджеры
```python
from contextlib import contextmanager

@contextmanager
def temp_setting(obj, name, value):
    old = getattr(obj, name)
    setattr(obj, name, value)
    try:
        yield
    finally:
        setattr(obj, name, old)
```

## ООП
- `__init__` инициализация, `self` экземпляр.
- `@classmethod` получает `cls`, `@staticmethod` ничего не получает, `@property` метод как атрибут.
- `super()` идёт по MRO (`Class.__mro__`).
- `@dataclass` генерирует `__init__`, `__repr__`, `__eq__`.

## Исключения
```python
try:
    ...
except (TimeoutError, ConnectionError) as e:
    ...
else:
    ...  # не было исключения
finally:
    ...  # всегда
```
Свои исключения наследуют от `Exception`. `raise ... from e` сохраняет причину.

## Конкурентность
| Инструмент | Для чего | Ограничение |
|---|---|---|
| threading | I/O | GIL для CPU |
| multiprocessing | CPU | дорого по памяти |
| asyncio | много I/O | весь стек должен быть async |

pytest-xdist использует процессы.

## Полезное из стандартной библиотеки
`collections` (Counter, defaultdict, OrderedDict, deque), `itertools`, `functools` (wraps, lru_cache, partial), `pathlib`, `json`, `re`, `datetime`, `logging`, `dataclasses`, `typing`, `uuid`.
