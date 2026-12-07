import { test } from "node:test";
import assert from "node:assert/strict";
import { searchDishes } from "../src/lib/admin-menu-search.ts";

const dishes = [
  { nome: "Crocchè", descrizione: "Patate di Avezzano, provola affumicata", ingredienti: "" },
  { nome: "Margherita", descrizione: "", ingredienti: "Pomodoro San Marzano, fior di latte, basilico" },
  { nome: "Frittatina Cacio e pepe", descrizione: "Bucatini, pecorino romano", ingredienti: "" },
];

const names = (list: { nome: string }[]) => list.map((d) => d.nome);

test("searchDishes: senza accenti e senza maiuscole", () => {
  assert.deepEqual(names(searchDishes(dishes, "crocche")), ["Crocchè"]);
  assert.deepEqual(names(searchDishes(dishes, "MARGHERITA")), ["Margherita"]);
});

test("searchDishes: cerca anche in descrizione e ingredienti", () => {
  assert.deepEqual(names(searchDishes(dishes, "basilico")), ["Margherita"]);
  assert.deepEqual(names(searchDishes(dishes, "provola")), ["Crocchè"]);
});

test("searchDishes: tutte le parole devono comparire, in qualunque campo", () => {
  assert.deepEqual(names(searchDishes(dishes, "frittatina pecorino")), [
    "Frittatina Cacio e pepe",
  ]);
  assert.deepEqual(searchDishes(dishes, "frittatina basilico"), []);
});

test("searchDishes: query vuota o di soli spazi restituisce tutto", () => {
  assert.equal(searchDishes(dishes, "").length, 3);
  assert.equal(searchDishes(dishes, "   ").length, 3);
  assert.deepEqual(names(searchDishes(dishes, "  cacio   pepe ")), [
    "Frittatina Cacio e pepe",
  ]);
});
