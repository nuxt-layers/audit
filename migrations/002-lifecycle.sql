BEGIN;
CREATE TABLE audit.journal_heads (
 tenant_id text NOT NULL, source text NOT NULL, sequence bigint NOT NULL DEFAULT 0 CHECK(sequence>=0),
 hash text NOT NULL DEFAULT repeat('0',64) CHECK(hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(tenant_id,source)
);
CREATE TABLE audit.journal (
 tenant_id text NOT NULL, source text NOT NULL, sequence bigint NOT NULL CHECK(sequence>0),
 entry_id uuid NOT NULL UNIQUE, request_id text NOT NULL, subject_id text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('checkpoint','annotation','dispute','finding','hold','release')),
 body jsonb NOT NULL CHECK(jsonb_typeof(body)='array'), recorded_at text NOT NULL,
 fingerprint text NOT NULL CHECK(fingerprint ~ '^[0-9a-f]{64}$'),
 previous_hash text NOT NULL CHECK(previous_hash ~ '^[0-9a-f]{64}$'), hash text NOT NULL CHECK(hash ~ '^[0-9a-f]{64}$'),
 PRIMARY KEY(tenant_id,source,sequence), UNIQUE(tenant_id,source,request_id),
 FOREIGN KEY(tenant_id,source) REFERENCES audit.journal_heads(tenant_id,source)
);
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['streams','evidence','control_events','journal_heads','journal'] LOOP
  EXECUTE format('ALTER TABLE audit.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE audit.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY tenant_scope ON audit.%I USING (tenant_id = nullif(current_setting(''audit.tenant_id'',true),'''')) WITH CHECK (tenant_id = nullif(current_setting(''audit.tenant_id'',true),''''))',t);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA audit FROM PUBLIC;
COMMIT;
