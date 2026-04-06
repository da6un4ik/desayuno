# Breakfast recipes → Supabase

Скрипт парсит рецепт со страницы Allrecipes (через JSON-LD) и загружает его в Supabase.

## Установка

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Переменные окружения

```bash
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
# либо SUPABASE_ANON_KEY / SUPABASE_PUBLISHABLE_KEY / SUPABASE_KEY
```

## Запуск для указанной страницы

```bash
python scraper_to_supabase.py \
  "https://www.allrecipes.com/sheet-pan-sausage-egg-sandwiches-recipe-11924418"

# Или без export:
python scraper_to_supabase.py \
  "https://www.allrecipes.com/sheet-pan-sausage-egg-sandwiches-recipe-11924418" \
  --supabase-url "https://<project>.supabase.co" \
  --supabase-key "<service_role|anon|publishable key>"
```

## Проверка без записи в БД

```bash
python scraper_to_supabase.py \
  "https://www.allrecipes.com/sheet-pan-sausage-egg-sandwiches-recipe-11924418" \
  --dry-run
```

## Рекомендуемая структура таблицы

```sql
create table if not exists public.recipes (
  id bigint generated always as identity primary key,
  source_url text unique not null,
  title text not null,
  description text,
  image_url text,
  author text,
  date_published text,
  prep_time text,
  cook_time text,
  total_time text,
  yield_value text,
  ingredients jsonb not null,
  instructions jsonb not null,
  nutrition jsonb not null,
  category text not null default 'breakfast',
  created_at timestamptz not null default now()
);
```
