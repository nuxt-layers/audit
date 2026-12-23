# Resources

The external documents this repository relies on. Other documents name these entries instead of linking outside the repository (ADR-0010). *Normative* entries bind the implementation; *Informative* entries do not.

## Governing architecture

Normative. Reviewed at `nuxt-layers/architecture` commit `635707b96651532ea80c7c00d36928e212f2bdfb`.

| Entry | Governs | Verified reference |
|---|---|---|
| Architecture instructions | Machine-assisted development entry point | [AGENTS.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/AGENTS.md) |
| Development protocol | Development method and acceptance gates | [CONTRIBUTING.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/CONTRIBUTING.md) |
| Audit conceptual design | Ownership, behaviour, interfaces and acceptance | [capability-record.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/capabilities/audit/capability-record.md) |
| Audit descriptor | Interface identifiers and relationships | [artefact.json](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/capabilities/audit/artefact.json) |
| Message Queue design | Control evidence relay | [services-record.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/services/message-queue/services-record.md#control-evidence-relay) |
| Capability Standard | Contract, declarations, security and dependencies | [capability-standard.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/standards/capability-standard.md) |
| Composition Standard | Declarative composition | [composition-standard.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/standards/composition-standard.md) |
| Information architecture | Canonical public shapes | [information.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/architecture/information.md) |
| Declaration schemas | Manifest, infrastructure and toolchain shapes | [README.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/schemas/README.md) |
| Engineering standard | Applicable requirements | [engineering-standard.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/standards/engineering-standard.md) |
| Privacy standard | Applicable requirements | [privacy-standard.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/standards/privacy-standard.md) |
| Security standard | Applicable requirements | [security-standard.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/standards/security-standard.md) |
| ADR-0002 | Persistence and capability-owned schemas | [ADR-0002-composition-supplied-persistence-and-capability-owned-schemas.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0002-composition-supplied-persistence-and-capability-owned-schemas.md) |
| ADR-0004 | Documentation placement | [ADR-0004-documentation-placement.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0004-documentation-placement.md) |
| ADR-0008 | Independent delivery | [ADR-0008-independent-layer-delivery.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0008-independent-layer-delivery.md) |
| ADR-0009 | Headless capabilities | [ADR-0009-headless-capability-layers.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0009-headless-capability-layers.md) |
| ADR-0010 | Documentation rules | [ADR-0010-documentation-style.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0010-documentation-style.md) |
| ADR-0012 | Composition, contract and dependencies | [ADR-0012-trivial-composition.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0012-trivial-composition.md) |
| ADR-0013 | Toolchain | [ADR-0013-development-toolchain-baseline.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0013-development-toolchain-baseline.md) |
| ADR-0017 | Tenant hierarchy and accountable control | [ADR-0017-tenant-hierarchy-and-accountable-digital-control.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0017-tenant-hierarchy-and-accountable-digital-control.md) |
| ADR-0019 | Framework-independent architecture | [ADR-0019-framework-independent-software-architecture.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0019-framework-independent-software-architecture.md) |
| ADR-0020 | Cryptographic agility | [ADR-0020-cryptographic-agility-and-long-term-security.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0020-cryptographic-agility-and-long-term-security.md) |
| ADR-0022 | Shared information | [ADR-0022-cohesive-domain-architecture-and-shared-information.md](https://github.com/nuxt-layers/architecture/blob/635707b96651532ea80c7c00d36928e212f2bdfb/docs/decisions/ADR-0022-cohesive-domain-architecture-and-shared-information.md) |

## Infrastructure

| Entry | Governs | Verified reference |
|---|---|---|
| Infrastructure contract | Host-owned UTC assurance and resources | [CONTRACT.md](https://github.com/nuxt-layers/infrastructure/blob/a6836cea3c0758c5b3fa8cbea5988d2f83549fa1/CONTRACT.md) |

## Provider contracts reviewed

Informative record of the contracts this contract was reconciled against. Software dependencies themselves follow ADR-0008.

| Entry | Reviewed commit | Verified reference |
|---|---|---|
| authentication | `b63c122d4ea0533b4a52be6aeefc5db2ad9c2d91` | [CONTRACT.md](https://github.com/nuxt-layers/authentication/blob/b63c122d4ea0533b4a52be6aeefc5db2ad9c2d91/CONTRACT.md) |
| authorisation | `20b2c1ca05bed068e73516fc57d0fc1e21043210` | [CONTRACT.md](https://github.com/nuxt-layers/authorisation/blob/20b2c1ca05bed068e73516fc57d0fc1e21043210/CONTRACT.md) |
| clock | `edc70238941b3e11bbed9a6b4e33441f80c2b362` | [CONTRACT.md](https://github.com/nuxt-layers/clock/blob/edc70238941b3e11bbed9a6b4e33441f80c2b362/CONTRACT.md) |
| configuration | `501c3296bedc7a784b56e4677bb42b147a13d861` | [CONTRACT.md](https://github.com/nuxt-layers/configuration/blob/501c3296bedc7a784b56e4677bb42b147a13d861/CONTRACT.md) |
| cryptographic | `56e66b124b6974c99ca3c639c2a71872ecbb451a4912b1f67e086d4d7511931f` | [CONTRACT.md](https://github.com/nuxt-layers/cryptographic/blob/56e66b124b6974c99ca3c639c2a71872ecbb451a4912b1f67e086d4d7511931f/CONTRACT.md) |
| error-normalisation | `0f9b3c3eb33f63113232e470ea3c896a07037191` | [CONTRACT.md](https://github.com/nuxt-layers/error-normalisation/blob/0f9b3c3eb33f63113232e470ea3c896a07037191/CONTRACT.md) |
| iam-integration | `fa2b93329e4a3799812a07022b909af38f65d577` | [CONTRACT.md](https://github.com/nuxt-layers/iam-integration/blob/fa2b93329e4a3799812a07022b909af38f65d577/CONTRACT.md) |
| identity | `7cfb0d0bc6ebb824575827798e5507f4a511db57` | [CONTRACT.md](https://github.com/nuxt-layers/identity/blob/7cfb0d0bc6ebb824575827798e5507f4a511db57/CONTRACT.md) |
| message-queue | `90530e8e7ef98ef96270d057af651961466fb3e7` | [CONTRACT.md](https://github.com/nuxt-layers/message-queue/blob/90530e8e7ef98ef96270d057af651961466fb3e7/CONTRACT.md) |
| storage | `6ea3571cead54101dd29448a7cc37dc22fdb9e56` | [CONTRACT.md](https://github.com/nuxt-layers/storage/blob/6ea3571cead54101dd29448a7cc37dc22fdb9e56/CONTRACT.md) |
| theme-manager | `0decbacb1c8566ab4e1f9d0b784a27bf4c47115e` | [CONTRACT.md](https://github.com/nuxt-layers/theme-manager/blob/0decbacb1c8566ab4e1f9d0b784a27bf4c47115e/CONTRACT.md) |
| ui | `026bf19005e86bcf1496d7839c16570713aee17c` | [CONTRACT.md](https://github.com/nuxt-layers/ui/blob/026bf19005e86bcf1496d7839c16570713aee17c/CONTRACT.md) |

## Shared repository resources

| Entry | Provides | Verified reference |
|---|---|---|
| Shared repository resources | Common instructions, contribution text, Git and editor configuration | [docs](https://github.com/nuxt-layers-test/development-tools/tree/ccc1a524908adc5ac32a7ff92763343e7f67e19a85c7cd82021eede42391a2d7/docs) |
| Development Tools catalogue | Toolchain versions recorded in `toolchain.json` | [toolchain-catalogue.json](https://github.com/nuxt-layers-test/development-tools/blob/ccc1a524908adc5ac32a7ff92763343e7f67e19a85c7cd82021eede42391a2d7/toolchain-catalogue.json) |

## Standards

Normative where the contract names the format or target. **Not retrieved in this review**: these citations are not approved references until their editions are verified.

| Entry | Used for | Reference |
|---|---|---|
| RFC 8785 | Canonical JSON for commitments | [RFC 8785](https://www.rfc-editor.org/rfc/rfc8785) |
| FIPS 180-4 | SHA-256 | [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) |
| RFC 3339 | Instants | [RFC 3339](https://www.rfc-editor.org/rfc/rfc3339) |
| RFC 9562 | Version 4 and 7 UUIDs | [RFC 9562](https://www.rfc-editor.org/rfc/rfc9562) |
| RFC 9457 | Problem details | [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) |
| RFC 4180 | CSV projection | [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180) |
| BCP 47 | Language tags | [BCP 47](https://www.rfc-editor.org/info/bcp47) |
| WCAG 2.2 | Screens at level AA | [WCAG 2.2](https://www.w3.org/TR/WCAG22/) |
| PostgreSQL 18 | Row security | [PostgreSQL 18](https://www.postgresql.org/docs/18/ddl-rowsecurity.html) |

Other external references named by the Audit conceptual design apply through that entry.
