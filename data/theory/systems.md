## Кэш: шпаргалка
| Термин | Коротко |
|---|---|
| hit / miss | нашли в кэше / идём в источник |
| TTL | срок жизни записи |
| инвалидация | сброс записи при изменении данных |
| LRU / LFU | вытесняем давно не нужное / редко нужное |
| cache-aside | читаем кэш, при промахе БД и кладём в кэш; при записи удаляем ключ |
| write-through / write-back | пишем сразу в оба / сначала в кэш, потом в БД |
| stampede | истекла популярная запись, все разом в БД |

Проверять: инвалидацию, изоляцию пользователей (ключ с id), `Cache-Control` на личных страницах, TTL через управляемое время.

## Консистентность
- **Strong**: после записи все читают новое.
- **Eventual**: сойдётся со временем. Тестируем опросом с таймаутом, не `sleep`.
- **Read-your-writes**: автор сразу видит своё.
- **CAP**: при разрыве сети выбираем C или A. **PACELC**: иначе выбираем Latency или Consistency.
- **Кворум**: W + R > N.
- **Split brain**: два лидера после сбоя сети. Лечится кворумом большинства и консенсусом (Raft).

```python
def wait_until(check, timeout=10, interval=0.3):
    deadline = time.monotonic() + timeout
    while not (result := check()):
        if time.monotonic() > deadline:
            raise AssertionError("не дождались")
        time.sleep(interval)
    return result
```

## Конфликты одновременных правок
| Подход | Суть | Теряет правки | Офлайн |
|---|---|---|---|
| LWW | побеждает поздняя метка времени | да | да |
| Optimistic locking | версия записи, 409/412 при устаревшей | нет, просит перечитать | нет |
| Векторные часы | находят параллельные правки | нет, показывают конфликт | да |
| OT | трансформация операций, нужен сервер | нет | плохо |
| CRDT | слияние в любом порядке | нет | отлично |

Тест: два `BrowserContext`, правки разных и одного поля, `context.set_offline(True)`, сходимость.

## Очереди
- Доставка: at-most-once, **at-least-once** (дубли!), exactly-once = at-least-once + идемпотентность.
- Идемпотентный потребитель: помним id обработанных сообщений. В HTTP: `Idempotency-Key`.
- Ретраи: exponential backoff + jitter + лимит, потом **DLQ**.
- **Outbox**: событие пишется в той же транзакции, что и данные.
- **Saga**: шаги + компенсации.

Проверять: дубли, порядок, битые сообщения, падение потребителя, компенсации.

## Надёжность
- Таймаут на каждый сетевой вызов (`requests.get(url, timeout=5)`).
- **Circuit breaker**: closed → open → half-open.
- **Rate limiting**: 429 + `Retry-After`; алгоритм token bucket.
- **Graceful degradation**: `page.route(...)` → 500 для второстепенного сервиса, главное работает.
- **SLI / SLO / SLA**, error budget: 99,9% ≈ 43 мин простоя в месяц.
- Наблюдаемость: логи, метрики, трейсы (OpenTelemetry). Прикладывайте trace id к упавшему тесту.

## Базы данных
- **ACID**: атомарность, согласованность, изоляция, долговечность.
- Изоляция: Read Uncommitted → Read Committed → Repeatable Read → Serializable.
- Аномалии: грязное чтение, неповторяемое чтение, фантомы, lost update.
- Гонка «последний товар»: параллельные запросы, ждём один 200 и остаток 0.
- `EXPLAIN ANALYZE`: Seq Scan = перебор, Index Scan = индекс.
- **N+1**: считать запросы, тестировать на объёмных данных.

## Нагрузка
- p50 / p95 / p99 вместо среднего.
- Load, stress, spike, soak.
- Закон Литтла: L = λ × W.
- Locust (Python), k6, JMeter, Gatling. Браузер для нагрузки не годится.

```python
from locust import HttpUser, task, between
class User(HttpUser):
    wait_time = between(1, 3)
    @task
    def product(self):
        self.client.get("/api/products/7")
```

## Безопасность
| Уязвимость | Автотест |
|---|---|
| IDOR / контроль доступа | ресурс A запрашиваем от B → 403/404; админ-эндпоинт обычным пользователем → 403 |
| XSS | `<img src=x onerror=alert(1)>`, `page.on("dialog")` пуст, текст виден как текст |
| SQLi | `' OR '1'='1` в поля: нет 500 и лишних данных |
| CSRF | запрос без токена отклоняется, cookie `SameSite` |
| Cookie | `HttpOnly`, `Secure`, `SameSite` |
| CORS | `Origin: https://evil.example` не получает разрешения |
| Токены | истёкший, подделанный, после логаута → 401 |

## Браузер
- DOM → стили → layout → paint. Элемент в DOM ≠ готов к клику.
- JS однопоточный, event loop: эффекты клика появляются чуть позже, нужны web-first assertions.
- SPA / SSR / гидрация: до гидрации клики не работают.
- Cookie уходят на сервер; localStorage, sessionStorage, IndexedDB нет.
- Service worker может мешать `page.route`: `service_workers="block"`.
- WebSocket: `page.expect_websocket()`, `ws.expect_event("framereceived")`.
- Собирайте `page.on("pageerror")` в фикстуре.
