BEGIN;
ALTER TABLE audit.evidence DROP CONSTRAINT evidence_assertion_shape;
ALTER TABLE audit.evidence ADD CONSTRAINT evidence_assertion_shape CHECK(assertion IS NULL OR (jsonb_typeof(assertion)='array' AND jsonb_array_length(assertion) IN (18,23,26)));
ALTER TABLE audit.control_chain DROP CONSTRAINT control_chain_action_check;
ALTER TABLE audit.control_chain ADD CONSTRAINT control_chain_action_check CHECK(action IN ('audit.query','audit.verify','audit.review.read','audit.coverage','audit.health','audit.attest','audit.export','audit.catalogue','audit.detail'));
COMMIT;
