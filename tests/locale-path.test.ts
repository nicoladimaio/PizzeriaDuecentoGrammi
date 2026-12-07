import { test } from "node:test";
import assert from "node:assert/strict";
import {
  languageSwitchHref,
  splitLocalePath,
  withLocale,
} from "../src/lib/locale-path.ts";

test("splitLocalePath: separa la lingua dal percorso", () => {
  assert.deepEqual(splitLocalePath("/en/menu"), { locale: "en", path: "/menu" });
  assert.deepEqual(splitLocalePath("/fr"), { locale: "fr", path: "/" });
  assert.deepEqual(splitLocalePath("/menu"), { locale: "it", path: "/menu" });
  assert.deepEqual(splitLocalePath("/"), { locale: "it", path: "/" });
  assert.deepEqual(splitLocalePath("/entrata"), { locale: "it", path: "/entrata" });
});

test("withLocale: l'italiano senza prefisso, la home delle altre lingue senza barra finale", () => {
  assert.equal(withLocale("/menu", "it"), "/menu");
  assert.equal(withLocale("/menu", "de"), "/de/menu");
  assert.equal(withLocale("/", "es"), "/es");
  assert.equal(withLocale("/", "it"), "/");
});

test("languageSwitchHref: stessa pagina nell'altra lingua", () => {
  assert.equal(languageSwitchHref("/en/menu", "fr"), "/fr/menu");
  assert.equal(languageSwitchHref("/prenotazioni", "en"), "/en/prenotazioni");
  assert.equal(languageSwitchHref("/de", "it"), "/");
  assert.equal(
    languageSwitchHref("/en/prenotazioni/confermata", "es"),
    "/es/prenotazioni/confermata",
  );
});

test("languageSwitchHref: pagine non tradotte portano alla home nella lingua", () => {
  assert.equal(languageSwitchHref("/privacy", "en"), "/en");
  assert.equal(languageSwitchHref("/termini-prenotazione", "it"), "/");
});
