BEGIN;
ALTER TABLE audit.evidence DROP CONSTRAINT IF EXISTS evidence_assertion_check;
ALTER TABLE audit.evidence ALTER COLUMN assertion DROP NOT NULL;
ALTER TABLE audit.evidence ADD CONSTRAINT evidence_assertion_shape CHECK(assertion IS NULL OR (jsonb_typeof(assertion)='array' AND jsonb_array_length(assertion) IN (18,23)));
ALTER TABLE audit.journal DROP CONSTRAINT IF EXISTS journal_kind_check;
ALTER TABLE audit.journal ADD CONSTRAINT journal_kind_check CHECK(kind IN ('checkpoint','annotation','dispute','finding','hold','release','dispose'));
CREATE FUNCTION audit.enforce_disposition() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF OLD.assertion IS NULL OR NEW.assertion IS NOT NULL
 OR (to_jsonb(OLD)-'assertion') IS DISTINCT FROM (to_jsonb(NEW)-'assertion')
 OR NOT EXISTS(SELECT 1 FROM audit.journal j WHERE j.tenant_id=OLD.tenant_id AND j.source=OLD.source AND j.kind='dispose' AND j.body->>0=OLD.evidence_id::text)
 THEN RAISE EXCEPTION 'Audit evidence update refused';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER evidence_disposition_guard BEFORE UPDATE ON audit.evidence FOR EACH ROW EXECUTE FUNCTION audit.enforce_disposition();
COMMIT;
