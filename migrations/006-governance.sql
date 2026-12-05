BEGIN;
ALTER TABLE audit.journal DROP CONSTRAINT journal_kind_check;
ALTER TABLE audit.journal ADD CONSTRAINT journal_kind_check CHECK(kind IN ('checkpoint','annotation','dispute','finding','hold','release','dispose','definition'));
ALTER TABLE audit.control_chain DROP CONSTRAINT control_chain_action_check;
ALTER TABLE audit.control_chain ADD CONSTRAINT control_chain_action_check CHECK(action ~ '^audit[.][a-z]+([.][a-z]+){0,3}$');
CREATE TABLE audit.exchanges (
 tenant_id text NOT NULL, source text NOT NULL, request_id text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('anchor','import','export','transfer-proposal')),
 statement jsonb NOT NULL CHECK(jsonb_typeof(statement)='object'),
 PRIMARY KEY(tenant_id,source,request_id,kind)
);
CREATE TABLE audit.exchange_receipts (
 tenant_id text NOT NULL, source text NOT NULL, request_id text NOT NULL, kind text NOT NULL,
 reference text NOT NULL, digest text NOT NULL CHECK(digest ~ '^[0-9a-f]{64}$'), observed_at text NOT NULL,
 PRIMARY KEY(tenant_id,source,request_id,kind),
 FOREIGN KEY(tenant_id,source,request_id,kind) REFERENCES audit.exchanges(tenant_id,source,request_id,kind)
);
CREATE INDEX evidence_retention_scan ON audit.evidence(tenant_id,source,sequence) WHERE assertion IS NOT NULL;
CREATE INDEX journal_definition_scope ON audit.journal(tenant_id,source,(body->>0),(body->>1),sequence DESC) WHERE kind='definition';
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['exchanges','exchange_receipts'] LOOP
  EXECUTE format('ALTER TABLE audit.%I ENABLE ROW LEVEL SECURITY',t);
  EXECUTE format('ALTER TABLE audit.%I FORCE ROW LEVEL SECURITY',t);
  EXECUTE format('CREATE POLICY tenant_scope ON audit.%I USING (tenant_id = nullif(current_setting(''audit.tenant_id'',true),'''')) WITH CHECK (tenant_id = nullif(current_setting(''audit.tenant_id'',true),''''))',t);
 END LOOP;
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA audit FROM PUBLIC;
COMMIT;
