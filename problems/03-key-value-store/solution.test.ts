import test from "node:test";
import assert from "node:assert/strict";
import { TTLStore } from "./solution.ts";

function fakeClock(start = 0) {
  let t = start;
  return {
    now: () => t,
    advance(ms: number) {
      t += ms;
    },
  };
}

test("stores and returns a value that never expires", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1");
  clock.advance(10_000_000);

  assert.equal(store.get("a"), "1");
});

test("returns undefined for a key that was never set", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);

  assert.equal(store.get("nope"), undefined);
});

test("an entry is readable one millisecond before it expires", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 100);
  clock.advance(99);

  assert.equal(store.get("a"), "1");
});

test("an entry is gone exactly at its expiry time", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 100);
  clock.advance(100);

  assert.equal(store.get("a"), undefined);
});

test("expiries are independent per key", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 100);
  store.set("b", "2", 500);
  store.set("c", "3");
  clock.advance(200);

  assert.equal(store.get("a"), undefined);
  assert.equal(store.get("b"), "2");
  assert.equal(store.get("c"), "3");
});

test("size counts only live entries", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 100);
  store.set("b", "2", 500);
  store.set("c", "3");
  assert.equal(store.size(), 3);

  clock.advance(100);
  assert.equal(store.size(), 2);
});

test("size is zero once every entry has expired", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 10);
  store.set("b", "2", 20);
  clock.advance(20);

  assert.equal(store.size(), 0);
});

test("delete removes a live entry and reports it", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1");

  assert.equal(store.delete("a"), true);
  assert.equal(store.get("a"), undefined);
  assert.equal(store.size(), 0);
});

test("delete reports a key that was never there", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);

  assert.equal(store.delete("nope"), false);
});

test("delete reports an expired entry as absent", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 50);
  clock.advance(50);

  assert.equal(store.delete("a"), false);
});

test("overwriting an entry starts a new ttl window", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "first", 100);

  clock.advance(50);
  store.set("a", "second", 100);

  clock.advance(99);
  assert.equal(store.get("a"), "second");

  clock.advance(1);
  assert.equal(store.get("a"), undefined);
});

test("overwriting with no ttl makes an entry permanent", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "temp", 100);

  clock.advance(50);
  store.set("a", "keep");

  clock.advance(10_000);
  assert.equal(store.get("a"), "keep");
});

test("a ttl of zero is never readable", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 0);

  assert.equal(store.get("a"), undefined);
  assert.equal(store.size(), 0);
});

test("a negative ttl is never readable", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", -100);

  assert.equal(store.get("a"), undefined);
  assert.equal(store.size(), 0);
});

test("re-setting an expired key makes it readable again", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);
  store.set("a", "1", 10);
  clock.advance(10);
  assert.equal(store.get("a"), undefined);

  store.set("a", "2", 10);
  assert.equal(store.get("a"), "2");
});

test("works with the default clock when nothing has a ttl", () => {
  const store = new TTLStore();
  store.set("a", "1");

  assert.equal(store.get("a"), "1");
  assert.equal(store.size(), 1);
});

test("an empty store has size zero", () => {
  const clock = fakeClock();
  const store = new TTLStore(clock.now);

  assert.equal(store.size(), 0);
});
