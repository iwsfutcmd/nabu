"""Repository locations the pipeline reads (profiles, schemas, generated CLDR data, core-cli)."""

from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
PROFILES = REPO / "profiles"
"""Nabu's halves of the orthography profiles: read one with nabu.profiles (ADR 0193)."""
KATANTRA = REPO / "packages" / "katantra"
LANGUAGES = KATANTRA / "languages"
"""What is known of each language: Katantra's, a submodule (ADR 0192, 0195)."""
SCHEMES = KATANTRA / "schemes"
KEYBOARDS = KATANTRA / "keyboards"
CHARACTERS = KATANTRA / "characters"
"""Tables of characters, from Unihan and OpenCC."""
COURSES = REPO / "courses"
IMAGES = COURSES / "images"
SCHEMAS = REPO / "schemas"
I18N_GENERATED = REPO / "packages" / "i18n" / "src" / "generated"
CORE_CLI = REPO / "packages" / "core-cli" / "src" / "main.ts"
