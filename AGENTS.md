# Machine-assisted development instructions

Retrieve and apply the current accepted architecture instructions, development protocol and applicable accepted decisions and standards (entries *Architecture instructions*, *Development protocol* and the decision rows in [RESOURCES.md](RESOURCES.md)). Use the approved conceptual design and this repository's [CONTRACT.md](CONTRACT.md) to establish ownership, scope and interfaces. Consume other artefacts only through their published public contracts.

Work within the authorised scope; preserve unrelated work and report evidence, limitations and material decisions in the owning pull request. Do not execute tests or builds, merge protected branches, or change accepted architecture without explicit authorisation. Do not invent missing contracts or claim unverified functionality. Keep repository-specific instructions limited to genuine local requirements.

## Repository-specific requirements

### Purpose and boundary

Audit takes custody of attributable evidence and governs its verification, review, preservation, disposal and export. It does not own source events or their outcomes, identity, access decisions, approval procedures, legal or privacy rulings, diagnostics, telemetry, transport, scheduling or file custody. Never read another owner's store, import its private code or move a responsibility across this boundary. Entry *Audit conceptual design* in [RESOURCES.md](RESOURCES.md) is the design authority.

### Implementation responsibilities

- Implement [CONTRACT.md](CONTRACT.md) in full: exports, types, operations, HTTP API, events, errors, settings, permissions, screens, limits and the contract substitute. Change the contract first, with approval, when behaviour must differ.
- Keep the core framework-independent TypeScript. Nuxt and Vue belong only to the optional presentation entries.
- Existing code is evidence, not authority: keep what conforms, but keep the contract's [earlier surface](CONTRACT.md#earlier-surface) working until its removal is approved. Never edit an applied migration; add a new one.
- Keep `capability.json`, `infrastructure-requirements.json`, `toolchain.json`, package exports, [STORAGE-REGISTER.md](STORAGE-REGISTER.md), help and en-GB messages consistent with the contract.
- Do not invent a provider interface whose contract is unpublished. Depend on the port in the contract and record what needs reconciliation.

### Conventions

- Concise British English; summary first. Commands, identifiers and error codes are part of the contract.
- Fail closed: no default permission, in-memory store or provider substitute outside the explicit test entry point.
- Evidence, control records and receipts are append-only except through governed disposition. No evidence content in logs, errors, events or caches.

### Verification

Acceptance follows the *Acceptance* section of [CONTRACT.md](CONTRACT.md): real PostgreSQL, conforming providers, negative, isolation, concurrency, recovery and workload evidence, and an independent consumer within the 50-line composition limit. A substitute or a fixture is not acceptance evidence. The repository scripts are `typecheck`, `check:contract`, `check:composition`, `build` and `test`; run them only when authorised.
