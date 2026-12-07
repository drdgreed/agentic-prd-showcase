# Tasks — add-entra-agent-id

- [ ] Define PCE assembly blueprint and PCE query blueprint with inherited scopes matching SCOPE-INV-01
- [ ] Create Entra Agent IDs pce-evc, pce-txc, pce-prj, pce-occ, pce-nar, pce-qry from the blueprints
- [ ] Assign sponsors (technical: Platform Engineering; business: OCS product owner) — confirm names
- [ ] Attach access packages; set access-package review to the change-gate cadence
- [ ] Register each identity with blueprint, sponsor, Art. 6(3) rationale, pinned model id, prompt_version (REG-01)
- [ ] Run ISO-TEST and scope-matrix tests against the new identities
- [ ] Deprovision legacy service principals; confirm via grant-drift job (ACC-05)
- [ ] Update S3.1 in the human-readable set; re-run the proportionality worksheet (no trigger change expected)
- [ ] Model Risk approval recorded (CHG-03); archive this change
