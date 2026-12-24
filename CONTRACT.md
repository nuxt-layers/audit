# Audit public contract

**Summary:** Audit takes durable custody of attributable evidence submitted by registered sources, lets authorised people verify, review, preserve, dispose of and export it, and qualifies what it cannot prove. This document is the only integration handover: consumers, implementers and test substitutes need nothing else.

| Item | State |
|---|---|
| Contract | **Target contract**, contract version 1 (`1.0.0-target`) |
| Implementation of this contract | None |
| Release | None; package version `0.0.0` |
| Verification | None against this contract |
| Existing code | A development candidate with a narrower, incompatible surface. It does not conform to this contract and is not a supported operational dependency |

"Must", "refuses" and "guarantees" state requirements on a conforming implementation. A statement that applies only in a selected mode says so. An Audit receipt establishes custody only. It never establishes factual truth, permission, procedure completion, domain success, transport delivery, legal admissibility or compliance.

| Item | Value |
|---|---|
| Package | `@nuxt-layers/audit` |
| Capability | `Audit`, platform classification, contract version 1 |
| Implementation | Framework-independent TypeScript service with optional Nuxt presentation |
| Error source, event source, setting and message namespace | `audit` |
| Logical persistence schema | `audit` (PostgreSQL), private to Audit |

Audit owns: the evidence catalogue, admission and custody receipts, accepted assertions, integrity commitments, source coverage assessments, evidence reviews, holds and disposition, disclosure records, qualified attestations, its jobs, outbox and protected control history.

Audit does not own: the meaning or outcome of a source event, or the source's duty to emit it; identity, authentication, access decisions or approval procedures; legal applicability, lawful basis or rights decisions; diagnostics, telemetry or cross-domain reporting; transport, scheduling, file custody, document rendering or investigations. It never reads another owner's store, changes a source record or keeps a second copy of a source's event history.

## Install

```json
{ "dependencies": { "@nuxt-layers/audit": "github:nuxt-layers/audit#master" } }
```

The dependency follows the accepted `master`; the host lockfile records the commit. Node.js 26.13 or later, ESM with TypeScript declarations. No install scripts. PostgreSQL 18 through a `pg`-compatible pool.

### Entry points

| Import path | Runtime | Offers |
|---|---|---|
| `@nuxt-layers/audit` | Server | `createAudit` and every server type |
| `@nuxt-layers/audit/contracts` | Any | Types, constants, JSON Schemas (Draft 2020-12, closed objects), `auditResourceId`, `auditPermissions` |
| `@nuxt-layers/audit/client` | Any | `createAuditClient` typed HTTP client |
| `@nuxt-layers/audit/http` | Server | `createAuditHttpHandler` |
| `@nuxt-layers/audit/relay` | Server | `createAuditRelay`, `createAuditIntake`, `createAuditControlIntake` |
| `@nuxt-layers/audit/migrate` | Server | `migrateAudit` |
| `@nuxt-layers/audit/errors` | Any | `auditErrorCatalogue` |
| `@nuxt-layers/audit/settings` | Any | `auditSettingDeclarations`, `validateAuditSetting` |
| `@nuxt-layers/audit/testing` | Test only | `createAuditSubstitute` |
| `@nuxt-layers/audit/capability` | Any | `capability.json` |
| `@nuxt-layers/audit/i18n/en-GB.json` | Any | Message catalogue; native help ships in the package `help/` directory |
| `@nuxt-layers/audit/nuxt` | Nuxt | Optional presentation layer |
| `@nuxt-layers/audit/operator`, `/operator-messages`, `/operator-server`, `/operator-contract` | Mixed | Compatibility operator component, its messages, server bridge and types |
| `@nuxt-layers/audit/tailwind.css` | Nuxt | Tailwind source registration |
| `@nuxt-layers/audit/migrations/*.sql` | Server | `001-initial.sql`, `002-lifecycle.sql`, `003-control-integrity.sql`, `004-governed-disposition.sql`, `005-taxonomy.sql`, `006-governance.sql`, `007-import-links.sql`, `008-import-provenance.sql` (applied migrations, never edited) |

Nothing else is public. Only the optional Nuxt entries depend on Nuxt 4.6+, Vue, `@nuxt-layers/ui` and `@nuxt-layers/theme-manager`; all four are optional peers.

### Composition

The same entry points serve two surfaces, chosen by composition. Options with `installationId` give the contract described here (version 1). Options without it give the [earlier surface](#earlier-surface) (version 0), unchanged.

```ts
import { createAudit } from '@nuxt-layers/audit'
import { createAuditHttpHandler } from '@nuxt-layers/audit/http'
import { migrateAudit } from '@nuxt-layers/audit/migrate'

await migrateAudit({ pool: migrationPool, runtimeRole: 'nl_audit_runtime' })

const audit = createAudit({
  installationId, pool,
  resolveCaller, resolveProducer, resolveScope, decide,
  readTime, definitions, requiredDefinitions, settings,
  admit, approvals, digestPolicy,
})
export const auditHttp = createAuditHttpHandler({ audit, baseUrl })
export const auditTasks = audit.tasks(workerBinding)
```

The host's complete Audit-specific composition must not exceed 50 lines. Composition throws `TypeError` with an `AUDIT_INVALID_*`, `AUDIT_DUPLICATE_DEFINITION` or `AUDIT_BASELINE_UNSATISFIED` message and never substitutes a provider, default policy or in-memory store.

`migrateAudit` requires the operator to have created the `audit` schema, owned by the migration role. It applies migrations transactionally with a digest ledger, refuses a changed or unrecorded migration, reconciles runtime grants, and needs no database-level `CREATE` or superuser.

```ts
function migrateAudit(input: { pool: Pool; runtimeRole: string }): Promise<{ applied: string[]; version: number }>
```

The runtime role must not own the schema or tables, hold `BYPASSRLS`, or be able to update or delete accepted records other than through governed disposition. Row security is defence in depth, not protection against a stolen runtime credential.

## Settings

No environment variables. Each key is `audit.` followed by the name below, in Configuration's lower-case hyphenated form. `settings` is one validated effective snapshot, from Configuration's public declarations when selected, otherwise supplied by composition. Missing required values block readiness of the affected mode. An invalid update never replaces a valid snapshot. Policy revocation takes effect at once. Credentials and provider references are host bindings, never settings.

Precedence: law, governing policy and protected floors first; then platform values; a tenant may tighten values it is permitted to set; a group may only tighten disclosure and limits within its tenant. No cross-tenant inheritance, no account-scoped operational settings. Installation and personal-installation contexts use platform policy, never a tenant's.

| Key (`audit.` prefix) | Default and constraints | Scope, change risk |
|---|---|---|
| `enabled` | `true`; cannot disable mandatory capture while a producer is enabled | platform, locked |
| `definitions` | Required; ≤ 10,000 per installation, ≤ 1,000 active per tenant | platform/tenant, critical |
| `required-definitions` | Required protected inventory; no tier downgrade | platform/tenant, critical |
| `admission` | Required purpose, classification, field, actor and outcome policy references | platform or tenant, high |
| `retention-policy` | Required per class: lawful schedule, region, residual and backup policy; never indefinite by default | platform or tenant, critical |
| `disclosure-policy` | Required purposes, classifications, recipients, restrictions; never unrestricted by default | platform or tenant; group may tighten; critical |
| `capture-tier` | Per definition, at or above the floor | platform/tenant, critical |
| `controlled-deadline-ms` | 60,000; 1,000–300,000 | tenant, high |
| `critical-deadline-ms` | 2,000; 100–30,000; never extends a source deadline | tenant, critical |
| `admission-limit` | 100/s, burst 200; 1–10,000/s within measured capacity | platform/tenant, high |
| `query-limit` | 100 rows; maximum 500 | tenant, high |
| `retention-batch` | 25; maximum 100 | tenant, high |
| `worker-concurrency` | 4; 1–32 | platform, high |
| `verification-segment` | 100,000; 1–100,000 | platform, high |
| `provider-timeout-ms` | 10,000; 100–30,000 | platform, high |
| `verification-interval`, `coverage-interval`, `hold-review-interval` | 24 h; 1 h–7 d | tenant, high |
| `retention-interval` | 1 h; 1 min–24 h | tenant, high |
| `reconcile-interval` | 60 s; 1–300 s | platform/tenant, high |
| `work-deadline-ms` | 86,400,000; 30 s–24 h | platform/tenant, high |
| `work-retry-limit` | 8; 1–8 | platform/tenant, high |
| `diagnostic-policy` | Required when diagnostics are collected: classification, purpose, retention, destinations, preservation | platform/tenant, high |
| `anchor-profile`, `anchor-interval` | Disabled; 24 h; 1 min–24 h | tenant, critical |
| `external-authority` | Disabled; needs approved provider, partition, region, profile and activated revision | platform/tenant, critical |
| `export-expiry` | 24 h maximum; 1 min–24 h | tenant, high |
| `capacity-thresholds` | 70% warning, 85% restrict non-critical, 20% reserved for critical | platform, critical |
| `presentation-enabled` | `false` | platform |
| `report-suppression` | Minimum cohort 5 for personal-sensitive aggregates | tenant, high |

The snapshot and helpers have these shapes. `definitions` and `required-definitions` are passed as options of `createAudit`, so the snapshot omits them.

```ts
interface AuditSettings {                              // durations are in milliseconds
  'enabled': boolean; 'presentation-enabled': boolean
  'admission': PolicyRef[]
  'retention-policy': Record<Code, { policyRef: PolicyRef; region: Code; residualPolicyRef?: PolicyRef }>   // by retention class
  'disclosure-policy': { policyRef: PolicyRef; purpose: Code; classification: Code; recipients: Code[] }[]
  'capture-tier': Record<string, CaptureTier>          // by definition identity "source:type:version"
  'controlled-deadline-ms': number; 'critical-deadline-ms': number; 'provider-timeout-ms': number
  'work-deadline-ms': number; 'work-retry-limit': number; 'worker-concurrency': number
  'admission-limit': { perSecond: number; burst: number }
  'query-limit': number; 'retention-batch': number; 'verification-segment': number; 'report-suppression': number
  'verification-interval': number; 'coverage-interval': number; 'hold-review-interval': number
  'retention-interval': number; 'reconcile-interval': number; 'anchor-interval': number; 'export-expiry': number
  'anchor-profile': Code | null
  'external-authority': { providerId: Id; partition: Partition; region: Code; profile: Code; revision: Revision } | null
  'diagnostic-policy': { classification: Code; purpose: Code; retention: PolicyRef; destinations: Code[]; preservation: PolicyRef } | null
  'capacity-thresholds': { warnPercent: number; restrictPercent: number; reservedCriticalPercent: number }
}
// @nuxt-layers/audit/settings
const auditSettingDeclarations: readonly { key: `audit.${string}`; scopes: readonly ('platform' | 'tenant' | 'group')[]; risk: Risk; default?: unknown; locked: boolean; schema: object }[]
function validateAuditSetting(key: `audit.${string}`, value: unknown): boolean
```

`getPolicy` returns the effective values, revisions and coverage limitations. Changing generic settings is Configuration's operation; Audit refuses to mutate Configuration values and owns definition, assurance and authority commands.

## Host passes

### Ports

| Option | Required | Purpose | When absent or failing |
|---|---|---|---|
| `installationId` | Yes | Binds scope and commitments to one installation | Composition throws |
| `pool` | Yes | Scoped runtime database | Intake returns `uncertain` or `unavailable`; no fallback |
| `resolveCaller` | Yes | Verified human or service caller | `audit.unauthenticated` |
| `resolveProducer` | Yes | Verified registered source | `audit.untrusted_producer` |
| `resolveScope` | Yes | Trusted custody scope for the caller and requested selection | Refused `audit.denied` |
| `decide` | Yes | Current access decision | Refused; never permission |
| `clock` | No (system clock) | Clock's `ClockPort` | A supplied port that fails: `audit.time_unavailable` |
| `readTime` | For verified time | Reading with separate assurance evidence | Time quality `unknown`; operations needing verified time refuse |
| `definitions`, `requiredDefinitions`, `settings` | Yes | Catalogue, protected inventory, effective settings | Composition throws |
| `admit` | Yes | Legal, privacy and retention decision for new evidence | `audit.policy_required` or `audit.policy_unavailable` |
| `approvals` | Yes | Verifies procedure and approval evidence where policy requires it | Affected operation refused |
| `digestPolicy` | Yes | Approved Cryptographic profile policy revision | `audit.cryptographic_unavailable` |
| `diagnostics` | No | Receives bounded diagnostic signals | Health shows degraded hand-off; custody unaffected |
| `resources` | For attachments | Observes attachment availability (Storage-owned) | Verification qualified as incomplete |
| `witness` | For anchoring | Independent monotonic witness | `audit.witness_unavailable`; no assurance claimed |
| `externalCustody` | For import, exchange, authority | External custody provider | Feature disabled; native custody continues |
| `destinations` | For export to a destination | Approved export destinations | Only authenticated download |
| `measurements` | No | Receives bounded operational measurements for Observability | Nothing is measured externally; custody unaffected |

```ts
interface Pool {
  connect(): Promise<{
    query(text: string, values?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>
    release(): void
  }>
}
type ClockPort = { now(): string }                    // canonical UTC instant with milliseconds

type AuditPermission =
  | 'audit.submit' | 'audit.checkpoint' | 'audit.worker' | 'audit.catalogue' | 'audit.policy.read'
  | 'audit.definition.change' | 'audit.query' | 'audit.resource.query' | 'audit.detail' | 'audit.verify'
  | 'audit.anchor' | 'audit.anchor.verify' | 'audit.coverage' | 'audit.review' | 'audit.review.read'
  | 'audit.preserve' | 'audit.preserve.read' | 'audit.dispose' | 'audit.disposition.read' | 'audit.retention.run'
  | 'audit.export' | 'audit.import' | 'audit.exchange' | 'audit.exchange.read' | 'audit.authority.change'
  | 'audit.attest' | 'audit.health' | 'audit.report.read' | 'audit.report.export' | 'audit.job.read'
  | 'audit.job.control' | 'audit.control.read'

// @nuxt-layers/audit/contracts and /errors
import type { Catalogue } from '@nuxt-layers/error-normalisation'
const auditPermissions: Record<AuditPermission, { name: string; resourceType: string; risk: Risk; effect: 'view' | 'change' }>
function auditResourceId(source: Id, target: { owner: Id; type: Code; id: Id }): string
const auditErrorCatalogue: Catalogue                  // Error Normalisation schema 1; see Errors

interface Caller {
  tenantId: string | null                              // null only for installation contexts
  subjectId: string | null                             // null never authorises a protected operation
  assurance: { level: 'aal1' | 'aal2' | null; phishingResistant: boolean; authenticatedAt?: string }
}
interface Producer extends Caller {
  source: string                                       // registered source artefact token
  issuer: string
  actorKind: ActorKind
  executingServiceId?: string
  delegationRef?: string
  assuranceRef?: string
  authenticationTime?: string
  trust: 'verified' | 'unverified' | 'unknown'
  publicSource?: boolean
  scope: Scope                                         // bound by the host from authoritative facts
}
interface Resource {
  type: string                                         // the resource part of the permission
  id: string
  owningGroupId: string | null                         // null only for installation-system resources
  attributes?: Readonly<Record<string, string | number | boolean | null>>  // source, purpose, sensitivity, targetOwner, targetType
}
type Decision = { allowed: boolean; reason: string; requirement?: { minimumLevel: 'aal1' | 'aal2'; phishingResistant: boolean; maxAuthenticationAgeSeconds?: number } }
```

```ts
interface AuditOptions<E> {
  installationId: string
  pool: Pool
  resolveCaller(event: E): Promise<Caller | null>
  resolveProducer(event: E): Promise<Producer | null>
  resolveScope(event: E, caller: Caller, selection: ScopeSelection): Promise<Scope | null>
  decide(caller: Caller, action: AuditPermission, resource: Resource): Promise<Decision>
  clock?: ClockPort                                     // default: system clock
  readTime?(): Promise<TimeObservation>
  definitions: readonly AuditEventDefinition[]
  requiredDefinitions: readonly { source: string; type: string; version: number; minimumTier: CaptureTier }[]
  settings: AuditSettings                               // keyed by the Settings table names, e.g. 'query-limit'
  admit(input: { producer: Producer; definition: AuditEventDefinition; assertion: AuditAssertion; receiptTime: TimeObservation }):
    Promise<{ allowed: boolean; policyRefs: PolicyRef[]; region: string; retainUntil: string; requireVerifiedTime: boolean }>
  approvals: {
    verify(input: { operation: string; scope: Scope; requestId: string; requestDigest: string; expectedRevision?: number; reference: string | null }):
      Promise<
        | { status: 'not-required' }
        | { status: 'approved'; reference: string; policyRefs: PolicyRef[]; expiresAt: string;
            eligibleAt?: string; dispositionReference?: string; residualPolicyRef?: PolicyRef }
        | { status: 'refused' | 'unavailable' }>
  }
  digestPolicy: { revision: string }
  diagnostics?: { emit(signal: AuditDiagnosticSignal): void }
  resources?: { observe(ref: AttachmentRef, scope: Scope): Promise<'available' | 'restricted' | 'disposed' | 'unavailable' | 'unknown'> }
  witness?: WitnessPort
  externalCustody?: ExternalCustodyPort
  destinations?: readonly { id: string; region: string }[]
  measurements?: { record(measurement: AuditMeasurement): void }     // must not block or throw
}
interface AuditMeasurement {                           // acceptance outcomes, latency, backlog and age, capacity, job duration, gaps, failed checks, provider readiness
  name: Code; value: number; unit: Code; labels: Readonly<Record<string, Code>>   // bounded, scope-safe labels; no actor or resource identifiers
}
```

`not-required` must mean that governing policy confirmably requires no procedure; an unknown or unreachable policy is `unavailable`. Unattended retention never accepts it.

```ts
interface WitnessPort {
  publish(input: { requestId: string; scope: Scope; statementDigest: Digest }): Promise<WitnessReceipt>
  latest(input: { scope: Scope }): Promise<(WitnessReceipt & { requestId: string }) | null>
}
interface WitnessReceipt { providerId: string; reference: string; statementDigest: Digest; observedAt: string; verified: boolean }

interface ExternalCustodyPort {
  exchange(input: ExchangeInput & { scope: Scope; actorId: string; approvalRef: string }): Promise<ProviderReceipt>
  readAssertion?(input: { scope: Scope; providerId: string; reference: string; packageDigest: Digest }):
    Promise<{ verified: boolean; packageDigest: Digest; assertion: AuditAssertion }>
  activate?(input: { scope: Scope; partition: Partition; exchangeId: string; fence: string }):
    Promise<ProviderReceipt & { partition: Partition; exclusive: boolean }>
}
interface ProviderReceipt { providerId: string; reference: string; scope: Scope; digest: Digest; observedAt: string; verified: boolean }
```

A witness must be outside the primary custody trust domain, idempotent by `requestId`, monotonic and resistant to rollback. A custody provider must accept idempotently, preserve immutable source-event identity, and for authority transfer also implement historical read and verify, retention, hold, disposition, reconciliation and exclusive fencing.

### Contracts consumed

Audit calls these directly through their published packages, or receives them through the ports above. It has no reciprocal runtime dependency: no provider may wait for an Audit operation in order to answer Audit.

| Provider and interface | Use | Binding | Required |
|---|---|---|---|
| Error Normalisation: `normaliseError`, `Catalogue` | Safe error projections | Package | Yes |
| UUID Generator: `generate-uuid` version 4 | Evidence and control identities | Package | Yes; published target contract 1 |
| Cryptographic: `generateDigest`, `verifyDigest`, profile `sha256-v1` | Commitments | Package; Audit supplies context and authority | Yes |
| Cryptographic: signatures, envelopes | Signed proofs, selected payload protection | Package | Selected mode |
| Clock: `ClockPort`, parsing, arithmetic, interchange; formatting for presentation | Canonical time | Package; `clock` override | Yes; formatting only with GUI |
| Authentication: `requireAuthenticatedPrincipal` | Caller and producer assertion | `resolveCaller`, `resolveProducer` | Yes |
| Identity: `getIdentityDirectory()` with `consistency: 'strong'` | Standing, tenant, group | `resolveCaller`, `resolveScope` | Yes |
| Authorisation: `authorise` | Access decision | `decide` | Yes |
| IAM Integration: common `resolveCaller` and `decide` | Assembles the three above | Host selection | No; not yet offered |
| Configuration: setting declarations and effective revisions | Settings | `settings` | No |
| Legal Compliance, Privacy, procedure owner | Qualified constraints and completion evidence | `admit`, `approvals` | Yes for affected operations; contracts unpublished |
| Scheduler: schedule registration and dispatch | Unattended maintenance | `audit.tasks()` | Yes for operational unattended mode; contract unpublished |
| Message Queue | Distributed delivery of claims and events | `relay`, outbox | Selected mode |
| Storage | Attachment observations | `resources` | Selected mode |
| Integrations, external custody, witness | Portability and assurance | `externalCustody`, `witness` | Selected mode |
| Logging | Diagnostics | `diagnostics` | No |
| UI, Theme Manager | Components and theme | Nuxt layers | GUI only |

Observability, Reporting, Search, Notifications, Help, Localisation, Export and Caching may consume Audit's public outputs. Audit never waits on them.

### Contracts provided

Audit owns the information in each row except where stated. It never calls back into a consumer.

| Consumer | Interface and information | Security | When unavailable | Ordering and consistency |
|---|---|---|---|---|
| Producing artefact or its host | `submit`, `submitBatch`, `reconcileReceipt`, relay: assertions in (source owns their meaning), receipts out | `audit.submit` for its registered source | Source keeps its own pending state and retries the same identity | Source outbox commits first; receipt order is not occurrence order |
| Reviewers, custodians and officers | Typed, HTTP and screen operations | Explicit grants per scope | Operation refused or unavailable | Pages share one cutoff |
| Transport and event consumers | `readOutbox`, `acknowledgeOutbox`, `relay`: events | `audit.worker` | Events remain in the outbox | At least once; per stream where causal |
| Logging, Observability | `diagnostics`, `measurements` signals | No evidence content | Hand-off shows degraded; nothing is undone | None guaranteed |
| Reporting, Search | `getReport` and authorised minimised query results | Reauthorised on each use | Native queries continue | Fixed cutoff; honour revocation and disposition |
| Help, Localisation | Help topics and message catalogue | Restricted topics stay restricted | en-GB and native help remain | Versioned with the package |

### Consumer obligations

A producing artefact must register versioned definitions; emit from its own durable outbox, or record intent before a protected effect where its tier requires it; keep identity and content stable across retries; meet its capture tier; keep the protected outcome pending without the required receipt; never treat a queue acknowledgement as custody; and supply checkpoints where it claims coverage.

A host must supply verified ports and scoped connections; register permissions and policies; schedule `tasks()` for unattended operation; expose HTTP only with server-side identity resolution; and protect and back up the database.

### Binding the shared ports

`decide` receives the permission as named in [Permissions](#permissions) and a `Resource`. A host that binds Authorisation maps it as follows, using `auditPermissions` for the registration names and risks:

```ts
authorise({ subject, permission: auditPermissions[action].name,
  resource: { type: resource.type, id: resource.id, owningGroupId: resource.owningGroupId, attributes: resource.attributes },
  requestTenantId: scope.tenantId })
```

| Scope | `owningGroupId` |
|---|---|
| `group`, `personal-tenant`, `personal-installation` | `scope.ownerGroupId` |
| `tenant` | The tenant's root group, supplied by `resolveScope` |
| `installation-system` | `null`; the decision must use an installation-level resource and grants, never a tenant or superuser substitute |

| Resource | `id` |
|---|---|
| Source stream (type per permission) | `source` |
| Exact target (`audit.resource`) | `auditResourceId(source, target)` |
| Review, hold, disposition, export, exchange, job | Its Audit identifier |

`auditResourceId(source, { owner, type, id })` is the lower-case hexadecimal SHA-256 of the canonical JSON array `[source, owner, type, id]`. For `["orders","orders","order","1001"]` it is `70a7b15d4875a4e50d854860b77130b941ad84f7ac93e27b9062ae7a239fa4a6`. A grant on one target never covers a stream, sibling or other actor.

## Client and server functions

### Common types

```ts
type Id = string          // ^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$, opaque, owner-issued
type Code = string        // same grammar, maximum 96
type Uuid = string        // canonical lower-case UUID version 4 or 7
type Revision = number    // positive safe integer
type Seq = number         // positive safe integer; 0 only as an empty cutoff
type Instant = string     // RFC 3339 UTC, exactly three fraction digits, e.g. 2030-01-08T00:00:00.000Z
type Digest = { profile: Code; version: 1; algorithm: string; value: string }   // value: lower-case hex
type PolicyRef = { authorityId: Id; policyId: Id; revision: Revision; evidenceId?: Id }

type ScopeKind = 'installation-system' | 'tenant' | 'group' | 'personal-tenant' | 'personal-installation'
interface Scope {
  installationId: Id
  authorityDomain: 'installation' | 'application'
  scopeKind: ScopeKind
  tenantId?: Id        // required: tenant, group, personal-tenant; forbidden otherwise
  ownerGroupId?: Id    // required: group, personal-tenant, personal-installation; forbidden otherwise
  source?: Id          // required wherever a stream is addressed
}
type ScopeSelection = Partial<Pick<Scope, 'scopeKind' | 'tenantId' | 'ownerGroupId' | 'source'>>  // a request, never authority

type CaptureTier = 'standard' | 'controlled' | 'critical'
type Risk = 'low' | 'medium' | 'high' | 'critical'
type ActorKind = 'human' | 'service' | 'delegated' | 'automated' | 'anonymous' | 'unknown'
type Outcome = 'attempted' | 'denied' | 'authorised' | 'pending' | 'committed' | 'failed'
             | 'compensated' | 'reversed' | 'cancelled' | 'unconfirmed'
type Disposition = 'retained' | 'restricted' | 'redacted' | 'disposed'
type Integrity = 'verified' | 'failed' | 'incomplete' | 'unknown'
type Coverage = 'covered' | 'incomplete' | 'unknown' | 'not-checked'
type TimeObservation =
  | { quality: 'verified'; instant: Instant; source?: Id; reference: Id }
  | { quality: 'degraded' | 'unknown'; instant?: Instant; source?: Id; reference?: Id }
interface ResourceRef { owner: Id; type: Code; id: Id; revision?: Id }   // grants no access
interface AttachmentRef {
  resource: ResourceRef; mediaType: Code; contentLength?: number; digest: Digest
  custodyRef?: Id; classification: Code
  disposition: 'available' | 'restricted' | 'disposed' | 'unavailable' | 'unknown'
}
type FactValue = boolean | number | string | { decimal: string; unit: Code }  // number: safe integer
```

All objects are closed: unknown fields are refused. Scope kind, authority domain and owning group of accepted evidence never change. A missing tenant is never a wildcard. `installation-system` uses installation authority; tenant, group and personal contexts use application authority.

### Definitions and assertions

```ts
interface FieldRule {
  name: Code
  type: 'boolean' | 'integer' | 'token' | 'string' | 'instant' | 'decimal'
  required: boolean
  classification: Code
  constraints?: { min?: number; max?: number; maxLength?: number; values?: string[]; unit?: Code }
}
interface AuditEventDefinition {
  source: Id; type: Code; version: Revision; owner: Id
  families: number[]                       // non-empty set of 1–14
  risk: Risk; captureTier: CaptureTier
  purpose: Code; classification: Code; retentionClass: Code; policyRef: PolicyRef
  allowedActors: ActorKind[]; allowedOutcomes: Outcome[]   // non-empty
  fieldRules: FieldRule[]
  coverageMethod: 'none' | 'sequence' | 'manifest'
  effectiveFrom: Instant; effectiveUntil?: Instant
  status: 'staged' | 'active' | 'retired'
  revision: Revision
}
interface AuditAssertion {
  schemaVersion: 1
  sourceEventId: Id                        // stable identity; reuse it for every retry
  type: Code; version: Revision; action: Code
  target: ResourceRef
  outcome: Outcome
  occurrenceTime: Instant; observationTime: Instant; effectiveTime?: Instant
  sourceRevision?: Id; sourceSequence?: Seq
  correlationId?: Id; causationId?: Id
  relatedEvidenceIds?: Uuid[]              // ≤ 16
  facts?: Record<string, FactValue>        // ≤ 32, only names declared by the definition
  references?: ResourceRef[]               // ≤ 16
  attachments?: AttachmentRef[]            // ≤ 8, never file bytes or tokens
  assertedTimeEvidence?: TimeObservation
}
```

| Family | Significant events |
|---|---|
| 1 | Authentication and sessions |
| 2 | Authorisation and privileges |
| 3 | Identity and organisational governance |
| 4 | Administration and configuration |
| 5 | Business transactions and decisions |
| 6 | Financial and value movement |
| 7 | Data access and disclosure |
| 8 | Data and information lifecycle |
| 9 | Privacy, consent and subject rights |
| 10 | Legal, regulatory and compliance |
| 11 | Security controls and threats |
| 12 | External integration and authority |
| 13 | Operational control |
| 14 | Audit governance, access and integrity |

An assertion is at most 16 KiB of canonical UTF-8. Strings are at most 256 Unicode scalar values and only where the definition approves non-secret content. Never submit passwords, tokens, session values, keys, unrestricted payloads or source record copies. Source, actor, scope and assurance come from `resolveProducer`; an assertion cannot state them. Receipt order does not imply occurrence order; order anomalies are qualified, never corrected.

Definitions keep their historical meaning. Activation intervals of revisions of one definition do not overlap. The required inventory cannot be removed, retired or downgraded by ordinary configuration.

### Records

```ts
interface ActorProvenance {
  kind: ActorKind; subjectId?: Id; executingServiceId?: Id; delegationRef?: Id; assuranceRef?: Id
  authenticationTime?: Instant; issuer: Id; trust: 'verified' | 'unverified' | 'unknown'
}                                              // human and delegated need subjectId; delegated needs delegationRef
interface AuditEvidence {
  scope: Scope; evidenceId: Uuid; sequence: Seq
  assertion?: AuditAssertion                   // absent after governed removal or redaction
  actor?: ActorProvenance; producer: Id
  definitionRevision: Revision; policyRefs: PolicyRef[]
  classification: Code; purpose: Code
  receiptTime: TimeObservation; recordingTime: TimeObservation
  retainUntil: Instant; region: Code
  origin: 'native' | 'external'; importLinkId?: Uuid
  previousCommitment: Digest | null; commitment: Digest
  disposition: Disposition; revision: Revision
}
type EvidenceSummary = Pick<AuditEvidence, 'evidenceId' | 'sequence' | 'receiptTime' | 'disposition' | 'origin'> & {
  type?: Code; version?: Revision; action?: Code; outcome?: Outcome; occurrenceTime?: Instant
  captureTier?: CaptureTier; target?: ResourceRef          // omitted when removed or withheld
}
interface AuditReceipt {
  status: 'accepted' | 'pending' | 'rejected' | 'uncertain' | 'unavailable'
  code?: 'AUDIT_ACCEPTED' | 'AUDIT_DUPLICATE'
  sourceEventId: Id; requestId?: Id
  evidenceId?: Uuid; sequence?: Seq; receivedAt?: TimeObservation
  duplicate: boolean; disposition?: Disposition
  failure?: ErrorResult
}
interface AuditCheckpoint {
  checkpointId: Uuid; scope: Scope; requestId: Id; method: 'sequence' | 'manifest'
  first?: Seq; last?: Seq                      // source sequences, inclusive, ≤ 100,000 positions
  expectedIds?: Id[]                           // source event IDs, ≤ 10,000 per manifest page
  sourceRevision: Id; observedThrough: TimeObservation; authorityRef: Id; revision: Revision
}
interface AuditVerification {
  verificationId: Uuid; scope: Scope; cutoff: Seq
  checked: { first: Seq; last: Seq }[]
  integrity: Integrity; coverage: Coverage
  checkedCount: number; missingCount?: number
  gaps: ({ first: Seq; last: Seq } | { expectedId: Id })[]
  proofRefs: Uuid[]; profile: Code; checkedAt: TimeObservation
  limitationCodes: Code[]; nextCursor?: string
}
type ReviewEntryKind = 'annotation' | 'dispute' | 'corroboration' | 'finding' | 'assignment' | 'close' | 'reopen'
interface AuditReview {
  reviewId: Uuid; scope: Scope; title: string  // ≤ 120 characters
  purpose: Code; state: 'open' | 'closed'; assignedSubject?: Id
  evidenceLinks: Uuid[]                        // ≤ 500, same authorised scope
  entries: { entryId: Uuid; kind: ReviewEntryKind; reason: Code; note?: string; author: ActorProvenance; recordedAt: TimeObservation }[]
  revision: Revision                           // notes ≤ 2,000 characters
}
type ItemOutcome = { evidenceId: Uuid; state: 'applied' | 'refused' | 'uncertain'; error?: ErrorResult }
interface AuditHold {
  holdId: Uuid; scope: Scope; selector: Selector; requestId: Id; reason: Code
  policyRefs: PolicyRef[]; authorityRef: Id; effectiveAt: TimeObservation; reviewDue: Instant
  state: 'requested' | 'applied' | 'refused' | 'uncertain' | 'released'
  affectedCount: number; items: ItemOutcome[]; revision: Revision
}
interface AuditDisposition {
  dispositionId: Uuid; scope: Scope; selector: Selector; requestId: Id
  action: 'restrict' | 'unrestrict' | 'redact' | 'dispose'; reason: Code
  policyRefs: PolicyRef[]; authorityRef: Id; effectiveAt: TimeObservation; eligibility?: Instant
  state: 'pending' | 'applied' | 'partial' | 'refused' | 'uncertain'
  affectedCount: number; items: ItemOutcome[]; residualPolicyRef?: PolicyRef
  backupRemovalStatus: 'pending' | 'confirmed' | 'not-applicable' | 'unknown'
  revision: Revision
}
type Selector = { evidenceIds: Uuid[] } | { source: Id; cutoff: Seq; type?: Code; from?: Instant; to?: Instant }  // ≤ 100 IDs per command
type Partition = { scope: Scope; evidenceClass: Code; effectiveFrom: Instant; effectiveUntil?: Instant }
interface ExchangeInput {
  direction: 'import' | 'export' | 'anchor' | 'authority-transfer'
  providerId: Id; reference?: Id; packageDigest: Digest; destinationRegion?: Code; partition?: Partition
}
interface AuditExchange extends ExchangeInput {
  exchangeId: Uuid; scope: Scope; requestId: Id; purpose: Code; cutoff: Seq
  receipt?: ProviderReceipt; localReceipt?: AuditReceipt
  status: 'intended' | 'pending' | 'confirmed' | 'refused' | 'uncertain' | 'reconciled'
  limitations: Code[]; actor: ActorProvenance; authorityRef: Id; recordedAt: TimeObservation; revision: Revision
}
interface AuditAttestation {
  attestationId: Uuid; scope: Scope; requestId: Id; purpose: Code; kind: Code; cutoff: Seq
  statementDigest: Digest; profile: Code; integrity: Integrity; coverage: Coverage
  limitations: Code[]; actor: ActorProvenance; recordedAt: TimeObservation; revision: Revision
}
interface AuditExportManifest {
  schemaVersion: 1; formatVersion: 1; packageId: Uuid; scope: Scope; purpose: Code
  cutoff: Seq; range: { first: Seq; last: Seq }; recordCount: number; generatedAt: TimeObservation
  definitions: { source: Id; type: Code; version: Revision }[]; proofProfile: Code
  commitments: { evidenceId: Uuid; commitment: Digest }[]
  omissions: Code[]; redactions: Code[]; digest: Digest; witness?: WitnessReceipt; nextCursor?: string
}
interface AuditControlEntry {
  controlId: Uuid; scope: Scope; sequence: Seq; eventType: Code; version: Revision
  actor: ActorProvenance; operation: Code; target: ResourceRef; outcome: Outcome
  requestId?: Id; policyRefs: PolicyRef[]; approvalRef?: Id; reason?: Code
  occurrenceTime: TimeObservation; recordingTime: TimeObservation
  previousCommitment: Digest | null; commitment: Digest; disposition: Disposition; revision: Revision
}
type JobState = 'queued' | 'running' | 'cancel-requested' | 'completed' | 'partial' | 'failed' | 'cancelled' | 'uncertain'
interface AuditJob {
  jobId: Uuid; scope: Scope; operation: string; requestId: Id; parameterDigest: Digest; cutoff: Seq
  requester: ActorProvenance; createdAt: TimeObservation; dueAt: TimeObservation; deadline: Instant
  state: JobState; progress: { checked: number; total: number | null }; cursor?: string
  resultRefs: Id[]; failure?: ErrorResult; revision: Revision
}
type Measure = 'accepted' | 'rejected' | 'uncertain' | 'duplicates' | 'capture-coverage' | 'integrity'
             | 'backlog' | 'receipt-latency' | 'holds' | 'dispositions' | 'reviews' | 'exchanges' | 'jobs'
interface AuditReport {
  reportId: Uuid; scope: Scope; measures: { name: Measure; definitionRevision: Revision }[]
  period: { from: Instant; to: Instant }; dimensions: string[]        // ≤ 3
  cells: { key: Record<string, string>; value: number | null; denominator: number | null; suppressed: boolean }[]  // ≤ 1,000
  observedAt: Instant; cutoff: Seq; completeness: 'complete' | 'partial' | 'unknown'; limitations: Code[]; nextCursor?: string
}
interface AuditHealth {
  readiness: Record<'native' | 'presentation' | 'external' | 'unattended', 'ready' | 'degraded' | 'unavailable' | 'unknown'>
  observedAt: Instant
  accepted?: number; pending?: number; uncertain?: number; oldestBacklogSeconds?: number
  capacityUtilisation?: number; activeHolds?: number; openReviews?: number; activeJobs?: number
  integrity: Integrity | 'not-checked'; coverage: Coverage; limitations: Code[]
}                                              // an absent count is unmeasured, never zero
```

### Results

```ts
interface ErrorResult {
  code: string                                 // audit.<suffix>
  inputCode: string                            // AUDIT_<SUFFIX>
  category: 'invalid' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict' | 'throttled' | 'unavailable' | 'internal' | 'unclassified'
  severity: 'info' | 'warning' | 'error' | 'critical'
  retry: 'no' | 'conditional' | 'unknown'
  messageKey: string                           // audit.error.<suffix>
  outcome: 'rejected' | 'not_committed' | 'cancelled' | 'timed_out' | 'uncertain' | 'unknown'
  retryAfterSeconds?: number
}
type CommandResult<T> =
  | { status: 'accepted' | 'committed' | 'pending' | 'partial' | 'cancelled'; operationId: Uuid; revision?: Revision; recordedAt: TimeObservation; result: T; items?: ItemOutcome[] }
  | { status: 'refused' | 'uncertain' | 'unavailable'; operationId?: Uuid; error: ErrorResult }
type Page<T> = { records: T[]; scope: Scope; cutoff: Seq; observedAt: Instant; nextCursor: string | null
  disclosure: 'full' | 'minimised' | 'redacted'; coverage: Coverage; limitations: Code[] }
type QueryResult<T> = ({ status: 'ok' } & T) | { status: 'refused' | 'unavailable'; error: ErrorResult }
```

No operation throws for a refusal, conflict, provider failure or uncertainty; it returns one of these. Messages never contain exception text, evidence content or sensitive identifiers. `uncertain` means commitment is unknown: reconcile the same identity and never retry under a new one.

### Commands and queries

```ts
interface Command<P> {
  requestId: Id; purpose: Code; scope: ScopeSelection
  expectedRevision?: Revision                  // required when changing an existing revision
  approvalReference?: Id
  payload: P
}
interface Read { purpose: Code; scope: ScopeSelection }
interface Paged extends Read { cursor?: string; limit?: number }       // cursor ≤ 512; limit 1–500, default 100
interface AuditQuery extends Paged {
  from?: Instant; to?: Instant                 // [from, to); interactive default: last 24 hours
  asOf?: Instant; cutoff?: Seq
  sort?: 'receipt-desc' | 'receipt-asc'        // default receipt-desc
  type?: Code; family?: number; outcome?: Outcome; actorId?: Id; target?: ResourceRef
  correlationId?: Id; disposition?: Disposition; integrity?: Integrity; reviewStatus?: 'open' | 'closed'
}                                              // at most 20 filter terms
```

```ts
interface Audit<E> {
  submit(event: E, assertion: AuditAssertion): Promise<AuditReceipt>
  submitBatch(event: E, assertions: AuditAssertion[]): Promise<AuditReceipt[]>              // 1–100, ordered
  reconcileReceipt(event: E, input: { sourceEventId: Id; assertionFingerprint: Digest }): Promise<AuditReceipt | { status: 'unknown' }>

  catalogue(event: E, q: Paged & { type?: Code; version?: Revision; status?: AuditEventDefinition['status'] }):
    Promise<QueryResult<Page<AuditEventDefinition & { baseline: CaptureTier | null }>>>
  changeDefinition(event: E, c: Command<{ action: 'stage' | 'activate' | 'retire'; definition: AuditEventDefinition; effectiveAt: Instant }>): Promise<CommandResult<AuditEventDefinition>>
  getPolicy(event: E, q: Read): Promise<QueryResult<{ settings: Partial<AuditSettings>; revisions: Record<string, Id>; limitations: Code[] }>>

  query(event: E, q: AuditQuery): Promise<QueryResult<Page<EvidenceSummary>>>
  resourceQuery(event: E, q: AuditQuery & { target: ResourceRef }): Promise<QueryResult<Page<EvidenceSummary>>>
  detail(event: E, q: Read & { evidenceId: Uuid }): Promise<QueryResult<{ evidence: AuditEvidence; links: { reviews: Uuid[]; holds: Uuid[]; related: Uuid[]; disclosures: Uuid[] } }>>

  verify(event: E, c: Command<{ from?: Seq; cutoff?: Seq; profile?: Code }>): Promise<CommandResult<AuditVerification | AuditJob>>
  anchor(event: E, c: Command<{ cutoff?: Seq; profile: Code }>): Promise<CommandResult<WitnessReceipt | AuditJob>>
  verifyAnchor(event: E, c: Command<{ cutoff?: Seq; profile: Code; witnessReference?: Id }>): Promise<CommandResult<AuditVerification | AuditJob>>
  recordCheckpoint(event: E, c: Command<Omit<AuditCheckpoint, 'checkpointId' | 'scope' | 'requestId' | 'revision' | 'authorityRef'>>): Promise<CommandResult<AuditCheckpoint>>
  coverage(event: E, q: Paged & { from?: Instant; to?: Instant; checkpointId?: Uuid }): Promise<QueryResult<{ verification: AuditVerification }>>

  openReview(event: E, c: Command<{ title: string; evidenceLinks: Uuid[]; assignedSubject?: Id }>): Promise<CommandResult<AuditReview>>
  recordReview(event: E, c: Command<{ reviewId: Uuid; kind: ReviewEntryKind; reason: Code; note?: string; evidenceLinks?: Uuid[]; assignedSubject?: Id }>): Promise<CommandResult<AuditReview>>
  review(event: E, q: Paged & { state?: 'open' | 'closed'; assignedSubject?: Id; from?: Instant; to?: Instant }): Promise<QueryResult<Page<AuditReview>>>
  getReview(event: E, q: Paged & { reviewId: Uuid }): Promise<QueryResult<{ review: AuditReview; nextCursor: string | null }>>

  hold(event: E, c: Command<{ selector: Selector; reason: Code; authorityRef: Id; reviewDue: Instant }>): Promise<CommandResult<AuditHold>>
  release(event: E, c: Command<{ holdId: Uuid; reason: Code; authorityRef: Id }>): Promise<CommandResult<AuditHold>>
  listHolds(event: E, q: Paged & { evidenceId?: Uuid; state?: AuditHold['state'] }): Promise<QueryResult<Page<AuditHold>>>
  dispose(event: E, c: Command<{ selector: Selector; action: AuditDisposition['action']; reason: Code; residualPolicyRef?: PolicyRef }>): Promise<CommandResult<AuditDisposition | AuditJob>>
  listDispositions(event: E, q: Paged & { state?: AuditDisposition['state']; action?: AuditDisposition['action'] }): Promise<QueryResult<Page<AuditDisposition>>>
  retention(event: E, input: Paged): Promise<CommandResult<{ items: ItemOutcome[]; nextCursor: string | null }>>   // 1–100 candidates

  exportEvidence(event: E, c: Command<{ query: Omit<AuditQuery, 'purpose' | 'scope'>; format: 'json' | 'ndjson' | 'csv'; destinationId?: Id; redactionProfile: Code }>): Promise<CommandResult<AuditExportManifest | AuditJob>>
  getExport(event: E, q: Read & { exportId: Uuid; content?: boolean }): Promise<QueryResult<{ manifest: AuditExportManifest; content?: ReadableStream<Uint8Array> }>>
  importEvidence(event: E, c: Command<{ providerId: Id; reference: Id; packageDigest: Digest }>): Promise<CommandResult<{ exchange: AuditExchange; localReceipts: AuditReceipt[] } | AuditJob>>
  exchange(event: E, c: Command<ExchangeInput>): Promise<CommandResult<AuditExchange | AuditJob>>
  exchanges(event: E, q: Paged & { direction?: ExchangeInput['direction']; status?: AuditExchange['status'] }): Promise<QueryResult<Page<AuditExchange>>>
  activateAuthority(event: E, c: Command<{ exchangeId: Uuid; partition: Partition }>): Promise<CommandResult<{ partition: Partition; state: 'active' }>>
  attest(event: E, c: Command<{ kind: Code; cutoff?: Seq; profile: Code }>): Promise<CommandResult<AuditAttestation | AuditJob>>

  health(event: E, q: Read): Promise<QueryResult<{ health: AuditHealth }>>
  getReport(event: E, q: Paged & { measures: Measure[]; dimensions?: string[]; from?: Instant; to?: Instant; bucket?: 'hour' | 'day' | 'week' | 'month'; timeZone?: string; cutoff?: Seq }): Promise<QueryResult<{ report: AuditReport } | { job: AuditJob }>>
  exportReport(event: E, c: Command<{ report: { measures: Measure[]; dimensions?: string[]; from: Instant; to: Instant; cutoff?: Seq }; format: 'json' | 'csv'; destinationId?: Id }>): Promise<CommandResult<{ reportExportId: Uuid } | AuditJob>>
  getReportExport(event: E, q: Read & { reportExportId: Uuid; content?: boolean }): Promise<QueryResult<{ manifest: Record<string, unknown>; content?: ReadableStream<Uint8Array> }>>

  getJob(event: E, q: Read & { jobId: Uuid }): Promise<QueryResult<{ job: AuditJob }>>
  cancelJob(event: E, c: Command<{ jobId: Uuid }>): Promise<CommandResult<AuditJob>>
  retryJob(event: E, c: Command<{ jobId: Uuid }>): Promise<CommandResult<AuditJob>>
  listJobs(event: E, q: Paged & { operation?: string; state?: JobState; from?: Instant; to?: Instant }): Promise<QueryResult<Page<AuditJob>>>
  readControlHistory(event: E, q: Paged & { operation?: Code; outcome?: Outcome; from?: Instant; to?: Instant }): Promise<QueryResult<Page<AuditControlEntry>>>

  runWork(event: E, input: { jobId?: Uuid; occurrenceId?: Id; operation: WorkOperation; claim?: WorkClaim }): Promise<CommandResult<{ claim: WorkClaim | null; job?: AuditJob }>>
  readOutbox(event: E, input: { limit?: number }): Promise<QueryResult<{ claims: OutboxClaim[] }>>
  acknowledgeOutbox(event: E, input: { claimId: Id; fence: Id; result: { status: 'delivered' | 'uncertain' | 'failed'; reference?: Id } }): Promise<CommandResult<{ state: 'delivered' | 'uncertain' | 'pending' }>>
  relay(input: { event: E; limit?: number; publish(claim: OutboxClaim): Promise<{ status: 'delivered' | 'uncertain' | 'failed'; reference?: Id }> }):
    Promise<QueryResult<{ delivered: number; uncertain: number; pending: number }>>          // needs audit.worker
  tasks(binding: { event(): Promise<E>; publish?(claim: OutboxClaim): Promise<{ status: 'delivered' | 'uncertain' | 'failed'; reference?: Id }> }): readonly { name: string; every: number; run(): Promise<void> }[]   // every: seconds
  ready(): Promise<AuditHealth['readiness']>
  close(): Promise<void>                        // stop admitting, settle or persist in-flight intent
}
// tasks() names are 'audit:' + one of: reconcile, verify, coverage, retention, hold-review, anchor, outbox, cleanup
type WorkOperation = 'reconcile' | 'verify' | 'coverage' | 'retention' | 'hold-review' | 'anchor' | 'export' | 'import' | 'exchange' | 'disposition' | 'report' | 'outbox' | 'cleanup'
type WorkClaim = { claimId: Id; fence: Id; expiresAt: Instant; checkpoint?: string }
function createAudit<E>(options: AuditOptions<E>): Audit<E>
```

`submit`, `submitBatch`, `reconcileReceipt`, `retention`, `runWork`, `readOutbox`, `acknowledgeOutbox`, `relay` and `tasks` are server and worker only. No browser endpoint exposes them.

### HTTP API and typed client

Default relocatable prefix `/api/audit`. GET encodes `purpose`, scope and non-sensitive selectors as query parameters; sensitive selectors go in POST bodies.

```ts
function createAuditHttpHandler<E>(input: { audit: Audit<E>; baseUrl: string; prefix?: string; event?: (request: Request) => E }):
  (request: Request) => Promise<Response>
function createAuditClient(input: { fetch: typeof fetch; prefix?: string; headers?: () => Record<string, string> }):
  Pick<Audit<never>, HttpOperation>       // same names, arguments without `event`, same results
```

| Operation (`HttpOperation`) | Method and path |
|---|---|
| `catalogue` | GET `/definitions` |
| `changeDefinition` | POST `/definitions/changes` |
| `getPolicy` | GET `/policy` |
| `query` | POST `/evidence/query` |
| `resourceQuery` | POST `/resources/query` |
| `detail` | GET `/evidence/{id}` |
| `verify` | POST `/verification` |
| `anchor`, `verifyAnchor` | POST `/anchors`, `/anchors/verify` |
| `recordCheckpoint` | POST `/checkpoints` |
| `coverage` | POST `/coverage/query` |
| `openReview` | POST `/reviews` |
| `recordReview` | POST `/reviews/{id}/entries` |
| `review`, `getReview` | POST `/reviews/query`, GET `/reviews/{id}` |
| `hold`, `release`, `listHolds` | POST `/holds`, `/holds/{id}/release`, `/holds/query` |
| `dispose`, `listDispositions` | POST `/dispositions`, `/dispositions/query` |
| `exportEvidence`, `getExport` | POST `/exports`, GET `/exports/{id}` |
| `importEvidence` | POST `/imports` |
| `exchange`, `exchanges` | POST `/exchanges`, `/exchanges/query` |
| `activateAuthority` | POST `/exchanges/{id}/activate` |
| `attest` | POST `/attestations` |
| `health` | GET `/health` |
| `getReport`, `exportReport`, `getReportExport` | POST `/reports/query`, `/reports/exports`, GET `/reports/exports/{id}` |
| `getJob`, `listJobs` | GET `/jobs/{id}`, POST `/jobs/query` |
| `cancelJob`, `retryJob` | POST `/jobs/{id}/cancel`, `/jobs/{id}/retry` |
| `readControlHistory` | POST `/controls/query` |

```ts
type HttpOperation =
  | 'catalogue' | 'changeDefinition' | 'getPolicy' | 'query' | 'resourceQuery' | 'detail'
  | 'verify' | 'anchor' | 'verifyAnchor' | 'recordCheckpoint' | 'coverage' | 'openReview'
  | 'recordReview' | 'review' | 'getReview' | 'hold' | 'release' | 'listHolds'
  | 'dispose' | 'listDispositions' | 'exportEvidence' | 'getExport' | 'importEvidence' | 'exchange'
  | 'exchanges' | 'activateAuthority' | 'attest' | 'health' | 'getReport' | 'exportReport'
  | 'getReportExport' | 'getJob' | 'listJobs' | 'cancelJob' | 'retryJob' | 'readControlHistory'
```

- A path `{id}` supplies the matching identifier; a different value in the body is refused.
- Request bodies are closed UTF-8 JSON of at most 64 KiB with `Content-Type: application/json`.
- State-changing requests require an `Origin` equal to `baseUrl`'s origin; otherwise 403.
- Every response has `Cache-Control: no-store`.
- Success bodies are the typed results above. Failures are `application/problem+json` (RFC 9457) with `type`, `title`, `status`, `code`, `messageKey`, `outcome` and, when authorised, `operationId` or job reference.
- `getExport` and `getReportExport` with `content=true` stream the bounded content after rechecking disclosure.

| Status | Meaning |
|---|---|
| 200 | Qualified query or check, or committed command. A completed check with a `failed` result is 200 |
| 201 | A newly created identified resource |
| 202 | Durable pending intent only |
| 400 / 401 / 403 / 404 | Invalid / unauthenticated / forbidden or insufficient assurance / non-disclosing absent |
| 409 / 413 / 415 / 429 | Conflict / too large / unsupported content type / throttled with bounded `Retry-After` |
| 503 / 500 | Unavailable or unknown commitment / unexpected safe failure |

HTTP status alone never determines commitment; read the outcome.

### Behaviour

**Scope and ownership.** Audit derives every scope from `resolveScope` and its own records, never from a request field, identifier format, session, organisation name or parent group. Each custody stream is one complete scope and source, with its own ordered evidence, control and review commitments. Authorisation is rechecked when a command runs, when work executes, when a result is viewed and when content is downloaded. A grant on one scope discloses nothing, including counts, names or existence, about another.

| Context | Rule |
|---|---|
| Infrastructure | Keeps its own evidence. Technical access or database ownership gives no evidence rights |
| Installation | Installation-system evidence only for explicit installation grants; no automatic tenant records, actors or counts. Cross-tenant investigation needs each target scope, purpose, fresh assurance and any required approval |
| Tenant and organisation | Tenant isolation plus owning group. Neither organisation relationship, tenant hierarchy nor group hierarchy gives access |
| Personal | Custody belongs to the personal group. Being the actor or account holder gives no read access; subject access is a qualified disclosure |
| Public or anonymous | Captured only by a trusted producer. No anonymous submission, search, receipt lookup or public link |

**Intake.** In order: verify producer and scope; bound and validate the assertion; if the identity exists in the same scope and source, compare the immutable assertion and definition binding and return the original receipt (`AUDIT_DUPLICATE`, with current disposition) or `audit.idempotency_conflict`; otherwise require an active definition, permitted actor and outcome, permission, a time reading and an `admit` decision; then commit evidence, receipt and commitment in one transaction. A retry from another account, group or tenant never finds or moves the first receipt. An ambiguous commit returns `uncertain`. A refusal is never turned into acceptance. Quarantine is permitted only for explicitly authorised unaccepted input, isolated, restricted and expiring within 24 hours.

| Capture tier | What the source may do |
|---|---|
| `standard` | Commit its event durably with its own outcome, continue, and reconcile custody later (target 5 minutes) |
| `controlled` | Continue only as policy permits while pending capture is visible and reconciled (default 60 seconds) |
| `critical` | Report the outcome final only after the required custody; otherwise refuse or hold an approved pending state (default 2 seconds local) |

Evidence of an attempted or authorised action is never evidence of completion. Where a critical action needs prior evidence, submit the attempt before the effect and the actual outcome afterwards.

**Commitments.** Each commitment is Cryptographic `sha256-v1` over the RFC 8785 canonical UTF-8 JSON of the closed object `{ schemaVersion: 1, purpose: 'audit.commitment', recordKind, digestProfile: 'sha256-v1', scope, sequence, previousCommitment, record }`. `previousCommitment` is the previous digest's lower-case hex, `null` only for the first record. `record` holds the immutable accepted assertion, evidence identity, provenance, receipt and recording time, applied definition, policy, classification, region, retention and import binding. Absent optional fields are omitted; set-like arrays are sorted by canonical encoded value; ordered arrays keep their order. Commitments exclude themselves, disposition, review status and derived fields. Canonicalisation vector: the object

```json
{"digestProfile":"sha256-v1","previousCommitment":null,"purpose":"audit.commitment","record":{"evidenceId":"6f1c2a9e-3b5d-4c7a-9e21-0a4b8c6d2f13","sourceEventId":"order-1001-approved"},"recordKind":"evidence","schemaVersion":1,"scope":{"authorityDomain":"application","installationId":"inst-1","scopeKind":"tenant","source":"orders","tenantId":"tenant-1"},"sequence":1}
```

has digest `40c1affaff944501d6c6319179fa08bf25ffed717c8b1e9ae7806317d47b876c`. Its `record` is abbreviated to fix the encoding only. The Cryptographic context uses `installation`, `source: 'audit'`, `purpose: 'commitment'`, the tenant and group where present, and scope `platform` for installation-system, `tenant`, `group` or `personal`.

**Integrity and coverage.** Integrity and coverage are independent. A negative result (`failed`, `incomplete`) differs from an unavailable check (`audit.verification_unavailable`). Unchecked records never count as checked. Missing checkpoints, removed content, unsupported proof, lost keys, stale restoration and unverified time are reported as limitations. Audit cannot prove an event that was never emitted or expected, or that a source told the truth. Database-local commitments do not protect against a custodian who rewrites both data and metadata; only a verified independent witness adds that assurance, for the witnessed prefix only.

**Cursors.** Opaque, bound to filter, direction, scope, cutoff and current access. An invalid or stale cursor needs a new query and never widens scope. Pages share one cutoff. Empty results are distinct from withheld, unavailable and incomplete ones. `asOf` shows what was known at the cutoff, subject to current disclosure and disposal.

**Preservation and disposition.** A hold needs lawful scope, a review date and release authority; review never auto-releases. A held item is never disposed of. Disposal needs elapsed retention, current verified time, a verified disposition approval and residual policy. It commits a disposition record and removes content in one local transaction; surviving receipts and commitments are kept only where lawful, and a digest is not assumed anonymous. Conflicting duties block the item and report `audit.policy_conflict`. The same rules cover review and control records, import links, derived views and recovery copies. Logical deletion is never reported as physical destruction. Replay never restores removed content.

**Export and import.** Packages are a canonical UTF-8 JSON manifest with JSON or NDJSON records. CSV is a minimised human-readable projection (RFC 4180, formula-injection safe), not an integrity proof. At most 10,000 records per package page; larger scopes use durable segmented jobs. Staged packages expire within 24 hours and cannot be downloaded after revocation. Import validates manifest, count, size, schema, profile, digest, provider trust, scope and admission per assertion; it keeps the external receipt and each local receipt separate, and an identical package reconciles.

**External authority** is disabled by default. A partition is a complete scope, evidence class and half-open interval; partitions never overlap and are enumerated, never wildcarded. Activation needs a recorded intent with a fixed cutoff, verified complete transfer, legal placement and preservation compatibility, an independent witness, a separate fresh critical approval and provider fencing for the same partition. Uncertain activation blocks writes to the partition. There is no automatic fallback to local custody; reversal is an equally verified transfer.

**State transitions.**

| Item | Transitions |
|---|---|
| Definition | `staged` → `active` → `retired`; no reactivation of a retired version |
| Receipt | `pending` → `accepted` or `rejected`; `uncertain` → the same identity's `accepted` or `rejected` |
| Evidence disposition | `retained` ↔ `restricted`; either → `redacted` → `disposed`; `disposed` is final |
| Review | `open` ↔ `closed`; entries only while open, except `reopen` |
| Hold | `requested` → `applied` or `refused` or `uncertain`; `applied` → `released` |
| Disposition | `pending` → `applied`, `partial`, `refused` or `uncertain` |
| Exchange | `intended` → `pending` → `confirmed`, `refused` or `uncertain` → `reconciled` |
| Job | `queued` → `running` → `completed`, `partial`, `failed` or `uncertain`; `queued` or `running` → `cancel-requested` → `cancelled` |
| Outbox | `pending` → `claimed` → `delivered` or `uncertain`; expired claims return to `pending` |

**Concurrency and idempotency.** Commands are idempotent by scope, operation and `requestId`; the same identity with different inputs is a conflict. `expectedRevision` guards changes. Transitions are serialised per stream or resource, never globally. Batches report each item; no atomicity across streams. External calls use committed intent and receipt reconciliation; no transaction stays open across a provider call.

**Jobs and recurrence.** Work larger than the synchronous bound becomes a durable job with fixed parameters and cutoff, fenced claims, heartbeat and checkpoints. One active job per operation, scope and cutoff; later occurrences coalesce behind it; missed runs resume from the last completed watermark. Retry keeps the identity: at most 8 attempts over 24 hours with delays from 1 second to 1 hour, then a visible exception. Cancellation stops at a safe point and keeps committed effects. Retries never extend a source's deadline.

| Task name | Default interval | Effect |
|---|---|---|
| `audit.reconcile` | 60 s | Resolve pending and uncertain intake and exchanges |
| `audit.outbox` | 60 s | Deliver outbox claims through `publish` when supplied; expire temporary artefacts daily |
| `audit.retention` | 1 h | Evaluate eligible items individually |
| `audit.hold-review` | 24 h | Raise due holds |
| `audit.verify`, `audit.coverage` | 24 h per active stream | Segmented checks at a fixed cutoff |
| `audit.anchor` | 24 h when enabled | Witness a committed prefix |

Unattended retention uses a workload identity holding `audit.retention.run`, never `audit.dispose`. It disposes of an item only under a current, separately approved disposition authority bound to the exact retention policy revision: `approvals.verify` for operation `retention` must return `approved` with that revision in `policyRefs`; `not-required` is not enough. Eligibility, verified time, holds and residual policy are still checked per item. Absent or unverifiable authority refuses disposal and the item is reported overdue. A human caller of `retention` also needs `audit.dispose`.

**Timeouts, degradation and recovery.** Local calls have a 2-second deadline, provider calls 10 seconds, worker slices 30 seconds and long jobs 24 hours. When a dependency is missing, only operations that stay valid continue: for example, permitted reads while admission policy is unavailable. If required control evidence cannot be committed, disclosure and success are withheld; a denial stays denied. Startup validates resources, migrations, profile versions, definitions, policy, time evidence and recovery state. After restore, Audit reconciles source watermarks, outboxes, dispositions and witnesses before use, never revives erased content or revoked access, and reports unrecovered custody as an explicit gap.

**Limits.**

| Item | Limit |
|---|---|
| Assertion / HTTP command | 16 KiB / 64 KiB |
| Batch / query page / retention candidates / linked IDs per command | 100 / 500 / 100 / 100 |
| Concurrency | 8 intake calls per tenant (installation contexts share one allocation); 4 background jobs per installation |
| Rate | 100 intake attempts/s per allocation, burst 200; 20% capacity reserved for critical work |
| Reports | 366 days, 3 dimensions, 1,000 cells per page |
| Capacity | Warn at 70% or oldest controlled claim 30 s; refuse non-critical at 85%; never admit beyond safe durable capacity |

**Supported workload**, on real PostgreSQL: 50 accepted assertions/s for 15 minutes over 10 streams with 16 callers and 4 KiB payloads, p95 ≤ 250 ms and p99 ≤ 1 s; at least 1,000,000 retained records over two tenants with 8 concurrent queries, p95 ≤ 500 ms and detail ≤ 250 ms; 10,000 records verified in 15 s and exported in 30 s; intake at least 40/s and p95 ≤ 500 ms during one verification and one export; recovery point ≤ 5 minutes and recovery time ≤ 30 minutes.

**Caching** is optional and only for public definitions, authorised derived counts and short-lived plans, keyed by full scope, source, audience, purpose, permission and policy revision and data revision, with a 60-second default. Never cache sensitive evidence, approvals, receipts, verification results or keys in shared or client caches.

### Producer relay

```ts
type Claim<E> = { claimId: Id; event: E; assertion: AuditAssertion }
interface SourceOutbox<E> {
  claim(): Promise<Claim<E> | null>
  checkpoint(claimId: Id, receipt: AuditReceipt & { status: 'accepted' }): Promise<{ status: 'recorded' | 'unknown' }>
}
type RelayResult =
  | { status: 'idle' }
  | { status: 'unavailable' | 'rejected' | 'uncertain'; code: string }
  | { status: 'pending' | 'checkpointed' | 'checkpoint-uncertain'; receipt: AuditReceipt }
function createAuditRelay<E>(o: { audit: Pick<Audit<E>, 'submit'>; source: SourceOutbox<E> }): { runOne(): Promise<RelayResult> }
function createAuditIntake<E, C>(o: { audit: Pick<Audit<E>, 'submit'>; resolveClaim(claim: C): Promise<{ event: E; assertion: AuditAssertion } | null> }): (claim: C) => Promise<AuditReceipt>

interface ControlEvidence {                            // a source's control-evidence relay record
  controlId: Uuid; tenantId: Id; actorId: Id; action: Code; targetId: Id
  reason: string; policyRevision: string; occurredAt: string; clockEvidence: string
}
type ControlReceipt = { state: 'accepted'; receiptId: Id } | { state: 'pending' | 'unknown' | 'refused' }
function createAuditControlIntake<E>(o: { audit: Pick<Audit<E>, 'submit'>; source: Id; resolveEvent(evidence: ControlEvidence): Promise<E | null> }): { accept(evidence: ControlEvidence): Promise<ControlReceipt> }
```

The source owns its outbox. Only an `accepted` receipt may be checkpointed; keep the claim and the assertion unchanged otherwise. Transport acknowledgement is not custody.

`createAuditControlIntake` satisfies the Message Queue control-evidence intake port (`source: 'message-queue'`) without depending on that package. `resolveEvent` binds the producer; a missing event, or a producer whose `source`, `tenantId` or `subjectId` differs from the evidence, gives `refused`. The host registers one definition per relayed action.

| Assertion | From the evidence |
|---|---|
| `sourceEventId` | `controlId` |
| `type`, `action`; `version` | `<source>.<action>`; 1 |
| `target` | `{ owner: <source>, type: '<source>.control-target', id: targetId }` |
| `outcome` | `committed` |
| `occurrenceTime`, `observationTime` | `occurredAt` as a canonical `Instant` |
| `facts` | `reason` (string, at most 2,000 characters), `policyRevision`, `clockEvidence` |

Receipts map as: `accepted`, including a duplicate, to `accepted` with `receiptId` = `evidenceId`; `rejected` to `refused`; `uncertain` to `unknown`; `unavailable` to `pending`.

### Events

```ts
interface AuditEvent {
  eventId: Uuid; source: 'audit'; type: `audit.${string}`; version: 1; scope: Scope
  sourceRevision: Revision; effectiveAt: TimeObservation; recordedAt: TimeObservation
  correlationId?: Id; causationId?: Id; data: Record<string, string | number | boolean>
}
type OutboxClaim = { claimId: Id; fence: Id; event: AuditEvent; digest: Digest; attempt: number; expiresAt: Instant }
```

| Type (`audit.` prefix) | `data` |
|---|---|
| `custody.accepted`, `custody.disposition_changed` | `evidenceId`, `disposition`, `revision` |
| `definition.changed`, `policy.applied` | `definitionId`, `revision`, `outcome` |
| `coverage.changed`, `integrity.checked` | `verificationId` or `checkpointId`, `cutoff`, `status`, `count` |
| `review.changed`, `hold.changed` | `reviewId` or `holdId`, `revision`, `state` |
| `exchange.changed`, `authority.changed` | `exchangeId`, `status`, `partitionRef` |
| `job.changed`, `recovery.changed` | `jobId`, `kind`, `status`, `checked` |
| `exception.raised`, `exception.resolved` | `exceptionRef`, `reason`, `state` |

Delivery is at least once, ordered per stream where causal, with a stable `eventId`; consumers deduplicate. Events carry no evidence content, actor secrets or broad personal data, and are never authority. Expired replay history is reported; reconcile through the public queries.

### Diagnostics and self-accountability

```ts
interface AuditDiagnosticSignal {            // a subset of Logging's DiagnosticInput; the host adds its policy references
  version: 1; eventId: Uuid; code: `audit.${string}`; severity: 'debug' | 'info' | 'warn' | 'error' | 'fatal'
  occurrenceTime: Instant; context: { operation: Code }; correlationId?: Id; category: Code
  attributes?: Record<string, number | boolean | string>
}
```

| Code (`audit.` prefix) | Severity |
|---|---|
| `lifecycle.started`, `lifecycle.ready`, `lifecycle.stopped`, `recovery.completed`, `job.completed`, `job.cancelled` | info |
| `intake.rejected`, `producer.untrusted`, `access.denied`, `capacity.throttled`, `capacity.pressure`, `verification.unavailable`, `coverage.gap`, `source.stalled`, `retention.refused`, `policy.conflict`, `approval.invalid`, `job.overdue`, `diagnostic.handoff_unavailable` | warn |
| `lifecycle.failed`, `migration.failed`, `configuration.invalid`, `intake.uncertain`, `persistence.failed`, `provider.timeout`, `integrity.failed`, `key.compromised`, `reconciliation.failed`, `recovery.required`, `recovery.failed`, `retention.failed`, `exchange.failed`, `witness.failed`, `exchange.uncertain`, `witness.uncertain`, `outbox.failed`, `job.failed` | error |
| `capacity.exhausted`, `control.unavailable` | fatal |

Signals are bounded and never block or undo custody, carry payloads or recurse. A collector maps them to Logging's non-blocking `submit`, not a durable submission on the custody path.

Audit records its own significant actions in a separately protected control history of family 14, without calling its public intake: `audit.control.` `bootstrap`, `authority_assigned`, `authority_revoked`, `recovery`, `access`, `disclosure`, `export`, `denied`, `definition_changed`, `policy_changed`, `profile_changed`, `key_changed`, `verification`, `coverage`, `anchor`, `attestation`, `review_changed`, `hold_changed`, `disposition`, `import`, `exchange`, `authority_transfer`, `capture_failure`, `integrity_failure`, `control_failure`, `recovery_gap`. Protected reads, exports and control changes commit this evidence before returning. At installation, initial authority is recorded through ordinary registered intake by the bootstrap workload at the authority establishment stage; there is no public bootstrap endpoint.

### Errors

The catalogue conforms to Error Normalisation schema 1: `source: 'audit'`, `revision: '1'`, one definition per row with `inputCode` `AUDIT_<SUFFIX>`, `code` `audit.<suffix in lower case>` and `messageKey` `audit.error.<suffix in lower case>`. `AUDIT_ACCEPTED` and `AUDIT_DUPLICATE` are success codes, not errors. Severity: I info, W warning, E error, C critical. Retry: N no, Y conditional (after reauthorisation, correction or reconciliation of the same identity), U unknown.

| Category | Suffix (severity, retry) |
|---|---|
| `invalid` | INVALID_COMPOSITION (E,N), INVALID_BASELINE (E,N), INVALID_DEFINITION (W,N), DEFINITION_CONSTRAINT (W,N), EFFECTIVE_TIME_PAST (W,N), INVALID_ASSERTION (W,N), UNSUPPORTED_DEFINITION (W,N), INVALID_QUERY (W,N), INVALID_CONTROL (W,N), INVALID_SCHEMA_VERSION (W,N), INVALID_PACKAGE (W,N) |
| `unauthenticated` | UNAUTHENTICATED (W,Y) |
| `forbidden` | BASELINE_UNSATISFIED (C,N), UNTRUSTED_PRODUCER (W,N), DENIED (W,N), INSUFFICIENT_ASSURANCE (W,Y), APPROVAL_REQUIRED (W,Y), APPROVAL_INVALID (W,N), POLICY_REQUIRED (E,Y), KEY_COMPROMISED (C,N), EXTERNAL_ASSERTION_UNTRUSTED (W,N) |
| `not_found` | EVIDENCE_NOT_FOUND (I,N), HOLD_NOT_FOUND (I,N), REVIEW_NOT_FOUND (I,N), JOB_NOT_FOUND (I,N) |
| `conflict` | DUPLICATE_DEFINITION (W,N), DEFINITION_RETIRED (W,N), DEFINITION_REVISION_CONFLICT (W,Y), POLICY_CONFLICT (E,Y), IDEMPOTENCY_CONFLICT (W,N), SEQUENCE_CONFLICT (W,N), EXTERNAL_IDENTITY_CONFLICT (W,N), ANCHOR_INTENT_CONFLICT (W,N), HOLD_RELEASED (I,N), EVIDENCE_DISPOSED (I,N), REVIEW_CLOSED (W,Y), PRESERVATION_HOLD (W,Y), RETENTION_NOT_ELIGIBLE (I,Y), INTEGRITY_FAILED (C,N), COVERAGE_INCOMPLETE (W,Y), EXTERNAL_UNVERIFIED (E,Y), AUTHORITY_CONFLICT (C,N), JOB_CONFLICT (W,Y), JOB_CANCELLED (I,N) |
| `throttled` | RATE_LIMITED (W,Y) |
| `unavailable` | POLICY_UNAVAILABLE (E,Y), RESIDUAL_ERASURE_UNAVAILABLE (E,Y), ATTACHMENT_UNAVAILABLE (W,Y), TIME_UNAVAILABLE (E,Y), CAPACITY_EXHAUSTED (C,Y), SEQUENCE_EXHAUSTED (C,N), JOURNAL_EXHAUSTED (C,N), CONTROL_EXHAUSTED (C,N), UNAVAILABLE (E,Y), CUSTODY_UNCERTAIN (E,Y), CONTROL_UNCERTAIN (C,Y), VERIFICATION_UNAVAILABLE (E,Y), CRYPTOGRAPHIC_UNAVAILABLE (C,Y), WITNESS_UNAVAILABLE (E,Y), WITNESS_UNCERTAIN (E,Y), EXTERNAL_UNAVAILABLE (E,Y), EXTERNAL_UNCERTAIN (E,Y), TIMEOUT (E,Y), RECOVERY_REQUIRED (C,Y) |
| `internal` | INTERNAL (E,U) |
| `unclassified` | UNKNOWN (E,U) |

Validation, denial and precondition failures are `not_committed` unless the original receipt is returned. Capacity, provider and time failures before a known commit are `not_committed`; an ambiguous commit or external effect is `uncertain`. Unknown codes project to a generic unclassified error.

## Permissions

Distinct grants, not role names; `+` requires all. Every permission is denied unless the current decision allows it. Producer rights give no review rights; review rights give no export, policy or disposition rights. Parent tenancy, group membership, administrator title, being the recorded actor or creator, and infrastructure access give nothing.

`auditPermissions[permission]` is `{ name, resourceType, risk, effect }`, where `name` is the registration form `<resource>:<action>`: the permission with its last dot replaced by a colon.

| Permission | Registration name | Risk | Guards |
|---|---|---|---|
| `audit.submit` | `audit:submit` | medium, service | `submit`, `submitBatch`, `reconcileReceipt` for a registered source |
| `audit.checkpoint` | `audit:checkpoint` | medium, service | `recordCheckpoint` by the authoritative source |
| `audit.worker` | `audit:worker` | medium, service | `runWork`, outbox; plus the underlying permission |
| `audit.catalogue` | `audit:catalogue` | high | `catalogue` |
| `audit.policy.read` | `audit.policy:read` | high | `getPolicy` |
| `audit.definition.change` | `audit.definition:change` | critical | `changeDefinition` |
| `audit.query` | `audit:query` | high | `query` |
| `audit.resource.query` | `audit.resource:query` | high | `resourceQuery`, that target only |
| `audit.detail` | `audit:detail` | high | `detail` |
| `audit.verify` | `audit:verify` | high | `verify` |
| `audit.anchor` | `audit:anchor` | high | `anchor` |
| `audit.anchor.verify` | `audit.anchor:verify` | high | `verifyAnchor` |
| `audit.coverage` | `audit:coverage` | high | `coverage` |
| `audit.review` | `audit:review` | high | `openReview`, `recordReview` |
| `audit.review.read` | `audit.review:read` | high | `review`, `getReview` |
| `audit.preserve` | `audit:preserve` | critical | `hold`, `release` |
| `audit.preserve.read` | `audit.preserve:read` | high | `listHolds` |
| `audit.dispose` | `audit:dispose` | critical | `dispose`; `retention` by a human caller |
| `audit.disposition.read` | `audit.disposition:read` | high | `listDispositions` |
| `audit.retention.run` | `audit.retention:run` | high, service | `retention`, under an approved disposition authority |
| `audit.export` | `audit:export` | critical | `exportEvidence`, `getExport` |
| `audit.import` | `audit:import` | high | `importEvidence` with `audit.exchange` |
| `audit.exchange` | `audit:exchange` | critical | `exchange`, `importEvidence`, `activateAuthority` |
| `audit.exchange.read` | `audit.exchange:read` | high | `exchanges` |
| `audit.authority.change` | `audit.authority:change` | critical | `activateAuthority` with `audit.exchange` |
| `audit.attest` | `audit:attest` | high | `attest` |
| `audit.health` | `audit:health` | high | `health` |
| `audit.report.read` | `audit.report:read` | high | `getReport`; with `audit.report.export`, report export |
| `audit.report.export` | `audit.report:export` | critical | `exportReport`, `getReportExport` |
| `audit.job.read` | `audit.job:read` | high | `getJob`, `listJobs` |
| `audit.job.control` | `audit.job:control` | high | `cancelJob`, `retryJob`; plus the underlying permission |
| `audit.control.read` | `audit.control:read` | high | `readControlHistory` |

Protected reads, verification and administration need at least AAL2 for people. Export, disposition, authority activation and protected baseline or key changes need phishing-resistant AAL2 within 900 seconds, or stricter policy, plus approval where required. Services need authenticated scoped workload authority; human assurance is never fabricated for them. Approvals bind to the exact operation, scope, request, revision and inputs.

## Screens

Optional. Headless operation is complete without them. Disable by omitting the Nuxt layer, or set `audit: { presentation: false }`; `audit.pages.enabled: false` keeps components only; `audit.pages.paths` moves pages, keeping their parameters. Default base path `/audit`.

```ts
export default defineNuxtConfig({ extends: ['@nuxt-layers/ui', '@nuxt-layers/theme-manager', '@nuxt-layers/audit/nuxt'] })
```

| Page, default path | Component | Shows and does | Operations |
|---|---|---|---|
| Overview `/audit` | `AuditOverview` | Scope and source selector, readiness, counts, backlog, integrity, coverage, holds, reviews, jobs, exceptions | `health`, `catalogue`, `coverage`, `getReport`, `listJobs` |
| Evidence `/audit/evidence` | `AuditEvidenceList` | Filtered timeline, stable sort and paging, export selection | `query`, `resourceQuery` |
| Detail `/audit/evidence/:id` | `AuditEvidenceDetail` | Assertion, provenance, all times and quality, commitments, links, removed fields marked | `detail`, `review`, `listHolds` |
| Integrity `/audit/integrity` | `AuditIntegrity` | Ranges, gaps, witness, limitations, progress | `verify`, `coverage`, `anchor`, `verifyAnchor`, `attest` |
| Definitions `/audit/definitions` | `AuditDefinitions` | Catalogue, history, policy, staged changes with impact | `catalogue`, `changeDefinition`, `getPolicy` |
| Reviews `/audit/reviews`, `/audit/reviews/:id` | `AuditReviews`, `AuditReviewDetail` | Open, assign, annotate, dispute, find, close, reopen | `openReview`, `recordReview`, `review`, `getReview` |
| Preservation `/audit/retention` | `AuditRetention` | Eligible, held, overdue; impact preview, confirmation, per-item results, backup status | `hold`, `release`, `listHolds`, `dispose`, `listDispositions` |
| Portability `/audit/portability` | `AuditPortability` | Export, download, import receipts, exchanges, activation when enabled | `exportEvidence`, `getExport`, `importEvidence`, `exchange`, `exchanges`, `activateAuthority`, `attest` |
| Operations `/audit/operations` | `AuditOperations` | Health, control history, capacity, jobs | `health`, `readControlHistory`, `listJobs`, `getJob`, `cancelJob`, `retryJob`, `getReport` |
| Reports `/audit/reports` | `AuditReports` | Measures, filters, totals, denominators, suppression, export | `getReport`, `exportReport`, `getReportExport` |

Every component takes `client: ReturnType<typeof createAuditClient>`, `selection: ScopeSelection`, `purpose: Code` and optional `locale`, `timeZone`; detail components also take `id: Uuid`. It emits `navigate` with `{ page, id? }` and `scope-change` with a `ScopeSelection`. No slots are public.

`AuditOperator` remains as a single-component compatibility surface: props `sources: { id, label }[]`, `purpose`, `invoke(request): Promise<OperatorResult>`, optional `allowCommands` (default `false`), `locale`, `timeZone`, `messages`. `@nuxt-layers/audit/operator-server` is its server bridge and registers no route.

```ts
function createAuditOperator<E>(input: {
  audit: Audit<E>
  allow(event: E, request: OperatorRequest & { mode: 'read' | 'command' }): boolean | Promise<boolean>
}): (event: E, request: OperatorRequest) => Promise<OperatorResult>

function createAuditOperatorHttp<E>(input: {
  operator(event: E, request: OperatorRequest): Promise<OperatorResult>
  guard(event: E): void | Promise<void>                        // throws to refuse the session or origin
  getHeader(event: E, name: string): string | undefined
  readRawBody(event: E, maxBytes: number): string | undefined | Promise<string | undefined>   // enforces maxBytes while reading
}): (event: E) => Promise<{ statusCode: 200 | 400 | 413 | 415; body: OperatorResult }>

type OperatorRequest = { operation: OperatorOperation; input: Record<string, string | number | boolean | null> & { source: Id } }
type OperatorOperation =
  | 'health' | 'query' | 'detail' | 'verify' | 'coverage' | 'catalogue' | 'review' | 'exchanges' | 'verifyAnchor'   // read
  | 'record' | 'attest' | 'exportEvidence' | 'changeDefinition' | 'anchor' | 'exchange' | 'importEvidence'          // command
type OperatorResult =
  | { status: 'rejected' | 'unavailable'; code: string }
  | Awaited<ReturnType<Audit<unknown>[Exclude<OperatorOperation, 'record'>]>>
```

- The bridge follows the composed surface: given a version 0 service it keeps the [earlier](#earlier-surface) request and result types, including `retention`. The rules below apply to version 1.
- A request has exactly `operation` and `input`. `input` is flat: `source` plus the scalar fields of the operation, its command and its payload. `health`, `verify` and `coverage` accept `source` alone; the bridge uses purpose `audit.operator` and its own `requestId`. `record` maps by `kind` as in [Earlier names](#earlier-names). `retention` is not offered.
- The bridge copies and freezes `input` before calling `allow`, then executes exactly that copy. `allow` must bind audience, scope, purpose and request security, and never replaces Audit's own decision.
- Bridge codes: `AUDIT_INVALID_OPERATOR_REQUEST`, `AUDIT_DENIED` (also when `allow` throws), `AUDIT_UNAVAILABLE`. Composition throws `TypeError` `AUDIT_INVALID_OPERATOR` or `AUDIT_INVALID_OPERATOR_HTTP`.
- The transport runs `guard` before reading the body. It requires `Content-Type: application/json` (415 `AUDIT_JSON_REQUIRED`) and a `Content-Length` of 1–16,384 equal to the bytes read (413 `AUDIT_BODY_LIMIT`), and refuses unreadable or malformed JSON (400 `AUDIT_INVALID_BODY`). Operator results, including refusals, return 200. No exception detail is returned. The host sends `no-store` and framing protection and owns CSRF.

Styling uses Theme Manager's public vocabulary and UI components only. Messages use the `audit.view.*`, `audit.status.*`, `audit.validation.*`, `audit.confirm.*`, `audit.error.*` and `audit.event.*` key families; en-GB is complete and the fallback; BCP 47 and right-to-left are supported; evidence values and source codes are never translated; original UTC and time quality stay visible. Help topics: `audit.overview`, `audit.evidence`, `audit.integrity`, `audit.definitions`, `audit.review`, `audit.retention`, `audit.portability`, `audit.operations`, `audit.reports`, `audit.capture`, `audit.integration`.

## Headless surface

The service, HTTP handler, client, relay and tasks above need no Nuxt or GUI. A screen a consumer draws itself must still:

- take identity, scope and permission only from the server; it decides nothing;
- show only permitted actions and data, and reauthorise deep links and downloads;
- distinguish loading, empty, unavailable, denied, partial, uncertain, conflict and confirmed success;
- never show unmeasured or unchecked as zero, healthy or verified;
- offer reconciliation, not a duplicate action, after an uncertain result;
- confirm consequential actions with scope, effect and limitations, and use the designated procedure interface for approval;
- clear forms, cancel uncommitted actions and discard late results on scope change or revocation;
- keep evidence out of browser storage, shared caches and server-rendered state shared between requests, and send `no-store` and framing protection;
- meet WCAG 2.2 AA with keyboard and assistive technology, visible focus, reflow, and status not shown by colour alone.

## You will hit this

- Identifiers are 1–128 ASCII characters. Use opaque identifiers, never names, email addresses or tokens. Identifiers, digests and times may still be personal data.
- Stable `sourceEventId` and definitions are essential: a changed assertion under the same identity is refused, never overwritten.
- `sourceSequence` is unique per stream and does not prove complete emission. Coverage needs a checkpoint.
- Time without separate assurance evidence is `unknown`. Where policy requires verified time, intake, retention, expiry and proof are refused.
- Holding a role elsewhere does not let you read evidence; each Audit permission is granted explicitly, and wildcard roles must not cover high or critical ones.
- Denied, hidden and absent records look the same.
- `audit.health` counts that are absent were not measured.
- Required providers are never replaced by defaults, fixtures or in-memory stores.
- Content removed by disposition leaves integrity `incomplete`, not `verified`, for that content.

## Conformance and compatibility

### Contract substitute

```ts
import { createAuditSubstitute } from '@nuxt-layers/audit/testing'
function createAuditSubstitute<E>(options: Omit<AuditOptions<E>, 'pool'> & {
  test: true
  faults?: (operation: string) => 'none' | 'unavailable' | 'uncertain-committed' | 'uncertain-not-committed' | 'timeout'
}): Audit<E> & { reset(): void }
```

The substitute keeps state in memory and throws unless `test: true` and the runtime is not in production mode. It takes the same ports, so tests supply their own fixed clock and decisions. It must reproduce: validation and limits; the decision before every protected operation; scope isolation and indistinguishable absence; definitions and baseline; duplicate, conflict and sequence behaviour; receipts; every state transition; holds blocking disposal; cursors and cutoffs; self-accountability ordering; error codes, outcomes and HTTP mapping (through `createAuditHttpHandler`); events and at-least-once redelivery; and each injected fault. It never claims durability, verified time, witness assurance or performance: verification reports the limitation code `substitute`. It is not a second contract and grants no production bypass. A consumer's own substitute must follow this section too.

### Versioning

Semantic versioning of the package; the capability contract version is 1, and version 0 is the [earlier surface](#earlier-surface). Removing or renaming a member, changing its meaning or shape, adding a required input or port, or narrowing accepted input is breaking. Envelope `schemaVersion`, definition version, policy revision, proof profile, export `formatVersion` and error catalogue revision are versioned separately; unknown versions are refused without coercion. Accepted evidence keeps its original representation, profile and meaning across upgrades; migration adds a linked new commitment and never rewrites history. Deprecations are announced here with their replacement before removal.

### Acceptance

A conforming implementation demonstrates, with real PostgreSQL and conforming providers: every operation and HTTP mapping with equivalent typed and HTTP effects; all fourteen families and refusal of unsafe downgrades; capture tiers, duplicates, conflicts and ambiguous commits; detection of alteration, deletion, gaps and rollback without false verification; holds, disposition, restoration and residual limits; refusal of spoofed producers, revoked authority and cross-scope access across two tenants, parent and child tenancy, two groups and a multi-account person; review, derived views and cache invalidation; portability and import identity; control evidence without recursion; scheduled work interruption and retry; the supported workload; a headless consumer within the composition limit; and, when selected, accessible screens, localisation and help. Fixtures and this substitute are not acceptance evidence.

### Earlier surface

The surface published before this contract (version 0) stays supported, unchanged: every entry point above that it used, the names and shapes below, its codes, its operator component and bridge, and its records. A composition without `installationId` behaves exactly as before. It is deprecated: removal needs an approved later major version after its consumers have migrated. New consumers use version 1. Migrations only add, so version 0 keeps working on a migrated database.

```ts
declare namespace AuditV0 {
  type Caller = {tenantId:string; subjectId:string|null; assurance:unknown}
  type Producer = Caller & {source:string; actorKind:'human'|'service'|'delegated'|'automated'|'anonymous'|'unknown'; assuranceRef?:string}
  type Resource = {tenantId:string;type:'audit.stream';id:string;purpose?:string}|{tenantId:string;type:'audit.resource';id:string;source:string;targetType:string;purpose:string}
  type Action = 'audit.submit'|'audit.query'|'audit.verify'|'audit.checkpoint'|'audit.preserve'|'audit.review'|'audit.review.read'|'audit.coverage'|'audit.health'|'audit.attest'|'audit.export'|'audit.dispose'|'audit.catalogue'|'audit.detail'|'audit.definition.change'|'audit.resource.query'|'audit.retention.run'|'audit.anchor'|'audit.anchor.verify'|'audit.exchange'|'audit.import'|'audit.exchange.read'
  type CaptureTier = 'standard'|'controlled'|'critical'
  type Outcome = 'attempted'|'denied'|'authorised'|'committed'|'failed'|'compensated'|'reversed'|'cancelled'|'unconfirmed'|'pending'
  type Definition = {source:string;type:string;version:number;policyRevision:string;retentionClass:string;captureTier:CaptureTier;family:number;purpose:string;sensitivity:string;allowedOutcomes:readonly Outcome[];allowedActors:readonly Producer['actorKind'][];initiallyActive?:boolean}
  type Assertion = {sourceEventId:string;type:string;version:number;targetType:string;targetId:string;outcome:Outcome;occurrenceTime:string;observationTime:string;correlation?:string;sourceSequence?:number}
  interface Pool {connect():Promise<{query(text:string,values?:any[]):Promise<{rows:any[]}>;release():void}>}
  interface Options<E> {
   pool:Pool
   resolveCaller(event:E):Caller|null|Promise<Caller|null>
   resolveProducer(event:E):Producer|null|Promise<Producer|null>
   decide(caller:Caller,action:Action,resource:Resource):{allowed:boolean;reason:string}|Promise<{allowed:boolean;reason:string}>
   definitions:readonly Definition[]
   requiredDefinitions:readonly {source:string;type:string;version:number;minimumTier:CaptureTier}[]
   admit(input:{producer:Producer;definition:Definition;assertion:Assertion;receiptTime:string}):{allowed:boolean;reference:string;region:string;retainUntil:string;requireQualifiedTime:boolean}|Promise<{allowed:boolean;reference:string;region:string;retainUntil:string;requireQualifiedTime:boolean}>
   readTime?:()=>{time:string;quality:'qualified'|'degraded'|'unknown';reference?:string}|Promise<{time:string;quality:'qualified'|'degraded'|'unknown';reference?:string}>
   approveGovernance?:(input:{event:E;caller:Caller;request:DefinitionChange|ExchangeRequest})=>{allowed:boolean;reference:string}|Promise<{allowed:boolean;reference:string}>
   witness?:WitnessPort
   externalCustody?:ExternalCustodyPort
   now?:()=>Date
   approveLifecycle?:(input:{event:E;caller:Caller;source:string;request:LifecycleRequest})=>Promise<{allowed:boolean;reference:string;eligibleAt?:string;dispositionReference?:string;residualMetadataAllowed?:boolean}>|{allowed:boolean;reference:string;eligibleAt?:string;dispositionReference?:string;residualMetadataAllowed?:boolean}
  }
  type Failure = {status:'rejected'|'uncertain'|'unavailable';code:string}
  type Receipt = Failure | {status:'accepted';code:'AUDIT_ACCEPTED'|'AUDIT_DUPLICATE';evidenceId:string;receivedAt:string;duplicate:boolean;disposition:'retained'|'disposed'}
  type Query = {source:string;after?:number;limit?:number}
  type EvidenceSummary = {sequence:number;evidenceId:string;receivedAt:string} & ({disposition:'disposed'}|{disposition:'retained';type:string;version:number;outcome:Outcome;occurrenceTime:string;captureTier:CaptureTier;receiptTimeQuality:'qualified'|'degraded'|'unknown';classification:'native-assertion'|'external-assertion'})
  type QueryResult = Failure | {status:'ok';records:EvidenceSummary[];next:number|null;disclosure:'minimised'}
  type Verification = Failure | {status:'verified'|'failed'|'unknown'|'incomplete';disposed?:number;coverage:'unknown';checked?:number;headHash?:string;assurance?:'database-local-chain-only';reason?:string}
  interface Audit<E> {
   submit(event:E,input:Assertion):Promise<Receipt>
   query(event:E,request:EvidenceQuery):Promise<QueryResult>
   verify(event:E,source:string):Promise<Verification>
   record(event:E,request:LifecycleRequest):Promise<LifecycleReceipt>
   review(event:E,request:Query):Promise<ReviewResult>
   coverage(event:E,source:string):Promise<CoverageResult>
   health(event:E,source:string):Promise<HealthResult>
   attest(event:E,request:{source:string;purpose:string}):Promise<AttestationResult>
   exportEvidence(event:E,request:Query&{purpose:string}):Promise<ExportResult>
   catalogue(event:E,request:{source:string;purpose:string}):Promise<CatalogueResult>
   detail(event:E,request:{source:string;purpose:string;evidenceId:string}):Promise<DetailResult>
   changeDefinition(event:E,request:DefinitionChange):Promise<LifecycleReceipt>
   resourceQuery(event:E,request:ResourceQuery):Promise<QueryResult>
   retention(event:E,request:Query&{purpose:string}):Promise<RetentionResult>
   anchor(event:E,request:AnchorRequest):Promise<AnchorResult>
   verifyAnchor(event:E,request:{source:string;purpose:string}):Promise<AnchorVerification>
   exchange(event:E,request:ExchangeRequest):Promise<ExchangeResult>
   importEvidence(event:E,request:Omit<ExchangeRequest,'direction'>):Promise<ImportResult>
   exchanges(event:E,request:{source:string;purpose:string;limit?:number}):Promise<ExchangeHistory>
  }
  function createAudit<E>(options:Options<E>):Audit<E>

  type LifecycleRequest = {source:string;requestId:string;reason:string} & ({kind:'checkpoint';first:number;last:number;reference?:never}|{kind:'annotation'|'dispute'|'finding'|'hold'|'release'|'dispose';reference:string;first?:never;last?:never})
  type LifecycleReceipt = Failure | {status:'accepted';entryId:string;recordedAt:string;duplicate:boolean}
  type ReviewResult = Failure | {status:'ok';records:{sequence:number;entryId:string;kind:LifecycleRequest['kind']|'definition';body:(string|number|null)[];recordedAt:string}[];next:number|null}
  type JournalVerification = {status:'verified'|'failed'|'unknown';checked?:number;headHash?:string;assurance?:'database-local-chain-only';reason?:string}
  type CoverageResult = Failure | {status:'unknown';reason:string;journal?:JournalVerification} | {status:'covered'|'incomplete';checkpointId:string;first:number;last:number;gaps:{first:number;last:number}[];journal:JournalVerification;limitation:string}
  type HealthResult = Failure | {status:'observed';accepted:number;activeHolds:number;definitions:number;integrity:'not-checked';coverage:'not-checked'}

  type AttestationResult = Failure | {status:'recorded';statement:{id:string;source:string;purpose:string;recordedAt:string;evidence:Verification;controls:JournalVerification;assurance:'database-local-chain-only';limitations:string[]};hash:string}
  type ExportResult = Failure | {status:'ok';manifest:{schemaVersion:1;source:string;purpose:string;recordedAt:string;after:number;cutoff:number;headHash:string|null;next:number|null;disclosure:'minimised';limitation:string};records:(EvidenceSummary&{recordHash:string})[];digest:string}

  type EvidenceQuery = Query & {purpose:string;type?:string;outcome?:Outcome;targetType?:string;targetId?:string;actorId?:string;from?:string;to?:string}
  type CatalogueResult = Failure | {status:'ok';records:(Definition&{baseline:CaptureTier|null})[];limitation:string}
  type DetailResult = Failure | {status:'ok';evidence:EvidenceSummary&{recordHash:string};provenance: null | {source:string;subjectId:string|null;actorKind:Producer['actorKind'];assuranceRef:string|null;sourceEventId:string;targetType:string;targetId:string;observationTime:string;correlation:string|null;sourceSequence:number|null;policyRevision:string;retentionClass:string;retentionPolicyRef:string|null;retainUntil:string|null;regionRef:string|null;timeReference:string|null;family:number|null;purpose:string|null;sensitivity:string|null;external:{provider:string;reference:string;packageDigest:string;requestId:string}|null}}

  type DefinitionChange={source:string;purpose:string;requestId:string;type:string;version:number;operation:'activate'|'retire';effectiveAt:string}
  type ResourceQuery=Query&{purpose:string;targetType:string;targetId:string}
  type RetentionResult=Failure|{status:'observed';asOf:string;results:{evidenceId:string;status:string;code:string|null}[];next:number|null}
  type AnchorRequest={source:string;purpose:string;requestId:string}
  type AnchorHead={kind:'evidence'|'journal'|'controls';sequence:number;hash:string}
  type AnchorStatement={tenantId:string;source:string;requestId:string;purpose:string;actor:string;heads:AnchorHead[];evidence:'verified'|'incomplete'}
  type ProviderReceipt={reference:string;digest:string;observedAt:string}
  interface WitnessPort {publish(input:{statement:AnchorStatement;digest:string}):Promise<ProviderReceipt>;latest(scope:{tenantId:string;source:string}):Promise<(ProviderReceipt&{verified:boolean;requestId:string})|null>}
  type AnchorResult=Failure|{status:'witnessed';reference:string;digest:string;heads:AnchorHead[]}
  type AnchorVerification=Failure|{status:'unknown'|'failed';reason:string}|{status:'verified-prefix';reference:string;heads:AnchorHead[];evidence:'verified'|'incomplete';limitation:string}
  type ExchangeRequest={source:string;purpose:string;requestId:string;direction:'import'|'export'|'transfer-proposal';provider:string;packageDigest:string;reference:string}
  interface ExternalCustodyPort {exchange(input:ExchangeRequest&{tenantId:string;actor:string;approval:string}):Promise<ProviderReceipt&{verified:boolean}>;readAssertion?(input:{tenantId:string;source:string;provider:string;reference:string;packageDigest:string}):Promise<{verified:boolean;digest:string;assertion:Assertion}>}
  type ExchangeResult=Failure|{status:'receipt-verified';reference:string;digest:string;classification:'external-assertion-reference'|'external-custody-receipt';authority:'unchanged'}

  type ImportResult=Failure|{status:'import-observed';externalReceipt:Extract<ExchangeResult,{status:'receipt-verified'}>;localReceipt:Receipt;classification:'external-assertion';authority:'unchanged'}
  type ExchangeHistory=Failure|{status:'ok';records:{requestId:string;kind:string;status:'receipt-recorded'|'pending-or-uncertain';reference:string|null;digest:string|null;observedAt:string|null}[];truncated:boolean}
  type Claim<E>={claimId:string;event:E;assertion:Assertion}
  interface SourceOutbox<E>{claim():Promise<Claim<E>|null>;checkpoint(claimId:string,receipt:Extract<Receipt,{status:'accepted'}>):Promise<{status:'recorded'|'unknown'}>}
  type RelayResult={status:'idle'}|{status:'unavailable'|'rejected'|'uncertain';code:string}|{status:'pending'|'checkpointed'|'checkpoint-uncertain';receipt:Receipt}
  function createAuditRelay<E>(options:{audit:Pick<Audit<E>,'submit'>;source:SourceOutbox<E>}):{runOne():Promise<RelayResult>}
  function createAuditIntake<E,C>(options:{audit:Pick<Audit<E>,'submit'>;resolveClaim(claim:C):Promise<{event:E;assertion:Assertion}|null>}):(claim:C)=>Promise<Receipt>
  type Scope={source:string;purpose:string}
  type OperatorRequest=
   | {operation:'health'|'verify'|'coverage';input:{source:string}}
   | {operation:'query';input:EvidenceQuery}
   | {operation:'detail';input:Scope&{evidenceId:string}}
   | {operation:'catalogue'|'attest'|'verifyAnchor';input:Scope}
   | {operation:'review';input:Query}
   | {operation:'exchanges';input:Scope&{limit?:number}}
   | {operation:'record';input:LifecycleRequest}
   | {operation:'exportEvidence'|'retention';input:Query&Scope}
   | {operation:'changeDefinition';input:DefinitionChange}
   | {operation:'anchor';input:AnchorRequest}
   | {operation:'exchange';input:ExchangeRequest}
   | {operation:'importEvidence';input:Omit<ExchangeRequest,'direction'>}
  type OperatorResult=Awaited<ReturnType<Audit<unknown>[OperatorRequest['operation']]>>

  function createAuditOperator<E>(input:{audit:Audit<E>;allow(event:E,request:OperatorRequest&{mode:'read'|'command'}):boolean|Promise<boolean>}):(event:E,request:OperatorRequest)=>Promise<OperatorResult>

  /** Host guard throws on denied session/origin; readRawBody must enforce maxBytes during transport reading. */
  function createAuditOperatorHttp<E>(input:{operator(event:E,request:OperatorRequest):Promise<OperatorResult>;guard(event:E):void|Promise<void>;getHeader(event:E,name:string):string|undefined;readRawBody(event:E,maxBytes:number):string|undefined|Promise<string|undefined>}):(event:E)=>Promise<{statusCode:200|400|413|415;body:OperatorResult}>
}
```

`migrateAudit` from `./migrate` serves both surfaces. Version 0 keeps these codes with their present meaning: `AUDIT_ACCEPTED`, `AUDIT_ANCHOR_INTENT_CONFLICT`, `AUDIT_APPROVAL_REQUIRED`, `AUDIT_BASELINE_UNSATISFIED`, `AUDIT_BODY_LIMIT`, `AUDIT_CONTROL_EXHAUSTED`, `AUDIT_CONTROL_UNCERTAIN`, `AUDIT_CUSTODY_UNCERTAIN`, `AUDIT_DEFINITION_CONSTRAINT`, `AUDIT_DEFINITION_RETIRED`, `AUDIT_DEFINITION_REVISION_CONFLICT`, `AUDIT_DENIED`, `AUDIT_DUPLICATE`, `AUDIT_DUPLICATE_DEFINITION`, `AUDIT_EFFECTIVE_TIME_PAST`, `AUDIT_EVIDENCE_DISPOSED`, `AUDIT_EVIDENCE_NOT_FOUND`, `AUDIT_EXTERNAL_ASSERTION_UNTRUSTED`, `AUDIT_EXTERNAL_IDENTITY_CONFLICT`, `AUDIT_EXTERNAL_UNAVAILABLE`, `AUDIT_EXTERNAL_UNCERTAIN`, `AUDIT_HOLD_NOT_FOUND`, `AUDIT_HOLD_RELEASED`, `AUDIT_IDEMPOTENCY_CONFLICT`, `AUDIT_INVALID_ASSERTION`, `AUDIT_INVALID_BASELINE`, `AUDIT_INVALID_BODY`, `AUDIT_INVALID_CLAIM`, `AUDIT_INVALID_COMPOSITION`, `AUDIT_INVALID_CONTROL`, `AUDIT_INVALID_DEFINITION`, `AUDIT_INVALID_MIGRATION_ROLE`, `AUDIT_INVALID_OPERATOR`, `AUDIT_INVALID_OPERATOR_HTTP`, `AUDIT_INVALID_OPERATOR_REQUEST`, `AUDIT_INVALID_QUERY`, `AUDIT_INVALID_RELAY`, `AUDIT_INVALID_RUNTIME_ROLE`, `AUDIT_JOURNAL_EXHAUSTED`, `AUDIT_JSON_REQUIRED`, `AUDIT_MIGRATION_DIGEST_MISMATCH`, `AUDIT_MIGRATION_FAILED`, `AUDIT_POLICY_REQUIRED`, `AUDIT_POLICY_UNAVAILABLE`, `AUDIT_PRESERVATION_HOLD`, `AUDIT_RETENTION_NOT_ELIGIBLE`, `AUDIT_SEQUENCE_CONFLICT`, `AUDIT_SEQUENCE_EXHAUSTED`, `AUDIT_SOURCE_UNAVAILABLE`, `AUDIT_TIME_UNAVAILABLE`, `AUDIT_UNAVAILABLE`, `AUDIT_UNSUPPORTED_DEFINITION`, `AUDIT_UNTRUSTED_CLAIM`, `AUDIT_UNTRUSTED_PRODUCER`, `AUDIT_WITNESS_UNAVAILABLE`, `AUDIT_WITNESS_UNCERTAIN`.

### Earlier names

A host moving from version 0 to version 1 maps names as follows.

| Earlier | Contract |
|---|---|
| `record` with `checkpoint` | `recordCheckpoint` |
| `record` with `annotation`, `dispute`, `finding` | `openReview`, `recordReview` |
| `record` with `hold`, `release`, `dispose` | `hold`, `release`, `dispose` |
| `approveLifecycle`, `approveGovernance` | `approvals.verify` |
| `now`, time quality `qualified` | `clock`, `verified` |
| `targetType`, `targetId`, `correlation` | `target`, `correlationId` |
| `audit.stream` resource type | Resource type per permission |
| Definition `family`, `sensitivity`, `policyRevision`, `initiallyActive` | `families`, `classification`, `policyRef`, `status` |
| `verify`, `coverage`, `health` taking a source string | Command or read object |
| `after` sequence paging | Opaque cursor |
| Failure `{ status, code }` | `{ status, error }` |

Records accepted under an earlier commitment representation keep it and are labelled as such; new commitments link to them and never recompute them silently.

## Temporal Gateway accountable evidence facet

registered source temporal-gateway, exact event type and definition version 1, families 2 (access denied), 4 (binding changed), 7 (inventory access), 12/13 (worker/schedule/execution/reconciliation/recovery). Host/source selects risk/capture tier under Audit policy, mandatorily controlled/critical for required prior evidence; separate intent and outcome IDs; stable retries. Audit.submit and reconcileReceipt own custody. Technical accepted maps to authorised/committed only for the technical operation fact, never source business success; rejected maps to denied/failed as established, unknown to unconfirmed. Gate only on confirmed accepted receipt with evidenceId and applicable current policy. No duplicate Audit store.
Use AuditAssertion with schemaVersion 1, stable sourceEventId, exact type/version/action, trusted resource target, outcome, qualified occurrence/observation instants, revision and permitted correlation; no raw payload, token or provider message. Register the exact nine Gateway evidence types at composition as defined by the Gateway architectural record; separate intent and outcome assertions, reconcile using sourceEventId and assertionFingerprint. Existing Audit signatures and capture policies unchanged. Refuse a mandatory prior gate if receipt missing, pending, rejected, uncertain or unavailable; do not claim a business effect.


### Message Queue scoped control and release evidence (target version 1)

The existing createAuditControlIntake tenant-only record remains unchanged. For the full target MQ evidence, compose the existing direct submit(event, assertion) or createAuditIntake (not distributed transport), with the registered source message-queue. One registered version 1 definition per exact MQ control/action plus prior-intent; no automatic acceptance of unregistered action. Use independently verified source-bound event to resolveProducer, binding actual installation, authorising actor/executing service, authority domain and scope; never take producer from the assertion. For MQ installation records use scopeKind installation-system, authorityDomain installation, actual installationId, source message-queue, no tenant/group; the verified producer must carry the actual explicitly granted installation authority and preserve the true actor/executing-service provenance, not elevate an application assertion; for tenant-owned resource use group with actual tenant and owning group. Reject any mismatch including actor, scope, action and operation identity.

| AuditAssertion field | Mapping |
|---|---|
| sourceEventId | MQ evidence id, not controlId; separate stable UUID for prior intent and final outcome |
| type/action/version | registered message-queue action code, version 1; prior intent has distinct definition/action suffix prior-intent |
| target | owner message-queue, type message-queue.control-target, actual targetId and exact target revision |
| outcome | committed → committed; refused → denied; unknown → unconfirmed; prior intent → attempted (never committed) |
| occurrenceTime/observationTime | canonical occurredAt; assertedTimeEvidence verified instant plus Clock evidence reference |
| correlationId | exact safe correlation where supplied |
| facts | controlId, reasonCode, priorRevision, revision, policyRef, approvalRef if applicable, assuranceRef, clockEvidence; for export count, digest, filterDigest, format; for prior intent immutable intentDigest and requestId. Register each typed bounded fact; no payload or exported bytes. |

Return accepted only for matching sourceEventId and nonempty evidenceId from committed Audit receipt (including exact duplicate); rejected → refused, unavailable/pending → pending, uncertain/malformed/mismatch → unknown. MQ checkpoints only accepted receipt with same immutable event. Prior intent is independently committed before MQ effect when policy requires, bound to exact actor, target/revision, requested action, policy and digest; MQ verifies receipt, rechecks authority and revision and records separate actual outcome; intent receipt is never proof of effect. Prior requirement cannot be replaced by a post-commit relay. If Audit fails, no effect requiring prior receipt. Recoverable mode commits source evidence with MQ effect and retries direct Audit independently. No circular dependency, no fake tenant, no Audit-owned MQ lifecycle, no assertion of business or delivery success. Independent custody/resolution remains Audit responsibility and requires real-provider acceptance later.


## Scheduler independent custody handoff (target version 1)

Scheduler EvidencePort.listIntents supplies committed intent identity, exact scoped target/action, actor, fingerprint, revision, time and correlation. Audit-bound independent relay uses registered Scheduler event definition, AuditAssertion sourceEventId=intentId, action and target, outcome 'attempted' (a prior intent, never committed), occurrenceTime from intent, observationTime qualified at intake, sourceRevision decimal encoding, correlation and registered safe fingerprint field. Trusted context supplies producer and directly authenticated actor/assurance attribution; no self-asserted tenant. Preserve canonical Audit assertion fingerprint separately from Scheduler intent fingerprint, reconcileReceipt with original sourceEventId and exact canonical assertion fingerprint after uncertain response. Only accepted matching sourceEventId, evidenceId and independently verified immutable facts qualify scheduler EvidenceReceipt.accepted with custodyRef, exact intent fingerprint and revision. Pending/uncertain/unavailable never qualify. RecordCustody validates matching authenticated receipt and current actor authority; final outcome recorded independently after effect. Audit never grants domain permission or calls Scheduler during intake. Audit task registration through general trusted Contribution retains audit.tasks() shape, source-owned checkpoints and fence; unavailable Scheduler may not fabricate unattended maintenance completion.

## UUID Generator dependency binding

Provider: `UUIDGenerator` contract version 1 (`1.0.0-target`), root package `@nuxt-layers/uuid-generator`; consult its root `CONTRACT.md`. This is a required dependency for generated evidence and control UUIDs. The published target is sufficient for implementation and isolated contract substitutes, not proof of installed or operational compatibility.

Use the synchronous `generate-uuid` operation, `generateUuid(4)`. Accept only `result.ok === true` with the requested supported version, RFC variant 2, canonical lowercase `result.value.text` and matching 16-octet bytes; project the text to any existing owner-local ID-only binding. Do not change existing owner-local signatures or pass business context into the UUID library. No new host business service or provider API is implied.

Refuse the affected new allocation or admission using the owner's existing failure result; do not fabricate an identifier or silently fall back. Map `ok: false` or invalid provider output safely at the owner boundary without disclosing raw identifiers or provider exceptions. The record owner enforces scope and atomic uniqueness; retry a confirmed collision only within its bounded policy, never overwrite, and preserve an already allocated identifier on command replay or import. UUID validity does not grant access, prove existence, or establish trusted time. Test-only substitutes reproduce both successful and failed typed results; operational use requires independently accepted compatible revisions.


## Process source cooperation facet (target compatibility 1)

These are additive, server-only, compatibility-1 target projections of this owner's existing public service, not a replacement contract, new runtime dependency on Process, new HTTP route, new permission, alternative owner, or claim of implementation. The source's context and reference types are structural projections; a recipient validates them, does not trust request values or widen scope. The source event identifies the registered workload and current actor/authority independently; authenticate the invoking workload, re-establish current authority, deadline and purpose, validate the exact source, subject, scope, revision and allowed operation using owner-public bindings. Source Scope remains the actual source scope; provider-owned references use their actual context and a separately qualified association to the source; do not fabricate a tenant/group, elevate personal use to installation, or assume scope from identity, a UUID, role, membership or reference. Tenant-wide uses the exact independently verified tenant and authority anchor only; personal uses the permanent group and its actual tenant or null. An optional mode unsupported in the actual scope refuses; mandatory unavailable operations fail closed. Scope, revision, observedAt, validUntil and provenance on verified query results reflect independently qualified current facts; partial, stale, denied or unrepresentable facts do not become confirmed. Safe codes only; no sensitive data or protected existence in refusal. Command UUID is stable, exact input and source fingerprint; same identity and content reconciles original result, conflicting identity refuses, unknown is reconciled before any repeat. Provider implementation owns this projection and native mapping; host only supplies composed owner projection, never access, retry, data or business mappings.

The following projection is supplied by the owner through its composed service, retaining the native target's operations and behaviour.

```ts
export type ProcessSourceScope =
  | { installationId: string; kind: 'installation' }
  | { installationId: string; kind: 'tenant'; tenantId: string }
  | { installationId: string; kind: 'group'; tenantId: string; groupId: string }
  | { installationId: string; kind: 'personal'; tenantId: string | null; groupId: string }
export type ProcessSourceRef = { owner: string; type: string; id: string; scope: ProcessSourceScope; revision?: string }
export type ProcessBindingCall<E> = { event: E; scope: ProcessSourceScope; purpose: string; correlationId: string; deadline: string; signal?: AbortSignal }
export type ProcessQualification<T> =
  | { status: 'verified'; value: T; scope: ProcessSourceScope; source: ProcessSourceRef; revision: string; observedAt: string; validUntil: string }
  | { status: 'refused' | 'unavailable' | 'unknown'; code: string }
export type ProcessBindingCommand = { commandId: string; expectedRevision?: string; source: ProcessSourceRef }
export type ProcessBindingReceipt<T> =
  | { status: 'committed'; value: T; receipt: ProcessSourceRef; revision: string }
  | { status: 'pending' | 'unknown'; reconciliation: ProcessSourceRef; code: string }
  | { status: 'refused'; code: string }
export type ProcessAuditCode = 'definition.changed'|'definition.published'|'definition.retired'|'definition.shared'|'definition.exchanged'|'instance.started'|'instance.controlled'|'instance.reassigned'|'instance.reopened'|'instance.migrated'|'instance.concluded'|'stage.decided'|'stage.returned'|'evidence.recorded'|'evidence.verified'|'evidence.disclosed'|'requirement.waived'|'exception.changed'|'instance.exported'|'operation.reconciled'|'disposition.applied'|'access.denied'
export type ProcessAuditAssertion = { schemaVersion: 1; sourceEventId: string; type: `process.${ProcessAuditCode}`; version: 1; action: string;
  target: ProcessSourceRef; occurrenceTime: string; observationTime: string; effectiveTime?: string;
  outcome: 'attempted'|'denied'|'authorised'|'pending'|'committed'|'failed'|'unconfirmed'; certainty: 'confirmed'|'unknown';
  policy?: ProcessSourceRef; procedure?: ProcessSourceRef; correlationId: string }
export type ProcessAuditCustody = { receipt: ProcessSourceRef; sourceEventId: string; fingerprint: string }
export interface ProcessAuditFacet<E> {
  submitProcessEvidence(c: ProcessBindingCall<E>, assertion: ProcessAuditAssertion): Promise<ProcessBindingReceipt<ProcessAuditCustody>>
  reconcileProcessEvidence(c: ProcessBindingCall<E>, input: { sourceEventId: string; fingerprint: string }): Promise<ProcessBindingReceipt<ProcessAuditCustody>>
}
```

Maps exactly to submit(event, AuditAssertion) / reconcileReceipt. Register immutable version-1 definitions for all enumerated process.* codes, allowed facts certainty and qualification refs only, derive actor, assurance, source and actual scope from verified producer, not assertion. Native scopeKind installation-system, tenant, group, personal-tenant or personal-installation as actually verified, source process. No evidence payload, reason text, file bytes or identifiers beyond bounded references. Return committed only on accepted durable custody of exact event and fingerprint; no acceptance from an acknowledgement of receipt intent. Reconcile original; gated effects pending until accepted.
