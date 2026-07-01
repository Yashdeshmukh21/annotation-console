# DECISIONS.md

## Key decisions and tradeoffs

**Thunks over RTK Query.** RTK Query would remove boilerplate for the fetch
lifecycle, but this exercise's data isn't a clean REST resource — it needs
normalization on the way in (messy statuses/timestamps), a live WebSocket
feed merging into the same entities, and IndexedDB as a second write target.
RTK Query's cache model fights all three of those a little; a plain
`createAsyncThunk` + `createEntityAdapter` gives full control over exactly
when/how normalization, WS merges, and cache writes happen. Tradeoff: more
code than RTK Query would need for the fetch itself.

**Discriminated union on `type`, with an explicit `unknown` branch.** The
server sends a `type` we don't have a modeled case for (`"video"`). Rather
than drop those tasks or silently coerce them into an existing type, they
become `{ type: "unknown", rawType: string }` — a fourth, real branch of the
union. Every switch/if-narrowing on `task.type` is forced by TypeScript to
handle it, so "unrecognized type" can never be forgotten in a new component.

**Status normalization always falls back to `"todo"`, not an error state.**
The mock produces spellings we can't fully enumerate in advance. Falling
back to a safe default (documented here explicitly) was chosen over
throwing, because a single bad status value shouldn't take down the whole
list. The cost is that a genuinely new/unexpected status silently looks like
"todo" instead of visibly flagging itself — acceptable for this exercise,
would want a "raw status" escape hatch (similar to `rawType`) with more time.

**Timestamps normalized to epoch-ms number, once, in `normalize.ts`.**
Both formats the server sends collapse to one internal representation
immediately, so no component or selector ever branches on "is this a string
or a number." The WebSocket path reuses the same status mapping
(`statusMap.ts`) as the REST path so both entry points can't drift apart.

**Real-time merge strategy: reducer-level upsert + a pending-event buffer.**
`taskEventReceived` looks up the task by id; if it exists, it applies the
event as a patch (status/assignee/annotationCount). If it doesn't exist yet
— the mock deliberately sends events for tasks beyond the loaded page — the
event is buffered per task id instead of dropped, and replayed the moment
that task is loaded via `fetchTasks.fulfilled`. This avoids the alternative
of re-fetching on every unknown-id event, which would hammer the API.

**Client-side filter/search/sort over whatever is loaded, not a server
query.** The appendix states the mock only paginates server-side and ignores
type/status query params, so `selectVisibleTasks` filters/sorts the tasks
currently in the entity adapter. This means filters only "see" pages you've
already paged through — a real limitation, called out here rather than
hidden, and the natural next step (server-side filtering) is a backend
change out of scope for this exercise.

## Streamed markdown: rendering path and where sanitization happens

Pipeline (`src/components/SafeMarkdown.tsx`): markdown string → `remark`
(→ MDAST) → `remark-gfm` → `rehype` (→ HAST) → **`rehype-raw`** → **`rehype-sanitize`**
→ React elements. No `dangerouslySetInnerHTML` anywhere.

`rehype-raw` is what turns the raw `<img onerror=...>` and `<script>` in the
stream into actual HAST nodes instead of literal escaped text — without it,
"raw HTML" support wouldn't really exist, it'd just look like text.
`rehype-sanitize` runs immediately after and walks that same tree, dropping
anything not on an explicit allowlist: `<script>`/`<iframe>`/`<style>`/
`<object>`/`<embed>` are removed as tag types entirely, and every attribute
matching `on*` (event handlers) is stripped regardless of which tag it's on.
Order matters: sanitizing before `rehype-raw` would have nothing to sanitize
yet, since the dangerous markup wouldn't be parsed into tree nodes at that
point.

Verified by hand: selecting a task and watching the injected
`<script>alert('xss-script')</script>` and `<img onerror="alert(...)">` from
the mock never fire an alert, while the surrounding markdown (headers, bold,
the ```ts code block) renders normally.

## IndexedDB caching approach

`src/lib/cache.ts` caches the full currently-loaded task array (via
`localforage`, IndexedDB-backed) under one key, plus a `cachedAt` timestamp.
On mount, `Dashboard` reads the cache and dispatches `hydrateFromCache`
*before* the network request resolves, so the UI has something to show
immediately on reload instead of a blank loading state. It then always
fires a real `fetchTasks` regardless of whether the cache hit, and the UI
shows an explicit "showing cached data — refreshing…" banner for the window
between hydration and the network response landing (`hydratedFromCache &&
status === "loading"`) — the "keep it honest" requirement. The cache is
rewritten on every successful fetch, so it's never more than one session
behind. Known gap: for a much larger dataset the JSON.stringify before the
IndexedDB write would want to move off the main thread (a Web Worker); at
~140 tasks it's not a real cost here.

## Messy/edge data: handled vs. deliberately skipped

Handled: mixed-case/spelling statuses, epoch-ms vs ISO timestamps, numeric
strings for `annotationCount`, `null` assignee, unmodeled `type` values,
missing `meta`, a WS event referencing a task not yet loaded, malformed
JSON on the WS socket (dropped, not crashed), a stream that errors mid-flight,
switching tasks mid-stream.

Deliberately not handled: fully malformed task objects (e.g. missing `id`)
— the mock never actually sends these, so I didn't add defensive code for a
case with no test data behind it; duplicate ids across pages beyond what
`upsertMany`'s natural overwrite-by-id already resolves; retry/backoff for
the REST fetch itself (only the WS reconnect has backoff — REST failure just
surfaces a Retry button).

## What I'd do differently with more time

Server-side filtering/sorting (once the backend supports it) instead of
client-side-over-loaded-pages. Virtualize the task table for very large
datasets. Persist `uiSlice` (filters/sort/search) via `redux-persist` so a
reload keeps the user's view, not just the data. Cache streamed summaries in
IndexedDB per task id so revisiting a task is instant. Surface the
"unrecognized status" fallback with a visible badge instead of a silent
default, and add a proper error boundary around the summary stream. Move the
buggy-component fixes' rationale (see below) into actual regression tests.

## AI use and verification

Used an AI assistant to scaffold boilerplate (slice/selector shape, Tailwind
class lists, test file structure) and to talk through the sanitization
pipeline design. Verified by: running the app against the real mock server
end to end (list loads, filters/sort/search work, WS events visibly patch
rows, switching tasks cancels the previous SSE stream, the XSS payloads in
the summary don't execute), running `npm test`, and manually re-deriving
each normalization rule against the appendix's `makeTask`/event shapes to
confirm the mapping is actually correct rather than plausible-looking.

## Bug hunt (`buggy/TaskTicker.tsx`) — root causes

1. **Stale closure in the ticking interval.** `setInterval` in the mount-only
   effect closed over `tick` from the render that scheduled it, so
   `setTick(tick + 1)` always computed `0 + 1` — the "clock" was effectively
   frozen at 1 forever. Fixed by using the updater-function form,
   `setTick(t => t + 1)`, which always reads the latest state.

2. **No guard on `selectedId`, and no cancellation of stale requests.** On
   mount `selectedId` is `null`, so the effect fired a fetch to
   `.../api/tasks/null` immediately; and if the user clicked a second item
   before the first fetch resolved, the first response could still land and
   overwrite state after the second selection. Fixed with an early return on
   `!selectedId` and a `cancelled` flag set in the cleanup function.

3. **Direct state mutation.** `prev.push(t)` mutated the existing array in
   place and returned the same reference, and `tasks.sort(...)` in the
   render body mutates `tasks` itself (Array.prototype.sort is in-place).
   Both bypass React's change-detection model and are unsafe under
   StrictMode's double-invoke. Fixed by building new arrays (`[...prev, t]`
   filtered for dedupe, and `[...tasks].sort(...)`).

4. **Index used as React key.** `key={i}` on a list that gets re-sorted
   every time a new task loads causes React to match the wrong DOM node to
   the wrong list item across re-renders (stale content/handlers on the
   wrong row). Fixed by keying on the task's own stable `id`.
