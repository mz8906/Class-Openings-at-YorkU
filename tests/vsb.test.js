import test from "node:test";
import assert from "node:assert/strict";
import { WATCH } from "../extension/config.js";
import { buildUrl, checkSeats, parseOptions, timeParams } from "../extension/vsb.js";
import { sample } from "./sample.js";

const reply = (body, extra = {}) => async () => ({
  ok: true, status: 200, type: "basic", text: async () => body, ...extra,
});
const statusFor = async (seats) => (await checkSeats(WATCH, reply(sample(seats)))).status;

test("t and e match requests captured from VSB", () => {
  for (const [t, e] of [[601, 26], [609, 22], [75, 51], [825, 35]]) {
    assert.deepEqual(timeParams(t * 60000), { t, e });
  }
});

test("the URL has the right parameters and no since", () => {
  const p = new URL(buildUrl(WATCH, 75 * 60000)).searchParams;
  assert.deepEqual(Object.fromEntries(p), {
    term: "2026102119", course_0_0: "LE-EECS-4422-3.00-EN-", nouser: "1", t: "75", e: "51",
  });
});

test("only Winter options are read", () => {
  const options = parseOptions(sample({ lect: 2 }), WATCH);
  assert.deepEqual(options.map((o) => o.blocks.map((b) => b.key)), [["Z61T01", "Z61T02"], ["Z61T01", "Z61T03"]]);
  assert.equal(options[0].blocks[0].seats, 2);
});

test("a seat needs the lecture and one lab", async () => {
  assert.equal(await statusFor({}), "full");
  assert.equal(await statusFor({ lect: 1 }), "full");
  assert.equal(await statusFor({ lab1: 1, lab2: 1 }), "full");
  assert.equal(await statusFor({ lect: 1, lab2: 1 }), "open");
});

test("-1 is unknown and never open", async () => {
  assert.equal(await statusFor({ lect: -1, lab1: -1, lab2: -1 }), "unknown");
  assert.equal(await statusFor({ lect: 1, lab1: -1, lab2: 0 }), "unknown");
});

test("signed out, VSB errors and odd responses are not reported as full", async () => {
  const check = async (...a) => (await checkSeats(WATCH, reply(...a))).status;
  assert.equal(await check("", { type: "opaqueredirect", ok: false, status: 0 }), "signed-out");
  assert.equal(await check("<!DOCTYPE html><html></html>"), "signed-out");
  assert.equal(await check("", { ok: false, status: 500 }), "error");
  assert.equal(await check(""), "error");
  assert.equal(await check("<addcourse><errors></errors></addcourse>"), "error");
  assert.equal((await checkSeats(WATCH, async () => { throw new Error("offline"); })).status, "error");
  const bad = await checkSeats(WATCH, reply(sample({ errors: "<error>Check your PC time</error>" })));
  assert.equal(bad.message, "VSB said: Check your PC time");
});
