# Annotation Activity Console

## Requirements
Node 18+ (tested on Node 22).

## Run it

**1. Start the mock server** (separate terminal):
```bash
cd mock-server
npm install
npm run mock
```
This serves REST + WebSocket on `http://localhost:4000` / `ws://localhost:4000/ws`.

**2. Start the app** (from the project root):
```bash
npm install
npm run dev
```
Open http://localhost:3000.

**3. Run tests:**
```bash
npm test
```

## What's implemented
- `src/types/` — discriminated union domain model + raw server-shape types
- `src/lib/normalize.ts`, `src/lib/statusMap.ts` — messy → clean normalization
- `src/store/` — Redux Toolkit: `tasksSlice` (entity adapter + fetch thunk +
  WS event reducer), `uiSlice` (filters/sort/search/selection), memoized
  selectors
- `src/hooks/useTaskFeed.ts` — WebSocket subscription with reconnect/backoff
- `src/hooks/useSummaryStream.ts` — SSE summary streaming, cancel-on-switch
- `src/components/SafeMarkdown.tsx` — sanitized markdown rendering pipeline
- `src/lib/cache.ts` — IndexedDB (localforage) task-list caching
- `buggy/TaskTicker.tsx` — fixed version; `TaskTicker.original.tsx` is the
  unmodified file for diffing; root causes are in `DECISIONS.md`
- `__tests__/` — normalizer, selector, and RTL component tests

See `DECISIONS.md` for the reasoning behind every non-obvious choice —
that's the document I'd want an interviewer reading first.

## Notes
- Env vars `NEXT_PUBLIC_API_BASE` / `NEXT_PUBLIC_WS_URL` default to
  `localhost:4000`; override them if the mock runs elsewhere.
- Visual design intentionally kept to plain Tailwind, per the assessment
  ("visual design is not graded").
