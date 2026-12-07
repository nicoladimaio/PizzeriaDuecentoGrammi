import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

// Ogni lingua del sito deve avere esattamente le chiavi dei testi italiani.
const LOCALES = ["en", "es", "de", "fr"];

const keysOf = (value: unknown, prefix = ""): string[] =>
  value && typeof value === "object"
    ? Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
        keysOf(child, prefix ? `${prefix}.${key}` : key),
      )
    : [prefix];

const load = (locale: string) =>
  JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")) as unknown;

const italianKeys = new Set(keysOf(load("it")));

for (const locale of LOCALES) {
  test(`messages/${locale}.json ha le stesse chiavi di it.json`, () => {
    assert.ok(existsSync(`messages/${locale}.json`), "file mancante");
    const keys = new Set(keysOf(load(locale)));
    assert.deepEqual(
      [...italianKeys].filter((key) => !keys.has(key)),
      [],
      "chiavi mancanti",
    );
    assert.deepEqual(
      [...keys].filter((key) => !italianKeys.has(key)),
      [],
      "chiavi in più",
    );
  });
}
