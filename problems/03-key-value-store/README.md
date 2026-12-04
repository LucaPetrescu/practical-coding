# Problem 3 — Key-value store with TTL

`Stripe · Datadog · expiry semantics`

## The ask

A key-value store where each entry may carry a time-to-live. `get` returns the value while the
entry is alive and `undefined` once it has expired. Expiry is measured against a **clock you are
given**, not `Date.now()`, so time can be moved in a test without sleeping.

`set(key, value)` stores an entry that never expires. `set(key, value, ttlMs)` stores an entry
that expires `ttlMs` milliseconds later.

```ts
let t = 0;
const store = new TTLStore(() => t);

store.set("a", "1", 100);
store.set("b", "2"); // no ttl — never expires

t = 99;
store.get("a"); // -> "1"
store.get("b"); // -> "2"

t = 100;
store.get("a"); // -> undefined    expired: the window is [setAt, setAt + ttlMs)
store.get("b"); // -> "2"          still alive
store.size(); // -> 1
```

The line that decides it is the one at `t = 100`: an entry whose `ttlMs` is `100` and was set at
`0` is **already gone at exactly 100**. Expiry is exclusive, the same half-open convention as
problem 1.

## Deliverable

```ts
export type Clock = () => number;

export class TTLStore {
  constructor(now?: Clock);
  set(key: string, value: string, ttlMs?: number): void;
  get(key: string): string | undefined;
  delete(key: string): boolean;
  size(): number;
}
```

- `now`: returns the current time in milliseconds. Defaults to `() => Date.now()`.
- `set`: inserts or overwrites. Overwriting **resets the TTL** — the new window starts now.
  A `ttlMs` of `0` or less expires immediately, so the key is never readable afterwards.
- `get`: the value while alive, `undefined` when absent or expired.
- `delete`: `true` if a live entry was removed, `false` if the key was absent or already expired.
- `size`: the number of entries that are alive **right now**. Expired entries must not be counted.

## Watch out

- **Two ways to expire, and you must pick.** *Lazy*: `get` notices the entry is dead and removes it.
  *Sweep*: a timer walks a sorted-by-expiry index. Lazy is the one to write here — it needs no
  timer and no extra structure — but it means a key nobody reads stays in the map forever unless
  something purges it. `size()` is that something.
- **`size()` therefore cannot be a stored counter.** A counter decremented only on lazy reads will
  report expired-but-unread entries as alive. Either purge before counting or maintain an expiry
  index. Pick one and be able to say what it costs.
- **Time moves backwards if you let it.** `get` a live key, then set the clock earlier, then get
  again — is the entry still alive? Decide, and do not let the answer be "it depends".
- **Overwrite order matters.** `set(k, v, 50)` then `set(k, v2)` must leave the key permanent, not
  permanent-until-the-old-deadline. The TTL belongs to the entry, so replacing the entry replaces it.
- **Expired is not evicted.** An expired entry and a capacity-evicted entry both return `undefined`,
  but only one of them ever comes back. If you later add a capacity limit (problem 2), say which
  one wins when the store is full of dead entries.
- **Do not call `Date.now()` inside `get`.** Reading the injected clock is the only way the tests
  can control time; a direct `Date.now()` hides a whole class of bugs and cannot be tested.
- **`undefined` is the miss sentinel**, so a stored `undefined` would be indistinguishable. Values
  are `string` here for that reason.

## Follow-ups (say them out loud, don't code them yet)

1. **A million keys, few reads:** lazy expiry now leaks memory. What structure gives you a sweep in
   `O(log n)` per entry instead of `O(n)` per call, and what does `size()` cost then?
2. **`touch(key, ttlMs)`:** refresh an entry's TTL without rewriting its value. Does that change
   your expiry index, and what happens if the key is already dead?
3. **Sliding vs absolute expiry:** should the TTL restart on every `get`? What does that cost in a
   read-heavy store, and how would you name the two modes so a caller picks deliberately?
4. **`set` with a TTL on a store that also has an LRU capacity:** an entry can now die of age or of
   pressure. Which is checked first, and can an expired entry be the eviction victim?

## Done when

- All tests in `solution.test.ts` pass.
- You can state the time and space complexity of `set`, `get`, `delete` and `size`.
- You can answer follow-up 1 out loud in under a minute.
