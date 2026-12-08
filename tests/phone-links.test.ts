import { test } from "node:test";
import assert from "node:assert/strict";
import { telHref, whatsappHref } from "../src/lib/phone-links.ts";

test("telHref: tiene solo cifre e il +", () => {
  assert.equal(telHref("+39 333 123 4567"), "tel:+393331234567");
  assert.equal(telHref("333-1234567"), "tel:3331234567");
});

test("whatsappHref: numero italiano senza prefisso diventa 39…", () => {
  assert.equal(whatsappHref("333 1234567"), "https://wa.me/393331234567");
  assert.equal(whatsappHref("0823 833221"), "https://wa.me/390823833221");
});

test("whatsappHref: prefisso già presente con + o 00", () => {
  assert.equal(whatsappHref("+39 333 1234567"), "https://wa.me/393331234567");
  assert.equal(whatsappHref("+33 6 12 34 56 78"), "https://wa.me/33612345678");
  assert.equal(whatsappHref("0044 7700 900123"), "https://wa.me/447700900123");
});

test("whatsappHref: niente link per numeri vuoti o troppo corti", () => {
  assert.equal(whatsappHref(""), null);
  assert.equal(whatsappHref("12 34"), null);
});
