# Audit

Accountable evidence custody for Nuxt Layers applications: register what must be recorded, take durable custody of attributable evidence, verify it, review it, preserve or dispose of it and export it. Audit is distinct from source business authority, Logging and Observability.

This repository holds the target contract and declarations; the development code present does not implement that contract, and nothing is released.

## Capabilities

- Versioned event definitions and idempotent intake with custody receipts.
- Tamper-evident commitments, coverage checks and optional independent witnessing.
- Scoped query, reviews, holds, governed disposition, import and export.
- Framework-independent service and HTTP client, with optional Nuxt screens.

## Installation and integration

[CONTRACT.md](CONTRACT.md) is the only integration document: see *Install* and *Host passes* for composition, *Client and server functions* for operations, and *Conformance and compatibility* for building against a test substitute.

## Dependencies

PostgreSQL, a caller and access-decision provider, verified time, cryptographic digests and UUID generation. Other integrations are optional. See *Contracts consumed* in the contract.

## Documents

| Document | Holds |
|---|---|
| [CONTRACT.md](CONTRACT.md) | Public contract |
| [AGENTS.md](AGENTS.md) | Instructions for implementers and agents |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |
| [STORAGE-REGISTER.md](STORAGE-REGISTER.md) | What the code stores |
| [RESOURCES.md](RESOURCES.md) | External authorities |
| [CHANGELOG.md](CHANGELOG.md) | Major changes |
| [LICENSE](LICENSE) | Licence |
