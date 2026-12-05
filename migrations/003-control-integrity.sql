BEGIN;
CREATE TABLE audit.control_heads (
 tenant_id text NOT NULL, source text NOT NULL, sequence bigint NOT NULL DEFAULT 0 CHECK(sequence>=0),
 hash text NOT NULL DEFAULT repeat('0',64) CHECK(hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(tenant_id,source)
);
CREATE TABLE audit.control_chain (
 tenant_id text NOT NULL, source text NOT NULL, sequence bigint NOT NULL CHECK(sequence>0),
 id uuid NOT NULL UNIQUE, subject_id text NOT NULL,
 action text NOT NULL CHECK(action IN ('audit.query','audit.verify','audit.review.read','audit.coverage','audit.health','audit.attest','audit.export')),
 recorded_at text NOT NULL, previous_hash text NOT NULL CHECK(previous_hash ~ '^[0-9a-f]{64}$'),
 hash text NOT NULL CHECK(hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(tenant_id,source,sequence),
 FOREIGN KEY(tenant_id,source) REFERENCES audit.control_heads(tenant_id,source)
);
CREATE TABLE audit.attestations (
 tenant_id text NOT NULL, source text NOT NULL, id uuid NOT NULL PRIMARY KEY, subject_id text NOT NULL,
 statement jsonb NOT NULL CHECK(jsonb_typeof(statement)='object'),
 hash text NOT NULL CHECK(hash ~ '^[0-9a-f]{64}$')
);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['control_heads','control_chain','attestations'] LOOP
  EXECUTE format('ALTER TABLE audit.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE audit.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY tenant_scope ON audit.%I USING (tenant_id = nullif(current_setting(''audit.tenant_id'',true),'''')) WITH CHECK (tenant_id = nullif(current_setting(''audit.tenant_id'',true),''''))',t);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA audit FROM PUBLIC;
COMMIT;
