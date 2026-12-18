## Слои фреймворка
```text
tests/       что проверяем (сценарии, assert)
pages/       Page Objects и компоненты UI
api/         клиенты и модели API
fixtures/    подготовка окружения и данных
data/        фабрики тестовых данных
config/      настройки окружений
```
Тесты не знают про селекторы и URL.

## Page Object
```python
class OrdersPage:
    def __init__(self, page):
        self.page = page
        self.table = Table(page.get_by_role("table"))
        self.create_btn = page.get_by_role("button", name="Новый заказ")

    def open(self):
        self.page.goto("/orders")
        return self
```
Компоненты (таблица, модалка, хедер) отдельными классами с корневым локатором.

## Паттерны
- **Page Object / Page Component**: UI.
- **Factory / Builder**: тестовые данные.
- **Fixture factory**: создание и очистка.
- **Strategy**: разные реализации (браузер, окружение).
- **Facade / Steps**: бизнес-шаги поверх нескольких страниц.
- **AAA / Given-When-Then**: структура теста.

## Правила
1. Никаких `sleep`.
2. Данные уникальные и создаются под тест.
3. Проверки в тестах, действия в Page Object.
4. Подготовка через API, проверка через UI.
5. Один тест проверяет одно поведение.
6. Линтер, типы и ревью для кода тестов.
