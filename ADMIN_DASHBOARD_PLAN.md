# Ummah Jobs — Admin Dashboard & API Plan

> **Project:** Ummah jobs (Qawmi Madrasa & Mosque Recruitment Platform) (কওমি খেদমত)
> **Scope:** Next.js Admin Dashboard + REST APIs for web admin & Flutter mobile app
> **Tech Stack:** Next.js latest (App Router), TypeScript, Tailwind CSS, shadcn/ui, NextAuth.js (admin) + JWT (mobile), Prisma, PostgreSQL, React Query, Zustand, Zod, Redis (cache/queues), S3-compatible storage

---

## 0. Domain Summary (derived from `FEATURES.md` + `kowmi_khedmot.md`)

Core entities the system must manage:

- **Users** — Job Seekers, Employers (institutions), Admins (multi-role)
- **Institutions** — Madrasa / Mosque / Islamic School (with verification)
- **Jobs / Khedmot** — 30+ position categories (Imam, Khatib, Muhaddis, Mudarris, Hafez, Muezzin, Khadem, Cook, Driver, etc.)
- **Applications** — Seeker ↔ Job with status pipeline
- **Geography** — Districts (জেলা) → Upazilas (উপজেলা)
- **Categories/Taxonomy** — Position types, specializations, skills (Hadith, Fiqh, Tafsir), languages
- **Islamic Content** — Prayer times, Hijri calendar, blog/articles
- **Notifications** — Job alerts, status updates, prayer reminders
- **Verification** — Institution docs, seeker certificates, trusted badges
- **Analytics** — Postings, applications, regional trends

---

## 1. Role-Based Access Control (RBAC)

### 1.1 Admin Roles

| Role             | Slug               | Purpose                                                               |
| ---------------- | ------------------ | --------------------------------------------------------------------- |
| Super Admin      | `super_admin`      | Full system control, role management, billing, system settings        |
| Admin            | `admin`            | Most operations except role/permission edits & destructive system ops |
| Moderator        | `moderator`        | Content moderation, review job posts, handle reports, approve content |
| Verification Mgr | `verification_mgr` | Institution & certificate verification, trusted badge assignment      |
| Support Agent    | `support`          | Read user/job data, reply to support tickets, limited edits           |
| Analyst / Viewer | `viewer`           | Read-only dashboards, exports, reports                                |

End-user app roles (not admin panel roles):

- `job_seeker`, `employer`

### 1.2 Permission Model

Permissions follow `resource:action` format.
Actions: `read | create | update | delete | approve | export | impersonate`

Resources: `user | employer | job | application | category | district | verification | notification | report | blog | prayer_time | role | setting | audit_log`

### 1.3 Permission Matrix (abridged)

| Resource \ Role         | Super Admin | Admin | Moderator | Verif. Mgr | Support | Viewer |
| ----------------------- | :---------: | :---: | :-------: | :--------: | :-----: | :----: |
| user.read               |     ✅      |  ✅   |    ✅     |     ✅     |   ✅    |   ✅   |
| user.create             |     ✅      |  ✅   |    ❌     |     ❌     |   ❌    |   ❌   |
| user.update             |     ✅      |  ✅   | ⚠️ status | ⚠️ verify  | ⚠️ note |   ❌   |
| user.delete             |     ✅      |  ⚠️   |    ❌     |     ❌     |   ❌    |   ❌   |
| user.impersonate        |     ✅      |  ❌   |    ❌     |     ❌     |   ❌    |   ❌   |
| employer.verify         |     ✅      |  ✅   |    ❌     |     ✅     |   ❌    |   ❌   |
| job.read                |     ✅      |  ✅   |    ✅     |     ✅     |   ✅    |   ✅   |
| job.create              |     ✅      |  ✅   |    ❌     |     ❌     |   ❌    |   ❌   |
| job.update              |     ✅      |  ✅   |    ✅     |     ❌     |   ❌    |   ❌   |
| job.delete              |     ✅      |  ✅   |    ⚠️     |     ❌     |   ❌    |   ❌   |
| job.approve             |     ✅      |  ✅   |    ✅     |     ❌     |   ❌    |   ❌   |
| application.read        |     ✅      |  ✅   |    ✅     |     ❌     |   ✅    |   ✅   |
| application.update      |     ✅      |  ✅   |    ⚠️     |     ❌     |   ❌    |   ❌   |
| category.\*             |     ✅      |  ✅   |    ❌     |     ❌     |   ❌    |   R    |
| district.\*             |     ✅      |  ✅   |    ❌     |     ❌     |   ❌    |   R    |
| verification.approve    |     ✅      |  ✅   |    ❌     |     ✅     |   ❌    |   ❌   |
| notification.send       |     ✅      |  ✅   |    ⚠️     |     ❌     |   ❌    |   ❌   |
| blog.\*                 |     ✅      |  ✅   | ✅ (CRUD) |     ❌     |   ❌    |   R    |
| report.read / export    |     ✅      |  ✅   |    ⚠️     |     ⚠️     |   ⚠️    |   ✅   |
| role.\* / permission.\* |     ✅      |  ❌   |    ❌     |     ❌     |   ❌    |   ❌   |
| setting.\*              |     ✅      |  ⚠️   |    ❌     |     ❌     |   ❌    |   ❌   |
| audit_log.read          |     ✅      |  ✅   |    ❌     |     ❌     |   ❌    |   ❌   |

Legend: ✅ full · ⚠️ conditional / scoped · ❌ denied · R read-only

### 1.4 Next.js Guard Strategy

**Layered enforcement** — never trust a single layer.

1. **Edge Middleware** (`middleware.ts`)
   - Runs on every `/admin/*` and `/api/admin/*` request
   - Validates session cookie / JWT, issues redirects for unauthenticated users
   - Attaches `x-user-id`, `x-user-role` headers after verification

2. **Route Group Guards** (`app/(admin)/layout.tsx`)
   - Server component calls `requireRole([...roles])`
   - 403 page for forbidden, 401 redirects to `/login`

3. **API Route Handlers**
   - Wrap each handler with `withAuth(handler, { permissions: ['job.update'] })`
   - Validate via a central `hasPermission(user, 'resource:action')` function backed by DB

4. **Component-Level Guards**
   - `<Can permission="job.delete">...</Can>` React component (reads session from context)
   - Hides UI but backend still enforces

5. **Server Action Guards**
   - Every server action begins with `await assertPermission('job.update')`

6. **Audit Logging**
   - All write ops emit `audit_log` entry with actor, action, target, diff, ip, ua

**File layout:**

```
app/
  (auth)/login/page.tsx
  (admin)/layout.tsx          ← role gate
  (admin)/dashboard/page.tsx
  api/admin/[...]/route.ts    ← withAuth wrapper
middleware.ts                  ← session check + edge redirect
lib/auth/
  permissions.ts               ← matrix + hasPermission()
  with-auth.ts                 ← API handler wrapper
  require-role.ts              ← RSC helper
components/auth/Can.tsx        ← conditional render
```

---

## 2. Admin Dashboard Modules

### 2.1 Dashboard Home

- **Purpose:** At-a-glance KPIs
- **Pages:** `/admin` (overview)
- **Components:** `StatCard`, `TrendChart`, `RecentActivityFeed`, `PendingApprovalsWidget`
- **Access:** All admin roles (viewer sees limited cards)
- **Actions:** Drill-down links to modules, export CSV snapshot

### 2.2 User Management

- **Purpose:** Manage job seekers, employers, and admins
- **Pages:**
  - `/admin/users` — combined list (tabs: Seekers / Employers / Admins)
  - `/admin/users/[id]` — profile, activity, documents, actions
  - `/admin/users/new` — create admin user
- **Components:** `DataTable`, `UserFilterBar`, `ProfileCard`, `VerificationBadge`, `ImpersonateButton` (super_admin only), `BulkActionBar`
- **Access:** Read = all · Create/Update = admin+ · Delete/Impersonate = super_admin
- **Actions:** Suspend, ban, verify, reset password, assign role, send notification, export

### 2.3 Institution / Employer Management

- **Purpose:** Manage Madrasa / Mosque / Islamic institution accounts
- **Pages:**
  - `/admin/institutions`
  - `/admin/institutions/[id]` — details, jobs posted, verification docs
  - `/admin/institutions/verification-queue`
- **Components:** `VerificationStepper`, `DocumentViewer`, `JobHistoryTable`, `TrustedBadgeToggle`
- **Access:** Verification Mgr has full control on verification workflow
- **Actions:** Approve / reject verification, assign trusted badge, view posted jobs, block institution

### 2.4 Job / Khedmot Management

- **Purpose:** CRUD & moderation of all job posts
- **Pages:**
  - `/admin/jobs` — list + filters (status, category, district, upazila, type)
  - `/admin/jobs/[id]` — full detail + applications
  - `/admin/jobs/moderation-queue` — pending approval
  - `/admin/jobs/emergency` — emergency/crisis postings (Feature 15)
- **Components:** `JobStatusBadge`, `CategoryPicker`, `LocationPicker (District→Upazila)`, `SalaryRangeInput`, `AccommodationToggle`, `ApplicationsTable` (nested)
- **Access:** Admin/Moderator can approve & edit; Viewer read-only
- **Actions:** Approve / reject / feature / unpublish / soft-delete / edit / duplicate / mark emergency

### 2.5 Application Management

- **Purpose:** Oversee job applications & their lifecycle
- **Pages:**
  - `/admin/applications`
  - `/admin/applications/[id]`
- **Components:** `StatusPipeline` (Applied → Under Review → Shortlisted → Selected / Rejected), `TimelineView`, `MessageThread`
- **Access:** Admin, Moderator, Support (read)
- **Actions:** Change status, add internal note, flag abuse, export

### 2.6 Category & Taxonomy

- **Purpose:** Manage position categories (30+ Islamic roles), skills, specializations, languages
- **Pages:**
  - `/admin/categories` (positions)
  - `/admin/skills`
  - `/admin/specializations` (Hadith, Fiqh, Tafsir…)
- **Components:** `SortableTree`, `BilingualNameInput (bn/en)`, `IconPicker`
- **Access:** Admin+ write, all read
- **Actions:** Create / reorder / translate / archive

### 2.7 Geography Management

- **Purpose:** Manage Districts & Upazilas used in filters
- **Pages:** `/admin/geography/districts`, `/admin/geography/upazilas`
- **Components:** `HierarchicalTable`, `BulkImportCSV`
- **Access:** Admin+ write
- **Actions:** CRUD, import/export, merge duplicates

### 2.8 Verification Center

- **Purpose:** Unified queue for institution & seeker verification (Feature 7)
- **Pages:** `/admin/verification`
- **Components:** `QueueTabs (Institutions | Seekers | Certificates)`, `DocumentViewer`, `DecisionPanel`
- **Access:** Verification Mgr primary, Admin+ fallback
- **Actions:** Approve / reject with reason, request more docs, issue badge

### 2.9 Notification Management

- **Purpose:** Push notifications, in-app alerts, email, SMS campaigns (Feature 6)
- **Pages:**
  - `/admin/notifications/templates`
  - `/admin/notifications/campaigns`
  - `/admin/notifications/logs`
- **Components:** `TemplateEditor` (bn/en variables), `SegmentBuilder` (by role/district/category), `ScheduleForm`, `DeliveryLogTable`
- **Access:** Admin+ create/send; Moderator draft only
- **Actions:** Create template, target segment, schedule / send now, A-B split, view delivery analytics

### 2.10 Content / Blog & Resources

- **Purpose:** Islamic knowledge articles, career guidance (Features 12, 14)
- **Pages:**
  - `/admin/blog/posts`
  - `/admin/blog/posts/[id]/edit`
  - `/admin/blog/categories`
- **Components:** `MarkdownEditor`, `SEOFields`, `BilingualTabs`, `FeaturedToggle`
- **Access:** Moderator+ CRUD
- **Actions:** Publish, schedule, translate, feature

### 2.11 Islamic Features Management

- **Purpose:** Prayer-time data sources, Hijri calendar events, Ramadan schedule (Feature 5)
- **Pages:**
  - `/admin/islamic/prayer-sources` (API keys, calculation methods per district)
  - `/admin/islamic/hijri-events`
- **Components:** `CalculationMethodSelector`, `EventCalendar`
- **Access:** Admin+
- **Actions:** Configure calculation method (MWL, ISNA, Karachi), add important dates

### 2.12 Reports & Analytics

- **Purpose:** Regional trends, category popularity, success rates (Feature 11)
- **Pages:**
  - `/admin/analytics/overview`
  - `/admin/analytics/jobs`
  - `/admin/analytics/regions`
  - `/admin/analytics/users`
  - `/admin/analytics/exports`
- **Components:** `DateRangePicker`, `GeoHeatmap`, `FunnelChart`, `CohortTable`, `ExportScheduler`
- **Access:** All admin roles (scoped)
- **Actions:** Build custom report, schedule CSV export to email

### 2.13 Reports & Abuse Management

- **Purpose:** Handle user-reported content, fraud jobs, spam
- **Pages:** `/admin/reports`
- **Components:** `ReportQueue`, `LinkedEntityPreview`
- **Access:** Moderator+
- **Actions:** Resolve, dismiss, escalate, take action on target

### 2.14 Support / Tickets (optional for MVP)

- **Pages:** `/admin/support/tickets`
- **Components:** `TicketList`, `ConversationView`
- **Access:** Support, Admin, Super Admin

### 2.15 Role & Permission Management

- **Purpose:** Manage admin roles and permissions (Super Admin only)
- **Pages:**
  - `/admin/roles`
  - `/admin/roles/[id]/permissions`
- **Components:** `PermissionMatrix`, `RoleForm`
- **Access:** `super_admin` only
- **Actions:** Create role, edit permissions, clone role

### 2.16 System Settings

- **Purpose:** Global configuration
- **Pages:**
  - `/admin/settings/general` (site name, contact)
  - `/admin/settings/localization` (bn/en/ar)
  - `/admin/settings/integrations` (SMS, email, push, payment)
  - `/admin/settings/feature-flags`
  - `/admin/settings/legal` (ToS, Privacy)
- **Access:** Super Admin; Admin read-only for most

### 2.17 Audit Log

- **Pages:** `/admin/audit-log`
- **Components:** `AuditTable`, `DiffViewer`
- **Access:** Admin+

---

## 3. API Todo List

> All admin APIs prefixed `/api/admin/*` (NextAuth session required).
> All mobile APIs prefixed `/api/v1/*` (JWT Bearer required).
> Public APIs `/api/v1/public/*` (no auth).
> Priority: **P0** = blocking MVP · **P1** = required launch · **P2** = post-launch.

### 3.1 Auth & Session

| Method | Endpoint                  | Description                        | Auth           | Priority |
| ------ | ------------------------- | ---------------------------------- | -------------- | :------: |
| POST   | /api/auth/login           | Admin login (NextAuth credentials) | Public         |    P0    |
| POST   | /api/auth/logout          | Admin logout                       | Admin          |    P0    |
| GET    | /api/auth/session         | Current admin session              | Admin          |    P0    |
| POST   | /api/auth/forgot-password | Request reset email                | Public         |    P1    |
| POST   | /api/auth/reset-password  | Complete password reset            | Public (token) |    P1    |
| POST   | /api/v1/auth/register     | Mobile user signup                 | Public         |    P0    |
| POST   | /api/v1/auth/login        | Mobile login → JWT + refresh       | Public         |    P0    |
| POST   | /api/v1/auth/refresh      | Refresh JWT                        | Refresh token  |    P0    |
| POST   | /api/v1/auth/logout       | Invalidate refresh token           | Mobile         |    P0    |
| POST   | /api/v1/auth/otp/request  | Phone OTP request                  | Public         |    P1    |
| POST   | /api/v1/auth/otp/verify   | Verify OTP → JWT                   | Public         |    P1    |
| POST   | /api/v1/auth/social       | Google / Apple sign-in             | Public         |    P2    |

### 3.2 User Management (Admin)

| Method | Endpoint                            | Description                    | Auth Role        | Priority |
| ------ | ----------------------------------- | ------------------------------ | ---------------- | :------: |
| GET    | /api/admin/users                    | List users (filter, paginate)  | admin+           |    P0    |
| GET    | /api/admin/users/:id                | Get user detail                | admin+ / support |    P0    |
| POST   | /api/admin/users                    | Create admin user              | super_admin      |    P0    |
| PATCH  | /api/admin/users/:id                | Update user                    | admin+           |    P0    |
| POST   | /api/admin/users/:id/suspend        | Suspend user                   | admin+           |    P0    |
| POST   | /api/admin/users/:id/reactivate     | Reactivate                     | admin+           |    P1    |
| DELETE | /api/admin/users/:id                | Soft delete                    | super_admin      |    P1    |
| POST   | /api/admin/users/:id/impersonate    | Generate impersonation token   | super_admin      |    P2    |
| POST   | /api/admin/users/:id/reset-password | Force reset                    | admin+           |    P1    |
| POST   | /api/admin/users/bulk-action        | Bulk suspend / delete / notify | admin+           |    P1    |
| GET    | /api/admin/users/export             | CSV/XLSX export                | admin+           |    P1    |

### 3.3 Institution / Employer (Admin)

| Method | Endpoint                                        | Description           | Auth Role                | Priority |
| ------ | ----------------------------------------------- | --------------------- | ------------------------ | :------: |
| GET    | /api/admin/institutions                         | List                  | admin+                   |    P0    |
| GET    | /api/admin/institutions/:id                     | Detail                | admin+                   |    P0    |
| PATCH  | /api/admin/institutions/:id                     | Update                | admin+                   |    P0    |
| GET    | /api/admin/institutions/verification-queue      | Pending verifications | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/institutions/:id/verify              | Approve verification  | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/institutions/:id/reject-verification | Reject with reason    | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/institutions/:id/trusted-badge       | Issue / revoke badge  | admin+                   |    P1    |
| POST   | /api/admin/institutions/:id/block               | Block institution     | admin+                   |    P1    |

### 3.4 Job / Khedmot (Admin)

| Method | Endpoint                           | Description            | Auth Role         | Priority |
| ------ | ---------------------------------- | ---------------------- | ----------------- | :------: |
| GET    | /api/admin/jobs                    | List (filters)         | admin+            |    P0    |
| GET    | /api/admin/jobs/:id                | Detail                 | admin+            |    P0    |
| POST   | /api/admin/jobs                    | Create (admin-posted)  | admin+            |    P1    |
| PATCH  | /api/admin/jobs/:id                | Update                 | admin+            |    P0    |
| DELETE | /api/admin/jobs/:id                | Soft delete            | admin+            |    P0    |
| POST   | /api/admin/jobs/:id/approve        | Approve                | admin+, moderator |    P0    |
| POST   | /api/admin/jobs/:id/reject         | Reject w/ reason       | admin+, moderator |    P0    |
| POST   | /api/admin/jobs/:id/feature        | Feature / unfeature    | admin+            |    P1    |
| POST   | /api/admin/jobs/:id/mark-emergency | Mark emergency posting | admin+            |    P2    |
| GET    | /api/admin/jobs/moderation-queue   | Pending moderation     | admin+, moderator |    P0    |

### 3.5 Application (Admin)

| Method | Endpoint                           | Description   | Auth Role         | Priority |
| ------ | ---------------------------------- | ------------- | ----------------- | :------: |
| GET    | /api/admin/applications            | List          | admin+, support   |    P0    |
| GET    | /api/admin/applications/:id        | Detail        | admin+, support   |    P0    |
| PATCH  | /api/admin/applications/:id/status | Change status | admin+            |    P0    |
| POST   | /api/admin/applications/:id/flag   | Flag abuse    | admin+, moderator |    P1    |
| GET    | /api/admin/applications/export     | Export        | admin+            |    P1    |

### 3.6 Categories, Skills, Geography (Admin)

| Method                | Endpoint                         | Description     | Auth Role | Priority |
| --------------------- | -------------------------------- | --------------- | --------- | :------: |
| GET                   | /api/admin/categories            | List            | admin+    |    P0    |
| POST                  | /api/admin/categories            | Create          | admin+    |    P0    |
| PATCH                 | /api/admin/categories/:id        | Update          | admin+    |    P0    |
| DELETE                | /api/admin/categories/:id        | Archive         | admin+    |    P1    |
| POST                  | /api/admin/categories/reorder    | Bulk reorder    | admin+    |    P1    |
| GET/POST/PATCH/DELETE | /api/admin/skills[/:id]          | CRUD            | admin+    |    P1    |
| GET/POST/PATCH/DELETE | /api/admin/specializations[/:id] | CRUD            | admin+    |    P1    |
| GET/POST/PATCH/DELETE | /api/admin/districts[/:id]       | CRUD            | admin+    |    P0    |
| GET/POST/PATCH/DELETE | /api/admin/upazilas[/:id]        | CRUD            | admin+    |    P0    |
| POST                  | /api/admin/geography/import      | CSV bulk import | admin+    |    P1    |

### 3.7 Verification (Admin)

| Method | Endpoint                                 | Description            | Auth Role                | Priority |
| ------ | ---------------------------------------- | ---------------------- | ------------------------ | :------: |
| GET    | /api/admin/verification                  | Unified queue          | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/verification/:id/approve      | Approve item           | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/verification/:id/reject       | Reject                 | verification_mgr, admin+ |    P0    |
| POST   | /api/admin/verification/:id/request-info | Request more documents | verification_mgr, admin+ |    P1    |

### 3.8 Notifications (Admin)

| Method                | Endpoint                                | Description         | Auth Role         | Priority |
| --------------------- | --------------------------------------- | ------------------- | ----------------- | :------: |
| GET/POST/PATCH/DELETE | /api/admin/notification-templates[/:id] | Templates CRUD      | admin+            |    P1    |
| POST                  | /api/admin/notifications/send           | Send to segment     | admin+            |    P1    |
| POST                  | /api/admin/notifications/schedule       | Schedule campaign   | admin+            |    P1    |
| GET                   | /api/admin/notifications/campaigns      | List campaigns      | admin+            |    P1    |
| GET                   | /api/admin/notifications/logs           | Delivery logs       | admin+            |    P1    |
| POST                  | /api/admin/notifications/test           | Send to self (test) | admin+, moderator |    P2    |

### 3.9 Blog / Content (Admin)

| Method | Endpoint                          | Description         | Auth Role  | Priority |
| ------ | --------------------------------- | ------------------- | ---------- | :------: |
| GET    | /api/admin/blog/posts             | List                | moderator+ |    P2    |
| GET    | /api/admin/blog/posts/:id         | Detail              | moderator+ |    P2    |
| POST   | /api/admin/blog/posts             | Create              | moderator+ |    P2    |
| PATCH  | /api/admin/blog/posts/:id         | Update              | moderator+ |    P2    |
| DELETE | /api/admin/blog/posts/:id         | Delete              | moderator+ |    P2    |
| POST   | /api/admin/blog/posts/:id/publish | Publish / unpublish | moderator+ |    P2    |

### 3.10 Islamic Content (Admin)

| Method                | Endpoint                              | Description         | Auth Role | Priority |
| --------------------- | ------------------------------------- | ------------------- | --------- | :------: |
| GET/PATCH             | /api/admin/islamic/prayer-settings    | Calculation methods | admin+    |    P1    |
| GET/POST/PATCH/DELETE | /api/admin/islamic/hijri-events[/:id] | CRUD                | admin+    |    P2    |

### 3.11 Reports, Analytics, Abuse (Admin)

| Method | Endpoint                       | Description               | Auth Role  | Priority |
| ------ | ------------------------------ | ------------------------- | ---------- | :------: |
| GET    | /api/admin/stats/overview      | KPI counts                | viewer+    |    P0    |
| GET    | /api/admin/stats/jobs          | Job metrics               | viewer+    |    P0    |
| GET    | /api/admin/stats/applications  | Application funnel        | viewer+    |    P0    |
| GET    | /api/admin/stats/users         | User growth               | viewer+    |    P0    |
| GET    | /api/admin/stats/regions       | Regional trends (heatmap) | viewer+    |    P1    |
| GET    | /api/admin/stats/categories    | Popular categories        | viewer+    |    P1    |
| POST   | /api/admin/exports             | Create export job         | admin+     |    P1    |
| GET    | /api/admin/exports/:id         | Export status / download  | admin+     |    P1    |
| GET    | /api/admin/reports             | Abuse reports queue       | moderator+ |    P1    |
| POST   | /api/admin/reports/:id/resolve | Resolve / dismiss         | moderator+ |    P1    |

### 3.12 Role & Permission Management (Admin)

| Method | Endpoint                         | Description      | Auth Role   | Priority |
| ------ | -------------------------------- | ---------------- | ----------- | :------: |
| GET    | /api/admin/roles                 | List roles       | super_admin |    P1    |
| POST   | /api/admin/roles                 | Create role      | super_admin |    P1    |
| PATCH  | /api/admin/roles/:id             | Update role      | super_admin |    P1    |
| DELETE | /api/admin/roles/:id             | Delete role      | super_admin |    P2    |
| GET    | /api/admin/permissions           | List permissions | super_admin |    P1    |
| PATCH  | /api/admin/roles/:id/permissions | Update mapping   | super_admin |    P1    |

### 3.13 Settings & Audit (Admin)

| Method    | Endpoint                      | Description         | Auth Role   | Priority |
| --------- | ----------------------------- | ------------------- | ----------- | :------: |
| GET/PATCH | /api/admin/settings           | Key-value settings  | super_admin |    P1    |
| GET       | /api/admin/feature-flags      | List                | admin+      |    P2    |
| PATCH     | /api/admin/feature-flags/:key | Toggle              | super_admin |    P2    |
| GET       | /api/admin/audit-log          | Paginated audit log | admin+      |    P1    |

### 3.14 Mobile App APIs (Public + Authed)

#### Public (no auth)

| Method | Endpoint                              | Description                 | Priority |
| ------ | ------------------------------------- | --------------------------- | :------: |
| GET    | /api/v1/public/categories             | Position categories (bn/en) |    P0    |
| GET    | /api/v1/public/districts              | Districts                   |    P0    |
| GET    | /api/v1/public/districts/:id/upazilas | Upazilas in district        |    P0    |
| GET    | /api/v1/public/jobs                   | Paginated public job feed   |    P0    |
| GET    | /api/v1/public/jobs/:id               | Job detail                  |    P0    |
| GET    | /api/v1/public/jobs/search            | Search & filter             |    P0    |
| GET    | /api/v1/public/institutions/popular   | Popular institutions        |    P1    |
| GET    | /api/v1/public/institutions/:id       | Institution profile         |    P1    |
| GET    | /api/v1/public/blog                   | Blog feed                   |    P2    |
| GET    | /api/v1/public/blog/:slug             | Blog detail                 |    P2    |
| GET    | /api/v1/public/prayer-times           | By lat/lng or district      |    P1    |
| GET    | /api/v1/public/hijri-calendar         | Month events                |    P2    |

#### Authenticated — Job Seeker

| Method | Endpoint                      | Description                  | Priority |
| ------ | ----------------------------- | ---------------------------- | :------: |
| GET    | /api/v1/me                    | My profile                   |    P0    |
| PATCH  | /api/v1/me                    | Update profile               |    P0    |
| POST   | /api/v1/me/avatar             | Upload avatar (presigned S3) |    P1    |
| POST   | /api/v1/me/resume             | Upload resume                |    P1    |
| POST   | /api/v1/me/certificates       | Upload certificate           |    P1    |
| POST   | /api/v1/me/device-token       | Register FCM / APNs token    |    P0    |
| GET    | /api/v1/me/saved-jobs         | Saved jobs list              |    P0    |
| POST   | /api/v1/me/saved-jobs/:jobId  | Save                         |    P0    |
| DELETE | /api/v1/me/saved-jobs/:jobId  | Unsave                       |    P0    |
| GET    | /api/v1/me/applications       | My applications              |    P0    |
| POST   | /api/v1/jobs/:id/apply        | Apply to job                 |    P0    |
| GET    | /api/v1/me/job-alerts         | Alert preferences            |    P1    |
| PATCH  | /api/v1/me/job-alerts         | Update alerts                |    P1    |
| GET    | /api/v1/me/notifications      | Notifications feed (cursor)  |    P0    |
| POST   | /api/v1/me/notifications/read | Mark read                    |    P0    |
| POST   | /api/v1/reports               | Report job / user            |    P1    |
| GET    | /api/v1/feed                  | Personalized home feed       |    P1    |

#### Authenticated — Employer

| Method | Endpoint                          | Description              | Priority |
| ------ | --------------------------------- | ------------------------ | :------: |
| GET    | /api/v1/employer/me               | Employer profile         |    P0    |
| PATCH  | /api/v1/employer/me               | Update profile           |    P0    |
| POST   | /api/v1/employer/jobs             | Create job               |    P0    |
| GET    | /api/v1/employer/jobs             | My jobs                  |    P0    |
| GET    | /api/v1/employer/jobs/:id         | Detail                   |    P0    |
| PATCH  | /api/v1/employer/jobs/:id         | Update                   |    P0    |
| DELETE | /api/v1/employer/jobs/:id         | Close                    |    P0    |
| GET    | /api/v1/employer/applications     | Applications to my jobs  |    P0    |
| PATCH  | /api/v1/employer/applications/:id | Update status            |    P0    |
| POST   | /api/v1/employer/verify           | Submit verification docs |    P0    |
| GET    | /api/v1/employer/stats            | My dashboard metrics     |    P1    |

---

## 4. Mobile App API Considerations

### 4.1 Design Principles

- **Versioned** — all mobile APIs under `/api/v1/*`; breaking changes bump to `v2`.
- **JSON minimal** — only fields the UI needs; separate `detail` endpoints for heavy data.
- **Flat shape** — prefer flat keys + IDs over deeply nested objects; expand via `?include=`.
- **Bilingual** — responses return current locale from `Accept-Language` header; `name_bn` & `name_en` both available on public lookup endpoints.
- **Image CDN URLs** — every image field returns `{url, width, height, blurhash}`.
- **Error shape** — `{error: {code, message, details?}}`, HTTP status codes used.
- **ETag / Last-Modified** — on public list endpoints for 304 caching (offline mode, Feature 9).

### 4.2 Pagination — Cursor-Based (preferred)

Request: `?limit=20&cursor=eyJpZCI6MTIzLCJjcmVhdGVkQXQiOiIuLi4ifQ==`
Response:

```json
{
  "data": [
    /* items */
  ],
  "page_info": {
    "next_cursor": "eyJpZCI6MTQzfQ==",
    "has_next": true,
    "count": 20
  }
}
```

Benefits: stable under writes, efficient on indexed keys, offline-friendly.

Fallback to `page/limit` only for admin tables where jumping pages matters.

### 4.3 Example Mobile Response — `GET /api/v1/public/jobs`

```json
{
  "data": [
    {
      "id": "ckx...",
      "title_bn": "প্রধান হাফেজ",
      "title_en": "Head Hafez",
      "institution": { "id": "ck...", "name_bn": "...", "verified": true },
      "location": { "district_bn": "ঢাকা", "upazila_bn": "সাভার" },
      "salary_min": 15000,
      "salary_max": 25000,
      "salary_currency": "BDT",
      "employment_type": "full_time",
      "is_residential": true,
      "posted_at": "2026-04-18T10:00:00Z",
      "is_saved": false,
      "thumbnail": { "url": "...", "blurhash": "L6P..." }
    }
  ],
  "page_info": { "next_cursor": "...", "has_next": true, "count": 20 }
}
```

### 4.4 Real-Time

- **Push Notifications** — FCM (Android) + APNs (iOS) for job alerts, status changes, prayer reminders. Device token registered via `/api/v1/me/device-token`.
- **Server-Sent Events (SSE)** — `/api/v1/stream/notifications` for live in-app badges (lighter than WebSocket for one-way).
- **WebSocket** — only if in-app chat between employer & seeker is added (Feature 4 "Communication"). Endpoint: `/ws/chat`, authenticated via JWT in `Sec-WebSocket-Protocol`. Post-MVP (P2).

### 4.5 Offline (Feature 9)

- Jobs list supports `If-Modified-Since` + cached response.
- Prayer-time endpoint returns 7 days forward so device can cache.
- Image URLs are immutable (content-hashed) to allow aggressive caching.

### 4.6 Security

- JWT access token: 15 min · Refresh token: 30 days (rotated on each use).
- Rate limit: 60 req/min/user on auth endpoints, 300 req/min on reads.
- File uploads: presigned S3 PUT URLs — backend never proxies binary.
- Sensitive PII (phone, address) requires `profile.read` scope; masked for non-owners.

---

## 5. Suggested Database Schema (Prisma / PostgreSQL)

### 5.1 Core Tables

```
user                  (id, email, phone, password_hash, user_type[seeker|employer|admin],
                       status, locale, created_at, updated_at, deleted_at)

admin_user            (user_id → user, primary_role_id → role)

seeker_profile        (user_id → user, full_name_bn, full_name_en, father_name, dob, gender,
                       district_id, upazila_id, address, qualification_level,
                       experience_years, expected_salary_min, expected_salary_max,
                       current_position, avatar_url, resume_url, bio, is_public)

employer_profile      (user_id → user, institution_name_bn, institution_name_en,
                       institution_type[madrasa|mosque|school], district_id, upazila_id,
                       address, contact_phone, website, founded_year, logo_url,
                       verified_at, trusted_badge, about)

district              (id, name_bn, name_en, code)
upazila               (id, district_id → district, name_bn, name_en, code)

category              (id, slug, name_bn, name_en, icon, order, parent_id → category?)
skill                 (id, slug, name_bn, name_en)
specialization        (id, slug, name_bn, name_en)  -- Hadith, Fiqh, Tafsir…
language              (id, code, name_bn, name_en)

job                   (id, employer_id → employer_profile, title_bn, title_en,
                       category_id → category, description_bn, description_en,
                       district_id, upazila_id, employment_type[full_time|part_time|shift],
                       is_residential, salary_min, salary_max, salary_currency,
                       experience_min_years, gender_requirement, vacancies,
                       application_deadline, contact_phone, contact_email,
                       status[draft|pending|approved|rejected|closed|expired],
                       is_featured, is_emergency, posted_at, approved_at,
                       created_at, updated_at, deleted_at)

job_skill             (job_id, skill_id)  -- many-to-many
job_specialization    (job_id, specialization_id)
job_language          (job_id, language_id)

application           (id, job_id → job, seeker_id → seeker_profile, cover_letter,
                       resume_snapshot_url,
                       status[applied|under_review|shortlisted|selected|rejected|withdrawn],
                       applied_at, status_updated_at, internal_note)

application_event     (id, application_id, actor_id, from_status, to_status, note, at)

saved_job             (user_id, job_id, saved_at)  PK(user_id, job_id)

seeker_education      (id, seeker_id, degree_level, institution, passing_year)
seeker_experience     (id, seeker_id, title, institution, from_date, to_date, description)
seeker_certificate    (id, seeker_id, title, file_url, issued_by, issued_at,
                       verification_status)

verification_request  (id, subject_type[seeker|employer|certificate], subject_id,
                       documents_json, status[pending|approved|rejected|info_requested],
                       handled_by → admin_user, decision_reason, submitted_at, decided_at)

notification          (id, user_id, type, title_bn, title_en, body_bn, body_en,
                       data_json, is_read, sent_via[push|email|sms|in_app], sent_at)

notification_template (id, key, channel, locale, subject, body, variables_json)
notification_campaign (id, template_id, segment_json, scheduled_at, status, stats_json)

device_token          (id, user_id, platform[ios|android|web], token, last_seen_at)

prayer_setting        (id, district_id, calculation_method, fajr_angle, isha_angle,
                       adjustments_json)

hijri_event           (id, hijri_date, gregorian_date, title_bn, title_en, description,
                       is_holiday)

blog_post             (id, slug, title_bn, title_en, body_bn, body_en, cover_url,
                       author_id, category, status, published_at)

report                (id, reporter_id, subject_type[job|user|message], subject_id,
                       reason, description, status[open|resolved|dismissed],
                       handled_by, handled_at)

audit_log             (id, actor_id, action, resource_type, resource_id, diff_json,
                       ip, user_agent, at)

setting               (key, value_json, updated_by, updated_at)
feature_flag          (key, enabled, rollout_percent, updated_at)
```

### 5.2 RBAC Tables

```
role                  (id, slug, name, description, is_system)
permission            (id, slug, resource, action, description)
role_permission       (role_id, permission_id)  PK composite
user_role             (user_id, role_id, granted_by, granted_at)  PK composite
```

Bootstrap roles seeded: `super_admin`, `admin`, `moderator`, `verification_mgr`, `support`, `viewer`.

### 5.3 Relationships (high level)

- `user 1..1 seeker_profile` / `employer_profile` / `admin_user` (by user_type)
- `user M..M role` via `user_role`
- `role M..M permission` via `role_permission`
- `employer 1..N job 1..N application N..1 seeker`
- `district 1..N upazila`
- `job N..M skill / specialization / language`

### 5.4 Indexing Strategy

- `job` → (status, posted_at DESC), (district_id, upazila_id, status), (category_id, status)
- `application` → (job_id, status), (seeker_id, applied_at DESC)
- `user` → unique(email), unique(phone), (status, user_type)
- Full-text: `job.title_bn / description_bn` via `pg_trgm` + GIN index; same for `_en`
- `audit_log` → (actor_id, at DESC), (resource_type, resource_id)

---

## 6. Implementation Order (Sprint Plan)

### Phase 1 — Foundation (Sprints 1-2, ~2 weeks)

> Goal: skeleton you can log into and see audit-logged actions.

1. Init Next.js latest project with TypeScript, Tailwind, shadcn/ui, ESLint, Prettier.
2. Set up Prisma + PostgreSQL + Redis; run initial migration for `user`, `role`, `permission`, `role_permission`, `user_role`, `audit_log`, `setting`, `session`.
3. Seed roles & permissions matrix from §1.3.
4. Implement NextAuth.js credentials provider for admin; JWT + refresh for mobile (`/api/v1/auth/*`).
5. Build `middleware.ts` edge auth + role gate.
6. Build `lib/auth/permissions.ts`, `with-auth.ts`, `require-role.ts`, `<Can>` component.
7. Build `(admin)/layout.tsx` with sidebar, topbar, role-aware nav; 401 / 403 / 404 pages.
8. Implement `/admin/audit-log` read-only page.
9. Implement `/admin/roles` and `/admin/roles/:id/permissions` (super_admin only).
10. CI: GitHub Actions → lint, typecheck, test, prisma validate.

**Deliverables:** Login page, protected admin shell, role management, audit log.

### Phase 2 — Core Modules (Sprints 3-5, ~3 weeks)

1. **Taxonomy & Geography** — migrate + seed 30+ categories & all Bangladesh districts/upazilas (from `kowmi_khedmot.md`). Admin CRUD screens.
2. **User Management** — `/admin/users`, detail, suspend, reset, bulk actions. Export.
3. **Institution Management** — list, detail, verification queue, approve/reject, trusted badge.
4. **Job Management** — list with filters, detail, approve/reject, moderation queue, emergency flag.
5. **Application Management** — list, detail, status pipeline, internal notes.
6. **Mobile Public APIs (P0)** — `/api/v1/public/categories|districts|upazilas|jobs|jobs/:id|jobs/search|institutions/:id`.
7. **Mobile Authed APIs (P0)** — profile, saved jobs, applications, apply, device token, notifications feed.
8. **Mobile Employer APIs (P0)** — jobs CRUD, applications management, profile, verification submit.

**Deliverables:** Flutter app can fully function against new backend; admin can moderate the entire job lifecycle.

### Phase 3 — Analytics & Advanced Features (Sprints 6-7, ~2 weeks)

1. **Stats APIs** — overview, jobs, applications, users, regions heatmap, categories.
2. **Analytics Dashboards** — charts using Recharts / Tremor; date-range filter; drill-downs.
3. **Export Jobs** — queued via Redis + BullMQ; S3 storage; email link when ready.
4. **Notification System** — templates, segment builder, campaigns, push via FCM/APNs, delivery logs.
5. **Verification Center** — unified queue (institutions + seekers + certificates).
6. **Reports & Abuse Queue** — moderation workflow.
7. **Feature Flags & Settings** — config UI.

**Deliverables:** Real KPI dashboard, working notifications, full moderation toolkit.

### Phase 4 — Mobile API Polish & Optimization (Sprints 8-9, ~2 weeks)

1. **Cursor pagination** across all list endpoints; benchmark & add indexes.
2. **ETag / Last-Modified** caching + CDN rules for public endpoints.
3. **Rate limiting** (Upstash or self-hosted Redis) on auth & write endpoints.
4. **SSE `/stream/notifications`** for in-app badge updates.
5. **Offline support** — ensure `jobs/search`, `prayer-times` cache friendly; image URLs content-hashed.
6. **Islamic content** — prayer-time calculation service, Hijri events admin.
7. **Blog** — admin editor + public feed.
8. **Performance** — Lighthouse, React Query prefetch, bundle analysis.
9. **Security hardening** — OWASP checks, helmet-equivalent headers, CSP, input validation via Zod, dependency audit.
10. **Observability** — Sentry, OpenTelemetry traces, structured logs.

**Deliverables:** Production-grade, cacheable, observable, secure mobile APIs + content systems.

### Post-Launch / P2

- Chat (WebSocket) between employer ↔ seeker
- Social login (Google / Apple)
- Payment / subscription for featured job posts
- A/B testing infrastructure for notifications
- Recommendation engine for personalized feed

---

## 7. Agent-Mode Execution Checklist (bite-sized)

Each item is self-contained; run in order within a phase.

- [ ] **FND-01** Create Next.js latest TS project; add Tailwind, shadcn/ui, ESLint, Prettier.
- [ ] **FND-02** Add Prisma + Postgres docker-compose; create `schema.prisma` with §5.1/5.2 base tables.
- [ ] **FND-03** Migration + seed script for roles & permissions.
- [ ] **FND-04** Implement NextAuth credentials provider for admin users; session callback loads roles.
- [ ] **FND-05** Implement mobile JWT + refresh endpoints; rotation + revocation via Redis.
- [ ] **FND-06** Write `lib/auth/permissions.ts` with `hasPermission(user, 'resource:action')`.
- [ ] **FND-07** Build `withAuth()` API wrapper + `requireRole()` RSC helper + `<Can>` component.
- [ ] **FND-08** `middleware.ts` edge auth for `/admin/*` + `/api/admin/*`.
- [ ] **FND-09** Build admin shell layout: sidebar, topbar, 401/403/404 pages.
- [ ] **FND-10** Implement `/admin/audit-log` + `/admin/roles` + permission matrix UI.
- [ ] **CORE-01** Seed 30+ categories from `kowmi_khedmot.md`.
- [ ] **CORE-02** Seed Bangladesh districts + upazilas (CSV import).
- [ ] **CORE-03** Build User Management module (list + detail + suspend + bulk).
- [ ] **CORE-04** Build Institution Management + Verification queue.
- [ ] **CORE-05** Build Job Management + Moderation queue.
- [ ] **CORE-06** Build Application Management + Status pipeline.
- [ ] **API-01** Public mobile APIs (categories, geography, jobs feed & search).
- [ ] **API-02** Seeker mobile APIs (profile, saved, apply, applications, notifications).
- [ ] **API-03** Employer mobile APIs (jobs CRUD, applications, verification).
- [ ] **ANL-01** Stats APIs + Tremor dashboards.
- [ ] **ANL-02** Export jobs via BullMQ + S3.
- [ ] **NTF-01** Notification templates + segment builder.
- [ ] **NTF-02** FCM + APNs dispatch; delivery logging.
- [ ] **OPT-01** Cursor pagination + indexes.
- [ ] **OPT-02** ETag caching + CDN rules.
- [ ] **OPT-03** Rate limiting (Upstash).
- [ ] **OPT-04** SSE notification stream.
- [ ] **OBS-01** Sentry + OpenTelemetry + structured logging.
- [ ] **SEC-01** Zod validation on every handler; OWASP headers; CSP.

---

## 8. Appendices

### 8.1 Folder Structure (proposed)

```
ummah-jobs-admin/
├── app/
│   ├── (auth)/login/page.tsx
│   ├── (admin)/
│   │   ├── layout.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── users/…
│   │   ├── institutions/…
│   │   ├── jobs/…
│   │   ├── applications/…
│   │   ├── categories/…
│   │   ├── geography/…
│   │   ├── verification/…
│   │   ├── notifications/…
│   │   ├── blog/…
│   │   ├── islamic/…
│   │   ├── analytics/…
│   │   ├── reports/…
│   │   ├── roles/…
│   │   ├── settings/…
│   │   └── audit-log/page.tsx
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── admin/**/route.ts
│       └── v1/**/route.ts
├── components/
│   ├── ui/            (shadcn)
│   ├── auth/Can.tsx
│   ├── tables/DataTable.tsx
│   └── forms/…
├── lib/
│   ├── auth/
│   ├── db/prisma.ts
│   ├── rbac/permissions.ts
│   ├── validators/   (Zod schemas)
│   ├── services/     (business logic)
│   └── utils/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── middleware.ts
├── tests/
└── docker-compose.yml
```

### 8.2 Environment Variables

```
DATABASE_URL=
REDIS_URL=
NEXTAUTH_SECRET=
NEXTAUTH_URL=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
S3_ENDPOINT= S3_BUCKET= S3_ACCESS_KEY= S3_SECRET_KEY=
FCM_SERVER_KEY=
APNS_KEY_ID= APNS_TEAM_ID= APNS_PRIVATE_KEY=
SMTP_HOST= SMTP_USER= SMTP_PASS=
SMS_PROVIDER_KEY=
SENTRY_DSN=
```

### 8.3 Open Questions (confirm before Phase 1)

1. Single backend (Next.js API routes) OR separate NestJS service? → plan assumes Next.js API routes.
2. Hosting target — Vercel + managed Postgres (Neon/Supabase) OR self-hosted (Docker/K8s)?
3. SMS provider for OTP in Bangladesh (SSL Wireless, BulkSMSBD)?
4. Need Arabic full UI or only Islamic terms (plan assumes bn/en UI, ar for terms)?
5. Do we migrate existing Flutter app data, or start fresh?
6. Realtime chat required for MVP or P2 (plan assumes P2)?
