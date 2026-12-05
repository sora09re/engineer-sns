---------------------------- MODULE TimelineCache ----------------------------
\* Formal model of Engineer-SNS timeline cache synchronization on post creation.
\*
\* Code covered (verified at sync commit in SKILL.md):
\* - apps/web/src/shared/api/query-cache.ts :: afterPostCreated
\* - apps/web/src/features/create-post/api/useCreatePost.ts :: useCreatePost, usePendingPosts
\* - apps/web/src/pages/timeline/ui/TimelinePage.tsx :: TimelinePage

EXTENDS Sequences, Naturals, FiniteSets

CONSTANTS
    Posts,        \* Set of new post IDs that may be submitted, e.g. {"p1", "p2"}
    MaxFetches    \* Bound on background timeline refetches, e.g. 1

VARIABLES
    db,            \* Sequence of post IDs on the server (newest first)
    cache,         \* Sequence of post IDs in TanStack Query timeline cache (page 1)
    postState,     \* Function [Posts -> {"idle", "sending", "saved", "done"}]
    fetchState,    \* "idle" | "requested" | "responded"
    fetchSnapshot, \* Sequence of post IDs captured by the active timeline GET
    fetchesUsed    \* Number of background timeline refetches started

vars == <<db, cache, postState, fetchState, fetchSnapshot, fetchesUsed>>

TypeOK ==
    /\ postState \in [Posts -> {"idle", "sending", "saved", "done"}]
    /\ fetchState \in {"idle", "requested", "responded"}
    /\ fetchesUsed \in 0..MaxFetches

Init ==
    /\ db = <<"old">>
    /\ cache = <<"old">>
    /\ postState = [p \in Posts |-> "idle"]
    /\ fetchState = "idle"
    /\ fetchSnapshot = <<>>
    /\ fetchesUsed = 0

InSeq(x, s) == \E i \in 1..Len(s) : s[i] = x

\* User submits a new top-level post (useCreatePost mutation enters "pending").
SubmitPost(p) ==
    /\ postState[p] = "idle"
    /\ postState' = [postState EXCEPT ![p] = "sending"]
    /\ UNCHANGED <<db, cache, fetchState, fetchSnapshot, fetchesUsed>>

\* Server inserts the post into PostgreSQL (POST /api/posts).
ServerSavePost(p) ==
    /\ postState[p] = "sending"
    /\ db' = <<p>> \o db
    /\ postState' = [postState EXCEPT ![p] = "saved"]
    /\ UNCHANGED <<cache, fetchState, fetchSnapshot, fetchesUsed>>

\* Server creation order: a smaller index in db is a newer (createdAt, id).
Rank(x) == CHOOSE i \in 1..Len(db) : db[i] = x

\* Index of the first cached item that is not newer than p (Len + 1 if none),
\* mirroring first.items.findIndex((item) => !isNewer(item, created)).
InsertAt(p) ==
    IF \E i \in 1..Len(cache) : Rank(cache[i]) > Rank(p)
    THEN CHOOSE i \in 1..Len(cache) :
            /\ Rank(cache[i]) > Rank(p)
            /\ \A j \in 1..(i - 1) : Rank(cache[j]) < Rank(p)
    ELSE Len(cache) + 1

\* Client receives POST /api/posts response and runs afterPostCreated(queryClient, created)
\* atomically in one JS turn (apps/web/src/shared/api/query-cache.ts :: afterPostCreated):
\*   1. If queryClient.isFetching({ queryKey: timeline }) > 0, call refetchQueries({ queryKey: timeline })
\*      (TanStack Query's default cancelRefetch: true supersedes the in-flight fetch and starts a new request).
\*   2. Call setQueryData(timeline, old => ...): leave the cache as is if created.id is already cached,
\*      otherwise insert created into pages[0].items before the first item that is not newer
\*      by (createdAt, id) descending, matching ORDER BY created_at DESC, id DESC.
ClientAfterPostCreated(p) ==
    /\ postState[p] = "saved"
    /\ postState' = [postState EXCEPT ![p] = "done"]
    /\ cache' = IF InSeq(p, cache)
                THEN cache
                ELSE SubSeq(cache, 1, InsertAt(p) - 1) \o <<p>> \o SubSeq(cache, InsertAt(p), Len(cache))
    /\ IF fetchState \in {"requested", "responded"}
       THEN /\ fetchState' = "requested"
            /\ fetchSnapshot' = <<>>
       ELSE /\ UNCHANGED <<fetchState, fetchSnapshot>>
    /\ UNCHANGED <<db, fetchesUsed>>

\* A background timeline refetch starts (e.g., window focus or another mutation settling).
StartBackgroundFetch ==
    /\ fetchState = "idle"
    /\ fetchesUsed < MaxFetches
    /\ fetchState' = "requested"
    /\ fetchesUsed' = fetchesUsed + 1
    /\ UNCHANGED <<db, cache, postState, fetchSnapshot>>

\* Server handles GET /api/posts/timeline and snapshots the current DB order.
ServerReadTimeline ==
    /\ fetchState = "requested"
    /\ fetchState' = "responded"
    /\ fetchSnapshot' = db
    /\ UNCHANGED <<db, cache, postState, fetchesUsed>>

\* Client receives GET /api/posts/timeline response and writes it to the timeline cache.
ClientReceiveTimeline ==
    /\ fetchState = "responded"
    /\ cache' = fetchSnapshot
    /\ fetchState' = "idle"
    /\ fetchSnapshot' = <<>>
    /\ UNCHANGED <<db, postState, fetchesUsed>>

\* End-state stuttering to satisfy TLC deadlock checking.
Done ==
    /\ \A p \in Posts : postState[p] = "done"
    /\ fetchState = "idle"
    /\ UNCHANGED vars

Next ==
    \/ \E p \in Posts : SubmitPost(p)
    \/ \E p \in Posts : ServerSavePost(p)
    \/ \E p \in Posts : ClientAfterPostCreated(p)
    \/ StartBackgroundFetch
    \/ ServerReadTimeline
    \/ ClientReceiveTimeline
    \/ Done

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

Settled ==
    /\ \A p \in Posts : postState[p] \in {"idle", "done"}
    /\ fetchState = "idle"

\* Promise 1: The timeline cache never contains the same post twice.
\* Harm: Duplicate posts render in TimelinePage with duplicate React keys.
NoDuplicateInTimeline ==
    \A i, j \in 1..Len(cache) : i # j => cache[i] # cache[j]

\* Promise 2: Once in-flight requests finish, every saved post is present in the timeline cache.
\* Harm: A post the user just created disappears from their timeline.
NoLostCreatedPost ==
    Settled => \A i \in 1..Len(db) : InSeq(db[i], cache)

\* Promise 3: Once in-flight requests finish, the timeline cache matches the server's order.
\* Harm: Newly created posts appear out of chronological order until a manual reload.
SettledOrderMatchesServer ==
    Settled => cache = db

=============================================================================
