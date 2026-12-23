# Permissions

Who can do what in VAAD HR. This describes what the **server enforces today**
(as of 2026-12-21). Anything that looks wrong is listed under
[Open questions](#open-questions) rather than silently "fixed" here. When you
change an access rule in code, update this file in the same PR.

## Roles

| Role | Meaning |
|---|---|
| `admin` | Full control of the system and organization settings. |
| `hr` | Manages people, leave, documents, salary and payroll for everyone. |
| `manager` | An employee who also oversees their **direct reports**. |
| `employee` | Self-service: their own profile, leave, documents and salary. |

## Core rules

1. **The server decides.** Client route guards (`RoleRoute`) and hidden buttons are
   UX only. Every rule below must hold for direct API calls.
2. **Two checks per endpoint:**
   - *Route level:* `authenticate` + `requireRoles(...)`. Who may call it at all.
   - *Record level:* whose data this is. For employee-owned records use
     `assertCanAccessEmployee` (`server/src/utils/access.ts`).
3. **"Direct reports"** means employees whose `manager_id` is the manager's ID.
   Being a department's manager does **not** currently grant access to its members.
4. **Nobody acts on their own request** where approval is involved (for example,
   leave).
5. Employees with an exit status (`inactive`, `resigned`, `dismissed`,
   `terminated`) cannot log in, and their existing tokens stop working on the next
   request (`hasSystemAccess` in `server/src/utils/access.ts`). `active` and
   `unconfirmed` (new hires) have access.

## Legend

| Symbol | Meaning |
|---|---|
| ✅ | Allowed for any record |
| **Reports** | Only for their direct reports |
| **Own** | Only their own records |
| ❌ | Not allowed |

## Employees

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| View own profile (`/employees/me`) | ✅ | ✅ | ✅ | ✅ |
| List employees | ✅ | ✅ | Reports | ❌ |
| View an employee | ✅ | ✅ | Reports + own | ❌ (use `/me`) |
| Create employee | ✅ | ✅ | ❌ | ❌ |
| Edit any field (incl. status, bank, salary-related) | ✅ | Others only | ❌ | ❌ |
| Change system role | ✅ | ❌ | ❌ | ❌ |
| Edit own contact details* | ✅ | Own | Own | Own |
| Deactivate / terminate | ✅ | Others only | ❌ | ❌ |
| List managers | ✅ | ✅ | ❌ | ❌ |
| Contracts ending soon (`GET /employees/contracts-ending`) | ✅ | ✅ | Reports | ❌ |

\* Self-editable fields: `avatar_url`, `phone`, `alternate_phone`,
`residential_address`, `city`, `state_of_residence`, `emergency_contact_*`,
`next_of_kin_*`. HR editing their own record gets only these fields too (enforced in
`updateEmployee`), and only admin can change `role`: a request that changes it from
anyone else returns 403 `ROLE_CHANGE_FORBIDDEN`. Sending `manager_id: null` (or `""`)
removes the manager; an employee cannot be their own manager.

New employees are always created with role `employee` and a random 12-character
temporary password, returned once as `temporaryPassword` in the create response and
never stored in plain text.

Employment type (`full-time`, `part-time`, `contract`, `intern`) and `contract_end_date`
are not self-editable: only admin/HR set them, through create or edit. Contract and
intern records must have an end date after the hire date; for other types the server
clears it.

## Departments

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| Create department | ✅ | ❌ | ❌ | ❌ |
| View, list, stats, members, activity | ✅ | ✅ | ❌ | ❌ |
| Edit department, assign or remove manager | ✅ | ✅ | ❌ | ❌ |

## Leave

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| View leave types | ✅ | ✅ | ✅ | ✅ |
| Create / edit / delete leave types | ✅ | ✅ | ❌ | ❌ |
| Submit a leave request | Own | Own | Own | Own |
| Cancel a request (pending, or approved and not yet started²) | Own | Own | Own | Own |
| List leave requests | ✅ | ✅ | Reports + own | Own |
| View one leave request | ✅ | ✅ | Reports + own | Own |
| Approve / reject | ✅ (incl. own¹) | ✅ (not own) | Reports (not own) | ❌ |
| View own balance | ✅ | ✅ | ✅ | ✅ |
| View team balances (`/balance/team`) | — | — | Reports | — |
| Balances list (`/balance/all`) | ✅ | ✅ | Reports | ❌ |
| View one employee's balance (`/balance/:id`) | ✅ | ✅ | Reports + own | ❌ |
| Stats, on-leave, recent | ✅ | ✅ | Reports | Own |

"Reports" means direct reports (`employee.manager_id`), enforced in the service for every
leave endpoint (`assertCanAccessEmployee` for `/balance/:id`).

**Eligibility.** Each leave type can be limited by gender (female, male), employment type
and minimum months of service since `hire_date` (`leave.eligibility.ts`). An empty rule
means everyone. Only eligible people get a balance and can request the type; a request
from anyone else returns 403 `NOT_ELIGIBLE` with the reason, judged on the leave's start
date. Someone with no gender recorded doesn't qualify for a gender-limited type, and
someone with no hire date doesn't qualify for one with a service minimum. Balances follow
the rules automatically (`syncLeaveBalances`): when a leave type's rules change, when an
employee's gender, employment type, hire date or status changes, and daily at 00:05
(Lagos) for people reaching a service minimum. Untouched balances are removed when someone
stops qualifying; balances with days used or booked are kept. Gender is one of
`female`, `male`, `prefer_not_to_say` or empty, and only admin/HR set it.

² Cancelling gives the reserved days back to the balance and notifies the reviewer. Leave
that has already started can't be cancelled by the employee (400 `CANNOT_CANCEL_REQUEST`).
Reviewing is atomic: a request already reviewed or cancelled returns 409 `ALREADY_PROCESSED`.

¹ Admins may approve or decline their own leave (decided 2026-12-22). When they do,
all other active admins and HR get a "Leave self-approved" / "Leave self-declined"
notification, and the request shows the reviewer as "(self-reviewed)". HR and managers
still cannot review their own requests (403 `FORBIDDEN`).

## Documents

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| Manage document types | ✅ | ✅ | ❌ | ❌ |
| View document types | ✅ | ✅ | ✅ | ✅ |
| Upload a document for an employee | ✅ | ✅ | Own | Own |
| List an employee's documents and checklist | ✅ | ✅ | Reports + own | Own |
| View / download a document | ✅ | ✅ | Reports + own | Own |
| Verify (approve/reject) a document | ✅ | ✅ (not own) | ❌ | ❌ |
| Delete a document | ✅ | ✅ | Own, while pending (withdraw) | Own, while pending (withdraw) |
| All-documents list, stats, recent, expiring, expired | ✅ | ✅ | ❌ | ❌ |
| My Documents page (`/my-documents`) | ✅ | ✅ | ✅ | ✅ |

- Admin/HR uploads **for someone else** are approved at once. Every other upload,
  including admin/HR uploading their own, starts as `pending`.
- HR can't approve or reject their own documents; another HR or an admin must. Admins can.
- Only `pending` documents can be reviewed (a second review gets 409), and a rejection
  needs a reason.
- Non-staff see only active document types. A turned-off type takes no uploads.
- A type with an expiry needs a future expiry date on upload.
- A person's *current* document for a type is their newest upload that wasn't rejected.
  Checklists and expiry alerts use current documents of active employees only.

## Salary, payroll and payslips

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| View own salary (`/salaries/me`) | ✅ | ✅ | ✅ | ✅ |
| View salary history | ✅ | ✅ | Own | Own |
| List employees with salaries (people who have left are hidden) | ✅ | ✅ | ❌ | ❌ |
| View an employee's salary | ✅ | ✅ | ❌ | ❌ |
| Create / review an employee's salary | ✅ | Others only | ❌ | ❌ |
| Delete salary history entry | ✅ | Others only | ❌ | ❌ |
| Payroll overview, list and view runs | ✅ | ✅ | ❌ | ❌ |
| Payroll: prepare (up to next month), calculate, review, reopen, process, delete | ✅ | ✅ | ❌ | ❌ |
| Payroll: approve | ✅ | Not a run they reviewed | ❌ | ❌ |
| Download the bank schedule (approved or paid runs) | ✅ | ✅ | ❌ | ❌ |
| Generate / list payslips | ✅ | ✅ | ❌ | ❌ |
| List own payslips (`/payslips/me`, paid months only) | ✅ | ✅ | ✅ | ✅ |
| Download a payslip | ✅ | ✅ | Own | Own |

- **Steps:** DRAFT → CALCULATED → REVIEWED → APPROVED → PROCESSED (paid). Each step only
  moves from the step before it (409 otherwise). Reopen sends a reviewed or approved run
  back to CALCULATED and clears the sign-off; a paid run can't be reopened. Only draft or
  calculated runs can be recalculated or deleted.
- **Separation of duties:** HR can't approve a run they reviewed (403
  `SELF_APPROVAL_NOT_ALLOWED`); an admin can.
- **Notifications:** review and approval notify the other admin/HR users. Processing
  creates payslips in the background and tells each employee once theirs is ready;
  regenerating payslips notifies only people whose payslip was newly created.
- **Payslip downloads** use 5-minute signed URLs. Someone else's payslip returns 404 to a
  non-staff user, so its existence isn't revealed.

## Onboarding

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| View active onboarding materials | ✅ | ✅ | ✅ | ✅ |
| View archived materials (`?includeArchived=true`) | ✅ | ✅ | ❌ | ❌ |
| Create / edit / reorder / archive / delete materials | ✅ | ✅ | ❌ | ❌ |
| Own checklist: view, open, mark done, undo, sign off (`/onboarding/me/*`) | Own | Own | Own | Own |
| List onboarding progress (`GET /onboarding/assignments`) | ✅ | ✅ | Direct reports | ❌ |
| View one person's checklist (`GET /onboarding/assignments/:employeeId`) | ✅ | ✅ | Direct reports | ❌ |
| Start onboarding, change due date, remove (`/onboarding/assignments`, `/candidates`) | ✅ | ✅ | ❌ | ❌ |

- Every new employee is put on onboarding automatically when admin/HR create them.
- "Own" routes only act on the caller's own run (`employeeId = req.user.id`); there is no
  ID to tamper with. A sign-off requires the caller to type their profile name, is stored
  with the time and IP address, and can't be undone through the API.
- A material that anyone has completed or signed is archived instead of deleted, and a
  run with sign-offs can't be removed, so sign-off records are kept.

## Settings, notifications, dashboard

| Action | admin | hr | manager | employee |
|---|---|---|---|---|
| Edit own name, phone and photo | Own | Own | Own | Own |
| Change own sign-in email or job title | Own | Own | ❌ (ask HR) | ❌ (ask HR) |
| Notification preferences (`/api/settings/notifications`) | Own | Own | Own | Own |
| Security overview (`/api/settings/security`) | Own | Own | Own | Own |
| Integrations status, send test email (`/api/settings/integrations`) | ✅ | ✅ | ❌ | ❌ |
| View organization settings | ✅ | ✅ | ✅ | ✅ |
| Edit organization settings | ✅ | ✅ ⚠️ see Q7 | ❌ | ❌ |
| Upload / remove company logo | ✅ | ✅ ⚠️ see Q7 | ❌ | ❌ |
| Notifications: list, read/unread, mark all read, delete, clear read | Own | Own | Own | Own |
| Dashboard | Org-wide | Org-wide | Reports | Own |
| Change own password | ✅ | ✅ | ✅ | ✅ |
| List / sign out own devices (`/api/auth/sessions`) | Own | Own | Own | Own |

Notification routes (`/api/notifications/*`) only ever touch the caller's own rows:
every query filters by `user_id = req.user.id`, and an ID that belongs to someone
else returns 404 `NOTIFICATION_NOT_FOUND`, the same as an ID that doesn't exist.
Who *receives* a notification:

- Leave submitted or cancelled → the employee's manager, or all active admin/HR if there is no manager.
- Leave approved or declined → the employee.
- Employee created, updated, assigned a manager, deactivated or terminated → the people
  already notified by `employee.service.ts` (HR, the manager, the employee).
- Document uploaded by an employee → all active admin/HR (except the uploader and the owner).
- Document added for someone by admin/HR → the owner.
- Document approved or rejected → the owner, unless they reviewed it themselves. A rejection
  includes the reason.
- Expired or expiring documents (daily job, 08:00 Lagos time): a summary → all active
  admin/HR, at most once a day; and a reminder → the owner, 30 and 7 days before
  and on the expiry day. Each reminder is sent once.
- Contract or internship ending (daily job, 08:15) → all active admin/HR and the line
  manager, 30, 14, 7 and 1 days before, on the day, and the day after if the person is
  still active. At most once a day per person and milestone.
- Onboarding (`onboarding.notifications.ts`, `jobs/onboardingReminder.job.ts`):
  - Started → the new hire and their manager (not whoever started it).
  - Completed → the new hire, their manager and all active admin/HR.
  - Daily job, 08:30: due in 3 days, tomorrow or today → the new hire. Overdue (the day
    after the due date, then weekly) → the new hire, their manager and admin/HR. At most
    once a day per person and message.
- Departments (`department.notifications.ts`; the person who made the change is never
  notified, and only admin/HR get a link to the department page):
  - Created → all active admin/HR.
  - Renamed, deactivated or reactivated → the department's active members, its manager
    and all active admin/HR.
  - Description or profile (purpose, responsibilities, KPIs…) edited → its manager only.
  - Manager assigned, changed or removed → the new manager, the previous manager, and the
    members plus admin/HR (each gets a message worded for them).
  - Person added to or removed from a department → that person and the department's
    manager. A change that only touches `department_ids` skips the generic "profile
    updated" notification.
- Password changed or reset → that person only (type SECURITY), plus a confirmation email.

Notification preferences: each person chooses, per category, in-app on/off and email
on/off (default: in-app on, email on). `createNotification(s)` skips people who turned a
category off in-app and emails those who turned email on (about 5 seconds later, and only
if the notification row committed). SECURITY can't be turned off.

## Sessions and passwords

- Every sign-in creates an `AuthSession` row; the token carries its id (`sid`).
  `authenticate` checks the row on every request, so these take effect at once:
  - **Log out** (`POST /api/auth/logout`) ends that device's session.
  - **Sign out a device / all other devices** (Settings → Security): own sessions only;
    another person's session id returns 404 `SESSION_NOT_FOUND`.
  - **Change password** ends every other session of that person and voids any
    unused reset link; the current device stays signed in.
  - **Reset password** ends every session of that person.
  - **Inactive, terminated, resigned or dismissed** accounts are refused at login and on
    every request (`BLOCKED_STATUSES` in `auth.sessions.ts`).
- Sessions last 12 hours, or 30 days with "Keep me signed in". Tokens without a `sid`
  (issued before sessions existed) are refused, so everyone signs in once after deploy.
- A 401 carries a `code` (`SESSION_EXPIRED`, `SESSION_REVOKED`,
  `SESSION_PASSWORD_CHANGED`, `AUTH_ACCOUNT_DISABLED`) that the client shows on the
  login page.
- Reset links: 32 random bytes, stored only as a SHA-256 hash, single use, valid 30
  minutes, only the newest works. Not issued to inactive or terminated accounts.
- New passwords: 8–72 characters with at least one letter and one number (server-enforced).

## Public (no login)

- `POST /api/auth/login` (rate-limited: 5 failures per email and 30 per IP, per 15 min)
- `POST /api/auth/logout` (ends the session of the token sent; always 200)
- `POST /api/auth/forgot-password`: the same answer whether or not the email has an
  account. Rate-limited: 3 per email per hour; 20 per IP per 15 min, shared with the two
  reset endpoints below.
- `POST /api/auth/reset-password/verify` and `POST /api/auth/reset-password`: need a
  valid reset link token.
- `GET /api/locations/*` (countries, states, cities). ⚠️ See Q8.
- `GET /api/settings/branding`: company name and a signed logo URL only, for the sign-in page.

## Open questions

These are places where the current behavior may not be what the business wants.
Each needs a decision; then update the code and this file.

| # | Issue | Current behavior | Suggested |
|---|---|---|---|
| Q5 | **Client lets managers open department pages** (`/departments/:id`), but the server returns 403. | UI/server mismatch. | Either grant managers read access to departments they manage, or remove the client route. |
| Q6 | **Deactivate/terminate:** the service would allow a manager for their reports, but the route only allows admin/hr. | Route wins (admin/hr only). | Decide, then remove the dead branch. |
| Q7 | **Organization settings:** HR was given edit access when this was locked down. | admin + hr. | Confirm whether HR should keep it. |
| Q8 | **Location endpoints are public** and use a paid third-party API key. | No login, no rate limit. | Require login or add a rate limit. |
| Q9 | **Department managers vs. `manager_id`:** a department's manager has no access to its members unless they are also each member's `manager_id`. | `manager_id` only. | Decide whether department managers should count as managers. |

Resolved: **Q1** (only admin can change system roles; new employees are always
created as `employee`), **Q2** (on their own record HR is limited to
self-service fields, and cannot change their own status or salary), **Q3** (everyone can list and download their own
payslips; managers get no access to their reports' payslips), **Q4** (managers limited to their reports' leave balances) and **Q10**
(all exit statuses blocked at login and on every request), 2026-12-21.
