# Audit public contract

**Summary:** Audit preserves and verifies accountable evidence of significant actions, decisions and outcomes. This document is the complete public integration contract for consuming, composing, implementing and substituting Audit.

| Item | State |
|---|---|
| Contract status | Target contract |
| Contract version | `1.0.0-target` |
| Package | `@nuxt-layers/audit`, version `0.0.0`, not released |
| Implementation | The repository holds an earlier development candidate that implements a narrower, incompatible surface (see [Earlier candidate surface](#earlier-candidate-surface)) |
| Verification | No acceptance evidence exists for this contract |

Until implementation is accepted, do not treat any import, route or behaviour below as available. **MUST** marks a requirement on the named party. "Optional" means a consumer may omit it without weakening a mandatory guarantee. "Conditional" means mandatory when the stated mode, policy or feature is selected.

## Purpose and boundaries

Audit is a platform capability. It owns evidence definitions, admission and custody receipts, accepted assertions, integrity commitments, source coverage assessments, evidence reviews, preservation and disposition, disclosure records, attestations, its control history, its jobs and its event outbox.

| Audit does not own | Owner |
|---|---|
| Meaning and outcome of a source event, capture obligations, durable emission | Originating artefact |
| Identity, authentication, access decisions, role assignment, procedural approval | IAM, policy and procedure owners |
| Legal applicability, lawful basis, rights, binding preservation duties | Legal Compliance, Privacy and accountable authorities |
| Diagnostics, traces, metrics, wider analytics | Logging, Observability, Reporting |
| Transport, scheduling, file bytes, document rendering, investigations | Message Queue, Scheduler, Storage, Export and domain owners |

**An Audit receipt establishes custody only.** It does not establish truth, permission, procedure completion, domain success, transport delivery, legal admissibility or compliance. Audit never changes a source record, reads another owner's storage or accepts routine telemetry, surveillance data or copies of source content.

## Install

```json
"@nuxt-layers/audit": "github:nuxt-layers/audit#master"
```

Use the accepted `master` revision and commit the lockfile. The package is compiled ESM with TypeScript declarations, runs on Node.js 26.13 or later and needs no install script. The core is framework-independent. The Nuxt contribution is optional.

| Import | Offers | Kind |
|---|---|---|
| `@nuxt-layers/audit` | `createAudit`, composition types | Server only |
| `@nuxt-layers/audit/contracts` | Every public type, runtime schema, constant, error catalogue, permission and setting declaration | Any environment; no side effects |
| `@nuxt-layers/audit/client` | `createAuditClient` | Browser or server |
| `@nuxt-layers/audit/http` | `createAuditHttpHandler` | Server only |
| `@nuxt-layers/audit/relay` | `createAuditRelay`, `createAuditIntake` | Worker only |
| `@nuxt-layers/audit/migrate` | `migrateAudit` | Deployment only |
| `@nuxt-layers/audit/migrations/*` | Ordered SQL migrations | Deployment only |
| `@nuxt-layers/audit/testing` | `createAuditSubstitute` | Tests only |
| `@nuxt-layers/audit/operator-server` | `createAuditOperator`, `createAuditOperatorHttp` | Server only |
| `@nuxt-layers/audit/operator-contract` | Operator bridge types | Types only |
| `@nuxt-layers/audit/operator` | `AuditOperator` component source | Nuxt |
| `@nuxt-layers/audit/operator-messages` | `auditMessages` (en-GB) | Any environment |
| `@nuxt-layers/audit/nuxt` | Optional Nuxt layer | Nuxt |
| `@nuxt-layers/audit/tailwind.css` | Tailwind source registration | Build |
| `@nuxt-layers/audit/capability` | `capability.json` | Metadata |

No other path is public. Do not import internal files or read the `audit` database schema.

### Composition

```ts
import { createAudit } from '@nuxt-layers/audit'
import { migrateAudit } from '@nuxt-layers/audit/migrate'

await migrateAudit({ pool: migrationPool, runtimeRole })   // deployment, once
const audit = createAudit({
  installationId, pool, settings, definitions, requiredDefinitions,
  resolveCaller, resolveProducer, decide,                  // IAM composition
  readTime, cryptography,                                  // Clock and Cryptographic
  admit, constraints, procedure,                           // policy authorities
})
await audit.start()
// shutdown: await audit.stop()
```

Capability-specific host composition MUST NOT exceed 50 lines, including adapters, routes and optional Nuxt wiring. Hosts write no Audit stores, relays or rule adapters. Import `migrateAudit` only where migrations are run.

`start()` validates settings, schema version, supported contract and proof profiles, definitions, the required baseline, required policy, time evidence and recovery state. It never creates a connection, database or schema. `stop()` stops admitting work, settles or durably preserves in-flight intent and releases only resources Audit created.

## Settings

The host supplies one validated effective settings snapshot. With Configuration selected, declare the exported `AUDIT_SETTING_DECLARATIONS` and map the effective values with `auditSettingsFromValues`. Without it, the host supplies the same snapshot directly. Audit reads no environment variable and holds no second settings store.

```ts
interface AuditSettingsSnapshot {
  revision: string                       // opaque effective revision
  effectiveAt: Instant
  platform: AuditSettingValues
  tenants: Readonly<Record<Id, Partial<AuditSettingValues>>>
  groups: Readonly<Record<Id, Partial<AuditSettingValues>>>   // may only tighten their tenant
}
```

Keys are `audit.<suffix>`; `AuditSettingValues` uses the suffixes as property names.

| Suffix | Type, default and bounds | Scope; change risk |
|---|---|---|
| `enabled` | boolean, `true`; cannot disable capture while a producer is enabled | platform; locked |
| `definitions` | versioned definition inventory; at most 10,000 per installation and 1,000 active per tenant | platform, tenant; critical |
| `requiredDefinitions` | protected `{source,type,version,minimumTier}` inventory; no downgrade | platform, tenant; critical |
| `admission` | purpose, classification, field, actor and outcome policy references; **no default** | platform, tenant; high or critical |
| `retentionPolicy` | per-class schedule, region, residual and backup policy; **no default, never indefinite** | platform, tenant; critical |
| `disclosurePolicy` | purpose, classification, recipients, restrictions; **no default** | platform, tenant, group tighten; critical |
| `captureTier` | `standard`, `controlled` or `critical` per definition, not below the floor | platform, tenant; critical |
| `controlledDeadlineMs` | 60,000; 1,000–300,000 | tenant; high |
| `criticalDeadlineMs` | 2,000; 100–30,000; never extends a source deadline | tenant; critical |
| `admissionLimit` | 100/s, burst 200; 1–10,000/s within measured capacity | platform, tenant; high |
| `queryLimit` | 100; maximum 500 | tenant; high |
| `retentionBatch` | 25; maximum 100 | tenant; high |
| `workerConcurrency` | 4 per installation; 1–32 | platform; high |
| `verificationSegment` | 100,000; 1–100,000 | platform; high |
| `providerTimeoutMs` | 10,000; 100–30,000 | platform; high |
| `verificationInterval`, `coverageInterval`, `holdReviewInterval` | 24 h; 1 h–7 d | tenant; high |
| `retentionInterval` | 1 h; 1 min–24 h; never past a lawful deadline | tenant; high |
| `diagnosticPolicy` | classification, purpose, retention, destinations, preservation references; required when diagnostics are collected | platform, tenant; high |
| `workDeadlineMs` | 86,400,000; 30,000–86,400,000 | platform, tenant; high |
| `workRetryLimit` | 8; 1–8 | platform, tenant; high |
| `reconcileInterval` | 60 s; 1–300 s | platform, tenant; high |
| `anchorProfile`, `anchorInterval` | disabled; 24 h; 1 min–24 h | tenant; critical |
| `externalAuthority` | disabled; approved provider, partition, region, profile and activated revision | platform, tenant; critical |
| `exportExpiry` | 24 h; 1 min–24 h | tenant; high |
| `capacityThresholds` | warn 70 %, restrict non-critical 85 %, reserve 20 % for critical | platform; critical |
| `presentationEnabled` | boolean, `false` | platform; deployment |
| `reportSuppression` | minimum cohort 5; 1 only where expressly authorised | tenant; high |

```ts
export interface AuditSettingValues {
  enabled: boolean; presentationEnabled: boolean
  definitions: readonly AuditEventDefinition[]
  requiredDefinitions: readonly { source: Id; type: Code; version: Revision; minimumTier: CaptureTier }[]
  admission: readonly PolicyRef[]
  retentionPolicy: Readonly<Record<Code, { policyRef: PolicyRef; region: Code; residualPolicyRef?: PolicyRef }>>   // by retention class
  disclosurePolicy: readonly { policyRef: PolicyRef; purpose: Code; classification: Code; recipients: readonly Code[] }[]
  captureTier: Readonly<Record<Id, CaptureTier>>       // by definition identity "source:type:version"
  controlledDeadlineMs: number; criticalDeadlineMs: number; providerTimeoutMs: number
  workDeadlineMs: number; workRetryLimit: number; workerConcurrency: number
  admissionLimit: { perSecond: number; burst: number }
  queryLimit: number; retentionBatch: number; verificationSegment: number
  verificationInterval: number; coverageInterval: number; holdReviewInterval: number   // milliseconds
  retentionInterval: number; reconcileInterval: number; anchorInterval: number; exportExpiry: number  // milliseconds
  anchorProfile: Code | null
  externalAuthority: { providerId: Id; partition: AuthorityPartition; region: Code; profile: Code; revision: Revision } | null
  diagnosticPolicy: { classification: Code; purpose: Code; retention: PolicyRef; destinations: readonly Code[]; preservation: PolicyRef } | null
  capacityThresholds: { warnPercent: number; restrictPercent: number; reservedCriticalPercent: number }
  reportSuppression: number
}
```

**Precedence:** law and protected floors, then platform, then tenant, then group (tighten only). Tenants never inherit from each other or from a parent tenant. Account settings do not exist for Audit controls. Installation-system and personal-installation contexts use platform values, never a tenant's. A missing required value blocks the affected operations; an invalid update leaves the previous valid snapshot in force. A revocation takes effect immediately. Settings hold no credential, key or personal data. Apply a new snapshot with `audit.applySettings(snapshot)`; it is validated as a whole and records `audit.control.policy_changed`.

## Host passes

| Option | Required | Shape and rule |
|---|---|---|
| `installationId` | Yes | Opaque identifier of this installation |
| `pool` | Yes | `pg`-compatible pool; PostgreSQL 18; runtime identity. The host owns credentials, TLS and lifecycle |
| `settings`, `definitions`, `requiredDefinitions` | Yes | See *Settings* |
| `resolveCaller` | Yes | `(event) => Promise<AuditCaller \| null>` |
| `resolveProducer` | Yes | `(event) => Promise<AuditProducer \| null>` |
| `decide` | Yes | `(caller, permission, resource) => Promise<AuditDecision>` |
| `readTime` | Yes | `() => Promise<TimeObservation>` |
| `cryptography` | Yes | `{ policy, authority }` as defined by the Cryptographic contract, permitting `sha256-v1` |
| `admit` | Yes | Admission and retention decision for new evidence |
| `constraints` | Yes | Legal and privacy constraints for holds, disposition and disclosure |
| `procedure` | Yes | Procedure requirement and completion evidence |
| `workload` | Conditional: scheduled work | `() => Promise<Event>`; a verified service event for `tasks()` |
| `witness` | Conditional: anchoring | `AuditWitnessPort` |
| `externalCustody` | Conditional: import and exchange | `AuditExternalCustodyPort` |
| `authorityProvider` | Conditional: external authority | `AuditAuthorityPort` |
| `attachments` | Optional | `AuditAttachmentPort`; absent means attachment bytes are reported unverified |
| `diagnostics` | Optional | `{ emit(signal: AuditDiagnostic): void }`; must not block or throw |
| `measurements` | Optional | `{ record(measurement: AuditMeasurement): void }` |

A missing required option throws `AUDIT_INVALID_COMPOSITION`. A port that throws, times out or returns a malformed value counts as unavailable, never as permission. Nothing falls back to memory, system defaults or a substitute.

`Error Normalisation`, `UUID Generator`, `Cryptographic` and `Clock` are package dependencies called by Audit, not services the host implements. Audit generates UUIDv4 values for every identity it issues.

```ts
export interface AuditCaller {
  tenantId: Id | null                  // null only for the installation-system and personal-installation contexts
  subjectId: Id | null
  kind: 'person' | 'service'
  assurance: { level: 'aal1' | 'aal2' | null; phishingResistant: boolean; authenticatedAt: Instant | null }
}
export interface AuditProducer {
  scope: AuditScope                    // verified from authoritative source facts, never from a request body
  source: Id                           // registered producer
  actor: ActorProvenance
  caller: AuditCaller                  // the submitting workload
}
export interface AuditOptions<E> {
  installationId: Id
  pool: unknown /* pg-compatible pool */
  settings: AuditSettingsSnapshot
  definitions: readonly AuditEventDefinition[]
  requiredDefinitions: AuditSettingValues['requiredDefinitions']
  resolveCaller(event: E): Promise<AuditCaller | null>
  resolveProducer(event: E): Promise<AuditProducer | null>
  decide(caller: AuditCaller, permission: string, resource: AuditResource): Promise<AuditDecision>
  readTime(): Promise<TimeObservation>
  cryptography: { policy: unknown; authority: unknown }   // Cryptographic contract `policy` and `authority`
  admit(input: { producer: AuditProducer; definition: AuditEventDefinition; assertion: AuditAssertion; receiptTime: TimeObservation }): Promise<AdmissionDecision>
  constraints(input: { scope: AuditScope; action: Code; evidenceRefs: readonly Uuid[]; time: TimeObservation }): Promise<ConstraintDecision>
  procedure(input: { caller: AuditCaller; permission: string; scope: AuditScope; requestId: Id; inputDigest: AuditDigest; revision?: Revision; authorityRef?: Id }): Promise<ProcedureDecision>
  workload?(): Promise<E>
  witness?: AuditWitnessPort
  externalCustody?: AuditExternalCustodyPort
  authorityProvider?: AuditAuthorityPort
  attachments?: AuditAttachmentPort
  diagnostics?: { emit(signal: AuditDiagnostic): void }
  measurements?: { record(measurement: AuditMeasurement): void }
}
export interface AuditResource {
  type: AuditResourceType              // the resource part of the permission name
  id: Id                               // source, evidence, job, review, hold, exchange or definition identifier
  scope: AuditScope
  source?: Id
  targetType?: Code
  purpose: Code
}
export type AuditDecision =
  | { allowed: true; reference?: Id }
  | { allowed: false; reason: 'not-permitted' | 'insufficient-assurance' | 'unavailable' }
export interface AdmissionDecision {
  allowed: boolean; reference: PolicyRef; region: Code; retainUntil: Instant; requireQualifiedTime: boolean
  disclosureRef: PolicyRef; applicationProtection?: 'required'
}
export interface ConstraintDecision {
  status: 'determined' | 'conflict' | 'unavailable'
  eligibleAt?: Instant; retentionRequired?: boolean; residualPolicyRef?: PolicyRef
  restrictions: readonly Code[]; policyRefs: readonly PolicyRef[]
}
export interface ProcedureDecision {
  status: 'not-required' | 'satisfied' | 'absent' | 'invalid' | 'unavailable'
  reference?: Id; policyRefs: readonly PolicyRef[]
}
```

`admit({producer, definition, assertion, receiptTime})` returns `AdmissionDecision`; `retainUntil` MUST be later than receipt. `constraints({scope, action, evidenceRefs, time})` returns `ConstraintDecision`. `procedure({caller, permission, scope, requestId, inputDigest, revision, authorityRef})` returns `ProcedureDecision`; `not-required` means the governing policy positively confirms that no procedure applies. `absent`, `invalid` and `unavailable` refuse. Evidence bound to other inputs, scope or revision is `invalid`.

`resolveCaller` and `decide` come from the host's IAM composition (Authentication standing and assurance, Identity standing and scope, Authorisation decision). Neither may wait for an Audit operation to complete.

### Facility ports

```ts
export interface AuditWitnessPort {
  publish(input: { requestId: Id; scope: AuditScope; source: Id; statement: Uint8Array; digest: AuditDigest }): Promise<WitnessReceipt>
  latest(input: { scope: AuditScope; source: Id }): Promise<WitnessReceipt | null>
}
export interface WitnessReceipt { requestId: Id; reference: Id; digest: AuditDigest; observedAt: Instant; verified: boolean; keyStatus: 'valid' | 'compromised' | 'revoked' | 'unknown' }
export interface AuditExternalCustodyPort {
  exchange(input: { requestId: Id; scope: AuditScope; direction: ExchangeDirection; providerId: Id; reference: Id; digest: AuditDigest; destinationRegion?: Code; authorityRef: Id }): Promise<ExternalReceipt>
  readPackage(input: { scope: AuditScope; providerId: Id; reference: Id; digest: AuditDigest; cursor?: string }): Promise<{ verified: boolean; digest: AuditDigest; assertions: readonly AuditAssertion[]; nextCursor?: string }>
}
export interface ExternalReceipt { reference: Id; digest: AuditDigest; scope: AuditScope; observedAt: Instant; verified: boolean }
export interface AuditAuthorityPort {
  prepare(intent: AuthorityIntent): Promise<ExternalReceipt>          // idempotent acceptance and manifest validation
  fence(intent: AuthorityIntent): Promise<{ state: 'fenced' | 'refused' | 'unknown'; reference?: Id }>
  observe(input: { exchangeId: Uuid; partition: AuthorityPartition }): Promise<{ state: 'absent' | 'prepared' | 'fenced' | 'unknown' }>
  custody: AuditExternalPartition                                     // read, verify, intake, hold, disposition for fenced partitions
}
export type AuditExternalPartition = Pick<Audit<AuditCaller>, 'submit' | 'query' | 'detail' | 'verify' | 'hold' | 'release' | 'dispose'>
export interface AuditAttachmentPort {
  observe(input: { scope: AuditScope; attachment: AttachmentRef }): Promise<'available' | 'restricted' | 'disposed' | 'unavailable' | 'unknown'>
}
```

A witness MUST be outside the primary custody trust domain, authenticated, monotonic and idempotent by `requestId`. A witness stored in the same database is not a witness. No credential or raw evidence is passed to a witness or in an exchange receipt.

### Database

The host provisions the `audit` schema, owned by a migration role, and a separate runtime role that owns nothing, is not a superuser and has neither `BYPASSRLS` nor schema `CREATE`. `migrateAudit({pool, runtimeRole})` applies the ordered migrations transactionally, records their digests, checks both roles and grants the runtime role only what Audit needs. It returns `{ applied: string[]; version: number }` and fails on a schema whose history it did not record. Recovery uses a third, separately held authority. Audit never uses bootstrap credentials.

## Client and server functions

### Common types

```ts
export type Id = string       // opaque; 1–128 of [A-Za-z0-9._:-], starting alphanumeric
export type Code = string     // same grammar; at most 96
export type Uuid = string     // canonical lower-case UUIDv4 or v7
export type Revision = number // positive safe integer
export type Seq = number      // positive safe integer; 0 only as an empty cutoff
export type Instant = string  // RFC 3339 UTC with milliseconds
export interface AuditDigest { profile: 'sha256-v1' | Code; algorithm: 'SHA-256' | Code; value: string /* lower-case hex */ }
export interface PolicyRef { authorityId: Id; policyId: Id; revision: Revision | Id; evidenceId?: Id }
export interface TimeObservation { instant?: Instant; quality: 'verified' | 'degraded' | 'unknown'; source?: Code; assuranceRef?: Id }
export interface ResourceRef { owner: Code; type: Code; id: Id; revision?: Id }  // grants no access

export type ScopeKind = 'installation-system' | 'tenant' | 'group' | 'personal-tenant' | 'personal-installation'
export interface AuditScope {
  installationId: Id
  authorityDomain: 'installation' | 'application'
  scopeKind: ScopeKind
  tenantId?: Id
  ownerGroupId?: Id
  sourceId?: Id
  publicSource?: boolean       // classification only; never public readability
}
export type ScopeSelector = Pick<AuditScope, 'scopeKind' | 'tenantId' | 'ownerGroupId' | 'sourceId'>
```

`verified` requires `source` and `assuranceRef`. An absent `instant` means unknown.

| `scopeKind` | `authorityDomain` | `tenantId` | `ownerGroupId` |
|---|---|---|---|
| `installation-system` | installation | forbidden | forbidden |
| `tenant` | application | required | forbidden |
| `group` | application | required | required |
| `personal-tenant` | application | required | required |
| `personal-installation` | application | forbidden | required |

A missing tenant is never a wildcard. Infrastructure (platform administration) sources submit to the installation-system context under verified workload authority, not with platform business privileges. Scope kind, authority domain and owning group of accepted evidence are immutable. A `ScopeSelector` in a request is a request, not authority: Audit resolves and authorises it on the server.

### Evidence models

All objects are closed: unknown fields are rejected. Fields are required unless marked `?`. An assertion is at most 16 KiB of canonical UTF-8, with at most 32 facts, 16 resource links, 8 attachments, 16 policy references and 14 families.

```ts
export type CaptureTier = 'standard' | 'controlled' | 'critical'
export type Risk = 'low' | 'medium' | 'high' | 'critical'
export type Outcome = 'attempted' | 'denied' | 'authorised' | 'pending' | 'committed' | 'failed'
  | 'compensated' | 'reversed' | 'cancelled' | 'unconfirmed'
export type ActorKind = 'human' | 'service' | 'delegated' | 'automated' | 'anonymous' | 'unknown'
export type Disposition = 'retained' | 'restricted' | 'redacted' | 'disposed'
export type CoverageMethod = 'none' | 'sequence' | 'manifest'
export type FieldType = 'boolean' | 'integer' | 'token' | 'string' | 'instant' | 'decimal'
export interface FieldRule {
  name: Code; type: FieldType; required: boolean; classification: Code
  constraints?: { minimum?: number; maximum?: number; maxLength?: number; allowed?: readonly string[]; unit?: Code }
}
export type Fact = boolean | number | string | { decimal: string; unit: Code }

export interface AuditEventDefinition {
  source: Id; type: Code; version: Revision; owner: Id
  families: readonly number[]                 // non-empty set of 1–14
  risk: Risk; captureTier: CaptureTier
  purpose: Code; classification: Code; retentionClass: Code; policyRef: PolicyRef
  allowedActors: readonly ActorKind[]; allowedOutcomes: readonly Outcome[]   // non-empty
  fieldRules: readonly FieldRule[]            // at most 32
  coverageMethod: CoverageMethod
  effectiveFrom: Instant; effectiveUntil?: Instant
  status: 'staged' | 'active' | 'retired'; revision: Revision
}

export interface AttachmentRef {
  resource: ResourceRef; mediaType: Code; contentLength?: number; digest: AuditDigest; custodyRef?: Id
  classification: Code; disposition: 'available' | 'restricted' | 'disposed' | 'unavailable' | 'unknown'
}
export interface AuditAssertion {
  schemaVersion: 1
  sourceEventId: Id
  type: Code; version: Revision               // of the event definition
  action: Code; target: ResourceRef; outcome: Outcome
  occurrenceTime: Instant; observationTime: Instant; effectiveTime?: Instant
  sourceRevision?: Id; sourceSequence?: Seq
  correlationId?: Id; causationId?: Id
  relatedEvidenceIds?: readonly Uuid[]        // at most 16
  facts?: Readonly<Record<string, Fact>>
  references?: readonly ResourceRef[]
  attachments?: readonly AttachmentRef[]
  assertedTimeEvidence?: TimeObservation
}
export interface ActorProvenance {
  kind: ActorKind; subjectId?: Id; executingServiceId?: Id; delegationRef?: Id
  assuranceRef?: Id; authenticationTime?: Instant; issuer: Id; trust: 'verified' | 'unverified' | 'unknown'
}
export interface AuditEvidence {
  scope: AuditScope; evidenceId: Uuid; sequence: Seq
  assertion?: AuditAssertion                  // absent after governed removal
  actor: ActorProvenance; producer: Id; definitionRevision: Revision
  policyRefs: readonly PolicyRef[]; classification: Code; purpose: Code
  receiptTime: TimeObservation; recordingTime: TimeObservation; retainUntil: Instant; region: Code
  origin: 'native' | 'external'; importLinkId?: Uuid
  previousCommitment: AuditDigest | null; commitment: AuditDigest
  disposition: Disposition; revision: Revision
}
export interface AuditReceipt {
  status: 'accepted' | 'pending' | 'rejected' | 'uncertain' | 'unavailable'
  code?: 'AUDIT_ACCEPTED' | 'AUDIT_DUPLICATE'   // accepted only
  sourceEventId: Id; requestId?: Id; evidenceId?: Uuid; sequence?: Seq
  receivedAt?: TimeObservation; duplicate: boolean; disposition?: Disposition
  failure?: ErrorResult
}
```

`human` and `delegated` actors require a trusted `subjectId`; `delegated` also requires `delegationRef`; `anonymous` and `unknown` never invent one. Source, actor, scope and assurance come from `resolveProducer`, never from the assertion. Ordering anomalies between occurrence and observation times are reported, never corrected.

A receipt is `accepted` only with a committed `evidenceId`, `sequence` and `receivedAt`. `pending` identifies durably accepted intent. `uncertain` never asserts commitment.

The fourteen families are numbered: 1 authentication and sessions; 2 authorisation and privileges; 3 identity and organisational governance; 4 administration and configuration; 5 business transactions and decisions; 6 financial and value movement; 7 data access and disclosure; 8 data lifecycle; 9 privacy, consent and subject rights; 10 legal, regulatory and compliance; 11 security controls and threats; 12 external integration and authority; 13 operational control; 14 Audit governance, access and integrity.

### Capture tiers

The source selects a tier, never below the protected floor.

| Tier | Source obligation | Audit guarantee |
|---|---|---|
| `standard` | Commit its event durably with its own outcome, then reconcile custody. May proceed before acceptance | Reconciliation target 5 minutes |
| `controlled` | Apply the approved recoverable guarantee, deadline and escalation; keep pending capture visible | Default deadline 60 s |
| `critical` | Obtain the required custody before reporting the protected outcome final, or refuse, or hold an approved recoverable pending state | Default 2 s locally, or explicitly durable pending for external proof |

Source commit, source emission, transport acknowledgement, Audit custody, integrity verification, external acceptance and notification are separate facts. Evidence of an attempt is never evidence of completion.

### Review, checkpoint, verification and lifecycle models

```ts
export type ReviewEntryKind = 'annotation' | 'dispute' | 'corroboration' | 'finding' | 'assignment' | 'close' | 'reopen'
export interface ReviewEntry { entryId: Uuid; kind: ReviewEntryKind; reason: Code; note?: string /* ≤2,000, classified */; evidenceLinks?: readonly Uuid[]; author: ActorProvenance; recordedAt: TimeObservation }
export interface AuditReview {
  reviewId: Uuid; scope: AuditScope; title: string /* ≤120 */; purpose: Code; state: 'open' | 'closed'
  assignedSubject?: Id; evidenceLinks: readonly Uuid[] /* ≤500 */; entries: readonly ReviewEntry[]; revision: Revision
}
export interface AuditCheckpoint {
  checkpointId: Uuid; scope: AuditScope; requestId: Id; method: 'sequence' | 'manifest'
  first?: Seq; last?: Seq                     // sequence: inclusive, at most 100,000 positions
  expectedIds?: readonly Id[]                 // manifest: at most 10,000 per page
  sourceRevision: Id; observedThrough: TimeObservation; authorityRef: Id; revision: Revision
}
export interface Gap { first?: Seq; last?: Seq; ids?: readonly Id[] }
export interface AuditVerification {
  verificationId: Uuid; scope: AuditScope; cutoff: Seq; checkedIntervals: readonly Gap[]
  integrity: 'verified' | 'failed' | 'incomplete' | 'unknown'
  coverage: 'covered' | 'incomplete' | 'unknown' | 'not-checked'
  checkedCount: number; missingCount?: number; gaps: readonly Gap[]; proofRefs: readonly Uuid[]
  profile: Code; checkedAt: TimeObservation; limitationCodes: readonly Code[]; nextCursor?: string
}
export interface ItemOutcome { evidenceId: Uuid; status: 'applied' | 'refused' | 'uncertain'; code?: Code }
export type BackupRemovalStatus = 'pending' | 'confirmed' | 'not-applicable' | 'unknown'
export interface AuditHold {
  holdId: Uuid; scope: AuditScope; selector: EvidenceSelector; requestId: Id; reason: Code
  policyRefs: readonly PolicyRef[]; authorityRef: Id; effectiveAt: TimeObservation; reviewDue: Instant
  state: 'requested' | 'applied' | 'refused' | 'uncertain' | 'released'
  affectedCount: number; items: readonly ItemOutcome[]; revision: Revision
}
export interface AuditDisposition {
  dispositionId: Uuid; scope: AuditScope; selector: EvidenceSelector; requestId: Id
  action: 'restrict' | 'unrestrict' | 'redact' | 'dispose'; reason: Code
  policyRefs: readonly PolicyRef[]; authorityRef: Id; effectiveAt: TimeObservation; eligibility?: Instant
  state: 'pending' | 'applied' | 'partial' | 'refused' | 'uncertain'
  affectedCount: number; items: readonly ItemOutcome[]; residualPolicyRef?: PolicyRef
  backupRemovalStatus: BackupRemovalStatus; revision: Revision
}
export type EvidenceSelector = { evidenceIds: readonly Uuid[] /* ≤100 */ } | { query: AuditQuery; cutoff: Seq }
export type ExchangeDirection = 'import' | 'export' | 'anchor' | 'authority-transfer'
export type ExchangeStatus = 'intended' | 'pending' | 'confirmed' | 'refused' | 'uncertain' | 'reconciled'
export interface AuditExchange {
  exchangeId: Uuid; scope: AuditScope; requestId: Id; purpose: Code; direction: ExchangeDirection; cutoff: Seq
  providerId?: Id; reference?: Id; destinationRegion?: Code; packageDigest: AuditDigest; profile: Code
  receipt?: ExternalReceipt; localReceipt?: AuditReceipt; status: ExchangeStatus; limitations: readonly Code[]
  actor: ActorProvenance; authorityRef: Id; recordedAt: TimeObservation; revision: Revision
}
export interface AuditAttestation {
  attestationId: Uuid; scope: AuditScope; requestId: Id; purpose: Code; kind: Code; cutoff: Seq
  statementDigest: AuditDigest; profile: Code; verificationId: Uuid; limitations: readonly Code[]
  actor: ActorProvenance; authorityRef: Id; recordedAt: TimeObservation; revision: Revision
}
export interface AuthorityPartition { scope: AuditScope; evidenceClass: Code; from: Instant; until: Instant /* half-open */ }
export interface AuthorityIntent { exchangeId: Uuid; requestId: Id; partition: AuthorityPartition; cutoff: Seq; packageDigest: AuditDigest }
export interface AuditExportManifest {
  schemaVersion: 1; formatVersion: 1; packageId: Uuid; scope: AuditScope; purpose: Code; cutoff: Seq
  page: { first: Seq; last: Seq } | null; recordCount: number; generatedAt: TimeObservation
  definitions: readonly { source: Id; type: Code; version: Revision }[]; profile: Code
  commitments: readonly AuditDigest[]; omissions: readonly Code[]; digest: AuditDigest
  signature?: { profile: Code; value: string }; nextCursor?: string
}
export interface AuditControlEntry {
  controlId: Uuid; scope: AuditScope; sequence: Seq; eventType: Code; version: Revision; actor: ActorProvenance
  operation: Code; target: ResourceRef; outcome: Outcome; requestId?: Id; policyRefs: readonly PolicyRef[]
  approvalRef?: Id; reason?: Code; occurrenceTime: TimeObservation; recordingTime: TimeObservation
  previousCommitment: AuditDigest | null; commitment: AuditDigest; disposition: Disposition; revision: Revision
}
export type JobState = 'queued' | 'running' | 'cancel-requested' | 'completed' | 'partial' | 'failed' | 'cancelled' | 'uncertain'
export interface AuditJob {
  jobId: Uuid; scope: AuditScope; operation: Code; requestId: Id; parameterDigest: AuditDigest; cutoff: Seq
  requester: ActorProvenance; authorityRef?: Id; createdAt: TimeObservation; dueAt: TimeObservation; deadline: Instant
  state: JobState; progress: { checked?: number; total?: number }; checkpoint?: string
  resultRefs: readonly Id[]; failure?: ErrorResult; revision: Revision
}
```

A hold MUST have lawful scope, a review date and a release authority; there is no unreviewed indefinite hold.

### Commands, queries and results

```ts
export interface AuditCommand<P> {
  requestId: Id            // stable per intended effect
  purpose: Code
  scope: ScopeSelector
  expectedRevision?: Revision   // required when changing an existing revision
  authorityRef?: Id             // required when a governing procedure applies
  payload: P
}
export interface AuditRead { purpose: Code; scope: ScopeSelector; cursor?: string; limit?: number }
export type CommandStatus = 'accepted' | 'committed' | 'pending' | 'partial' | 'cancelled' | 'refused' | 'uncertain' | 'unavailable'
export interface CommandResult<T = never> {
  operation: Code; requestId: Id; status: CommandStatus; duplicate: boolean
  revision?: Revision; value?: T; jobId?: Uuid; recordedAt?: TimeObservation
  items?: readonly ItemOutcome[]; failure?: ErrorResult
}
export interface Page<T> {
  status: 'ok'; records: readonly T[]; scope: AuditScope; cutoff: Seq; observedAt: TimeObservation
  nextCursor?: string; disclosure: 'full' | 'minimised' | 'redacted' | 'withheld'
  coverage: 'covered' | 'incomplete' | 'unknown' | 'not-checked'; limitations: readonly Code[]
}
export type QueryFailure = { status: 'refused' | 'unavailable'; failure: ErrorResult }
export type QueryResult<T> = Page<T> | QueryFailure
export type ViewResult<T> = { status: 'ok'; value: T; observedAt: TimeObservation; limitations: readonly Code[] } | QueryFailure

export interface AuditQuery extends AuditRead {
  from?: Instant; to?: Instant              // [from, to); interactive default: last 24 hours
  asOf?: Instant; cutoff?: Seq
  sort?: 'receipt-desc' | 'receipt-asc'      // default receipt-desc
  type?: Code; family?: number; outcome?: Outcome; actorId?: Id; target?: ResourceRef
  correlationId?: Id; disposition?: Disposition
  integrity?: AuditVerification['integrity']; reviewStatus?: 'open' | 'closed'
}
```

`limit` is 1–500, default 100. At most 20 filter terms. A cursor is opaque, at most 512 characters, and bound to filter, direction, scope, cutoff and current access; a stale or foreign cursor fails with `AUDIT_INVALID_QUERY` and never widens scope. No matches, withheld, unavailable and incomplete results are distinguishable. As-of queries show what was known at the cutoff, subject to **current** disclosure and disposition.

### Operations

`createAudit` returns `Audit<E>`. Every method takes the host's request or workload context `event: E` first and returns a promise. Operations that perform I/O have finite deadlines. Schema validation and error projection are synchronous. No provider exception escapes.

```ts
export interface Audit<E> {
  submit(event: E, assertion: AuditAssertion): Promise<AuditReceipt>
  submitBatch(event: E, assertions: readonly AuditAssertion[]): Promise<readonly AuditReceipt[]>
  reconcileReceipt(event: E, input: { sourceEventId: Id; assertionDigest: AuditDigest }): Promise<AuditReceipt | { status: 'unknown'; sourceEventId: Id }>

  catalogue(event: E, input: AuditRead & { type?: Code; version?: Revision; status?: AuditEventDefinition['status'] }): Promise<QueryResult<AuditEventDefinition & { baseline: CaptureTier | null }>>
  changeDefinition(event: E, command: AuditCommand<{ action: 'stage' | 'activate' | 'retire'; definition: AuditEventDefinition; effectiveAt: Instant }>): Promise<CommandResult<AuditEventDefinition>>
  getPolicy(event: E, input: AuditRead): Promise<ViewResult<AuditPolicyView>>

  query(event: E, input: AuditQuery): Promise<QueryResult<AuditEvidence>>
  resourceQuery(event: E, input: AuditQuery & { target: ResourceRef }): Promise<QueryResult<AuditEvidence>>
  detail(event: E, input: AuditRead & { evidenceId: Uuid }): Promise<ViewResult<AuditEvidenceDetail>>

  verify(event: E, command: AuditCommand<{ from?: Seq; cutoff?: Seq; profile: Code }>): Promise<CommandResult<AuditVerification>>
  anchor(event: E, command: AuditCommand<{ cutoff?: Seq; profile: Code }>): Promise<CommandResult<WitnessReceipt>>
  verifyAnchor(event: E, command: AuditCommand<{ cutoff?: Seq; profile: Code }>): Promise<CommandResult<AuditVerification>>
  recordCheckpoint(event: E, command: AuditCommand<Omit<AuditCheckpoint, 'checkpointId' | 'scope' | 'requestId' | 'revision' | 'authorityRef'>>): Promise<CommandResult<AuditCheckpoint>>
  coverage(event: E, input: AuditRead & { from?: Instant; to?: Instant; checkpointId?: Uuid }): Promise<ViewResult<AuditVerification>>

  openReview(event: E, command: AuditCommand<{ title: string; evidenceLinks: readonly Uuid[]; assignedSubject?: Id }>): Promise<CommandResult<AuditReview>>
  recordReview(event: E, command: AuditCommand<{ reviewId: Uuid; kind: ReviewEntryKind; reason: Code; note?: string; evidenceLinks?: readonly Uuid[]; assignedSubject?: Id }>): Promise<CommandResult<AuditReview>>
  review(event: E, input: AuditRead & { state?: 'open' | 'closed'; assignedSubject?: Id; from?: Instant; to?: Instant }): Promise<QueryResult<AuditReview>>
  getReview(event: E, input: AuditRead & { reviewId: Uuid }): Promise<ViewResult<AuditReview>>

  hold(event: E, command: AuditCommand<{ selector: EvidenceSelector; reason: Code; reviewDue: Instant }>): Promise<CommandResult<AuditHold>>
  release(event: E, command: AuditCommand<{ holdId: Uuid; reason: Code }>): Promise<CommandResult<AuditHold>>
  listHolds(event: E, input: AuditRead & { evidenceId?: Uuid; state?: AuditHold['state'] }): Promise<QueryResult<AuditHold>>
  dispose(event: E, command: AuditCommand<{ selector: EvidenceSelector; action: AuditDisposition['action']; reason: Code; residualPolicyRef?: PolicyRef }>): Promise<CommandResult<AuditDisposition>>
  listDispositions(event: E, input: AuditRead & { state?: AuditDisposition['state']; action?: AuditDisposition['action'] }): Promise<QueryResult<AuditDisposition>>
  retention(event: E, input: AuditRead): Promise<CommandResult<AuditDisposition>>     // 1–100 candidates

  exportEvidence(event: E, command: AuditCommand<{ query: AuditQuery; cutoff: Seq; format: 'json' | 'ndjson' | 'csv'; destination: Code; redactionProfile: Code }>): Promise<CommandResult<AuditExportManifest>>
  getExport(event: E, input: AuditRead & { exportId: Uuid }): Promise<ViewResult<AuditExportContent>>
  importEvidence(event: E, command: AuditCommand<{ providerId: Id; reference: Id; digest: AuditDigest }>): Promise<CommandResult<AuditExchange & { localReceipts: readonly AuditReceipt[] }>>
  exchange(event: E, command: AuditCommand<{ direction: ExchangeDirection; providerId: Id; partition?: AuthorityPartition; digest: AuditDigest; reference: Id; destinationRegion?: Code }>): Promise<CommandResult<AuditExchange>>
  exchanges(event: E, input: AuditRead & { direction?: ExchangeDirection; status?: ExchangeStatus }): Promise<QueryResult<AuditExchange>>
  activateAuthority(event: E, command: AuditCommand<{ exchangeId: Uuid; partition: AuthorityPartition }>): Promise<CommandResult<AuditExchange>>
  attest(event: E, command: AuditCommand<{ cutoff?: Seq; profile: Code; kind: Code }>): Promise<CommandResult<AuditAttestation>>

  health(event: E, input: AuditRead): Promise<ViewResult<AuditHealth>>
  getReport(event: E, input: AuditReportQuery): Promise<ViewResult<AuditReport> | { status: 'pending'; jobId: Uuid }>
  exportReport(event: E, command: AuditCommand<{ query: AuditReportQuery; cutoff: Seq; format: 'json' | 'csv'; destination: Code }>): Promise<CommandResult<AuditReportManifest>>
  getReportExport(event: E, input: AuditRead & { exportId: Uuid }): Promise<ViewResult<AuditExportContent>>

  getJob(event: E, input: AuditRead & { jobId: Uuid }): Promise<ViewResult<AuditJob>>
  cancelJob(event: E, command: AuditCommand<{ jobId: Uuid }>): Promise<CommandResult<AuditJob>>
  retryJob(event: E, command: AuditCommand<{ jobId: Uuid }>): Promise<CommandResult<AuditJob>>
  listJobs(event: E, input: AuditRead & { kind?: Code; state?: JobState; from?: Instant; to?: Instant }): Promise<QueryResult<AuditJob>>
  readControlHistory(event: E, input: AuditRead & { operation?: Code; outcome?: Outcome; from?: Instant; to?: Instant }): Promise<QueryResult<AuditControlEntry>>

  runWork(event: E, input: { jobId?: Uuid; occurrence?: Id; claim?: AuditClaim }): Promise<WorkProgress>
  readOutbox(event: E, input: { claim: AuditClaim }): Promise<AuditOutboxClaim | null>
  acknowledgeOutbox(event: E, input: { claim: AuditClaim; result: 'delivered' | 'uncertain' | 'refused'; receiptRef?: Id }): Promise<{ status: 'recorded' | 'unresolved' }>

  applySettings(snapshot: AuditSettingsSnapshot): Promise<{ status: 'applied' | 'refused'; revision: string; failure?: ErrorResult }>
  tasks(): readonly { name: string; every: string; run(): Promise<void> }[]
  start(): Promise<AuditReadiness>
  stop(): Promise<void>
}
export function createAudit<E>(options: AuditOptions<E>): Audit<E>
```

```ts
export interface AuditEvidenceDetail {
  evidence: AuditEvidence; corrections: readonly Uuid[]; reviews: readonly Uuid[]; holds: readonly Uuid[]
  disclosures: readonly Uuid[]; attachments: readonly { ref: AttachmentRef; observed: AttachmentRef['disposition'] }[]
  external?: { providerId: Id; reference: Id; packageDigest: AuditDigest; requestId: Id }
}
export interface AuditPolicyView {
  revision: string; effectiveAt: Instant; settings: Partial<AuditSettingValues>
  policyRefs: readonly PolicyRef[]; baseline: readonly { source: Id; type: Code; version: Revision; minimumTier: CaptureTier }[]
  coverageLimitations: readonly Code[]
}
export interface AuditReadiness { native: 'ready' | 'degraded' | 'unavailable'; presentation: 'ready' | 'disabled' | 'unavailable'; external: 'ready' | 'disabled' | 'unavailable'; reasons: readonly Code[] }
export interface AuditHealth extends AuditReadiness {
  observedAt: TimeObservation; accepted: number | null; pending: number | null; uncertain: number | null
  oldestBacklogSeconds: number | null; capacityPercent: number | null
  integrity: AuditVerification['integrity'] | 'not-checked'; coverage: AuditVerification['coverage']
  activeHolds: number | null; openReviews: number | null; exceptions: readonly Code[]; diagnosticsHandoff: 'available' | 'unavailable' | 'not-configured'
}
export interface AuditExportContent { manifest: AuditExportManifest; content?: ReadableStream<Uint8Array>; expiresAt: Instant }
export type AuditMeasure = 'accepted' | 'rejected' | 'uncertain' | 'duplicates' | 'capture-coverage' | 'integrity'
  | 'backlog' | 'latency' | 'holds' | 'dispositions' | 'reviews' | 'exchanges' | 'jobs'
export type ReportDimension = 'family' | 'type' | 'source' | 'outcome' | 'captureTier' | 'retentionClass' | 'state' | 'profile' | 'provider' | 'interval'
export interface AuditReportQuery extends AuditRead {
  measures: readonly AuditMeasure[]; dimensions?: readonly ReportDimension[] /* ≤3 */
  from?: Instant; to?: Instant /* ≤366 days; default last 24 hours */
  groupBy?: 'hour' | 'day' | 'week' | 'month'; timeZone?: string /* default UTC */; cutoff?: Seq
}
export interface AuditReport {
  reportId: Uuid; scope: AuditScope; definitionRevision: Revision; period: { from: Instant; to: Instant }
  observedAt: TimeObservation; cutoff: Seq; completeness: 'complete' | 'partial' | 'unknown'
  cells: readonly { measure: AuditMeasure; dimensions: Readonly<Record<string, string>>; value: number | null; denominator?: number | null; unit: Code; suppressed: boolean }[] // ≤1,000 per page
  limitations: readonly Code[]; nextCursor?: string
}
export interface AuditReportManifest { reportId: Uuid; format: 'json' | 'csv'; cutoff: Seq; definitionRevision: Revision; suppression: number; limitations: readonly Code[]; digest: AuditDigest; expiresAt: Instant }
export interface AuditClaim { jobId: Uuid; claimRef: Id; fence: number; expiresAt: Instant }
export interface WorkProgress { jobId?: Uuid; state: JobState | 'idle'; checked: number; checkpoint?: string; failure?: ErrorResult }
export interface AuditOutboxClaim { claim: AuditClaim; event: AuditEvent }
```

`capture-coverage` is observed expected identities divided by an independently established expected count; without an expectation its value is `null`, never 100 %. Counts distinguish distinct identities from retries. Overlapping verification ranges are never double-counted. A value that was not measured is `null`, never zero. Sensitive cohorts below `reportSuppression` are suppressed.

### Helpers and supporting types

```ts
// @nuxt-layers/audit/contracts
export const AUDIT_SETTING_DECLARATIONS: readonly { key: `audit.${string}`; owner: 'audit'; version: 1; schema: object; validate(value: unknown): boolean; scopes: readonly ('platform' | 'tenant' | 'group')[]; visibility: 'server'; sensitivity: Code; risk: Risk; default?: unknown; locked: boolean }[]
export function auditSettingsFromValues(input: { revision: string; effectiveAt: Instant; platform: Record<string, unknown>; tenants?: Record<Id, Record<string, unknown>>; groups?: Record<Id, Record<string, unknown>> }): AuditSettingsSnapshot  // throws AUDIT_INVALID_COMPOSITION
export const AUDIT_PERMISSIONS: readonly { grant: Code; name: string; description: string; risk: Risk; effect: 'view' | 'change'; resourceType: AuditResourceType }[]
export const AUDIT_ERROR_CATALOGUE: { schemaVersion: 1; source: 'audit'; revision: '1'; definitions: readonly { inputCode: Code; code: Code; category: ErrorResult['category']; messageKey: Code; severity: ErrorResult['severity']; retry: ErrorResult['retry'] }[] }

export type AuditResourceType = 'audit.evidence' | 'audit.definitions' | 'audit.policy' | 'audit.integrity' | 'audit.anchors'
  | 'audit.checkpoints' | 'audit.coverage' | 'audit.reviews' | 'audit.holds' | 'audit.dispositions' | 'audit.retention'
  | 'audit.exchanges' | 'audit.authority' | 'audit.attestations' | 'audit.health' | 'audit.reports' | 'audit.jobs'
  | 'audit.control-history' | 'audit.work'
export type AuditEventType = `audit.${'custody.accepted' | 'custody.disposition_changed' | 'definition.changed' | 'policy.applied'
  | 'coverage.changed' | 'integrity.checked' | 'review.changed' | 'hold.changed' | 'exchange.changed' | 'authority.changed'
  | 'job.changed' | 'recovery.changed' | 'exception.raised' | 'exception.resolved'}`
export interface AuditDiagnostic {
  eventId: Uuid; code: Code; severity: 'debug' | 'info' | 'warn' | 'error' | 'fatal'; occurrenceTime: Instant
  operation: Code; correlationId?: Id; attributes?: Readonly<Record<Code, number | boolean | Code>>
}
export interface AuditMeasurement { name: Code; value: number; unit: Code; labels: Readonly<Record<string, Code>> }
export type OperatorRequest = { [K in AuditHttpOperation]: { operation: K; input: Parameters<Audit<never>[K]>[1] } }[AuditHttpOperation]
export type OperatorResult = Awaited<ReturnType<Audit<never>[AuditHttpOperation]>> | { status: 'rejected' | 'unavailable'; failure: ErrorResult }

export type AuditHttpOperation = 'catalogue' | 'changeDefinition' | 'getPolicy' | 'query' | 'resourceQuery' | 'detail'
  | 'verify' | 'anchor' | 'verifyAnchor' | 'recordCheckpoint' | 'coverage' | 'openReview'
  | 'recordReview' | 'review' | 'getReview' | 'hold' | 'release' | 'listHolds'
  | 'dispose' | 'listDispositions' | 'exportEvidence' | 'getExport' | 'importEvidence' | 'exchange'
  | 'exchanges' | 'activateAuthority' | 'attest' | 'health' | 'getReport' | 'exportReport'
  | 'getReportExport' | 'getJob' | 'cancelJob' | 'retryJob' | 'listJobs' | 'readControlHistory'

// @nuxt-layers/audit/migrate
export function migrateAudit(o: { pool: unknown /* pg pool */; runtimeRole: string }): Promise<{ applied: string[]; version: number }>
// @nuxt-layers/audit/http
export function createAuditHttpHandler<E>(o: { audit: Audit<E>; toEvent(request: Request): E | Promise<E>; baseUrl: string; prefix?: string }): (request: Request) => Promise<Response>
// @nuxt-layers/audit/client
export type AuditClient = { [K in AuditHttpOperation]: (input: Parameters<Audit<never>[K]>[1]) => ReturnType<Audit<never>[K]> }
export function createAuditClient(o: { baseUrl: string; fetch?: typeof fetch; headers?: () => HeadersInit | Promise<HeadersInit>; signal?: AbortSignal }): AuditClient
// @nuxt-layers/audit/operator-server
export function createAuditOperator<E>(o: { audit: Audit<E>; allow(event: E, request: { operation: AuditHttpOperation; input: unknown; mode: 'read' | 'command' }): boolean | Promise<boolean> }): (event: E, request: { operation: AuditHttpOperation; input: unknown }) => Promise<OperatorResult>
export function createAuditOperatorHttp<E>(o: {
  operator(event: E, request: OperatorRequest): Promise<OperatorResult>
  guard(event: E): void | Promise<void>
  getHeader(event: E, name: string): string | undefined
  readRawBody(event: E, maxBytes: number): string | undefined | Promise<string | undefined>
}): (event: E) => Promise<{ statusCode: 200 | 400 | 413 | 415; body: OperatorResult }>   // missing inputs throw AUDIT_INVALID_OPERATOR_HTTP
// @nuxt-layers/audit/testing
export interface AuditFault {
  operation: keyof Audit<unknown>
  effect: 'rejected' | 'unavailable' | 'uncertain-committed' | 'uncertain-not-committed' | 'pending' | 'lost-response'
    | 'stale-time' | 'policy-unavailable' | 'capacity' | 'integrity-failed' | 'integrity-unknown' | 'coverage-unknown'
  times?: number                        // default 1
}
export function createAuditSubstitute<E>(o: {
  installationId: Id
  definitions: readonly AuditEventDefinition[]
  resolveCaller(event: E): Promise<AuditCaller | null>
  producers(event: E): Promise<AuditProducer | null>
  decide(caller: AuditCaller, permission: string, resource: AuditResource): Promise<AuditDecision>
  time(): Promise<TimeObservation>
  faults?: readonly AuditFault[]
}): Audit<E> & { events(): readonly AuditEvent[]; inject(fault: AuditFault): void }
```

The `permission` passed to `decide` is the catalogue name in *Permissions*.

### Behaviour of each operation group

**Intake.** Order of checks: producer trust, shape and size, definition and version, actor and outcome constraint, `audit.submit` decision, duplicate reconciliation, time, admission, capacity, commit. Evidence, receipt and integrity metadata commit atomically. `submitBatch` takes 1–100 assertions and returns one receipt per item in order; it is not atomic across streams. Refused input is not retained. Quarantine exists only for an expressly authorised, isolated, unaccepted input, for at most 24 hours. `reconcileReceipt` has no effect. Intake is server or worker only and is never exposed to a browser.

**Definitions.** Activation intervals of one `source`/`type`/`version` never overlap; compatible versions may coexist. Retrospective activation, incompatible change, ownership change without authority and weakening a required definition are refused. Historical meaning is preserved. Intake against a retired version is refused; an identical earlier submission still reconciles.

**Verification and coverage.** Integrity and coverage are independent results. A completed negative check is a successful command whose value is `failed` or `incomplete`; an unavailable check is `unknown`. Unchecked ranges are never counted as checked. More than `verificationSegment` records, or the synchronous bound, returns `pending` with a `jobId`. Coverage needs a checkpoint or manifest from the authoritative source; events never emitted and never expected cannot be detected. Without an independent witness, verification states the limitation that a privileged custodian could rewrite both evidence and commitments.

**Review.** A review opens, is assigned where required, closes and reopens. Entries are immutable while retained; only `reopen` is accepted on a closed review. Findings never change source truth. Links to source resources grant no source access.

**Preservation and disposition.** A valid hold blocks disposal in its scope; hold review never releases automatically. Disposition revalidates authority, verified time, holds, constraints and policy for each item. Disposal records a disposition, then removes or restricts content and any residual metadata required. Retained commitments never claim to verify removed content. Logical removal is not reported as physical destruction; `backupRemovalStatus` is reported separately.

**Export, import and exchange.** A package is canonical JSON manifest plus JSON or NDJSON records (RFC 8785 serialisation). CSV is a formula-injection-safe, minimised view (RFC 4180), not proof. At most 10,000 records per page. Staged packages expire after `exportExpiry` and cannot be downloaded after revocation. Import validates manifest, count, size, schema, profile and digest before reading items, then applies trust, scope and admission to each assertion. An external receipt is never a local receipt. A repeated package reconciles; a conflicting source identity is refused.

**External authority.** Disabled by default. Activation needs an explicit, non-overlapping partition, a fixed cutoff, verified provider receipt and fencing, independent witness, compatible preservation and placement, and a separate fresh critical approval bound to partition, digest, cutoff and receipt. Uncertain activation blocks writes to that partition until reconciled; both sides are never active. There is no automatic fallback; reverse transfer needs the same proof. Without a conforming provider the feature is unavailable.

**Jobs.** `cancelJob` stops remaining work at a safe checkpoint; committed effects stay. `retryJob` resumes the same immutable intent and reauthorises the underlying operation.

### HTTP API

`createAuditHttpHandler({ audit, toEvent, baseUrl, prefix = '/api/audit' })` returns `(request: Request) => Promise<Response>`. No route is registered by the core. `submit`, `submitBatch`, `reconcileReceipt`, `retention`, `runWork`, `readOutbox` and `acknowledgeOutbox` have **no** HTTP mapping.

| Method and path | Operation | Permission grant |
|---|---|---|
| `GET /definitions` | `catalogue` | `audit.catalogue` |
| `POST /definitions/changes` | `changeDefinition` | `audit.definition.change` |
| `GET /policy` | `getPolicy` | `audit.policy.read` |
| `POST /evidence/query` | `query` | `audit.query` |
| `POST /resources/query` | `resourceQuery` | `audit.resource.query` |
| `GET /evidence/{id}` | `detail` | `audit.detail` |
| `POST /verification` | `verify` | `audit.verify` |
| `POST /anchors` | `anchor` | `audit.anchor` |
| `POST /anchors/verify` | `verifyAnchor` | `audit.anchor.verify` |
| `POST /checkpoints` | `recordCheckpoint` | `audit.checkpoint` |
| `POST /coverage/query` | `coverage` | `audit.coverage` |
| `POST /reviews` | `openReview` | `audit.review` |
| `POST /reviews/{id}/entries` | `recordReview` | `audit.review` |
| `POST /reviews/query` | `review` | `audit.review.read` |
| `GET /reviews/{id}` | `getReview` | `audit.review.read` |
| `POST /holds` | `hold` | `audit.preserve` |
| `POST /holds/{id}/release` | `release` | `audit.preserve` |
| `POST /holds/query` | `listHolds` | `audit.preserve.read` |
| `POST /dispositions` | `dispose` | `audit.dispose` |
| `POST /dispositions/query` | `listDispositions` | `audit.disposition.read` |
| `POST /exports` | `exportEvidence` | `audit.export` |
| `GET /exports/{id}` | `getExport` | `audit.export` |
| `POST /imports` | `importEvidence` | `audit.import` and `audit.exchange` |
| `POST /exchanges` | `exchange` | `audit.exchange` |
| `POST /exchanges/query` | `exchanges` | `audit.exchange.read` |
| `POST /exchanges/{id}/activate` | `activateAuthority` | `audit.authority.change` and `audit.exchange` |
| `POST /attestations` | `attest` | `audit.attest` |
| `GET /health` | `health` | `audit.health` |
| `POST /reports/query` | `getReport` | `audit.report.read` |
| `POST /reports/exports` | `exportReport` | `audit.report.read` and `audit.report.export` |
| `GET /reports/exports/{id}` | `getReportExport` | `audit.report.read` and `audit.report.export` |
| `GET /jobs/{id}` | `getJob` | `audit.job.read` |
| `POST /jobs/{id}/cancel` | `cancelJob` | `audit.job.control` |
| `POST /jobs/{id}/retry` | `retryJob` | `audit.job.control` |
| `POST /jobs/query` | `listJobs` | `audit.job.read` |
| `POST /controls/query` | `readControlHistory` | `audit.control.read` |

- **Request encoding.** A `POST` body is the method's second argument as JSON. A `{id}` in the path MUST equal the matching identifier in the body. `GET` requests pass `scopeKind`, `tenantId`, `ownerGroupId`, `sourceId`, `purpose` and other scalar members as query parameters; sensitive selectors use `POST`.
- **Limits.** UTF-8 JSON, closed schemas, at most 64 KiB. Exports download as a bounded authenticated stream; there are no uploads.
- **Success.** 200 for a query, check or committed command; 201 for a newly identified resource; 202 for durable pending work only. The body is the method's result.
- **Failure.** RFC 9457 `application/problem+json` with `type`, `title`, `status`, `code`, `messageKey`, `retry`, `outcome` and, when authorised, `requestId` or `jobId`. Status: 400 invalid, 401 unauthenticated, 403 forbidden or step-up, 404 absent or non-disclosable, 409 conflict, 413 too large, 415 content type, 429 throttled with `Retry-After`, 503 unavailable or unknown commitment, 500 unexpected. The status alone never establishes commitment.
- **Protection.** State-changing requests need an `Origin` (or `Referer`) matching `baseUrl`, otherwise refused. Every response is `Cache-Control: no-store`. Identity comes only from `toEvent` and the server-side ports.

### Typed client

`createAuditClient({ baseUrl, fetch?, headers?, signal? })` returns the methods of the table above under the same names and inputs without `event`. It decides nothing about access. A lost response to a command resolves to `status: 'uncertain'`; repeat with the **same** `requestId`.

### Relay

```ts
export interface SourceOutbox<E> {
  claim(): Promise<{ claimId: Id; event: E; assertion: AuditAssertion } | null>
  checkpoint(claimId: Id, receipt: AuditReceipt & { status: 'accepted' }): Promise<{ status: 'recorded' | 'unknown' }>
}
export function createAuditRelay<E>(o: { audit: Pick<Audit<E>, 'submit'>; source: SourceOutbox<E> }): { runOne(): Promise<
  | { status: 'idle' }
  | { status: 'unavailable' | 'rejected' | 'uncertain'; failure: ErrorResult }
  | { status: 'pending' | 'checkpointed' | 'checkpoint-uncertain'; receipt: AuditReceipt }> }
export function createAuditIntake<E, C>(o: { audit: Pick<Audit<E>, 'submit'>; resolveClaim(claim: C): Promise<{ event: E; assertion: AuditAssertion } | null> }): (claim: C) => Promise<AuditReceipt>
```

Only an `accepted` receipt with `retained` disposition is checkpointed. After an unknown checkpoint, repeat the same claim and assertion. `event` is trusted server context established by the source, never raw transport content. A queue acknowledgement is not custody.

### Operator bridge

`createAuditOperator({ audit, allow })` returns `(event, { operation, input }) => Promise<OperatorResult>` for hosts that prefer one endpoint for the optional component. `operation` is any method with an HTTP mapping and `input` its second argument. The request is a plain object with exactly those two members; surplus members, including forged scope, are refused before policy or provider are called. The bridge takes an immutable deep snapshot of `input` before the policy decision, so the executed command is the authorised one. `allow(event, { operation, input, mode: 'read' | 'command' })` must return `true`; a refusal or exception is `AUDIT_DENIED`, and `true` never replaces the Audit decision. The bridge is a compatible alternative to the client, not a substitute for the HTTP mappings, and never exposes intake or worker methods.

`createAuditOperatorHttp({ operator, guard, getHeader, readRawBody })` adds reusable JSON transport for the bridge. It registers no route. It runs `guard(event)` before reading the body; the guard throws on a denied session or origin. `readRawBody(event, maxBytes)` MUST enforce the 16,384-byte limit while reading. It returns `{ statusCode, body }`: 415 with `AUDIT_JSON_REQUIRED` for another content type; 413 with `AUDIT_BODY_LIMIT` for a missing, invalid, excessive or mismatched length; 400 with `AUDIT_INVALID_BODY` for an unreadable or malformed body; otherwise 200 with the operator result. Provider exception details are never returned. The host owns transport framing, access policy, CSRF protection and `no-store`.

### Events

```ts
export interface AuditEvent {
  schemaVersion: 1; eventId: Uuid; source: 'audit'; type: AuditEventType; version: 1; scope: AuditScope
  sourceRevision: Revision; effectiveAt: TimeObservation; recordedAt: TimeObservation
  correlationId?: Id; causationId?: Id; facts: Readonly<Record<string, string | number | boolean>>
}
```

| `type` (prefix `audit.`) | Facts |
|---|---|
| `custody.accepted`, `custody.disposition_changed` | `evidenceId`, `disposition`, `receiptRevision` |
| `definition.changed`, `policy.applied` | `definitionId` or `settingsRevision`, `revision`, `outcome` |
| `coverage.changed`, `integrity.checked` | `verificationId` or `checkpointId`, `cutoff`, `status`, counts |
| `review.changed`, `hold.changed` | `reviewId` or `holdId`, `revision`, `state` |
| `exchange.changed`, `authority.changed` | `exchangeId`, `status`, `partitionRef` |
| `job.changed`, `recovery.changed` | `jobId`, `kind`, `status`, `progress` |
| `exception.raised`, `exception.resolved` | `exceptionId`, `reason`, `state` |

One event per committed logical transition, written to Audit's outbox in the same transaction. Delivery is at least once, ordered per stream where causality requires, with stable `eventId`; consumers deduplicate. There is no exactly-once claim, and no event carries evidence content, actor secrets or broad personal data. Acknowledging transport claims nothing about the consumer's own outcome. When replay history has expired, reconcile through current authorised queries. Drain the outbox with `readOutbox` and `acknowledgeOutbox`; no transport is required for native operation.

### Errors

```ts
export interface ErrorResult {
  source: 'audit'; revision: '1'; code: Code; inputCode: Code; messageKey: Code
  category: 'invalid' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'throttled' | 'unavailable' | 'internal' | 'unclassified'
  severity: 'info' | 'warning' | 'error' | 'critical'; retry: 'no' | 'conditional' | 'unknown'
  outcome: 'rejected' | 'failed' | 'cancelled' | 'timed_out' | 'uncertain' | 'unknown' | 'not_committed' | 'committed'
  retryAfterSeconds?: number; correlationId?: Id
}
```

`AUDIT_ERROR_CATALOGUE` is an Error Normalisation schema-1 catalogue, source `audit`, revision `1`. For each row: `inputCode` is `AUDIT_<SUFFIX>`, `code` is `audit.<suffix>`, `messageKey` is `audit.error.<suffix>`, with the suffix lower-cased. Public responses carry only the authorised public projection; unknown codes become the generic `UNKNOWN`. A non-disclosing absence and a refusal never reveal existence.

| Suffix | Category | Severity | Retry | Meaning |
|---|---|---|---|---|
| `INVALID_COMPOSITION` | invalid | error | no | Unsafe or missing composition input (thrown by `createAudit`) |
| `INVALID_BASELINE` | invalid | error | no | Malformed protected inventory (thrown) |
| `INVALID_DEFINITION` | invalid | warning | no | Malformed definition or field rule |
| `DUPLICATE_DEFINITION` | conflict | warning | no | Repeated definition identity |
| `BASELINE_UNSATISFIED` | forbidden | critical | no | Required definition or tier missing or weakened |
| `DEFINITION_CONSTRAINT` | invalid | warning | no | Actor, outcome or change outside the definition |
| `DEFINITION_RETIRED` | conflict | warning | no | New intake against a retired definition |
| `DEFINITION_REVISION_CONFLICT` | conflict | warning | conditional | Expected revision is stale |
| `EFFECTIVE_TIME_PAST` | invalid | warning | no | Unsafe retrospective date |
| `INVALID_ASSERTION` | invalid | warning | no | Invalid or oversized assertion |
| `UNSUPPORTED_DEFINITION` | invalid | warning | no | Unknown type or version |
| `INVALID_QUERY` | invalid | warning | no | Invalid scope, filter, cursor, period or sort |
| `INVALID_CONTROL` | invalid | warning | no | Invalid command or parameters |
| `INVALID_OPERATOR` | invalid | error | no | Operator bridge composed without its inputs (thrown) |
| `INVALID_OPERATOR_REQUEST` | invalid | warning | no | Malformed or unmapped operator request |
| `INVALID_OPERATOR_HTTP` | invalid | error | no | Operator transport composed without its inputs (thrown) |
| `JSON_REQUIRED` | invalid | warning | no | Operator transport received another content type |
| `BODY_LIMIT` | invalid | warning | no | Missing, invalid, excessive or mismatched body length |
| `INVALID_BODY` | invalid | warning | no | Unreadable or malformed JSON body |
| `INVALID_SCHEMA_VERSION` | invalid | warning | no | Unsupported envelope, proof or package version |
| `INVALID_PACKAGE` | invalid | warning | no | Malformed, oversized or inconsistent package |
| `UNAUTHENTICATED` | unauthenticated | warning | conditional | Absent or invalid authentication |
| `UNTRUSTED_PRODUCER` | forbidden | warning | no | No valid source binding |
| `DENIED` | forbidden | warning | no | Access or scope refused |
| `INSUFFICIENT_ASSURANCE` | forbidden | warning | conditional | Step-up required |
| `APPROVAL_REQUIRED` | forbidden | warning | conditional | Procedure evidence absent |
| `APPROVAL_INVALID` | forbidden | warning | no | Approval expired, substituted, replayed or mismatched |
| `POLICY_REQUIRED` | forbidden | error | conditional | Mandatory policy or decision absent |
| `POLICY_CONFLICT` | conflict | error | conditional | Obligations conflict |
| `POLICY_UNAVAILABLE` | unavailable | error | conditional | Policy provider unavailable |
| `IDEMPOTENCY_CONFLICT` | conflict | warning | no | Same identity, different immutable input |
| `SEQUENCE_CONFLICT` | conflict | warning | no | Source sequence already used |
| `EXTERNAL_IDENTITY_CONFLICT` | conflict | warning | no | Native and imported identities conflict |
| `ANCHOR_INTENT_CONFLICT` | conflict | warning | no | Differs from the existing anchor intent |
| `EVIDENCE_NOT_FOUND` | not_found | info | no | Absent or non-disclosable |
| `HOLD_NOT_FOUND` | not_found | info | no | Absent or non-disclosable |
| `HOLD_RELEASED` | conflict | info | no | Hold already released |
| `EVIDENCE_DISPOSED` | conflict | info | no | Content lawfully removed |
| `REVIEW_NOT_FOUND` | not_found | info | no | Absent or non-disclosable |
| `REVIEW_CLOSED` | conflict | warning | conditional | Reopen first |
| `PRESERVATION_HOLD` | conflict | warning | conditional | Active hold |
| `RETENTION_NOT_ELIGIBLE` | conflict | info | conditional | Precondition not met |
| `RESIDUAL_ERASURE_UNAVAILABLE` | unavailable | error | conditional | Residual or recovery-copy removal cannot be established |
| `ATTACHMENT_UNAVAILABLE` | unavailable | warning | conditional | Supporting content unavailable |
| `TIME_UNAVAILABLE` | unavailable | error | conditional | Time missing or insufficient |
| `RATE_LIMITED` | throttled | warning | conditional | Honour `retryAfterSeconds` |
| `CAPACITY_EXHAUSTED` | unavailable | critical | conditional | No safe durable capacity |
| `SEQUENCE_EXHAUSTED` | unavailable | critical | no | Evidence sequence bound |
| `JOURNAL_EXHAUSTED` | unavailable | critical | no | Review journal bound |
| `CONTROL_EXHAUSTED` | unavailable | critical | no | Control chain bound |
| `UNAVAILABLE` | unavailable | error | conditional | Unavailable before any known commit |
| `CUSTODY_UNCERTAIN` | unavailable | error | conditional | Intake commit unknown; repeat the same identity |
| `CONTROL_UNCERTAIN` | unavailable | critical | conditional | Mandatory control commit unknown; result withheld |
| `INTEGRITY_FAILED` | conflict | critical | no | Mismatch detected |
| `COVERAGE_INCOMPLETE` | conflict | warning | conditional | Expected events missing |
| `VERIFICATION_UNAVAILABLE` | unavailable | error | conditional | Check could not complete |
| `CRYPTOGRAPHIC_UNAVAILABLE` | unavailable | critical | conditional | Required profile or mechanism unavailable |
| `KEY_COMPROMISED` | forbidden | critical | no | Key or profile compromised or revoked |
| `WITNESS_UNAVAILABLE` | unavailable | error | conditional | Witness unavailable |
| `WITNESS_UNCERTAIN` | unavailable | error | conditional | Reconcile the same intent |
| `EXTERNAL_ASSERTION_UNTRUSTED` | forbidden | warning | no | Provenance or signer not trusted |
| `EXTERNAL_UNAVAILABLE` | unavailable | error | conditional | Provider unavailable |
| `EXTERNAL_UNCERTAIN` | unavailable | error | conditional | Reconcile the same request |
| `EXTERNAL_UNVERIFIED` | conflict | error | conditional | Receipt or proof failed verification |
| `AUTHORITY_CONFLICT` | conflict | critical | no | Partition overlap or fencing failure |
| `JOB_NOT_FOUND` | not_found | info | no | Absent or non-disclosable |
| `JOB_CONFLICT` | conflict | warning | conditional | State or claim precludes it |
| `JOB_CANCELLED` | conflict | info | no | Remaining work cancelled |
| `TIMEOUT` | unavailable | error | conditional | Deadline exceeded |
| `RECOVERY_REQUIRED` | unavailable | critical | conditional | Unreconciled restore or inconsistent custody |
| `INTERNAL` | internal | error | unknown | Unexpected failure |
| `UNKNOWN` | unclassified | error | unknown | Unrecognised failure |

Validation, denial and precondition failures are `rejected` or `not_committed`, unless an original receipt is returned. Provider, capacity and time errors before a known commit are `not_committed`. An ambiguous commit or external effect is `uncertain`. `timed_out` is used only where the source establishes it. A conditional retry always needs reauthorisation and either a corrected prerequisite or reconciliation of the same identity; never retry with a new identity.

## Permissions

Each permission grant is published in `AUDIT_PERMISSIONS` as `{ grant, name, description, risk, effect, resourceType }`. `name` follows the Authorisation catalogue grammar `<resource>:<action>`; `resourceType` is its resource part. Register them with the access provider and grant them explicitly: none is implied by a role title, tenant parentage, group hierarchy, being the recorded actor, or technical access to infrastructure.

| Grant | Catalogue name | Risk | Effect | Allows |
|---|---|---|---|---|
| `audit.submit` | `audit.evidence:submit` | medium | change | Registered producer submission to its own stream |
| `audit.catalogue` | `audit.definitions:view` | high | view | Read definitions |
| `audit.definition.change` | `audit.definitions:change` | critical | change | Stage, activate, retire |
| `audit.policy.read` | `audit.policy:view` | high | view | Read effective policy |
| `audit.query` | `audit.evidence:query` | high | view | Stream queries |
| `audit.resource.query` | `audit.evidence:query_resource` | high | view | One exact resource and purpose only |
| `audit.detail` | `audit.evidence:view` | high | view | Evidence provenance |
| `audit.verify` | `audit.integrity:verify` | high | change | Verify integrity |
| `audit.anchor` | `audit.anchors:create` | high | change | Publish to a witness |
| `audit.anchor.verify` | `audit.anchors:verify` | high | change | Verify against a witness |
| `audit.checkpoint` | `audit.checkpoints:record` | medium | change | Register source expectations |
| `audit.coverage` | `audit.coverage:view` | high | view | Coverage results |
| `audit.review` | `audit.reviews:record` | high | change | Open and record reviews |
| `audit.review.read` | `audit.reviews:view` | high | view | Read reviews |
| `audit.preserve` | `audit.holds:manage` | critical | change | Hold and release |
| `audit.preserve.read` | `audit.holds:view` | high | view | Read holds |
| `audit.dispose` | `audit.evidence:dispose` | critical | change | Restrict, redact, dispose |
| `audit.disposition.read` | `audit.dispositions:view` | high | view | Read dispositions |
| `audit.retention.run` | `audit.retention:run` | medium | change | Run the retention scan |
| `audit.export` | `audit.evidence:export` | critical | change | Export and download |
| `audit.import` | `audit.evidence:import` | critical | change | Import external assertions |
| `audit.exchange` | `audit.exchanges:manage` | critical | change | External custody exchange |
| `audit.exchange.read` | `audit.exchanges:view` | high | view | Read exchange history |
| `audit.authority.change` | `audit.authority:change` | critical | change | Activate external authority |
| `audit.attest` | `audit.attestations:create` | high | change | Record attestations |
| `audit.health` | `audit.health:view` | high | view | Health |
| `audit.report.read` | `audit.reports:view` | high | view | Reports |
| `audit.report.export` | `audit.reports:export` | critical | change | Export reports |
| `audit.job.read` | `audit.jobs:view` | high | view | Read jobs |
| `audit.job.control` | `audit.jobs:control` | high | change | Cancel and retry |
| `audit.control.read` | `audit.control-history:view` | high | view | Read control history |
| `audit.worker` | `audit.work:run` | medium | change | Worker and relay methods |

A stricter applicable risk wins. `retention` needs both `audit.retention.run` and `audit.dispose`. A worker needs `audit.worker` **and** the underlying operation's permission. Permissions, procedure and resource scope are checked again when work runs, when a result is viewed and when content is downloaded.

| Assurance | Applies to |
|---|---|
| Current authentication | Ordinary reads |
| At least `aal2` | Protected evidence reads, verification, administrative changes |
| Phishing-resistant `aal2` within 900 seconds | Export, disposition, authority activation, key or protected-baseline change |
| Authenticated scoped workload | Services; never presented as human assurance |

A stricter governing policy wins. Keep custodian, disclosure officer, reviewer, policy administrator, preservation authority and infrastructure custodian separable. Producer rights give no review rights; review rights give no export, policy or disposition rights.

## Screens

The workspace is optional, mounted at `/audit` by default, and disabled unless `presentationEnabled` is true. Extend `@nuxt-layers/audit/nuxt` beside the UI layer, compose Theme Manager, and configure `audit: { presentation, pages: { enabled, path }, http: { enabled, prefix } }` in `nuxt.config.ts`. `presentation: false` registers no page or component. `AuditOperator` remains available through `#components` for host-owned routes, with props `sources: {id,label}[]`, `purpose`, `invoke(request) => Promise<OperatorResult>`, `allowCommands?`, `locale?`, `timeZone?`, `messages?`.

| View (path under the workspace) | Purpose | Operations |
|---|---|---|
| Overview `/` | Authorised scope and source selection; readiness, backlog, coverage, integrity, holds, reviews, jobs, capacity, exceptions | `health`, `catalogue`, `coverage`, `getReport`, `listJobs` |
| Evidence `/evidence`, `/evidence/{id}` | Filtered timeline and full permitted provenance; redacted or disposed fields shown, never reconstructed | `query`, `resourceQuery`, `detail`, `review`, `listHolds` |
| Integrity `/integrity` | Interval and profile selection, checks, gaps, witness trust, limitations | `verify`, `coverage`, `anchor`, `verifyAnchor`, `attest` |
| Sources `/definitions` | Catalogue, baseline, history, effective policy; links to Configuration, no duplicate editor | `catalogue`, `changeDefinition`, `getPolicy` |
| Reviews `/reviews`, `/reviews/{id}` | Open, assign, annotate, find, close, reopen | `openReview`, `recordReview`, `review`, `getReview` |
| Preservation `/retention` | Eligible, held, overdue; impact preview, confirmation, per-item results, backup status | `listHolds`, `hold`, `release`, `dispose`, `listDispositions` |
| Portability `/portability` | Export, import, exchange, separately approved activation | `exportEvidence`, `getExport`, `importEvidence`, `exchange`, `exchanges`, `activateAuthority`, `attest` |
| Operations `/operations` | Health, control history, jobs, recovery limitations | `health`, `readControlHistory`, `listJobs`, `getJob`, `cancelJob`, `retryJob`, `getReport` |
| Reports `/reports` | Measures, grouping, denominators, suppression, export | `getReport`, `exportReport`, `getReportExport` |

Message families in the `audit` namespace: `audit.view.<route>.<element>`, `audit.status.<status>`, `audit.validation.<field>`, `audit.confirm.<operation>`, `audit.error.<suffix>`, `audit.event.<type>`. en-GB is complete and is the fallback; BCP 47 locales and right-to-left layout are supported. Evidence content and source codes are never translated. Times show the selected zone with the original UTC and time quality.

Help topics: `audit.overview`, `audit.evidence`, `audit.integrity`, `audit.definitions`, `audit.review`, `audit.retention`, `audit.portability`, `audit.operations`, `audit.reports`, `audit.capture`, `audit.integration`. Operator topics have a restricted audience.

## Headless surface

Every function is available without the workspace. A host-drawn screen MUST:

- act only through the published functions or HTTP API, and take identity from server-side resolution;
- show only actions and fields the current server decision permits, and reauthorise deep links, jobs and downloads;
- show loading, refresh, empty, unavailable, denied, partial, uncertain, conflict and confirmed states distinctly, and never show an unmeasured value as zero or healthy;
- preserve safe input after a recoverable failure; on scope change or revocation, clear it, cancel uncommitted forms and discard late responses;
- on an assurance or approval requirement, use the designated IAM or procedure interface and then resume the same intent;
- offer reconciliation, not repetition, after an uncertain effect;
- keep evidence out of browser storage, shared caches and server-rendered state shared between users, and send `no-store` and no-framing headers;
- meet WCAG 2.2 AA with keyboard and assistive technology support, and never use colour as the only status indicator.

## You will hit this

- **Do not wait on Audit from IAM.** A decision provider that needs a new Audit receipt creates a forbidden cycle. Sources commit their own state and outbox; the host's orchestration submits independently.
- **Identifiers are opaque codes.** Never pass passwords, tokens, names, addresses or free text as identifiers, reasons or purposes. Identifiers, digests and times may still be personal data.
- **Retries need identical input.** A changed assertion under the same `sourceEventId` is a conflict, not an update. Correct with a new linked assertion.
- **A duplicate returns the original receipt**, even when policy has since changed or content has been disposed. It never recreates content and never moves custody to another scope.
- **Receipt order is not occurrence order.**
- **Whole-stream grants are broad.** Use `audit.resource.query` for one record's history.
- **Refusal does not depend on recording it.** If a denial cannot be recorded, it stays a denial and the gap appears in health.
- **No disclosure without control custody.** When the control record cannot commit, the result is withheld.
- **Critical actions need approvers.** Service identities that cannot hold a critical permission cannot dispose of evidence; overdue items are reported, not removed.
- **Do not concatenate export pages as one atomic snapshot** unless they share one cutoff.

## Behaviour and guarantees

### Lifecycles

| Record | Transitions |
|---|---|
| Definition | `staged` → `active` → `retired` |
| Evidence disposition | `retained` ↔ `restricted`; `retained` or `restricted` → `redacted` → `disposed`; `retained` or `restricted` → `disposed`. Never back from `redacted` or `disposed` |
| Receipt | `pending` → `accepted` or `rejected`; `uncertain` → the reconciled state |
| Review | `open` ↔ `closed` |
| Hold | `requested` → `applied` → `released`; `requested` → `refused` or `uncertain` |
| Disposition | `pending` → `applied`, `partial`, `refused` or `uncertain` |
| Exchange | `intended` → `pending` → `confirmed`, `refused` or `uncertain` → `reconciled` |
| Job | `queued` → `running` → terminal; `running` → `cancel-requested` → `cancelled`; `uncertain` → reconciled |
| Outbox | `pending` → `claimed` → `delivered` or `uncertain` |

Custody, integrity, coverage, review, preservation and disclosure states are independent.

### Consistency, concurrency and idempotency

- Each scope and source has one ordered custody stream with independent control and review commitments. Sequences increase without reuse.
- `sourceEventId` is unique within scope and source; `requestId` within scope, source and operation.
- Intake, holds, dispositions, control changes and their outbox rows are atomic. Only conflicting work in one scope is serialised.
- External calls follow committed intent and idempotent reconciliation; no transaction is held open across a provider call.
- One job is active per kind, scope and cutoff; later occurrences coalesce. Claims are fenced; a stale fence has no effect.
- No ordering guarantee exists across streams.

### Integrity commitments

The initial commitment is `sha256-v1` over the RFC 8785 canonical UTF-8 JSON of:

```ts
{ schemaVersion: 1, purpose: 'audit.commitment', recordKind: 'evidence' | 'control' | 'review',
  digestProfile: 'sha256-v1', scope: AuditScope, sequence: Seq,
  previousCommitment: AuditDigest | null /* null only for the first record */, record: object }
```

`record` holds the immutable accepted facts (assertion, evidence identity, provenance, receipt and recording times, applied definition, policy, classification, region, retention and import binding), never the commitment itself or mutable state. Absent optional fields are omitted; set-like arrays are sorted by canonical value. Audit publishes known-answer vectors. A stored profile and representation are never reinterpreted; migration adds a linked new commitment.

### Time, limits and recovery

| Item | Value |
|---|---|
| Local call deadline; provider call; worker slice; long job | 2 s; 10 s; 30 s; 24 h |
| Job retry | At most 8 attempts over 24 h, 1 s to 1 h exponential delay, then a visible exception |
| Payloads | 16 KiB assertion; 64 KiB command; 100 per batch; 500 read rows; 100 retention candidates; 100 linked evidence identities per command |
| Concurrency | 8 intake calls per tenant (installation contexts share one allocation); 4 background jobs per installation |
| Intake rate | 100/s with burst 200 per tenant; 20 % reserved for critical work |
| Capacity | Alert at 70 % or oldest controlled claim 30 s; refuse or defer non-critical at 85 % |

These are the initial supported profile, verified as follows rather than claimed: 50 accepted assertions per second for 15 minutes across 10 streams with 16 concurrent calls and 4 KiB payloads, p95 ≤250 ms and p99 ≤1 s; 1 million retained records with 8 concurrent filtered queries, p95 ≤500 ms (detail ≤250 ms); 10,000 records verified in ≤15 s and exported in ≤30 s; under one verification and one export, intake keeps ≥40/s at p95 ≤500 ms; recovery point ≤5 minutes and recovery time ≤30 minutes.

Restore in isolation and reconcile source watermarks, outboxes, dispositions and witnesses before promotion. Erased content and revoked disclosure are never revived. Accepted critical evidence is recovered or reported as an explicit gap.

### Unavailability and degraded operation

| Unavailable | Effect | Still available |
|---|---|---|
| Database | Intake `uncertain` or `unavailable`; reads unavailable | Nothing is substituted |
| Authentication, Identity or Authorisation | All protected operations refused | Nothing |
| Time evidence | Admission requiring verified time, retention, approval expiry, proof and activation blocked | Other operations, with time quality stated |
| Admission or retention policy | New intake refused | Reading permitted existing evidence; identical receipt reconciliation |
| Constraints or procedure | Affected disposition and disclosure refused | Unaffected operations |
| Cryptographic profile | Intake and verification refused | Reads that need no new commitment or check |
| Witness, custody or authority provider | Selected guarantee reported unavailable | Native custody, review and export |
| Scheduler | Overdue work visible; unattended readiness not established | On-demand authorised handlers |
| Message Queue, Logging, Observability, Reporting, Search, Help, Localisation | That delivery or enhancement only | Native operation; committed evidence is never undone |

### Scheduled work

| `tasks()` name | `every` | Does |
|---|---|---|
| `audit:reconcile` | `* * * * *` | Uncertain and pending intake and exchanges |
| `audit:outbox` | `* * * * *` | Outbox delivery |
| `audit:retention` | `0 * * * *` | Eligible retention candidates |
| `audit:verify-coverage` | `0 2 * * *` | Verification and coverage per active stream |
| `audit:hold-review` | `0 3 * * *` | Due hold reviews; never releases |
| `audit:anchor` | `0 4 * * *` | Anchoring, when enabled |
| `audit:cleanup` | `0 5 * * *` | Expired temporary artefacts, respecting holds |

Expressions reflect the default intervals; configured intervals change them. Missed runs reconcile from the last completed watermark; overlapping runs do not stack. Scheduler owns timing and dispatch.

### Audit-of-Audit and diagnostics

Audit records its own significant actions in a separately protected control history, never through its public intake. Types (prefix `audit.control.`): `bootstrap`, `authority_assigned`, `authority_revoked`, `recovery`, `access`, `disclosure`, `export`, `denied`, `definition_changed`, `policy_changed`, `profile_changed`, `key_changed`, `verification`, `coverage`, `anchor`, `attestation`, `review_changed`, `hold_changed`, `disposition`, `import`, `exchange`, `authority_transfer`, `capture_failure`, `integrity_failure`, `control_failure`, `recovery_gap`. A successful high-risk disclosure or control result requires its control record first.

Initial installation authority is recorded through ordinary registered intake under the installation bootstrap stages; there is no bootstrap endpoint and no standing bypass.

`AuditDiagnostic` is `{ eventId, code, severity: 'debug'|'info'|'warn'|'error'|'fatal', occurrenceTime, operation, correlationId?, attributes? }`, with bounded numeric, boolean or enumerated attributes. A host-selected Logging consumer maps it to Logging's input using `diagnosticPolicy`. Codes are `audit.<suffix>`:

| Severity | Suffixes |
|---|---|
| info | `lifecycle.started`, `lifecycle.ready`, `lifecycle.stopped`, `recovery.completed`, `job.completed`, `job.cancelled` |
| warn | `intake.rejected`, `producer.untrusted`, `access.denied`, `capacity.throttled`, `capacity.pressure`, `verification.unavailable`, `coverage.gap`, `source.stalled`, `retention.refused`, `policy.conflict`, `approval.invalid`, `job.overdue`, `diagnostic.handoff_unavailable` |
| error | `lifecycle.failed`, `migration.failed`, `configuration.invalid`, `intake.uncertain`, `persistence.failed`, `provider.timeout`, `integrity.failed`, `key.compromised`, `reconciliation.failed`, `recovery.required`, `recovery.failed`, `retention.failed`, `exchange.failed`, `witness.failed`, `exchange.uncertain`, `witness.uncertain`, `outbox.failed`, `job.failed` |
| fatal | `capacity.exhausted`, `control.unavailable` |

No diagnostic carries an assertion, secret, raw exception, unrestricted actor identifier or SQL. A failed hand-off is counted in health and never logged recursively or undone. `AuditMeasurement` is `{ name: Code; value: number; unit: Code; labels: Readonly<Record<string,Code>> }` with bounded scope-safe labels only.

### Security, privacy and ownership

- Each installation has its own database, keys, producers, policies and outbox. Federation or exchange never conveys access.
- Every record, job, cursor, quota, cache key and report is bound to its full scope. Tenant and group are resolved from authoritative source facts, never inferred from an identifier, session, field, name or parent.
- Audit filters by scope before retrieval. Hidden counts, names, denominators, existence and timing signals are not disclosed. Cross-scope results need a separate decision per scope.
- No access decision is cached for sensitive operations. Revocation stops the next protected operation, including pagination and queued work; it cannot recall copies already disclosed.
- Sharing is a recorded export or disclosure, or an explicit access grant owned by Authorisation: recipient, scope, purpose, expiry, authority, outcome and revocation are recorded. There are no public share links and no public receipt lookup. Subject access is a governed Privacy or Legal Compliance disclosure, not a self-service search.
- Removal of a member, closure of an account or reparenting of a group neither deletes evidence nor grants access to it. Tenant retirement reconciles outbox, jobs, holds, exports and retention before closing; nothing cascades.
- Admit only declared, classified, minimised fields. Protect data in transit and at rest. Attachments stay with their owner and are never inlined.
- Hashes and opaque identifiers are not assumed anonymous. There is no default or universal retention period.
- Standards profiles are conditional evidence mappings. Audit makes no certification or legal conclusion.
- Optional caching is limited to definitions, authorised derived counts and query plans, keyed by scope, source, audience, purpose, policy and permission revision, cutoff and data revision, for at most 60 s. Evidence, approvals, receipts, verification results and keys are never cached.

## Contracts consumed and provided

"Failure" means absence, timeout or malformed response. No dependency may be satisfied by copying its function.

### Consumed

| Provider | Interface and information exchanged | Information owner | Need | Failure | State of the provider contract |
|---|---|---|---|---|---|
| Error Normalisation | Catalogue type and `normaliseError` | Audit owns codes; provider owns the type | Required | Audit cannot compose | Published |
| UUID Generator | `generate-uuid` (version 4), `validate-uuid` | Audit owns issued identities | Required | Refuse creation | Not published |
| Cryptographic | `generateDigest`, `verifyDigest`, profile discovery; signatures and authenticated encryption when a profile requires them | Audit owns commitment meaning | Required | Refuse affected operations | Published target |
| Clock | Current time, validation, arithmetic, interchange; formatting for screens | Provider owns temporal semantics | Required | Composition refused | Published |
| Authentication | Authentication assertion, through `resolveCaller` and `resolveProducer` | Authentication | Required | Refuse | Published |
| Identity | Standing and scope, through the same ports | Identity | Required | Refuse | Published |
| Authorisation | Access decision, through `decide` | Authorisation | Required | Refuse | Published |
| IAM Integration | Assembled caller and access ports | Members | Optional | Host binds members' contracts | Published; single composition call not offered |
| Configuration | Setting declarations and effective values | Configuration | Optional | Host supplies the snapshot | Published |
| Legal Compliance, Privacy | Constraints and rights decisions through `admit` and `constraints` | Those owners | Conditional per operation | Block the affected effect | Not published |
| Procedure owner (Workflow) | Completion evidence through `procedure` | Procedure owner | Conditional | Refuse | Not published |
| Infrastructure | PostgreSQL 18; UTC assurance (`infrastructure-requirements.json`) | Infrastructure | Required | See degraded operation | Published |
| Scheduler | Dispatch of `tasks()` | Scheduler owns timing | Conditional: unattended maintenance | Overdue work reported | Not published |
| Message Queue | Delivery of source claims and Audit events | Sources own claims; Audit owns its events | Optional | Direct intake remains | Published development contract |
| Integrations, external custody, witness | Facility ports | Provider owns connection; Audit owns validation and receipt | Conditional | Feature unavailable | Not published |
| Storage | Attachment observation through `attachments` | Storage owns bytes | Optional | Attachment unverified | Published |
| UI, Theme Manager | Components and theme vocabulary | Those owners | Conditional: workspace | Headless only | Published |

Theme Manager's published contract states that it has no supported single-call host composition; the workspace depends on that being resolved.

Message Queue's published audit outbox offers `ControlEvidence` and an `AuditIntake` port. The source that owns that evidence maps it to an `AuditAssertion` and maps an accepted `evidenceId` to the queue's `receiptId`; only `accepted` maps to `accepted`, `rejected` to `refused`, `uncertain` to `unknown`, and `pending` or `unavailable` to `pending`.

### Unresolved provider matters

These limit what a conforming composition can do. Audit refuses the affected operation and never works around them.

| Matter | Effect until resolved by its owner |
|---|---|
| Authorisation requires an owning group for every resource; installation-system and tenant scopes have none | Operations in those scopes are refused unless the access decision can be made without inventing a group |
| Identity and Authorisation withhold critical permissions from service identities | Scheduled disposal is refused; eligible items are reported overdue for an authorised person |
| The shared caller shape assumes a tenant | Installation contexts need `tenantId: null` support from the composing authority |
| IAM Integration does not yet offer the single caller and access composition | The host binds the member contracts |
| UUID Generator, Logging, Scheduler, Privacy, Legal Compliance, Integrations and procedure contracts are unpublished; Cryptographic is a target contract | The dependent behaviour cannot be accepted |

### Provided

| Consumer | Uses | Rules |
|---|---|---|
| Any producing artefact or its host | `submit`, `submitBatch`, `reconcileReceipt`, relay | Registered definitions; the source owns capture, outbox and finality |
| Reviewers, custodians, officers | Queries and commands, workspace | Explicit grants per scope |
| Message Queue and event consumers | `readOutbox`, `acknowledgeOutbox` | Deduplicate; transport acknowledgement only |
| Logging, Observability | Diagnostic and measurement ports | Independent; Audit never waits |
| Reporting, Search | `getReport`, authorised minimised projections | Reauthorise, honour cutoff and revocation; never evidence custodians |
| Help, Localisation | Versioned help and message resources | Restricted topics stay restricted |

Audit never calls back into a producer. A producer that needs a receipt before finalising keeps its own pending state.

### Consumer obligations

A producing artefact MUST: register versioned definitions; emit from its own durable outbox or record intent before a protected effect where the tier requires it; keep identity and content stable across retries; meet its tier; keep the protected outcome pending without the required receipt; never treat a queue acknowledgement as custody; and provide checkpoints where it claims coverage.

A host MUST: supply verified ports and scoped connections; register permissions and policies; schedule tasks for unattended operation; mount HTTP only behind authenticated server-side resolution; and protect and back up the database.

## Compatibility, substitutes and acceptance

### Versioning

The contract follows semantic versioning. Removing or renaming a public member, changing its meaning or shape, narrowing accepted input, or adding a required port is breaking. Adding optional members, error definitions or event types is compatible; consumers MUST tolerate unknown event types and error codes and MUST NOT tolerate unknown schema versions by coercion. Envelope, definition, policy, proof-profile and export-format versions are independent. Deprecations are published with a replacement and migration before removal. Upgrades preserve receipt identity, interpretation, isolation, retention and verification.

### Earlier candidate surface

The development candidate in this repository is evidence, not this contract. Target implementations provide these mappings or a documented migration; accepted evidence is never rewritten.

| Candidate | Target |
|---|---|
| Caller `{tenantId,…}` and trusted tenant scope only | `AuditScope` with all five scope kinds |
| Assertion `targetType`, `targetId`, `correlation` | `target`, `correlationId`; `schemaVersion` and `action` added |
| Definition `family`, `sensitivity`, `policyRevision`, `initiallyActive` | `families`, `classification`, `policyRef`, `status` |
| `record` with `checkpoint` | `recordCheckpoint` |
| `record` with `annotation`, `dispute`, `finding` | `openReview` and `recordReview` |
| `record` with `hold`, `release`, `dispose` | `hold`, `release`, `dispose` |
| `verify(event, source)`, `coverage(event, source)`, `health(event, source)` | Command or read objects |
| `after` sequence paging | Opaque cursors |
| `approveLifecycle`, `approveGovernance` | `procedure` and `constraints` |
| Failure `{status, code}` | `failure: ErrorResult` |
| Operator bridge `record` and `retention` | `recordCheckpoint`, `recordReview`, `hold`, `release`, `dispose`; `retention` has no operator mapping |
| Positional stored assertions and `JSON.stringify` commitments | Preserved and verified under their recorded representation; new records use the commitment above |

`createAudit`, `migrateAudit`, `createAuditRelay`, `createAuditIntake`, `createAuditOperator`, `createAuditOperatorHttp` and the existing input codes keep their names.

### Substitutes

Hosts and consumers may build before Audit exists, against this contract. `createAuditSubstitute` returns `Audit<E>` with in-memory state. Any substitute:

- MUST refuse to construct when `NODE_ENV` is `production`, and is selected explicitly in test composition only;
- MUST use the published schemas, error catalogue, statuses and HTTP mappings, and add nothing to them;
- MUST reproduce scope isolation, permission and assurance refusal, duplicate and conflict reconciliation, per-item batch results, definition lifecycle, holds blocking disposal, disposition without resurrection, cursor binding, job states and event emission;
- MUST let a test force `rejected`, `unavailable`, `uncertain` (both committed and not committed), `pending`, lost responses, stale time, unavailable policy, capacity refusal and failed or unknown integrity and coverage;
- MUST NOT grant access that the supplied `decide` refuses, and MUST state that integrity, custody and durability are simulated.

A substitute is never functional acceptance evidence for custody, integrity, isolation or recovery.

### Acceptance

| Area | Observable condition |
|---|---|
| Models and errors | Every model and operation has a runtime schema; malformed, oversized and unknown input is refused without leakage; every error matches the table |
| Intake and capture | Three tiers, duplicates, conflicts, delayed and ambiguous commits, and failure gating behave as stated |
| Proof | Alteration, deletion, gaps, rollback, lost or compromised witness and missing expectations give precisely scoped results, never false success |
| Retention and privacy | Held evidence survives; expiry, restriction and erasure apply to derived views and are honest about backups |
| Isolation | Two installations, parent and child tenants, two groups, multiple memberships, and personal, anonymous-producer and installation-system contexts show no cross-scope read, replay, count, download, job, cache or error leakage |
| Interfaces | Typed, HTTP and client calls give the same effect, permission and failure; intake and worker methods are unreachable from a browser |
| Self-accountability | Sensitive access and changes are recorded without recursion; unavailable control custody withholds results |
| Work and policy | Missed, repeated, overlapping and cancelled work preserves effects and current authority |
| Portability and optional modes | Packages inspect independently; disabled modes leave native operation intact; unapproved activation is blocked |
| Composition and screens | Independent headless consumer and workspace use only this contract within 50 lines; journeys, states, accessibility, localisation and help are demonstrated |
| Performance and recovery | The stated profile is measured on real PostgreSQL with equivalent security, time and policy controls |

Functional acceptance uses real conforming providers. It covers infrastructure checks `DB-01`, `UTC-01` and `APP-02` to `APP-04` where applicable.
