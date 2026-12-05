---
name: timeline-cache-sync
description: "Formally verify timeline cache synchronization when creating posts alongside background timeline refetches and concurrent post submissions in apps/web. Use when editing query-cache.ts (afterPostCreated), useCreatePost.ts, or TimelinePage.tsx."
---

# Timeline Cache Sync Formal Verification

Checks every interleaving of top-level post creation (`useCreatePost` / `afterPostCreated`) and background timeline refetches against three user-facing promises using a TLA+ model.

## Covered code

- Sync commit: `2a5f62b9b2b3d26754edb77c2e4b080452f26695`
- Files and functions:
  - `apps/web/src/shared/api/query-cache.ts` (`afterPostCreated`, `afterPostsChanged`, `afterPostDeleted`, `queryKeys.posts.timeline`)
  - `apps/web/src/features/create-post/api/useCreatePost.ts` (`useCreatePost`, `usePendingPosts`)
  - `apps/web/src/pages/timeline/ui/TimelinePage.tsx` (`TimelinePage`)

Check whether the covered code changed since the sync commit:

```sh
git diff 2a5f62b9b2b3d26754edb77c2e4b080452f26695 -- \
  apps/web/src/shared/api/query-cache.ts \
  apps/web/src/features/create-post/api/useCreatePost.ts \
  apps/web/src/pages/timeline/ui/TimelinePage.tsx
```

If any of these files changed, inspect the diff before trusting a pass and update `model/TimelineCache.tla` so every action still matches the code's indivisible steps.

## Properties verified

1. **`NoDuplicateInTimeline`**: The timeline cache never contains the same post ID twice.
   - Harm if broken: A created post appears duplicated in `TimelinePage` and triggers duplicate React `key={post.id}` collisions.
2. **`NoLostCreatedPost`**: Once all in-flight post creations and timeline fetches settle, every post saved on the server is present in the timeline cache.
   - Harm if broken: A post the user just created disappears from their timeline.
3. **`SettledOrderMatchesServer`**: Once all in-flight operations settle, the timeline cache matches the server's post order (`cache = db`).
   - Harm if broken: Concurrently created posts stay in reversed order on the timeline until a full reload.

## Scope and bounds

- Bounds in `model/TimelineCache.cfg`: `Posts = {"p1", "p2"}` (up to 2 concurrent top-level post creations) and `MaxFetches = 1` (up to 1 background timeline refetch, plus any refetch triggered by `afterPostCreated`).
- Assumptions:
  - `afterPostCreated` runs in a single synchronous JavaScript turn.
  - `queryClient.refetchQueries({ queryKey: timeline })` uses TanStack Query's default `cancelRefetch: true`, superseding any earlier in-flight timeline fetch so its stale response cannot overwrite a later fetch.
  - Initial timeline page 1 is already loaded (`<<"old">>`).
- Not covered:
  - Comment creation (`parentPostId !== null`), post deletion (`afterPostDeleted`), pagination (`fetchNextPage` across multiple pages), and server-side error / retry paths.

## How to run

Read every run with the pstack `/statechart` skill, passing:

- Spec: `.agents/skills/timeline-cache-sync/model/TimelineCache.tla`
- Config: `.agents/skills/timeline-cache-sync/model/TimelineCache.cfg`
- View: `.agents/skills/timeline-cache-sync/model/TimelineCache.view.mjs`

Run `/statechart` into a scratch output directory outside the repository so generated reports and charts do not dirty the working tree.

## Interpreting results

### Distinguishing a real bug from a modeling error

When `/statechart` reports a broken invariant, replay the exact shortest counterexample path step-by-step against the real `afterPostCreated` and TanStack Query `QueryClient` / `InfiniteQueryObserver` (for example, as a focused Vitest test in `apps/web/src/shared/api/query-cache.test.ts` run via `pnpm --filter @engineer-sns/web exec vp test run src/shared/api/query-cache.test.ts`):

- If the real code reproduces the same broken cache state, the finding is a real bug. Do not weaken the invariant or the model to make it pass.
- If the real code does not exhibit the bug, the model has drifted from the code. Fix the model so each TLA+ action matches the real code's behavior and rerun `/statechart`.

### Known findings

At sync commit `c56aace28baa5508ec9121a5cfc92395f06594b6`, `afterPostCreated` unconditionally prepended `created`, and two invariants failed against the real code:

1. **`NoDuplicateInTimeline`**: A background refetch read `[p1, old]` and finished before `afterPostCreated(queryClient, p1)` ran, leaving `["p1", "p1", "old"]`.
2. **`SettledOrderMatchesServer`**: `p1` and `p2` were saved as `["p2", "p1", "old"]` but their responses arrived `p2` then `p1`, leaving `["p1", "p2", "old"]`.

Both are fixed: `afterPostCreated` now leaves the cache unchanged when `created.id` is already cached, and otherwise inserts `created` into `pages[0].items` before the first item that is not newer by `(createdAt, id)` descending (the server's `ORDER BY created_at DESC, id DESC`). The model's `ClientAfterPostCreated` mirrors this, using the post's position in `db` as its creation order, and all three invariants hold. Regression tests live in `apps/web/src/shared/api/query-cache.test.ts`.

The model does not cover two posts whose `createdAt` collides at the millisecond precision of the JSON response but differs in microseconds on the server.

## Updating the verification

When you intentionally change `afterPostCreated`, `useCreatePost`, or `TimelinePage`:

1. Update `model/TimelineCache.tla` (and `model/TimelineCache.view.mjs` if labels change) so every action matches the updated code.
2. Rerun `/statechart` and verify that the expected invariants hold (and that no new invariant breaks).
3. Only after confirming the model accurately describes the code at the new commit, update the **Sync commit** hash at the top of this file (and update or clear the **Known findings** section if those bugs were fixed).
