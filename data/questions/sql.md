## [J] Какие виды JOIN вы знаете?
`INNER JOIN` только совпадающие строки из обеих таблиц. `LEFT JOIN` все строки левой таблицы и совпадения из правой (иначе NULL). `RIGHT JOIN` наоборот. `FULL OUTER JOIN` все строки обеих. `CROSS JOIN` декартово произведение.

## [J] Чем WHERE отличается от HAVING?
`WHERE` фильтрует строки до группировки, `HAVING` фильтрует группы после `GROUP BY` и может использовать агрегаты:

```sql
SELECT user_id, COUNT(*) AS orders
FROM orders
WHERE status = 'paid'
GROUP BY user_id
HAVING COUNT(*) > 5;
```

## [J] Как найти дубликаты email в таблице users?
```sql
SELECT email, COUNT(*)
FROM users
GROUP BY email
HAVING COUNT(*) > 1;
```

## [M] Зачем автоматизатору SQL в тестах?
Проверить, что действие в UI или API действительно записалось в БД с правильными значениями, подготовить и очистить данные, найти подходящие тестовые сущности. В Python: `psycopg`, `sqlalchemy`. Важно не завязывать все проверки на БД: это внутренняя деталь, которая меняется.

## [M] Что такое индекс и как он влияет на производительность?
Структура данных (обычно B-tree), ускоряющая поиск по колонкам. Ускоряет SELECT с фильтрами и JOIN, но замедляет INSERT и UPDATE и занимает место. Посмотреть, используется ли индекс: `EXPLAIN ANALYZE`.

## [M] Что такое транзакция и ACID?
Транзакция это группа операций, которая выполняется целиком или не выполняется. ACID: Atomicity (всё или ничего), Consistency (данные остаются корректными), Isolation (параллельные транзакции не мешают друг другу), Durability (подтверждённое сохраняется). В тестах иногда оборачивают тест в транзакцию и откатывают её в конце для очистки.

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

## [S] Что такое оконные функции?
Функции, которые считают значение по набору строк, связанных с текущей, не схлопывая их в одну: `ROW_NUMBER()`, `RANK()`, `LAG()`, `SUM() OVER (PARTITION BY ... ORDER BY ...)`. Пример: последний заказ каждого пользователя через `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) = 1`.
