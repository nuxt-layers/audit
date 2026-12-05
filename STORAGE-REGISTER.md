# Storage register

No browser storage, cookies or client-side persistence. PostgreSQL schema audit owns streams (head metadata), evidence (minimised assertions and receipt/integrity fields) and control_events (protected read/verification history). Tenant/source scope required. Host owns database credentials and backups. No automatic expiry or disposal in this candidate; production retention and preservation controls remain outstanding. No external data transfer.

Lifecycle journal and journal_heads store scoped append-only review, source checkpoint, preservation and approval references with local integrity commitments. No arbitrary free-text notes or external transfer. RLS uses transaction-local tenant context; holds do not authorise indefinite retention. Disposal is not yet implemented.

control_heads/control_chain record protected access, export, verification and attestation events with a local hash chain; attestations retain scoped verification statements and hashes. The original control_events table is retained as legacy unverified history; no new writes. No deletion or external transfer is enabled.

New assertions retain the approved retention deadline, policy and region references and qualified/unknown receipt-time provenance. Controlled disposal removes assertion content atomically with a journal entry, retaining residual scoped receipt and source identifiers, time, sequence and cryptographic commitments only when separately approved. No backup erasure or automatic expiry is claimed.

Governance changes append to journal; exchanges and exchange_receipts retain only scoped immutable provider references, SHA-256 commitments, actor/approval references and receipt observations. No external authority activation, credential storage or package bytes. Retention for these residual records requires deployment policy.

import_links retains scoped external receipt/package references and stable source event identity, without package bytes. Native evidence remains subject to admission and preservation. External receipts never replace native custody.

Imported accepted assertions include external classification and provider, package digest, opaque reference and request ID in the evidence commitment. Disposal removes those assertion fields; the separate import link and custody receipt remain subject to approved residual metadata policy.
