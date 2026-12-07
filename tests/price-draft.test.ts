import { test } from "node:test";
import assert from "node:assert/strict";
import { priceToDraft } from "../src/components/admin-menu/helpers.ts";

test("il prezzo salvato si mostra con la virgola e due decimali", () => {
  assert.equal(priceToDraft(9.5), "9,50");
  assert.equal(priceToDraft(12), "12,00");
  assert.equal(priceToDraft(3.456), "3,46");
});
