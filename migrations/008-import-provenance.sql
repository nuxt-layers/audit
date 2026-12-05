BEGIN;
ALTER TABLE audit.evidence DROP CONSTRAINT evidence_assertion_shape;
ALTER TABLE audit.evidence ADD CONSTRAINT evidence_assertion_shape CHECK(assertion IS NULL OR (jsonb_typeof(assertion)='array' AND jsonb_array_length(assertion) IN (18,23,26,30)));
COMMIT;
