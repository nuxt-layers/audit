# Audit consumer contract

Development candidate, not accepted or released. Native durable custody and lifecycle candidate.

## Install

`"@nuxt-layers/audit": "github:nuxt-layers/audit#master"` is the intended dependency after acceptance. During candidate review use the exact candidate commit. Node 26.13+; ESM JavaScript runtime with TypeScript declarations, no runtime dependencies. Apply the package's exported migrations/001-initial.sql, migrations/002-lifecycle.sql, migrations/003-control-integrity.sql, migrations/004-governed-disposition.sql and migrations/005-taxonomy.sql in that order using a privileged migration connection before composing. Give the separate runtime role USAGE on audit, SELECT/INSERT on streams and evidence, UPDATE on streams, SELECT/INSERT/UPDATE on journal_heads and control_heads, SELECT/INSERT on journal and control_chain, INSERT on attestations; grant UPDATE(assertion) on evidence only for controlled disposal; do not grant table-wide UPDATE/DELETE/TRUNCATE on evidence, journal, control_chain, attestations or control_events. Runtime role must not own the schema or tables. Revoke inherited/default table grants that exceed the listed permissions, including TRUNCATE and DELETE; do not grant BYPASSRLS or schema CREATE. Use the scoped Infrastructure audit owner (migration/runtime identities), never a bootstrap or superuser connection.

```ts
import { createAudit } from '@nuxt-layers/audit'
const audit = createAudit({pool, resolveCaller, resolveProducer, decide, definitions, requiredDefinitions, admit})
```

## Settings

No environment variables. Required deployment definitions have source, type, positive integer version, policyRevision, retentionClass captureTier (standard, controlled, critical), family (1–14), purpose and sensitivity (opaque identifiers), allowedOutcomes and allowedActors (nonempty lists). The 14 family numbers follow the approved Audit conceptual design: authentication, authorisation, identity governance, administration, business, finance, data access, data lifecycle, privacy, legal, threats, external integration, operations, Audit. Duplicate definitions fail composition. Optional now() returns Date, default system UTC. Definitions are immutable for the service lifetime. No dynamic policy editing or automatic expiry is supplied.

## Host passes

- pool: pg-compatible pool with connect(), client query(text,values), release(). Host owns lifecycle, credentials and TLS.
- resolveCaller(event): trusted server context {tenantId, subjectId: string or null, assurance}; null rejects.
- resolveProducer(event): same caller context plus source, actorKind (human/service/delegated/automated/anonymous/unknown), optional assuranceRef (opaque identifier). Must independently establish source eligibility and tenant, not take identity from request body.
- decide(caller, action, resource): {allowed, reason}; absent, exception or anything other than allowed=true refuses. Resource {tenantId,type:'audit.stream',id:source}. The host must authorise the entire stream for read/verify. No fine-grained resource disclosure yet.
- definitions: readonly array of the approved deployment definitions above. Producer cannot choose capture tier, retention class or policy version. requiredDefinitions is the host's applicable protected producer inventory (source,type,version,minimumTier); composition rejects missing definitions, duplicate baseline entries or tier downgrades. Empty inventory does not prove a platform baseline; host acceptance must establish applicability and actual producer capture.

- approveLifecycle(input): optional trusted policy port; mandatory for source checkpoints and hold/release. Receives event, trusted caller, source and the validated request; returns allowed=true and opaque approval reference only after verifying source checkpoint authority or preservation obligations, fresh assurance and independent approval where required. Missing/failed approval denies.
- All DB operations set transaction-local audit.tenant_id from trusted context; RLS is defence in depth, not protection against a compromised runtime credential. Runtime roles must not have BYPASSRLS.

- admit({producer,definition,assertion,receiptTime}): mandatory trusted host retention/admission policy port for new evidence; returns allowed=true, opaque reference and region, canonical UTC retainUntil later than receiptTime, and explicit requireQualifiedTime boolean. Must resolve legal/privacy obligations, approved region, effective policy and capture profile; missing/invalid decision rejects. Never infer unlimited retention. Existing identical receipts reconcile without re-evaluating a new retention schedule.
- readTime(): optional trusted server reading {time,quality:'qualified'|'degraded'|'unknown',reference?}; qualified requires an opaque assurance reference. If absent, now() is explicitly unknown. If supplied and fails, refuse new custody. Host maps Clock's qualified provider evidence without inventing assurance. Where policy requires qualified time, degraded/unknown refuses acceptance. Control journal times remain unqualified.

## Client and server functions

Server only. Root exports createAudit and the TypeScript contract types for composition, evidence, queries, lifecycle, verification, export and attestation.

- submit(event, assertion): assertion requires sourceEventId, type, version, targetType, targetId, outcome, occurrenceTime, observationTime; optional correlation and positive integer sourceSequence. Outcomes: attempted, denied, authorised, committed, failed, compensated, reversed, cancelled, unconfirmed, pending. Both times are canonical UTC ISO strings with milliseconds. No arbitrary payload or metadata. Returns accepted with evidenceId, receivedAt, duplicate, disposition (retained/disposed) and code only after transaction commit; same scoped source event and identical assertion/definition returns original receipt. Conflicting reuse rejected. Persistence or commit failure returns uncertain; replay same assertion to reconcile. Receipt proves custody, not domain truth.
- query(event,{source,purpose,after?,limit?,type?,outcome?,targetType?,targetId?,actorId?,from?,to?}): authorised tenant/source minimised summaries (sequence,evidenceId,receivedAt,type,version,outcome,occurrenceTime,captureTier); status ok, next cursor or null, disclosure minimised. Default limit 100, maximum 500; after defaults to 0. Filters are exact identifiers and inclusive canonical occurrence-time bounds; disposed records do not match content filters. This is not an authorisation filter: caller must be authorised for the entire stream and purpose.
- verify(event,source): checks database-local chain, hashes, sequence and stored head. Returns verified, failed, incomplete (disposed content) or unknown with coverage always unknown; maximum 100000 records, beyond which unknown. No independent anchor or source checkpoint guarantee. Query and verification commit a separate control record before returning results.

Failure codes: AUDIT_INVALID_COMPOSITION, AUDIT_INVALID_DEFINITION, AUDIT_DUPLICATE_DEFINITION (configuration throws); AUDIT_UNTRUSTED_PRODUCER, AUDIT_INVALID_ASSERTION, AUDIT_UNSUPPORTED_DEFINITION, AUDIT_DENIED, AUDIT_IDEMPOTENCY_CONFLICT, AUDIT_SEQUENCE_CONFLICT, AUDIT_CUSTODY_UNCERTAIN, AUDIT_INVALID_QUERY, AUDIT_UNAVAILABLE. Verification may return unknown with reason no-stream, verification-bound or unavailable.

Additional server methods:
- record(event,{source,requestId,kind,reason,first,last}) for checkpoint: positive safe integer inclusive source sequence range, at most 100000 positions, authorised host attestation required. Latest registered checkpoint is the coverage scope, not proof of source truth.
- record(event,{source,requestId,kind,reason,reference}) for annotation/dispute/finding/hold: reference is an existing evidence UUID; release references a hold entry UUID. reason is an opaque reason code, not free text. Append-only review and preservation journal, idempotent request IDs per tenant/source; accepted after commit. Holds/release require policy approval. dispose references an evidence UUID and additionally requires explicit approved eligibleAt (canonical UTC from the qualified host policy), dispositionReference and residualMetadataAllowed=true. An active hold blocks disposal. Only evidence with a recorded retention policy and elapsed retainUntil is eligible. Atomically append disposition and remove assertion content; retain scoped receipt/source identifiers, sequence, time and commitments. Do not use where residual metadata must also be erased; this is not general legal erasure or physical backup deletion. Replays never restore disposed content. Review findings do not modify source truth.
- review(event,{source,after?,limit?}): journal pages (sequence, entryId, kind, body, recordedAt); same limits as query. Body is [first,last,reason,approvalRef] for checkpoint; [reference,reason,approvalRef,eligibleAt,dispositionReference] for dispose; [reference,reason,approvalRef|null] otherwise. Whole-stream authority is required.
- coverage(event,source): verifies journal and checks presence of the latest approved checkpoint range; covered/incomplete with explicit gaps or unknown. Does not check evidence chain or prove source truth.
- health(event,source): observed accepted count, active hold count and configured definitions; integrity/coverage explicitly not checked.
- Lifecycle failures: AUDIT_INVALID_CONTROL, AUDIT_APPROVAL_REQUIRED, AUDIT_EVIDENCE_NOT_FOUND, AUDIT_HOLD_NOT_FOUND, AUDIT_HOLD_RELEASED, AUDIT_CONTROL_UNCERTAIN, AUDIT_EVIDENCE_DISPOSED, AUDIT_PRESERVATION_HOLD, AUDIT_RETENTION_NOT_ELIGIBLE, AUDIT_POLICY_REQUIRED, AUDIT_POLICY_UNAVAILABLE, AUDIT_TIME_UNAVAILABLE plus common failure codes. Replay identical request and stable approval reference to reconcile uncertain commit.

- attest(event,{source,purpose}): separate permission, records a durable local-chain attestation of evidence and protected read control chain in one transaction. Returns recorded with statement and SHA-256 commitment, including failed/unknown verification where appropriate; recorded is not verified. Purpose is an opaque identifier. No external signature, trusted timestamp or legal certification. The SHA-256 digest is computed over the returned statement in JavaScript JSON.stringify property order, not the PostgreSQL jsonb key ordering.
- exportEvidence(event,{source,purpose,after?,limit?}): separately authorised bounded redacted export page with receipt metadata, record commitments, cutoff and unsigned manifest; SHA-256 digest of JSON.stringify([manifest,records]). This is a scoped projection, not independent proof of original assertions or transfer of custody. Each page observes its own cutoff; do not concatenate as an atomic export. Whole-stream permission required; host decision must include disclosure and destination policy.
- Privileged read operations require a non-null trusted subject and commit a chained control entry before returning. The original control_events table is retained as unverified legacy data; new control entries use control_chain.

- catalogue(event,{source,purpose}): authorised immutable definition inventory and declared minimum capture tier; not proof of source instrumentation.
- detail(event,{source,purpose,evidenceId}): separately authorised scoped provenance with actor/source/target, observation time, policy and retention references, taxonomy and receipt quality. Disposed evidence returns receipt metadata and null provenance; UUIDs from another scope are indistinguishable from absent. Both require whole-stream permission and an opaque purpose; decision resource includes purpose. No arbitrary payload is disclosed.
- Definition failures: AUDIT_INVALID_BASELINE, AUDIT_BASELINE_UNSATISFIED (configuration), AUDIT_DEFINITION_CONSTRAINT (intake).
 
## Permissions

audit.submit: trusted producer submission to its registered stream. audit.query: sensitive stream summary read. audit.verify: privileged stream integrity check. audit.checkpoint: source checkpoint registration; audit.preserve: hold/release; audit.dispose: controlled content disposal; audit.review: append review annotations/disputes/findings; audit.review.read: protected journal read; audit.coverage: checkpoint reconciliation; audit.health: scoped health; audit.attest: durable integrity statement; audit.export: protected minimised export; audit.catalogue: evidence definitions; audit.detail: protected evidence provenance. All denied unless the trusted decision explicitly permits.

## Screens

None in this candidate. No browser storage or HTTP routes.

## Headless surface

All operations use the returned service. No Nuxt or HTTP dependency.

## You will hit this

Identifiers are 1–128 ASCII characters, beginning alphanumeric, followed by alphanumeric, dot, underscore, colon or hyphen. Use opaque identifiers, never passwords, tokens, personal names or free text. Stable producer identity and definitions are required for retries; changes to the fingerprint yield a conflict, never overwrite. Source sequence is optional and unique per stream, not proof of complete emission. Accepted evidence is immutable except the approved content-disposal transition; verification across disposed content is incomplete, not verified. Query/export show only disposition and receipt metadata for disposed rows. A local chain does not protect against privileged database rewrites or deletion of the entire stream. The separate control chain is database-local only, with no independent anchoring. DB-01 scoped role grants, tenant and cross-owner denial, independent recovery and real PostgreSQL acceptance remain mandatory; APP-02/03/04 apply at installation integration. Where qualified time is required, the host must demonstrate the relevant UTC-01 assurance evidence. Deployment-specific mandatory receipt/anchor policy remains the originator's responsibility. Automatic retention scheduling, full metadata/backup erasure, evidence import and custody transfer, independent anchoring, full control coverage, protected taxonomy evolution and optional presentation are unfinished; do not use for production evidential obligations.
