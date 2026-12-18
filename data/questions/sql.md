## [J] Какие виды JOIN вы знаете?
`INNER JOIN` только совпадающие строки из обеих таблиц. `LEFT JOIN` все строки левой таблицы и совпадения из правой (иначе NULL). `RIGHT JOIN` наоборот. `FULL OUTER JOIN` все строки обеих. `CROSS JOIN` декартово произведение.

?= INNER, LEFT, RIGHT, FULL, CROSS
?- UP, DOWN, MIDDLE
?- SELECT, INSERT, UPDATE
?- PRIMARY, FOREIGN, UNIQUE
?> sql: SELECT, фильтры и JOIN

## [J] Чем WHERE отличается от HAVING?
`WHERE` фильтрует строки до группировки, `HAVING` фильтрует группы после `GROUP BY` и может использовать агрегаты:

```sql
SELECT user_id, COUNT(*) AS orders
FROM orders
WHERE status = 'paid'
GROUP BY user_id
HAVING COUNT(*) > 5;
```

?= WHERE фильтрует строки до группировки, HAVING группы после
?- HAVING до группировки, WHERE после
?- Это синонимы
?- HAVING только для JOIN
?> sql: Группировка, агрегаты и подзапросы

## [J] Как найти дубликаты email в таблице users?
```sql
SELECT email, COUNT(*)
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

?= GROUP BY email HAVING COUNT(*) > 1
?- SELECT DISTINCT email
?- ORDER BY email
?- WHERE email = email
?> sql: Группировка, агрегаты и подзапросы

## [M] Зачем автоматизатору SQL в тестах?
Проверить, что действие в UI или API действительно записалось в БД с правильными значениями, подготовить и очистить данные, найти подходящие тестовые сущности. В Python: `psycopg`, `sqlalchemy`. Важно не завязывать все проверки на БД: это внутренняя деталь, которая меняется.

?= Проверить запись в БД, подготовить и очистить данные
?- Чтобы заменить API-тесты полностью
?- Для запуска браузера
?- SQL автоматизатору не нужен
?> sql: SELECT, фильтры и JOIN

## [M] Что такое индекс и как он влияет на производительность?
Структура данных (обычно B-tree), ускоряющая поиск по колонкам. Ускоряет SELECT с фильтрами и JOIN, но замедляет INSERT и UPDATE и занимает место. Посмотреть, используется ли индекс: `EXPLAIN ANALYZE`.

?= Структура для ускорения поиска, замедляет запись
?- Резервная копия таблицы
?- Ограничение на уникальность
?- Список всех таблиц
?> sql: Оконные функции, транзакции и индексы

## [M] Что такое транзакция и ACID?
Транзакция это группа операций, которая выполняется целиком или не выполняется. ACID: Atomicity (всё или ничего), Consistency (данные остаются корректными), Isolation (параллельные транзакции не мешают друг другу), Durability (подтверждённое сохраняется). В тестах иногда оборачивают тест в транзакцию и откатывают её в конце для очистки.

?= Группа операций всё или ничего; Atomicity, Consistency, Isolation, Durability
?- Запрос SELECT
?- Резервное копирование
?- Индекс для ускорения
?> sql: Оконные функции, транзакции и индексы

## [S] Найдите вторую по величине зарплату.
```sql
SELECT MAX(salary) FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);

-- или через оконную функцию
SELECT salary FROM (
  SELECT salary, DENSE_RANK() OVER (ORDER BY salary DESC) AS r
  FROM employees
) t WHERE r = 2 LIMIT 1;
```

?= MAX с подзапросом меньше MAX или DENSE_RANK = 2
?- ORDER BY salary LIMIT 2
?- MIN(salary)
?- SELECT salary WHERE id = 2
?> sql: Группировка, агрегаты и подзапросы

## [S] Что такое оконные функции?
Функции, которые считают значение по набору строк, связанных с текущей, не схлопывая их в одну: `ROW_NUMBER()`, `RANK()`, `LAG()`, `SUM() OVER (PARTITION BY ... ORDER BY ...)`. Пример: последний заказ каждого пользователя через `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) = 1`.

?= Расчёт по набору строк без схлопывания: ROW_NUMBER, LAG, SUM OVER
?- Функции для работы с окнами браузера
?- Агрегаты, которые схлопывают строки
?- Триггеры
?> sql: Оконные функции, транзакции и индексы

## [J] Чем DELETE отличается от TRUNCATE и DROP?
`DELETE FROM t WHERE ...` удаляет строки по условию, пишет каждую строку в журнал, срабатывают триггеры, можно откатить транзакцию. `TRUNCATE t` быстро очищает всю таблицу без условия, сбрасывает счётчики (в PostgreSQL тоже транзакционный). `DROP TABLE t` удаляет саму таблицу вместе со структурой.

?= DELETE по условию, TRUNCATE очищает всё, DROP удаляет таблицу
?- DROP очищает строки, DELETE удаляет таблицу
?- Это синонимы
?- TRUNCATE удаляет базу данных
?> sql: Группировка, агрегаты и подзапросы

## [J] Что такое первичный и внешний ключ?
Первичный ключ (PRIMARY KEY) уникально идентифицирует строку: уникален и не NULL. Может быть составным из нескольких колонок (например, `(order_id, product_id)` в таблице-связке). Внешний ключ (FOREIGN KEY) ссылается на первичный ключ другой таблицы и не даёт вставить ссылку на несуществующую запись.

?= PK уникально идентифицирует строку, FK ссылается на PK другой таблицы
?- FK уникален, PK ссылается на другую таблицу
?- Это синонимы
?- PK может быть NULL
?> sql: SELECT, фильтры и JOIN

## [M] Чем UNION отличается от UNION ALL?
`UNION` объединяет результаты двух запросов и убирает дубликаты (дороже, нужна сортировка или хеширование). `UNION ALL` оставляет все строки. Ограничения: одинаковое количество колонок и совместимые типы, имена колонок берутся из первого запроса.

?= UNION убирает дубли, UNION ALL оставляет все строки
?- UNION ALL убирает дубли
?- UNION соединяет колонки
?- Разницы нет
?> sql: Группировка, агрегаты и подзапросы

## [M] Что такое VIEW и чем она отличается от таблицы?
Представление это сохранённый SELECT, который выглядит как таблица, но обычно не хранит данные: каждый раз выполняется исходный запрос. Удобно для сложных JOIN и ограничения доступа к колонкам. Материализованное представление (`MATERIALIZED VIEW`) хранит результат и обновляется отдельно.

?= Сохранённый SELECT, обычно без хранения данных
?- Копия таблицы на диске
?- Индекс
?- Резервная копия БД
?> sql: Оконные функции, транзакции и индексы

## [M] Как найти клиентов без заказов?
```sql
-- через LEFT JOIN
SELECT c.* FROM clients c
LEFT JOIN orders o ON o.client_id = c.id
WHERE o.id IS NULL;

-- через NOT EXISTS
SELECT * FROM clients c
WHERE NOT EXISTS (SELECT 1 FROM orders o WHERE o.client_id = c.id);
```
Осторожно с `NOT IN`: если в подзапросе есть NULL, запрос вернёт пустой результат.

?= LEFT JOIN с WHERE o.id IS NULL или NOT EXISTS
?- INNER JOIN orders
?- SELECT * FROM orders
?- WHERE orders = 0
?> sql: SELECT, фильтры и JOIN

## [M] Как вывести сотрудника и имя его начальника из одной таблицы?
SELF JOIN, то есть соединение таблицы с самой собой:
```sql
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id;
```
`LEFT JOIN`, чтобы не потерять сотрудников без начальника (директора).

?= SELF JOIN таблицы с самой собой по manager_id
?- UNION двух таблиц
?- CROSS JOIN
?- Это невозможно в SQL
?> sql: SELECT, фильтры и JOIN

## [S] Как посчитать накопительную сумму заказов по клиенту и разницу с предыдущим заказом?
```sql
SELECT client_id, created_at, amount,
       SUM(amount) OVER (PARTITION BY client_id ORDER BY created_at) AS running_total,
       amount - LAG(amount) OVER (PARTITION BY client_id ORDER BY created_at) AS diff_prev
FROM orders;
```

?= SUM OVER (PARTITION BY ... ORDER BY ...) и LAG
?- GROUP BY с MAX
?- Только через Python
?- DISTINCT по сумме
?> sql: Оконные функции, транзакции и индексы
