BEGIN;
-- The infrastructure operator provisions the audit schema and its migration owner.
-- Do not attempt database-level schema creation from this scoped role.
CREATE TABLE IF NOT EXISTS audit.streams (
 tenant_id text NOT NULL, source text NOT NULL,
 head_sequence bigint NOT NULL DEFAULT 0 CHECK (head_sequence >= 0),
 head_hash text NOT NULL DEFAULT repeat('0',64) CHECK (head_hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY (tenant_id,source)
);
CREATE TABLE IF NOT EXISTS audit.evidence (
 tenant_id text NOT NULL, source text NOT NULL,
 sequence bigint NOT NULL CHECK (sequence > 0),
 evidence_id uuid NOT NULL UNIQUE,
 source_event_id text NOT NULL, source_sequence bigint CHECK (source_sequence > 0),
 received_at text NOT NULL,
 assertion jsonb NOT NULL CHECK (jsonb_typeof(assertion)='array' AND jsonb_array_length(assertion)=18),
 fingerprint text NOT NULL CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
 previous_hash text NOT NULL CHECK (previous_hash ~ '^[0-9a-f]{64}$'),
 record_hash text NOT NULL CHECK (record_hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY (tenant_id,source,sequence),
 UNIQUE (tenant_id,source,source_event_id),
 UNIQUE (tenant_id,source,source_sequence),
 FOREIGN KEY (tenant_id,source) REFERENCES audit.streams(tenant_id,source)
);
CREATE TABLE IF NOT EXISTS audit.control_events (
 id uuid PRIMARY KEY, tenant_id text NOT NULL, source text NOT NULL,
 subject_id text, action text NOT NULL CHECK (action IN ('audit.query','audit.verify')),
 recorded_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS control_events_scope ON audit.control_events(tenant_id,source,recorded_at);
REVOKE ALL ON SCHEMA audit FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA audit FROM PUBLIC;
COMMIT;
