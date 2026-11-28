# Storage register

No browser storage, cookies or client-side persistence. PostgreSQL schema audit owns streams (head metadata), evidence (minimised assertions and receipt/integrity fields) and control_events (protected read/verification history). Tenant/source scope required. Host owns database credentials and backups. No automatic expiry or disposal in this candidate; production retention and preservation controls remain outstanding. No external data transfer.
