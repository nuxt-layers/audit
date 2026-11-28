# Audit consumer contract

Development candidate, not accepted or released. Native durable custody foundation only.

## Install

`"@nuxt-layers/audit": "github:nuxt-layers/audit#master"` is the intended dependency after acceptance. During candidate review use the exact candidate commit. Node 26.13+; ESM JavaScript runtime with TypeScript declarations, no runtime dependencies. Apply the package's exported migrations/001-initial.sql using a privileged migration connection before composing. Give the separate runtime role USAGE on audit, SELECT/INSERT on streams and evidence, UPDATE on streams, and INSERT on control_events; do not grant UPDATE/DELETE/TRUNCATE on evidence or control_events. Runtime role must not own the schema or tables.

```ts
import { createAudit } from '@nuxt-layers/audit'
const audit = createAudit({pool, resolveCaller, resolveProducer, decide, definitions})
```

## Settings

No environment variables. Required deployment definitions have source, type, positive integer version, policyRevision, retentionClass and captureTier (standard, controlled, critical). Duplicate definitions fail composition. Optional now() returns Date, default system UTC. Definitions are immutable for the service lifetime. No dynamic policy editing or retention execution is supplied.

## Host passes

- pool: pg-compatible pool with connect(), client query(text,values), release(). Host owns lifecycle, credentials and TLS.
- resolveCaller(event): trusted server context {tenantId, subjectId: string or null, assurance}; null rejects.
- resolveProducer(event): same caller context plus source, actorKind (human/service/delegated/automated/anonymous/unknown), optional assuranceRef (opaque identifier). Must independently establish source eligibility and tenant, not take identity from request body.
- decide(caller, action, resource): {allowed, reason}; absent, exception or anything other than allowed=true refuses. Resource {tenantId,type:'audit.stream',id:source}. The host must authorise the entire stream for read/verify. No fine-grained resource disclosure yet.
- definitions: readonly array of the approved deployment definitions above. Producer cannot choose capture tier, retention class or policy version.

## Client and server functions

Server only. Root exports createAudit and types Caller, Producer, Resource, Action, CaptureTier, Outcome, Definition, Assertion, Pool, Options, Failure, Receipt, Query, EvidenceSummary, QueryResult, Verification and Audit.

- submit(event, assertion): assertion requires sourceEventId, type, version, targetType, targetId, outcome, occurrenceTime, observationTime; optional correlation and positive integer sourceSequence. Outcomes: attempted, denied, authorised, committed, failed, compensated, reversed, cancelled, unconfirmed, pending. Both times are canonical UTC ISO strings with milliseconds. No arbitrary payload or metadata. Returns accepted with evidenceId, receivedAt, duplicate and code only after transaction commit; same scoped source event and identical assertion/definition returns original receipt. Conflicting reuse rejected. Persistence or commit failure returns uncertain; replay same assertion to reconcile. Receipt proves custody, not domain truth.
- query(event,{source,after?,limit?}): authorised tenant/source minimised summaries (sequence,evidenceId,receivedAt,type,version,outcome,occurrenceTime,captureTier); status ok, next cursor or null, disclosure minimised. Default limit 100, maximum 500; after defaults to 0. Not an export or resource-specific query.
- verify(event,source): checks database-local chain, hashes, sequence and stored head. Returns verified, failed or unknown with coverage always unknown; maximum 100000 records, beyond which unknown. No independent anchor or source checkpoint guarantee. Query and verification commit a separate control record before returning results.

Failure codes: AUDIT_INVALID_COMPOSITION, AUDIT_INVALID_DEFINITION, AUDIT_DUPLICATE_DEFINITION (configuration throws); AUDIT_UNTRUSTED_PRODUCER, AUDIT_INVALID_ASSERTION, AUDIT_UNSUPPORTED_DEFINITION, AUDIT_DENIED, AUDIT_IDEMPOTENCY_CONFLICT, AUDIT_SEQUENCE_CONFLICT, AUDIT_CUSTODY_UNCERTAIN, AUDIT_INVALID_QUERY, AUDIT_UNAVAILABLE. Verification may return unknown with reason no-stream, verification-bound or unavailable.

## Permissions

audit.submit: trusted producer submission to its registered stream. audit.query: sensitive stream summary read. audit.verify: privileged stream integrity check. All denied unless the trusted decision explicitly permits.

## Screens

None in this candidate. No browser storage or HTTP routes.

## Headless surface

All operations use the returned service. No Nuxt or HTTP dependency.

## You will hit this

Identifiers are 1–128 ASCII characters, beginning alphanumeric, followed by alphanumeric, dot, underscore, colon or hyphen. Use opaque identifiers, never passwords, tokens, personal names or free text. Stable producer identity and definitions are required for retries; changes to the fingerprint yield a conflict, never overwrite. Source sequence is optional and unique per stream, not proof of complete emission. No accepted evidence is overwritten. A local chain does not protect against privileged database rewrites or deletion of the entire stream. The separate control journal has no independent integrity guarantee yet. Deployment-specific mandatory receipt/anchor policy remains the originator's responsibility. Retention/holds/disposal, review, portability, independent coverage, control health, attestation, protected taxonomy evolution and optional presentation are unfinished; do not use for production evidential obligations.
