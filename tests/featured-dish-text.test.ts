import { test } from "node:test";
import assert from "node:assert/strict";
import { featuredDishText } from "../src/lib/featured-dish-text.ts";

test("firme in home: con gli ingredienti si mostrano gli ingredienti", () => {
  assert.equal(
    featuredDishText({ ingredients: "Pomodoro, fior di latte", description: "La classica" }),
    "Pomodoro, fior di latte",
  );
});

test("firme in home: senza ingredienti si mostra la descrizione", () => {
  assert.equal(
    featuredDishText({ ingredients: "  ", description: "Crema di zucca e provola" }),
    "Crema di zucca e provola",
  );
});

test("firme in home: senza nessuno dei due resta vuoto", () => {
  assert.equal(featuredDishText({ ingredients: "", description: "" }), "");
});
