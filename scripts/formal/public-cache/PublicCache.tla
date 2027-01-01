---------------------------- MODULE PublicCache ----------------------------
(***************************************************************************)
(* Model of server/cache/publicCache.ts getPublicCacheValue() and          *)
(* invalidatePublicCache(), with the commit/afterCommit ordering of        *)
(* server/db/index.ts runInTransaction().                                   *)
(*                                                                         *)
(* One cache key. Keys never share state in the code (fullKey(), the       *)
(* inFlight Map key), so one key covers all of them. A "version" is the    *)
(* number of committed catalog writes; a load returns the version its      *)
(* first DB query saw. Node.js runs one synchronous segment at a time, so  *)
(* each action below is the code between two awaits.                       *)
(*                                                                         *)
(* Variant selects a deliberately broken copy of the code (used by         *)
(* check.sh --mutants to prove each invariant can fail):                   *)
(*   "none"                    the code as it is                           *)
(*   "crossgen"                flightKey without `${requestGeneration}:`   *)
(*   "clearBeforeCommit"       clearPublicCache() before the write commits *)
(*   "noGenCheckStoreCurrent"  no post-await generation check, and the     *)
(*                             entry tagged with the live `generation`     *)
(*   "noFinallyDelete"         finally{} never deletes the inFlight entry  *)
(*   "cacheReadInTx"           a cache read inside an open transaction     *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Readers, Writers, Variant

\* A version no commit ever produces: rows seen only inside an open
\* transaction (uncommitted, possibly rolled back).
Dirty == 1000

VARIABLES
  gen,       \* `generation` (publicCache.ts)
  dbV,       \* committed DB version
  doneV,     \* highest version whose mutation call has returned (write + invalidation)
  entry,     \* entries.get(key): [present, gen, v]
  loaders,   \* every options.load() promise: [gen, st, v]
  inFlight,  \* inFlight Map as a set of <<flightKey, loader index>>
  rs,        \* one HTTP read request per reader
  ws         \* one catalog mutation per writer

vars == <<gen, dbV, doneV, entry, loaders, inFlight, rs, ws>>

Max(a, b) == IF a > b THEN a ELSE b
NoEntry == [present |-> FALSE, gen |-> 0, v |-> 0]
\* flightKey = `${requestGeneration}:${key}`  (publicCache.ts:146)
FK(g) == IF Variant = "crossgen" THEN 0 ELSE g

Init ==
  /\ gen = 1
  /\ dbV = 0
  /\ doneV = 0
  /\ entry = NoEntry
  /\ loaders = <<>>
  /\ inFlight = {}
  /\ rs = [r \in Readers |-> [pc |-> "idle", reqGen |-> 0, lid |-> 0,
                              startDone |-> 0, retV |-> 0]]
  /\ ws = [w \in Writers |-> [pc |-> "idle", v |-> 0]]

(***************************************************************************)
(* One pass of the for(;;) body (publicCache.ts:130-163) up to `return`    *)
(* on a hit or `await loader` on a miss. rec is the reader's record, inF   *)
(* the inFlight set at the start of the pass.                              *)
(***************************************************************************)
Attempt(r, rec, inF) ==
  IF entry.present /\ entry.gen = gen                  \* cache hit (:133-143)
  THEN /\ rs' = [rs EXCEPT ![r] = [rec EXCEPT !.pc = "done", !.retV = entry.v]]
       /\ inFlight' = inF
       /\ UNCHANGED <<entry, loaders>>
  ELSE LET hits == {p \in inF : p[1] = FK(gen)} IN
       /\ entry' = NoEntry                              \* removeEntry (:144)
       /\ IF hits # {}
          THEN LET p == CHOOSE q \in hits : TRUE IN     \* coalesce (:148-150)
               /\ rs' = [rs EXCEPT ![r] = [rec EXCEPT !.pc = "waiting",
                                             !.reqGen = gen, !.lid = p[2]]]
               /\ inFlight' = inF
               /\ UNCHANGED loaders
          ELSE /\ loaders' = Append(loaders, [gen |-> gen, st |-> "started", v |-> 0])
               /\ inFlight' = inF \cup {<<FK(gen), Len(loaders) + 1>>}   \* (:158-159)
               /\ rs' = [rs EXCEPT ![r] = [rec EXCEPT !.pc = "waiting",
                                             !.reqGen = gen, !.lid = Len(loaders) + 1]]

\* A read request arrives. startDone records which mutations had already
\* returned to their callers when this request began.
Start(r) ==
  /\ rs[r].pc = "idle"
  /\ Attempt(r, [rs[r] EXCEPT !.startDone = doneV], inFlight)
  /\ UNCHANGED <<gen, dbV, doneV, ws>>

\* The loader's first DB query (e.g. LegacyRepository.buildAwesomeListFromDatabase).
LoaderRead(i) ==
  /\ loaders[i].st = "started"
  /\ loaders' = [loaders EXCEPT ![i].st = "read", ![i].v = dbV]
  /\ UNCHANGED <<gen, dbV, doneV, entry, inFlight, rs, ws>>

\* The rest of the load finishes and the promise resolves.
LoaderResolve(i) ==
  /\ loaders[i].st = "read"
  /\ loaders' = [loaders EXCEPT ![i].st = "resolved"]
  /\ UNCHANGED <<gen, dbV, doneV, entry, inFlight, rs, ws>>

\* `const value = await loader` resumes (:165-186): generation check,
\* store, finally-delete, and on a generation change `continue` straight
\* into the next pass in the same synchronous segment.
Resume(r) ==
  LET rec == rs[r]
      val == loaders[rec.lid].v
      inF == IF Variant = "noFinallyDelete" THEN inFlight
             ELSE inFlight \ {<<FK(rec.reqGen), rec.lid>>}           \* finally (:185)
  IN /\ rec.pc = "waiting"
     /\ loaders[rec.lid].st = "resolved"
     /\ IF gen # rec.reqGen /\ Variant # "noGenCheckStoreCurrent"  \* (:166-169)
        THEN Attempt(r, rec, inF)
        ELSE /\ entry' = [present |-> TRUE, v |-> val,              \* (:171-178)
                          gen |-> IF Variant = "noGenCheckStoreCurrent"
                                  THEN gen ELSE rec.reqGen]
             /\ rs' = [rs EXCEPT ![r] = [rec EXCEPT !.pc = "done", !.retV = val]]
             /\ inFlight' = inF
             /\ UNCHANGED loaders
     /\ UNCHANGED <<gen, dbV, doneV, ws>>

\* TTL expiry or LRU eviction (evictToBounds) can drop the entry at any time.
Expire ==
  /\ entry.present
  /\ entry' = NoEntry
  /\ UNCHANGED <<gen, dbV, doneV, loaders, inFlight, rs, ws>>

(***************************************************************************)
(* Mutations. A write outside runInTransaction (TagRepository.createTag)   *)
(* is Begin then Commit with nothing between; afterCommit() then runs the  *)
(* clear at once. Inside runInTransaction the clear waits for the commit,  *)
(* and a rollback never clears (server/db/index.ts:178-199).               *)
(***************************************************************************)
Clear == gen' = gen + 1 /\ entry' = NoEntry                       \* clearPublicCache

Begin(w) ==
  /\ ws[w].pc = "idle"
  /\ ws' = [ws EXCEPT ![w].pc = "open"]
  /\ UNCHANGED <<gen, dbV, doneV, entry, loaders, inFlight, rs>>

Commit(w) ==
  \/ /\ ws[w].pc = "open" /\ Variant # "clearBeforeCommit"
     /\ dbV' = dbV + 1
     /\ ws' = [ws EXCEPT ![w] = [pc |-> "committed", v |-> dbV + 1]]
     /\ UNCHANGED <<gen, doneV, entry, loaders, inFlight, rs>>
  \/ /\ ws[w].pc = "cleared" /\ Variant = "clearBeforeCommit"
     /\ dbV' = dbV + 1
     /\ ws' = [ws EXCEPT ![w] = [pc |-> "done", v |-> dbV + 1]]
     /\ doneV' = Max(doneV, dbV + 1)
     /\ UNCHANGED <<gen, entry, loaders, inFlight, rs>>

\* The afterCommit callback runs, then the mutation returns to its caller.
Invalidate(w) ==
  \/ /\ ws[w].pc = "committed"
     /\ Clear
     /\ ws' = [ws EXCEPT ![w].pc = "done"]
     /\ doneV' = Max(doneV, ws[w].v)
     /\ UNCHANGED <<dbV, loaders, inFlight, rs>>
  \/ /\ ws[w].pc = "open" /\ Variant = "clearBeforeCommit"
     /\ Clear
     /\ ws' = [ws EXCEPT ![w].pc = "cleared"]
     /\ UNCHANGED <<dbV, doneV, loaders, inFlight, rs>>

Rollback(w) ==
  /\ ws[w].pc = "open"
  /\ ws' = [ws EXCEPT ![w].pc = "done"]
  /\ UNCHANGED <<gen, dbV, doneV, entry, loaders, inFlight, rs>>

\* Variant "cacheReadInTx": code inside the open transaction calls
\* getPublicCacheValue; the db proxy routes its loader through the
\* transaction, so it sees the transaction's uncommitted rows.
TxRead(w) ==
  /\ Variant = "cacheReadInTx"
  /\ ws[w].pc = "open"
  /\ {p \in inFlight : p[1] = FK(gen)} = {}
  /\ loaders' = Append(loaders, [gen |-> gen, st |-> "resolved", v |-> Dirty])
  /\ inFlight' = inFlight \cup {<<FK(gen), Len(loaders) + 1>>}
  /\ UNCHANGED <<gen, dbV, doneV, entry, rs, ws>>

Finished ==
  /\ \A r \in Readers : rs[r].pc = "done"
  /\ \A w \in Writers : ws[w].pc = "done"
  /\ \A i \in 1..Len(loaders) : loaders[i].st = "resolved"
  /\ UNCHANGED vars

Next ==
  \/ \E r \in Readers : Start(r) \/ Resume(r)
  \/ \E i \in 1..Len(loaders) : LoaderRead(i) \/ LoaderResolve(i)
  \/ Expire
  \/ \E w \in Writers : Begin(w) \/ Commit(w) \/ Invalidate(w) \/ Rollback(w) \/ TxRead(w)
  \/ Finished

Spec == Init /\ [][Next]_vars

-----------------------------------------------------------------------------
(* Properties. Each is one sentence in SKILL.md.                           *)

\* A request that starts after a mutation returned never gets older data.
ReaderFresh ==
  \A r \in Readers : rs[r].pc = "done" => rs[r].retV >= rs[r].startDone

\* No live entry (current generation) predates a mutation that has returned.
CacheFresh ==
  entry.present /\ entry.gen = gen => entry.v >= doneV

\* When no request is waiting, no inFlight entry is left behind.
NoInFlightLeak ==
  (\A r \in Readers : rs[r].pc # "waiting") => inFlight = {}

\* No visitor and no entry ever holds rows from an uncommitted transaction.
NoDirtyRead ==
  /\ \A r \in Readers : rs[r].pc = "done" => rs[r].retV # Dirty
  /\ entry.present => entry.v # Dirty

ReaderSymmetry == Permutations(Readers)
=============================================================================
