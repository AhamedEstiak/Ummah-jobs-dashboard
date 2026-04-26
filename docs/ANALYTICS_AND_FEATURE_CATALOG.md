# Ummah Jobs — Analytics, Reports, and Feature Catalog

This document is aimed at product owners, analysts, and engineers who need a single map of **what the platform does**, **where it is implemented**, and **how dashboard and report metrics are derived**. It complements the implementation plan in `ADMIN_DASHBOARD_PLAN.md` and the end-user feature list in the mobile app repository.

---

## 1. Product scope

### 1.1 Actors

| Actor | Description | Primary surfaces |
| --- | --- | --- |
| **Job seeker** | Individual applying for Islamic education and mosque roles; maintains a seeker profile, saved jobs, and applications. | Flutter app (`ummah_jobs_app`) via `/api/v1/me/*`, public job search |
| **Employer** | Institution (madrasa, mosque, etc.) posting jobs; employer profile and verification workflow. | Flutter app via `/api/v1/employer/*` |
| **Administrator** | Staff using RBAC to moderate jobs, verify institutions, manage users, taxonomy, and geography. | Next.js admin UI under `/admin/*` (this repo: `ummah-jobs-dashboard`) |

### 1.2 End-user capabilities (mobile)

For a narrative list of job categories, search, profiles, applications, Islamic features, notifications, and verification, see:

[`../ummah_jobs_app/FEATURES.md`](../ummah_jobs_app/FEATURES.md)

The dashboard and APIs in this repository **enforce** policies and **aggregate** data produced by those clients.

---

## 2. Data model (concise)

Authoritative schema: [`prisma/schema.prisma`](../prisma/schema.prisma).

| Entity | Purpose |
| --- | --- |
| `User` | Core account; `roles` array for seeker/employer/admin capability; `status`; soft delete via `deleted_at`. |
| `EmployerProfile` | One-to-one with employer user; institution fields; `verification_status` and submission metadata. |
| `SeekerProfile` | One-to-one with seeker user; CV, skills, locations, etc. |
| `Job` | Posted role; `status` (draft → pending → approved/rejected/closed/expired); geography and category; featured/emergency flags. |
| `Application` | Seeker ↔ job with status pipeline (applied → under review → shortlisted → selected/rejected). Unique `(job_id, seeker_id)`. |
| `SavedJob` | Seeker bookmark; unique `(seeker_id, job_id)`. |
| `Category`, `District`, `Upazila`, `Skill`, `Specialization`, `Language` | Taxonomy and geography. |
| `PushDeviceToken`, `InAppNotification`, `MobileRefreshToken` | Mobile reach and session continuity. |
| `Role`, `Permission`, `UserRole`, `RolePermission` | Admin RBAC. |
| `AuditLog` | Admin action trail. |

---

## 3. Admin module map

Sidebar navigation is defined in [`components/admin/admin-sidebar-nav.tsx`](../components/admin/admin-sidebar-nav.tsx). Typical mapping:

| UI path | Page / purpose | Representative APIs |
| --- | --- | --- |
| `/admin/dashboard` | **Operational only:** moderation / verification queue counts, recent audit lines. Does **not** duplicate Reports metrics (no totals, funnel, or registration charts). | Server-only [`fetchDashboardOperationalSnapshot`](../lib/api/admin/dashboard-operational.ts) + Prisma audit |
| `/admin/reports` | **Analytics:** totals, growth, listings mix, engagement, taxonomy, definitions; optional **CSV/JSON export** with scope. | `GET /api/admin/reports/summary` (`report:read`), `GET /api/admin/reports/export` (`report:export`) |
| `/admin/audit-log` | Audit history | `GET /api/admin/audit-log` |
| `/admin/roles`, `/admin/categories`, … | Reference data and RBAC | `GET/POST/PATCH/DELETE` under `/api/admin/*` |
| `/admin/users` | User directory and moderation | `/api/admin/users` |
| `/admin/institutions`, verification queue | Employer institutions | `/api/admin/institutions/*` |
| `/admin/jobs`, moderation queue | Job listing and approval | `/api/admin/jobs/*` |
| `/admin/applications` | Application pipeline | `/api/admin/applications/*` |

---

## 4. KPI glossary

**Dashboard** shows only queue counts and audit (see [`dashboard-home.tsx`](../components/admin/dashboard-home.tsx)). **Reports** and the stats APIs below hold all volume and funnel metrics. **Source** points to the implementation.

### 4.0 Dashboard (operational)

| Metric | Definition | Source |
| --- | --- | --- |
| Jobs awaiting moderation | Non-deleted jobs in `pending` status. | [`fetchDashboardOperationalSnapshot`](../lib/api/admin/dashboard-operational.ts) |
| Institution verifications pending | `employer_profile.verification_status = pending`. | Same |

### 4.1 Users

| Metric | Definition | Source |
| --- | --- | --- |
| Total users | Count of `user` rows with `deleted_at IS NULL`. | [`fetchUserAggregateCounts`](../lib/api/admin/stats-shared.ts) |
| Users by type | Counts from unnested `user.roles` (Postgres `unnest`); a user with both seeker and employer appears in both buckets. | Same |
| Users by status | `groupBy` on `user.status` among non-deleted users. | Same |
| New users (7d / 30d) | Counts of `created_at` in UTC day windows. | [`countUsersCreatedBetween`](../lib/api/admin/stats-shared.ts), used in stats users + reports summary |
| Registrations last 30 days | Daily series built with [`buildDailySeries`](../lib/api/admin/stats-shared.ts). | `GET /api/admin/stats/users`, reports summary |

### 4.2 Jobs

| Metric | Definition | Source |
| --- | --- | --- |
| Total jobs | Non-deleted jobs; all statuses. | [`fetchJobStatusCounts`](../lib/api/admin/stats-shared.ts) |
| Jobs by status | `groupBy` `job.status` where `deleted_at IS NULL`. | Same |
| Featured / emergency | Counts among non-deleted jobs with flags. | [`fetchJobsListingBlock`](../lib/api/admin/reports-summary.ts), `GET /api/admin/stats/jobs` |
| By employment type | `groupBy` `employment_type` on non-deleted jobs. | Same |
| Saved job bookmarks | Row count in `saved_job`. | Prisma `savedJob.count` in jobs stats + reports |

### 4.3 Applications

| Metric | Definition | Source |
| --- | --- | --- |
| Total applications | All rows in `application`. | [`fetchApplicationStatusCounts`](../lib/api/admin/stats-shared.ts) |
| By status | `groupBy` `application.status`. | Same |

### 4.4 Employers (verification)

| Metric | Definition | Source |
| --- | --- | --- |
| Verification breakdown | `groupBy` `employer_profile.verification_status`. | [`fetchEmployerVerificationCounts`](../lib/api/admin/stats-shared.ts) |

### 4.5 Engagement (Reports)

| Metric | Definition | Source |
| --- | --- | --- |
| Jobs with ≥1 application | `COUNT` of distinct `job_id` values present in `application` (implemented via `findMany` + `distinct: ['jobId']`). | [`fetchEngagementMetrics`](../lib/api/admin/reports-metrics.ts) |
| Seekers who applied | Distinct `seeker_user_id` in `application`. | Same |
| Employers with active jobs | Distinct `employer_id` among non-deleted jobs. | Same |
| Applications per approved job | `total applications ÷` jobs in status `approved` (non-deleted). Undefined when denominator is zero (`null` in JSON). | Same |
| Push users (distinct) | Distinct `user_id` in `push_device_token`. | Raw SQL in `fetchEngagementMetrics` |
| Push device rows | Total rows in `push_device_token`. | Same |

### 4.6 Taxonomy (Reports)

| Metric | Definition | Source |
| --- | --- | --- |
| Active categories | `category` rows with `archived_at IS NULL`. | [`fetchTaxonomyCounts`](../lib/api/admin/reports-summary.ts) |
| Districts / upazilas / skills / specializations | Table row counts. | Same |

### 4.7 Consolidated report payload

`GET /api/admin/reports/summary` returns a single JSON document assembled by [`fetchReportsSummaryData`](../lib/api/admin/reports-summary.ts), including `generatedAt` (ISO timestamp of generation).

### 4.8 Downloadable exports

`GET /api/admin/reports/export` requires **`report:export`**. Query parameters:

| Parameter | Values | Description |
| --- | --- | --- |
| `format` | `csv`, `json` | CSV is flattened `key,value` rows; JSON is pretty-printed scoped payload. |
| `scope` | `full` (default), `engagement`, `growth`, `listings` | **full** — entire summary. **engagement** — engagement + taxonomy only. **growth** — user totals and registration series. **listings** — jobs, applications, employer verification. |

Implementation: [`reports-export.ts`](../lib/api/admin/reports-export.ts), route [`app/api/admin/reports/export/route.ts`](../app/api/admin/reports/export/route.ts).

---

## 5. Permissions

- **Dashboard** home does not call aggregate stats APIs; it uses server-side queue counts and optional audit reads (`audit_log:read`). **`report:read`** only affects the copy that links to Reports.
- **Stats APIs** (`GET /api/admin/stats/*`) still exist for other clients or future widgets; they require granular permissions per route (for example `user:read`, `job:read`, `application:read`).
- **Overview** (`GET /api/admin/stats/overview`) requires all of: `user:read`, `job:read`, `application:read` ([`STATS_OVERVIEW_PERMISSIONS`](../lib/api/admin/stats-shared.ts)).
- **Reports UI** and **`GET /api/admin/reports/summary`** require **`report:read`**.
- **Download form** and **`GET /api/admin/reports/export`** require **`report:export`** in addition to a valid session (the handler enforces export permission only; the UI hides the form without export permission).

Role → permission assignments are seeded in [`prisma/seed.ts`](../prisma/seed.ts) (`ROLE_PERMISSIONS`). The matrix intent is described in `ADMIN_DASHBOARD_PLAN.md` §1.3.

---

## 6. Public and mobile API surface (high level)

Base path: **`/api/v1`**. These routes power the Flutter app and public job discovery; they are not the admin panel.

| Area | Routes (pattern) |
| --- | --- |
| Auth | `/api/v1/auth/login`, `register`, `logout`, `refresh` |
| Current user | `/api/v1/me`, `/api/v1/me/summary`, `/api/v1/me/roles/activate` |
| Seeker data | `/api/v1/me/applications`, `saved-jobs`, `notifications`, `device-token` |
| Employer | `/api/v1/employer/me`, `jobs`, `applications`, `verify`, `stats` |
| Public reference | `/api/v1/public/jobs`, `jobs/search`, `jobs/[id]`, `categories`, `districts`, … |
| Apply | `/api/v1/jobs/[id]/apply` |

Admin-only JSON lives under **`/api/admin/*`** and is protected by session and RBAC (`withAuth`).

---

## 7. Operational notes

- **Soft deletes**: User and job totals exclude rows with `deleted_at` set where applicable.
- **Time zones**: Registration series use **UTC** calendar days (see copy on the Dashboard).
- **Performance**: Engagement distinct counts use indexed columns (`job_id`, `seeker_user_id`, `employer_id`). At very large scale, consider materialized views or scheduled rollups; current design targets typical admin-scale datasets.

---

## 8. Document maintenance

When adding a new admin metric:

1. Add or extend a function in `lib/api/admin/stats-shared.ts`, `reports-metrics.ts`, or `reports-summary.ts`.
2. Expose it via an API route if external clients need it.
3. Update **§4** in this file and the on-screen footnotes in `reports-page.tsx` if the definition is user-facing.
