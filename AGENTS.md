# Machine-assisted development instructions

Retrieve and apply the current accepted architecture instructions, development protocol and applicable accepted decisions and standards (entries *Architecture instructions*, *Development protocol* and the decision rows in [RESOURCES.md](RESOURCES.md)). Use the approved conceptual design and this repository's [CONTRACT.md](CONTRACT.md) to establish ownership, scope and interfaces. Consume other artefacts only through their published public contracts.

Work within the authorised scope; preserve unrelated work and report evidence, limitations and material decisions in the owning pull request. Do not execute tests or builds, merge protected branches, or change accepted architecture without explicit authorisation. Do not invent missing contracts or claim unverified functionality. Keep repository-specific instructions limited to genuine local requirements.

## Repository-specific requirements

**Purpose.** Audit is a platform capability for independent custody, integrity, review, preservation and disclosure of accountable evidence. Its public contract is [CONTRACT.md](CONTRACT.md); [README.md](README.md) introduces it, [RESOURCES.md](RESOURCES.md) names every external authority and [STORAGE-REGISTER.md](STORAGE-REGISTER.md) records actual storage.

**Boundaries.** Audit records assertions about other owners' events. It never owns source meaning or finality, identity, access or approval decisions, legal or privacy determinations, diagnostics, transport, scheduling or file bytes. A receipt means custody only.

**Starting point.** The code predates the target contract and does not conform to it. Treat it as evidence, not authority. Preserve accepted data, stored proof representations and the compatibility names in the contract's *Earlier candidate surface*.

**Implementation responsibilities.**

- Implement every public member, schema, error, permission, event, task and HTTP mapping in `CONTRACT.md`, including the test substitute.
- Change the contract before changing public behaviour; keep `capability.json`, `infrastructure-requirements.json`, package exports, `STORAGE-REGISTER.md` and `CHANGELOG.md` consistent with it.
- Consume other artefacts only through their public contracts. Where a required contract is unpublished, leave the affected operation refused and report the gap; do not copy or invent its interface.
- Keep custody in PostgreSQL with separate migration, runtime and recovery identities. No in-memory, SQLite or substitute provider in operational code.
- Add migrations; never edit an applied one or rewrite accepted evidence or commitments.
- Keep host composition within 50 lines and the optional workspace separable from the headless core.

**Security.** Refuse when authority, time, policy or custody cannot be established. Never log or commit evidence content, secrets or personal data.

**Conventions.** British English; TypeScript declarations for every public value; compiled ESM public exports; closed schemas. When a package manifest dependency changes, update `toolchain.json` through an authorised toolchain sync; the optional Nuxt contribution needs declared framework peers and development dependencies before it can be built independently.

**Verification.** `package.json` defines the checks and continuous integration runs them on pull requests and the default branch. The acceptance conditions are in `CONTRACT.md`. Functional acceptance needs real conforming providers and the independent consumer `nuxt-layers-test/audit-test`; substitutes and tests of the earlier candidate are not evidence for this contract.
