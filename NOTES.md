# Attendance System Trainer Notes

## 1) What this app is
- A role-based attendance and leave management app built with React.
- Uses json-server as a local API and data store (no external database).
- Three roles: student, staff/teacher, and admin.

## 2) Project structure (high level)
- `src/App.js`: app entry routing setup, roles, and protected routes.
- `src/context/AuthContext.js`: simulated auth, profile loading, and localStorage.
- `src/services/api.js`: centralized REST calls to json-server.
- `src/components/`:
  - `AppLayout.js`: shared sidebar + top bar layout.
  - `ProtectedRoute.js`: blocks routes for unauthorized roles.
- `src/pages/`:
  - `Login.js`, `Signup.js` for role-based auth.
  - `StudentDashboard.js`, `StaffDashboard.js`, `AdminDashboard.js` for role tasks.
- `db.json`: json-server database (accounts, students, staff, attendance, leaves).

## 3) Key data model (json-server)
- `accounts`: login credentials and role.
  - Example: `{ id, name, email, password, role }`
- `students`: student profile linked to `accounts`.
  - Example: `{ id, accountId, studentId, department, year, status }`
- `staff`: staff profile linked to `accounts`.
  - Example: `{ id, accountId, title, department, status }`
- `attendance`: student attendance logs.
  - Example: `{ id, studentId, date, status, checkIn, checkOut, notes }`
- `leaves`: leave requests from students.
  - Example: `{ id, studentId, from, to, reason, status, reviewedBy }`

Relationships are simple keys:
- `students.accountId -> accounts.id`
- `staff.accountId -> accounts.id`
- `attendance.studentId -> students.id`
- `leaves.studentId -> students.id`

## 4) Routing and auth flow
### Main routing flow
- Routes are defined in `src/App.js` using React Router.
- Public routes: `/login/:role` and `/signup/:role`.
- Protected routes: `/student`, `/staff`, `/admin`.

### ProtectedRoute behavior
- If no user is logged in, it redirects to the login page.
- If logged in but role does not match, it redirects to student login.

### AuthContext responsibilities
- Loads session from `localStorage` on app start.
- `login()` queries `/accounts?email=...&role=...` and checks the password.
- If login succeeds:
  - Stores the account in localStorage.
  - Loads profile data from `/students` or `/staff` based on role.
- `logout()` clears localStorage and context state.

## 5) Role-based workflows
### Student workflow
- Login as student.
- Student dashboard actions:
  - Submit attendance -> POST `/attendance`.
  - Submit leave request -> POST `/leaves` with `status: Pending`.
  - View attendance history and leave status.

### Staff workflow
- Login as staff.
- Staff dashboard actions:
  - View leave requests.
  - Approve or decline -> PATCH `/leaves/:id`.

### Admin workflow
- Login as admin.
- Admin dashboard actions:
  - View all students, staff, attendance, and leaves.
  - Remove student or staff -> DELETE `/students/:id` and `/accounts/:id`.
  - Override leave status -> PATCH `/leaves/:id`.

## 6) CRUD operations (examples)
### Create (POST)
- Signup creates account, then profile:
  - POST `/accounts`
  - POST `/students` or `/staff`

### Read (GET)
- Dashboards fetch data with GET:
  - `/students`, `/staff`, `/attendance`, `/leaves`

### Update (PATCH)
- Staff/admin update leave status:
  - PATCH `/leaves/:id` with `status` and `reviewedBy`

### Delete (DELETE)
- Admin removes a student or staff:
  - DELETE `/students/:id` or `/staff/:id`
  - DELETE `/accounts/:id`

## 7) Teaching tips (talk track)
- Start by showing how routing and role protection work.
- Then open `db.json` to explain data structure and relationships.
- Demonstrate a complete flow:
  1) Signup student.
  2) Student submits attendance.
  3) Student requests leave.
  4) Staff approves.
  5) Admin audits data.

## 8) Common questions
- Why json-server? It simulates a REST API quickly for learning/demo.
- Is this secure? No, credentials are plain for local demo only.
- Can we add real auth later? Yes, swap json-server with backend API.

## 9) Quick demo steps (trainer script)
1. Run `npm run dev`.
2. Login as admin: `admin@school.com / admin123`.
3. Show admin dashboard and records.
4. Logout and signup as student.
5. Login as student and submit attendance + leave.
6. Logout and login as staff to approve leave.
7. Return to admin to see updated status.

## 10) Key files to reference live
- `src/App.js` (routes)
- `src/context/AuthContext.js` (login + profile)
- `src/pages/StudentDashboard.js` (student actions)
- `src/pages/StaffDashboard.js` (approvals)
- `src/pages/AdminDashboard.js` (admin view)
- `db.json` (data)
