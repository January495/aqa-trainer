## Основы
```sql
SELECT u.email, COUNT(o.id) AS orders
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE u.created_at > '2026-01-01'
GROUP BY u.email
HAVING COUNT(o.id) > 3
ORDER BY orders DESC
LIMIT 10;
```
Порядок выполнения: FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.

## JOIN
- **INNER**: только совпадения.
- **LEFT**: всё слева + совпадения справа.
- **FULL**: всё с обеих сторон.

## Оконные функции
```sql
SELECT * FROM (
  SELECT o.*, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn
  FROM orders o
) t WHERE rn = 1;
```

## Из Python
```python
import psycopg

with psycopg.connect(DSN) as conn:
    row = conn.execute("SELECT status FROM orders WHERE id = %s", (order_id,)).fetchone()
```
Параметры только через плейсхолдеры, никогда f-строкой.
