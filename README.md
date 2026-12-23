# Audit

Accountable evidence of significant actions, decisions and outcomes: independent custody, integrity verification, review, preservation and disclosure. Audit is separate from source business authority, Logging and Observability.

This repository holds a **target contract**: the code here does not yet implement it. [CONTRACT.md](CONTRACT.md) states the current position.

## Capabilities

- Governed event definitions and three capture tiers.
- Attributable custody receipts, safe replay and linked corrections.
- Tamper-evident verification, source coverage and optional independent witness.
- Evidence reviews, legal holds, redaction and disposal.
- Authorised queries, reports, export, import and optional external custody.
- A typed service, client, HTTP bindings, workers, events and an optional Nuxt workspace.

## Requirements and integration

The contract requires Node.js, a PostgreSQL database with separate migration and runtime roles, trusted time evidence, and providers for authentication, identity, authorisation, time, cryptography, identifiers and error normalisation. A host supplies scoped ports and approved policy; the core works without a user interface.

Install and composition are defined in [CONTRACT.md](CONTRACT.md#install). Consumers can develop against the contract's substitute rules before an implementation exists.

## Documents

- [CONTRACT.md](CONTRACT.md): public integration contract.
- [RESOURCES.md](RESOURCES.md): governing and external references.
- [STORAGE-REGISTER.md](STORAGE-REGISTER.md): storage used by the code in this repository.
- [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md): how to work here.
- [CHANGELOG.md](CHANGELOG.md): major changes.

AI-driven development follows the *Development protocol* entry in [RESOURCES.md](RESOURCES.md). MIT licensed; see [LICENSE](LICENSE).
