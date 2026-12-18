## Git
```bash
git switch -c feature/login-tests
git add -p
git commit -m "Add login tests"
git push -u origin feature/login-tests
git rebase origin/main     # линейная история
git stash / git stash pop
git revert <sha>           # безопасный откат
```

## Docker
```dockerfile
FROM mcr.microsoft.com/playwright/python:v1.49.0-noble
WORKDIR /tests
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["pytest", "-n", "auto"]
```
Зависимости копируются до кода, чтобы кешировался слой.

## Пайплайн
| Когда | Что |
|---|---|
| Каждый PR | линтеры, юнит, API, smoke UI |
| Мерж в main | расширенный регресс |
| Ночью | полный регресс, кроссбраузер |
| После деплоя | smoke на окружении |

## Ускорение
- `pytest -n auto` внутри машины.
- Шардирование по машинам (`pytest-split`, matrix в CI).
- Кеш зависимостей.
- Логин через `storage_state`.
- Только затронутые тесты на PR.

## Артефакты при падении
Трейсы Playwright, скриншоты, видео, логи, Allure-результаты. Загружать только при падении, чтобы экономить место.
