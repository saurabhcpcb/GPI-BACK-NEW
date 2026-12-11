# Mobile field inspections

This API covers the supplied field-inspection screens. It does not implement final reports or action-taken workflows. Existing authentication issues bearer tokens; all routes below require `Authorization: Bearer <access-token>`. The authenticated user is always the inspector; clients cannot choose inspector IDs or migration metadata.

## Setup

Apply the reviewed migration using `npm run db:migrate:deploy` against the intended database. No database migration is applied automatically by this change. The existing empty onsite-inspections migration is left unchanged.

Photos and media are stored outside public assets. `photo` files use `INSPECTION_UPLOAD_DIR` (default `uploads/mobile/inspections`), `bypass_media` uses `BYPASS_MEDIA_UPLOAD_DIR` (default `uploads/mobile/bypassMedia`), and `cooprational_media` uses `COOPRATIONAL_MEDIA_UPLOAD_DIR` (default `uploads/mobile/cooprationalMedia`). Use separate environment variable names for separate paths. Docker Compose bind-mounts these folders from the project `uploads/mobile` directory. Media is retrieved through bearer-authenticated endpoints or short-lived opaque encrypted URLs. Per inspection, `photo` accepts up to five JPEG/PNG images of 10 MB each; `bypass_media` and `cooprational_media` each accept up to two JPEG/PNG images or MP4, MOV, WebM, or AVI videos up to 50 MB each. The server checks file signatures, but does not perform full media decoding, malware scanning, EXIF handling, or camera-origin verification.

## Endpoints

Base: `/api/mobile/inspections`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/assigned-industries?search={name_or_unit_code}&page=1&limit=20` | CPCB/Admin: all; Institute: allocated institute; SPCB: state; Sector: sector |
| POST | `/` | Create inspection draft |
| GET | `/?page=1&limit=20&status=SUBMITTED&search=DEMO-GPI-INSTITUTE-001` | Role-scoped inspections. Includes `unit_status_name` and `etp_status_name` display labels. Search matches any part of the unit code or industry name. Maximum page size 100. |
| GET | `/:id` | Role-scoped inspection with `unit_status_name`, `etp_status_name`, and `photos`, `bypass_media`, and `cooprational_media` metadata arrays; each media item includes an opaque encrypted URL and expiry |
| GET | `/:id/media` | One authenticated `multipart/mixed` response with a JSON manifest followed by every image/video as a binary part |
| PATCH | `/:id` | Save draft fields; current version required |
| POST | `/:id/photos` | Upload up to five `photo`, two `bypass_media`, and two `cooprational_media` files. Automatically changes the inspection to `SUBMITTED` when all submission requirements are met; otherwise returns `inspection_status: DRAFT` and `submission_errors`. Send all media in one call because submitted inspections cannot be edited or receive more media. |
| GET | `/:id/photos/:photoId` | Download with bearer authentication |
| GET | `/:encryptedUnitCode/photos/:encryptedPhotoId` | Open media without bearer auth using a valid encrypted URL from inspection detail |
| POST | `/:id/submit` | Validate and lock inspection; current version required |

Mobile request fields use snake_case. Response `data` keys use snake_case through the existing interceptor. Decimal production/GPS values serialize as decimal strings. Create, submit and upload return HTTP 200, including retries. Inspection and photo IDs are auto-incrementing integers. Refresh cached UUIDs after migrating.

See INSPECTION_WORKFLOW.md for the confirmed role rules and deferred final-report/ATR stages. The assigned-industries response resolves `state` and `district` to display names and includes `state_id`, `district_id`, `sector_id` and `sector_name`. Existing legacy text names are preserved. If a stored numeric geography ID has no matching master, its name is null and the ID is retained for reconciliation.

The inspection list and single-inspection response include `industry.sector`, `industry.address` (the available district and state names), and `industry.operational_status` from the linked industry.

Inspection date inputs accept `DD-MM-YYYY`, `DD-MM-YYYY HH:mm:ss`, and ISO values. The date range filters `inspection_date` in UTC. A date-only `to` includes the full final day.

Create example:

```json
{
  "unit_code": "DEMO-GPI-INSTITUTE-001",
  "inspection_date": "2026-11-05T05:30:00Z",
  "unit_status": "FUNCTIONAL",
  "etp_status": "FUNCTIONAL",
  "production_unit": "TPD",
  "production_value": 12.5,
  "bypass_observed": false,
  "bypass_sample": false,
  "bypass_address": "A-6, East Arjun Nagar, Delhi, 110032, India",
  "cooperative_observed": false,
  "cooperative_details": "Cooperative visit details",
  "specific_observation": "Site observations",
  "latitude": 28.655127,
  "longitude": 77.294496,
  "bypass_latitude": 28.655127,
  "bypass_longitude": 77.294496,
  "gps_accuracy_meters": 15,
  "location_captured_at": "2026-11-05T05:29:00Z"
}
```

Only unit_code is mandatory for draft creation. Only one inspection may be created for a unit_code. Only Institute users may create field inspections. The industry must be active and allocated to their institute. Officers in the same institute share access. The inspection stores unit_code as a foreign key to the unique industries.unit_code. The response includes the linked industry name. New drafts do not copy the name/address into the inspection.

Draft updates: `{"version": 1, "production_value": 15}`. Submission: `{"version": 2}`. Read the latest version after every upload or update. HTTP 409 means reload and resolve the concurrent change before retrying. Draft nullable fields can be explicitly cleared with null.

## Mobile synchronization and rules

Each POST creates a new draft. Save the returned inspection ID, then upload all evidence in one `POST /:id/photos` request. If the inspection fields and at least one `photo` pass submission validation, that upload changes status to `SUBMITTED`; the response includes `inspection_status: "SUBMITTED"`. If required fields are missing, files are saved and the response reports `inspection_status: "DRAFT"` with `submission_errors`; PATCH the draft and call `POST /:id/submit` with its current version to submit. After auto-submission no more edits or uploads are accepted. The upload response `data` remains an array of saved media records, including `media_field` and `id`.

For a gallery load, call `GET /:id/media` with the bearer token. Its `Content-Type` is `multipart/mixed` with a response boundary. The first part is JSON containing `inspection_id` and `items`; each item has a `content_id`, `media_field`, `mime_type`, `size`, and filename. The remaining binary parts use matching `Content-ID` headers. This route enforces the same inspection visibility rules as detail and individual media downloads.

The detail response includes media metadata and individual signed download URLs, without embedding media bytes. Use `GET /:id/media` to retrieve all media in one authenticated multipart response, or use an item's URL to retrieve it individually. Upload folders are not exposed as public static assets.

Inspection detail media URLs encrypt the inspection ID, unit code, and photo ID into opaque path segments; no IDs or unit code appear in the URL. Tokens expire after five minutes and open without a bearer token while valid. Anyone holding a full URL can access that one file until expiry. Configure `INSPECTION_MEDIA_TOKEN_KEY` as a separate 32-byte key represented by 64 hexadecimal characters. Keep it in the server environment; it is never placed in a URL. The bearer-authenticated numeric download path remains available.


Submission requires `inspection_date`, `unit_status`, `etp_status`, `production_unit`, `production_value`, `bypass_observed`, `cooperative_observed`, inspector coordinates, GPS accuracy/capture time, and at least one `photo`. If `bypass_observed` is true, `bypass_details`, `bypass_sample`, `bypass_address`, `bypass_latitude`, and `bypass_longitude` are required. If `cooperative_observed` is true, `cooperative_details` and `specific_observation` are required. `OTHER` requires `production_unit_other`; inspection/GPS timestamps cannot be in the future. Submission returns all missing or invalid conditional fields in the `errors` object. Drafts can be saved partially and completed with PATCH before submission. Submitted records cannot be edited through these endpoints; retrying submission returns the submitted record.

Use the master-data endpoints below for the inspection form. Display each item's `name` and send its `code` in the corresponding inspection field.

| Master-data endpoint | Inspection field | Seeded codes |
| --- | --- | --- |
| `GET /api/master-data/functional-status` | `unit_status` | FUNCTIONAL, NON_FUNCTIONAL, CLOSED, ENTRY_DENIED |
| `GET /api/master-data/etp-status` | `etp_status` | FUNCTIONAL, NON_FUNCTIONAL, DOES_NOT_EXIST |
| `GET /api/master-data/production-unit` | `production_unit` | TCP, TPD, KLD, OTHER |

`OTHER` is displayed as Others. Send the numeric amount in `production_value`. Existing clients can still send `TCD`. Run `npm run db:migrate:deploy` and `npm run db:seed:inspection-lookups` to set up the table and data.

Provisional business rules: 1–5 evidence photos and the same required fields for all unit statuses. Confirm whether closed/entry-denied visits should waive production/ETP requirements, and whether exactly five photos are required, before rollout.

GPS is recorded, not independently verified. The screenshots' 200 m geofence, industrial belt, river buffer and simulated-location switch are not authoritative input. Implement geofence enforcement only after verified site coordinates/polygons and the accuracy/exception policy exist. There is no server-side in-range claim or mock-location approval.

## Later legacy migration

Do not import history through mobile POST: it checks current allocation and applies current workflow rules. Use a separate controlled batch importer after field mapping and reconciliation.

Map acquisition.id to legacyId, acquisition to legacyTable, and identify each independent original database using sourceSystem, e.g. GPI_2018 or a stable original database identifier. Repeated exports of the SAME database must reuse that sourceSystem. The compound unique key `(sourceSystem, legacyTable, legacyId)` prevents duplicate imports. Mobile records use sourceSystem MOBILE and null legacy keys. Store untouched source values in legacyPayload and map target industry/user IDs explicitly; never reuse source IDs as target primary keys.

Suggested acquisition mapping: inspection_date → inspection_date; industry_name_address → legacyPayload; unit_functional_status → unit_status; ETP_functional_status → etp_status; present_production → production_unit; present_production_value → production_value; bypass_status/details → bypass_observed/bypass_details; specific_observation → specific_observation; latitude/longitude → coordinates. Confirm actual value vocabularies before transforming. Preserve original unit code and timestamps. Invalid/missing dates, measurements, GPS or users must be retained in raw data and queued for reconciliation, not fabricated. Legacy rows can retain null fields without passing modern mobile submission validation. Keep legacy workflow statuses explicitly mapped and distinguish imported history from new drafts.

Attachments/final_reports/action_takens require their own later schema and verified relationships. This change does not migrate those tables. Old photos may exceed the new mobile five-photo limit; import them under an explicit historical policy. The provided August 2025 dump contains 2025 inspections, so it cannot alone supply the requested 2018–present history.
