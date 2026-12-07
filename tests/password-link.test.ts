import { test } from "node:test";
import assert from "node:assert/strict";
import { sitePasswordLink } from "../src/lib/password-link.ts";

const firebaseLink =
  "https://demo.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=ABC-123_x&apiKey=k&lang=it";

test("il link dell'email porta alla pagina del sito, con il codice di Firebase", () => {
  assert.equal(
    sitePasswordLink(firebaseLink, "https://pizzeriaduecentogrammi.it"),
    "https://pizzeriaduecentogrammi.it/riservato/password?code=ABC-123_x",
  );
});

test("senza codice resta il link di Firebase", () => {
  const link = "https://demo.firebaseapp.com/__/auth/action?mode=resetPassword";
  assert.equal(sitePasswordLink(link, "https://pizzeriaduecentogrammi.it"), link);
});

test("un link non valido resta com'è", () => {
  assert.equal(sitePasswordLink("non-un-link", "https://x.it"), "non-un-link");
});
