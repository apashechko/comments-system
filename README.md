# Comment System

A threaded comment system with a virtualized top-level list, built to
demonstrate how I approach architecture for comment/feed features at
scale, based on patterns I've used in production systems with large
comment volumes.

<p align="center">
<img src="./docs/screencast1.gif" width="400" alt="Demo" />
</p>

## Problem / Goal

Comment sections on large posts commonly face two problems at scale:
- Rendering hundreds/thousands of DOM nodes for a long comment list tanks
  scroll performance.
- Sorting and pagination for the top-level list and for each reply thread
  need to behave independently - sorting top-level by "popular" shouldn't
  reset or affect how replies under any given comment are paginated.

This project is a small, self-contained implementation of that pattern.

## Key architectural decisions

- **Business logic is fully separated from React** (`src/core/`). Tree
  traversal, sorting, and pagination are pure functions operating on plain
  data, with zero React imports. In a production system this same layer
  can be reused across renderers (web, mobile web, SSR) with zero
  duplication.
- **Comments are indexed by `parentId` once** (`buildCommentIndex` in
  `src/core/commentTree.ts`), not re-scanned on every lookup. The index
  is built once per `comments` reference (via `useMemo` in
  `CommentThread`) and reused for the root list and every expanded reply
  thread, so looking up a level's children is O(1) instead of an O(n)
  filter over the whole comment array.
- **Per-level state, not global state.** `ThreadState` is keyed by
  `parentId`, so every level of the tree (root list, and each comment's
  reply list) carries its own sort mode and pagination cursor
  independently. See `getVisibleLevel` in `src/core/commentTree.ts`.
- **"Load more" accumulates, it doesn't replace.** Pagination state
  tracks how many pages have been loaded, and `getVisibleLevel` returns
  everything loaded so far (not just the latest page) - see the
  cumulative-loading test in `commentTree.test.ts`. This matters for the
  virtualization story below: the visible window needs to keep growing
  as more is loaded, not get swapped out.
- **Hand-rolled virtualization** (`src/hooks/useVirtualList.ts`) instead of
  a library, to keep the trade-offs explicit and make the mechanism fully
  visible rather than hidden behind a dependency.

  First version assumed a fixed row height for simplicity. That broke as
  soon as replies could expand inline: the row grew taller than the space
  reserved for it, so the next row - still positioned at
  `index * ROW_HEIGHT` - overlapped it. Fixed by switching to *measured*
  heights: each rendered row is observed with `ResizeObserver`, its real
  height is cached, and offsets are a running prefix sum over those
  measured heights (falling back to an estimate for rows not yet
  rendered). This is the same approach libraries like `react-virtual` use
  under the hood for variable-height content.
- **Replies are not virtualized.** Reply lists are expected to be an order
  of magnitude smaller than the top-level list, so windowing them wouldn't
  pay for its own complexity. This is a deliberate scope decision, not an
  oversight.
- **Two levels of nesting (top-level + replies), not arbitrary depth.**
  Real comment systems often flatten deep threads into two visual levels
  anyway; going deeper would mean recursive per-level state, which is a
  reasonable extension but out of scope for this demo.

## Trade-offs / known limitations

- No auto-scroll-to-new-comment handling yet - virtualization makes this
  non-trivial (the target row may not be mounted), and it's left out of
  MVP scope intentionally rather than solved partially.
- Height measurement adds a `ResizeObserver` per mounted row. Fine at this
  scale (a small window of visible rows); a very large overscan value
  would make this worth revisiting.
- No accessibility work yet (roles/keyboard navigation for the virtual
  list) - a real next step, not addressed here.

## Tech stack

React · TypeScript · Vite · Vitest · React Testing Library

## Run locally

```bash
npm install
npm run dev        # dev server
npm run test        # unit + component tests
npm run lint        # oxlint
npm run build       # typecheck + production build
```

## CI

Every push runs lint, tests, and a production build via GitHub Actions
(see `.github/workflows/ci.yml`).
