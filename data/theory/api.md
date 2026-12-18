## HTTP-методы
| Метод | Действие | Идемпотентен |
|---|---|---|
| GET | получить | да |
| POST | создать | нет |
| PUT | заменить целиком | да |
| PATCH | изменить частично | не гарантирован |
| DELETE | удалить | да |

## Статусы
- **2xx**: 200 OK, 201 Created, 204 No Content
- **3xx**: 301, 302, 304 Not Modified
- **4xx**: 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404, 409 Conflict, 422 Unprocessable, 429 Too Many Requests
- **5xx**: 500, 502 Bad Gateway, 503 Unavailable, 504 Gateway Timeout

## Что проверять в API-тесте
1. Статус-код.
2. Схема тела (типы, обязательные поля).
3. Значения и бизнес-логика.
4. Заголовки.
5. Побочные эффекты (запись создалась).
6. Негативные кейсы: валидация, права, несуществующий ресурс.
7. Время ответа.

## Клиент на requests
```python
import requests

class ApiClient:
    def __init__(self, base_url, token):
        self.base_url = base_url
        self.s = requests.Session()
        self.s.headers["Authorization"] = f"Bearer {token}"

    def get(self, path, **kw):
        kw.setdefault("timeout", 10)
        return self.s.get(self.base_url + path, **kw)
```

## Валидация через pydantic
```python
from pydantic import BaseModel

class User(BaseModel):
    id: int
    email: str
    is_active: bool

user = User.model_validate(resp.json())
```

## Аутентификация
- **Session + cookie**: состояние на сервере.
- **JWT**: header.payload.signature, проверять `exp`, подделку подписи, смену роли.
- **OAuth 2.0**: получение access token через authorization server, refresh token.
- **API key**: в заголовке, не в URL.
