import { test } from "node:test";
import assert from "node:assert/strict";
import { MIN_PASSWORD_LENGTH, passwordProblem } from "../src/lib/password-rules.ts";

test("password valida: nessun problema", () => {
  assert.equal(passwordProblem("pizza-2026", "pizza-2026"), null);
});

test("troppo corta", () => {
  assert.equal(
    passwordProblem("abc", "abc"),
    `Usa almeno ${MIN_PASSWORD_LENGTH} caratteri.`,
  );
});

test("le due password non coincidono", () => {
  assert.equal(
    passwordProblem("pizza-2026", "pizza-2025"),
    "Le due password non coincidono.",
  );
});

test("solo spazi non vale", () => {
  assert.equal(
    passwordProblem("          ", "          "),
    `Usa almeno ${MIN_PASSWORD_LENGTH} caratteri.`,
  );
});
