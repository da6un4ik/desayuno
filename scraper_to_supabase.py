#!/usr/bin/env python3
"""Парсинг рецепта с Allrecipes и загрузка в Supabase."""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import dataclass, asdict
from typing import Any

import requests
from bs4 import BeautifulSoup
from supabase import Client, create_client


@dataclass
class Recipe:
    source_url: str
    title: str
    description: str | None
    image_url: str | None
    author: str | None
    date_published: str | None
    prep_time: str | None
    cook_time: str | None
    total_time: str | None
    yield_value: str | None
    ingredients: list[str]
    instructions: list[str]
    nutrition: dict[str, Any]
    category: str


def fetch_html(url: str, timeout: int = 20) -> str:
    response = requests.get(
        url,
        timeout=timeout,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (X11; Linux x86_64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/123.0.0.0 Safari/537.36"
            )
        },
    )
    response.raise_for_status()
    return response.text


def _recipe_from_json_ld(json_ld: Any) -> dict[str, Any] | None:
    if isinstance(json_ld, list):
        for item in json_ld:
            found = _recipe_from_json_ld(item)
            if found:
                return found
        return None

    if not isinstance(json_ld, dict):
        return None

    node_type = json_ld.get("@type")
    if node_type == "Recipe" or (isinstance(node_type, list) and "Recipe" in node_type):
        return json_ld

    if "@graph" in json_ld and isinstance(json_ld["@graph"], list):
        return _recipe_from_json_ld(json_ld["@graph"])

    return None


def _normalize_yield(value: Any) -> str | None:
    if isinstance(value, str):
        return value
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, list):
        parts = [item for item in value if isinstance(item, str) and item.strip()]
        return ", ".join(parts) if parts else None
    return None


def _extract_instructions(value: Any) -> list[str]:
    instructions: list[str] = []
    if isinstance(value, str):
        return [value]
    if not isinstance(value, list):
        return instructions

    for step in value:
        if isinstance(step, str):
            instructions.append(step)
            continue
        if not isinstance(step, dict):
            continue

        if step.get("@type") == "HowToSection":
            for item in step.get("itemListElement", []):
                if isinstance(item, dict) and item.get("text"):
                    instructions.append(item["text"])
            continue

        text = step.get("text")
        if text:
            instructions.append(text)

    return instructions


def extract_recipe_from_html(html: str, source_url: str, default_category: str = "breakfast") -> Recipe:
    soup = BeautifulSoup(html, "html.parser")

    recipe_json: dict[str, Any] | None = None
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        raw = script.string or script.get_text(strip=True)
        if not raw:
            continue
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError:
            continue

        recipe_json = _recipe_from_json_ld(parsed)
        if recipe_json:
            break

    if not recipe_json:
        raise ValueError("Не удалось найти JSON-LD Recipe на странице")

    author_value = recipe_json.get("author")
    author_name = None
    if isinstance(author_value, dict):
        author_name = author_value.get("name")
    elif isinstance(author_value, list) and author_value:
        first_author = author_value[0]
        if isinstance(first_author, dict):
            author_name = first_author.get("name")
        elif isinstance(first_author, str):
            author_name = first_author
    elif isinstance(author_value, str):
        author_name = author_value

    image_value = recipe_json.get("image")
    image_url = None
    if isinstance(image_value, str):
        image_url = image_value
    elif isinstance(image_value, list) and image_value:
        first_image = image_value[0]
        if isinstance(first_image, str):
            image_url = first_image
        elif isinstance(first_image, dict):
            image_url = first_image.get("url")
    elif isinstance(image_value, dict):
        image_url = image_value.get("url")

    instructions = _extract_instructions(recipe_json.get("recipeInstructions", []))

    ingredients = [item for item in recipe_json.get("recipeIngredient", []) if isinstance(item, str)]

    return Recipe(
        source_url=source_url,
        title=recipe_json.get("name", "").strip(),
        description=recipe_json.get("description"),
        image_url=image_url,
        author=author_name,
        date_published=recipe_json.get("datePublished"),
        prep_time=recipe_json.get("prepTime"),
        cook_time=recipe_json.get("cookTime"),
        total_time=recipe_json.get("totalTime"),
        yield_value=_normalize_yield(recipe_json.get("recipeYield")),
        ingredients=ingredients,
        instructions=instructions,
        nutrition=recipe_json.get("nutrition", {}),
        category=default_category,
    )


def get_supabase_client(supabase_url: str | None = None, supabase_key: str | None = None) -> Client:
    supabase_url = supabase_url or os.getenv("SUPABASE_URL")
    supabase_key = (
        supabase_key
        or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_ANON_KEY")
        or os.getenv("SUPABASE_PUBLISHABLE_KEY")
        or os.getenv("SUPABASE_KEY")
    )

    if not supabase_url or not supabase_key:
        raise EnvironmentError(
            "Нужны SUPABASE_URL и ключ Supabase: SUPABASE_SERVICE_ROLE_KEY, "
            "SUPABASE_ANON_KEY, SUPABASE_PUBLISHABLE_KEY или SUPABASE_KEY"
        )

    return create_client(supabase_url, supabase_key)


def upsert_recipe(client: Client, table: str, recipe: Recipe) -> dict[str, Any]:
    payload = asdict(recipe)
    response = (
        client.table(table)
        .upsert(payload, on_conflict="source_url")
        .execute()
    )
    return {"count": len(response.data or []), "data": response.data}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Парсинг рецептов с Allrecipes в Supabase")
    parser.add_argument("url", help="URL страницы рецепта")
    parser.add_argument("--table", default="recipes", help="Таблица Supabase (по умолчанию: recipes)")
    parser.add_argument("--category", default="breakfast", help="Категория рецепта")
    parser.add_argument("--supabase-url", default=None, help="URL Supabase (переопределяет SUPABASE_URL)")
    parser.add_argument(
        "--supabase-key",
        default=None,
        help=(
            "Ключ Supabase (service_role / anon / publishable). "
            "Переопределяет переменные окружения с ключом."
        ),
    )
    parser.add_argument("--dry-run", action="store_true", help="Только вывести распарсенные данные")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    html = fetch_html(args.url)
    recipe = extract_recipe_from_html(html, source_url=args.url, default_category=args.category)

    if args.dry_run:
        print(json.dumps(asdict(recipe), ensure_ascii=False, indent=2))
        return

    client = get_supabase_client(args.supabase_url, args.supabase_key)
    result = upsert_recipe(client, args.table, recipe)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
