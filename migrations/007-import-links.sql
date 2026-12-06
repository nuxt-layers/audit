BEGIN;
CREATE TABLE audit.import_links (
 tenant_id text NOT NULL, source text NOT NULL, request_id text NOT NULL,
 package_digest text NOT NULL CHECK(package_digest ~ '^[0-9a-f]{64}$'),
 provider text NOT NULL, external_reference text NOT NULL, source_event_id text NOT NULL,
 PRIMARY KEY(tenant_id,source,request_id),
 UNIQUE(tenant_id,source,source_event_id)
);
ALTER TABLE audit.import_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit.import_links FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_scope ON audit.import_links USING (tenant_id=nullif(current_setting('audit.tenant_id',true),'')) WITH CHECK (tenant_id=nullif(current_setting('audit.tenant_id',true),''));
REVOKE ALL ON audit.import_links FROM PUBLIC;
COMMIT;
