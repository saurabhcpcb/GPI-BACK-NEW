# GPI inspection workflow

Confirmed process: CPCB/Admin allocate an industry to an Institute organization. Institute officers conduct and submit the field inspection, then submit a final report. Only after final-report submission does the responsible State/SPCB submit an action-taken report. Final-report and action-taken endpoints are deferred until their fields/screens are provided; there are no placeholder submission endpoints or claims that these stages already work.

Example: officer A and officer B both have userDetail.instituteId pointing to IIT Delhi. Every industry with allocatedInstituteId pointing to IIT Delhi is visible to both officers, even if allocatedToId is null or designates a different officer. Each submitted inspection retains inspectorId to identify the person who conducted it; that field does not define industry ownership.

## Legacy allocation evidence

Review of `old-db/gpi_2025_27_aug_2025.sql` shows `industrymasters.tpa` storing the allotted institute name and `users.Institute` storing the user's institute name. The main industry table contains 414 rows whose tpa is IIT Delhi. Industry `user_id` and `TeamCode`, together with `team_numbers.TeamLeadId`, are additional user/team references; do not treat these IDs as institute IDs or use them as the exclusive visibility condition.

For the later import, normalize and explicitly map institute names from both `tpa` and `Institute` to the same Institute.id. Map the industry to allocatedInstituteId and each officer to userDetail.instituteId. Retain user/team references separately. Investigate disagreements between the industry institute, linked user's institute and team rather than silently choosing one. No legacy records have been imported by this correction.

## Access implemented now

| Role | Industry visibility | Field-inspection activity visibility | Write access |
| --- | --- | --- | --- |
| Admin / CPCB | All industries | All field inspections and evidence | Industry management and institute allocation |
| Institute | Industries allocated to the user's institute | Institute inspection history, including after reassignment; older unmapped inspections follow the current industry allocation | Create field inspections for active allocated industries; edit/upload/submit institute drafts |
| State (existing SPCB role) | Industries in the mapped state | Field inspections/evidence for industries in that state | Final-report/ATR writes not implemented yet |
| Sector | Industries in the mapped sector | Field inspections/evidence for industries in that sector | Read only |

RD/NMCG visibility has not been specified; their industry/activity access is denied pending a rule. Missing organization/state/sector mappings also fail closed. All roles and mappings are read server-side, not accepted in request payloads. These rules apply to industry list/detail and mobile inspection list/detail/photo endpoints. This does not introduce a general portal-wide activity audit feed or change unrelated user/master-management permissions.

## Field-inspection counts

`GET /api/reports/inspection-summary` includes `final_report_completed` and `final_report_pending` in each state, RO, institute, and sector group. Pending counts allotted industries with a submitted field inspection in scope. Completed is zero until final-report submission is tracked. The sector breakdown includes every sector linked to an industry, with zero counts for sectors outside the signed-in user's scope.

`GET /api/reports/inspection-counts` returns `total_allotted_industries`, `inspected_industries`, `completed_industries`, `inspection_pending`, and `final_report_pending` for the signed-in user's scope. Each industry counts once per metric. Inspection pending includes allotted industries without a submitted field inspection, including drafts. A submitted field inspection makes an industry eligible for final reporting. Until final-report submissions are tracked, all eligible industries count as final-report pending.

Institute accounts see their institute's allocations, and SPCB accounts see their mapped state. Admin and CPCB see all allocations. Sector accounts see their mapped sector. For this endpoint, the `RO` and `RD` role names represent regional-office accounts. Apply migration `20261201090000_user_regional_office` and have a database administrator set `user_details.regional_office` to the corresponding `industries.regional_office` value. A regional-office account without a mapping receives HTTP 403.

`GET /api/reports/inspection-industries` uses the same login and allocation rules. Choose `status=inspection_pending` or `status=final_report_pending` for the two pending lists. The endpoint also accepts `allotted`, `inspected`, and `completed`. The default is `allotted`, and the maximum page size is 100. The response includes the current page in `data` and total matches in `count`.

## Allocate an industry

Authenticated CPCB/Admin request:

```http
PUT /api/industries/1
Authorization: Bearer <token>
Content-Type: application/json
```

```json
{
  "allocatedInstituteId": 1
}
```

The institute ID must exist and be active. An optional `allocatedToId` may designate an active Institute officer within that organization; the institute is derived from that officer if only the officer ID is supplied. Changing the institute alone clears the prior designated officer. Institute ownership, not the designated officer, controls shared access. The new `allocatedInstituteId` is also accepted by industry creation. Mobile list responses include `allocated_institute_id` and `allocated_institute_name`, in addition to the previously requested officer information.

SPCB state is resolved from its linked SPCB master, falling back to user-detail state if no SPCB state is available. State IDs and existing textual state names are both supported. Sector scope uses userDetail.sectorId; Institute scope uses userDetail.instituteId.

## Migration and demo data

Apply `20261105120000_institute_allocation` before using this code. It adds organization allocation and an institute snapshot on each field inspection. It backfills only associations with existing Institute-role users and valid institute mappings. Other allocations remain null for manual reconciliation, rather than assigning Admin/CPCB/SPCB users to an invented institute. These backfills reflect currently available user mappings; verify their historical accuracy during legacy import.

Future legacy imports must explicitly map source institute/user IDs, retain raw values, and set inspection institute snapshots where verifiable. Do not infer final-report or ATR completion from the field inspection's SUBMITTED status. Keep the eventual three workflow stages distinct.

The industry demo seeder now allocates all seven demo industries to Demo Inspection Institute and its demo Institute officer. Unit-code suffixes retain their earlier names for compatibility and are not allocation roles. On rerun, only demo rows with no institute allocation are upgraded; existing organization allocations are preserved.

Apply the migrations and seed the optional demo industries:

```bash
npm run db:migrate:deploy
node database/seed-industries.js
```

The migration and revised demo seeder have not been run against the database as part of this workflow change.

