# Express API routes

Base URL is `http://localhost:3000/api`. Paths, HTTP methods and success status codes match the existing backend. Authenticated routes require `Authorization: Bearer <access_token>`.

Collection/list GET endpoints accept `search`, `page`, and `limit`; for example, `/api/industries?search=Demo&page=1&limit=20`. `page` defaults to `1`, `limit` defaults to `20` and is capped at `100`. Search matches the relevant entity's name/code/contact fields. List responses report the current page's row count in `count` and all matching rows in `total_count`.

`GET /api/reports/download?type=inspection` downloads a static `.xlsx` workbook. `type=full` downloads the full-report workbook. These workbooks currently contain column headers and a “No report data available yet” row; replace them with database-backed data when the report fields are ready. The endpoint requires bearer authentication and responds with an attachment filename.

For mobile inspections, `POST /api/mobile/inspections` creates a draft. Uploading files to `POST /api/mobile/inspections/:id/photos` automatically submits the inspection when all required fields validate and at least one evidence `photo` is uploaded; otherwise it remains `DRAFT` and the upload response includes `submission_errors`.

`GET /api/industries` also accepts `is_inspected=true` to return industries with an inspection, or `is_inspected=false` to return industries without one. If omitted, both inspected and non-inspected industries are returned.

Industry list records include `state_name`, `district_name`, `address`, `latitude`, and `longitude`. Address and coordinates are optional; existing rows return `null` until populated through industry create/update.

Update the logged-in user's name and/or profile picture with multipart `PATCH /api/users/profile/update`. Accepted text fields are `f_name` and `l_name`; the optional `profile_picture` file must be JPEG or PNG, maximum 5 MB. Authenticated `GET /api/users/profile-picture` serves the current user's image inline. Add `?format=data` to receive JSON containing `data.profile_picture_data_url`, a complete `data:image/...;base64,...` value ready to assign to an HTML `<img src>`; the request still requires bearer authentication. Public `GET /api/users/profile-picture/{encoded_user_id}` serves the specified user's image inline without authentication. The opaque ID is encrypted with `PROFILE_PICTURE_TOKEN_KEY` (64 hex characters); the key must be set in `.env` and kept secret. `profile_picture_url` in `/api/auth/profile` is this public URL when a picture exists. Files are stored under `USER_PROFILE_UPLOAD_DIR` (`uploads/profile` by default, bind-mounted through Docker's `./uploads` volume).

`GET /api/auth/profile` includes `profile_picture_url` (the authenticated `GET /api/users/profile-picture` URL) when a picture exists; it is `null` otherwise.

| Method | URL                                                     | Success HTTP status | Authentication |
| ------ | ------------------------------------------------------- | ------------------- | -------------- |
| GET    | `/api/`                                                 | 200                 | Public         |
| POST   | `/api/auth/login`                                       | 200                 | Public         |
| POST   | `/api/auth/verify-otp`                                  | 200                 | Public         |
| POST   | `/api/auth/resend-otp`                                  | 200                 | Public         |
| POST   | `/api/auth/refresh`                                     | 200                 | Public         |
| POST   | `/api/auth/logout`                                      | 200                 | Bearer token   |
| GET    | `/api/auth/profile`                                     | 200                 | Bearer token   |
| GET    | `/api/auth/captcha`                                     | 200                 | Public         |
| POST   | `/api/industries`                                       | 201                 | Bearer token   |
| GET    | `/api/industries?search={name_or_unit_code}&is_inspected=true&page=1&limit=20` | 200 | Bearer token |
| GET    | `/api/industries/:id`                                   | 200                 | Bearer token   |
| PUT    | `/api/industries/:id`                                   | 200                 | Bearer token   |
| PATCH  | `/api/industries/:id/status`                            | 200                 | Bearer token   |
| DELETE | `/api/industries/:id`                                   | 200                 | Bearer token   |
| GET    | `/api/mobile/inspections/assigned-industries?search={name_or_unit_code}&page=1&limit=20` | 200 | Bearer token |
| POST   | `/api/mobile/inspections`                               | 200                 | Bearer token   |
| GET    | `/api/mobile/inspections?search={name_or_unit_code}&page=1&limit=20` | 200 | Bearer token |
| GET    | `/api/mobile/inspections/:id`                           | 200                 | Bearer token   |
| GET    | `/api/mobile/inspections/:id/media`                     | 200                 | Bearer token   |
| PATCH  | `/api/mobile/inspections/:id`                           | 200                 | Bearer token   |
| POST   | `/api/mobile/inspections/:id/submit`                    | 200                 | Bearer token   |
| POST   | `/api/mobile/inspections/:id/photos`                    | 200                 | Bearer token   |
| GET    | `/api/mobile/inspections/:id/photos/:photoId`           | 200                 | Bearer token   |
| GET    | `/api/mobile/inspections/:encryptedUnitCode/photos/:encryptedPhotoId` | 200 | 5-minute encrypted URL |
| POST   | `/api/institutes`                                       | 201                 | Bearer token   |
| GET    | `/api/institutes?search={name_or_email}&page=1&limit=20` | 200             | Bearer token   |
| GET    | `/api/institutes/:id`                                   | 200                 | Bearer token   |
| PUT    | `/api/institutes/:id`                                   | 200                 | Bearer token   |
| PATCH  | `/api/institutes/:id/status`                            | 200                 | Bearer token   |
| DELETE | `/api/institutes/:id`                                   | 200                 | Bearer token   |
| GET    | `/api/master-data/user-roles?search={name}&page=1&limit=20` | 200               | Public         |
| GET    | `/api/master-data/states?search={name}&page=1&limit=20`  | 200                 | Public         |
| GET    | `/api/master-data/districts?stateId={id}&search={name}&page=1&limit=20` | 200 | Public |
| GET    | `/api/master-data/tributaries?search={name}&page=1&limit=20` | 200               | Public         |
| GET    | `/api/master-data/operational-statuses?search={name}&page=1&limit=20` | 200   | Public         |
| GET    | `/api/master-data/functional-status?search={code_or_name}&page=1&limit=20` | 200 | Public |
| GET    | `/api/master-data/etp-status?search={code_or_name}&page=1&limit=20` | 200    | Public         |
| GET    | `/api/master-data/production-unit?search={code_or_name}&page=1&limit=20` | 200 | Public |
| GET    | `/api/reports/inspection-summary`                       | 200                 | Bearer token   |
| GET    | `/api/reports/download?type=inspection`                 | 200                 | Bearer token   |
| GET    | `/api/reports/inspection-counts`                        | 200                 | Bearer token   |
| GET    | `/api/reports/inspection-industries?search={name_or_unit_code}&page=1&limit=20` | 200 | Bearer token |
| GET    | `/api/reports/industries?type={type}&value={value}&search={name_or_unit_code}&page=1&limit=20` | 200 | Bearer token |
| POST   | `/api/sectors`                                          | 201                 | Bearer token   |
| GET    | `/api/sectors?search={name}&page=1&limit=20`            | 200                 | Bearer token   |
| GET    | `/api/sectors/:id`                                      | 200                 | Bearer token   |
| PUT    | `/api/sectors/:id`                                      | 200                 | Bearer token   |
| PATCH  | `/api/sectors/:id/status`                               | 200                 | Bearer token   |
| DELETE | `/api/sectors/:id`                                      | 200                 | Bearer token   |
| POST   | `/api/spcbs`                                            | 201                 | Bearer token   |
| GET    | `/api/spcbs?search={name_or_email}&page=1&limit=20`     | 200                 | Bearer token   |
| GET    | `/api/spcbs/:id`                                        | 200                 | Bearer token   |
| PUT    | `/api/spcbs/:id`                                        | 200                 | Bearer token   |
| PATCH  | `/api/spcbs/:id/status`                                 | 200                 | Bearer token   |
| DELETE | `/api/spcbs/:id`                                        | 200                 | Bearer token   |
| POST   | `/api/users/create`                                     | 201                 | Bearer token   |
| PATCH  | `/api/users/profile/update`                             | 200                 | Bearer token   |
| GET    | `/api/users/profile-picture`                            | 200                 | Bearer token   |
| GET    | `/api/users/profile-picture?format=data`                | 200                 | Bearer token   |
| GET    | `/api/users/profile-picture/:encodedUserId`             | 200                 | Public         |
| GET    | `/api/users?search={name_email_or_mobile}&page=1&limit=20` | 200             | Bearer token   |
| GET    | `/api/users/:id`                                        | 200                 | Bearer token   |
| PUT    | `/api/users/:id`                                        | 200                 | Bearer token   |
| PATCH  | `/api/users/:id/status`                                 | 200                 | Bearer token   |
| DELETE | `/api/users/:id`                                        | 200                 | Bearer token   |

See the Postman collection for request templates and the sector payload file for every technical section.
