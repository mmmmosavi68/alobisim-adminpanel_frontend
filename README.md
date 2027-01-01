# AloBisim Admin Panel (React + TypeScript + Vite)

A production-ready React Single Page Application (SPA) administration panel for the **AloBisim** platform, faithfully reproducing the **SanjeshP.Payeh** enterprise design language (Persian RTL primary experience, English LTR support, light/dark modes, 10 color palettes, collapsible sidebar, Jalali date picker, and permission-driven navigation) and integrated directly with the AloBisim ASP.NET Core Web API.

## Tech Stack

- **React 19** + **TypeScript 5** (strict mode)
- **Vite 7** + **React Router v7**
- **Tailwind CSS v4** + **Radix UI** primitives
- **React Hook Form** + **Zod** validation
- **Recharts** for dashboard charts
- **react-multi-date-picker** + **react-date-object** for Jalali (Shamsi) & Gregorian date/time selection
- **Lucide React** icons & **Sonner** toast notifications
- Local **Vazirmatn** variable font (`src/assets/fonts/Vazirmatn-Variable.woff2`)

## Getting Started

### Prerequisites

- Node.js `>= 20.x`
- npm `>= 10.x`
- Running instance of the **AloBisim** ASP.NET Core API (default: `https://localhost:7081`)

### Setup

1. Copy the example environment file:

```bash
cp .env.example .env
```

2. Set `VITE_API_BASE_URL` in `.env` to point to your ASP.NET Core backend (default: `https://localhost:7081`).

3. Install dependencies and start the development server:

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run build
npm run preview
```

## Implemented Modules

All modules map directly to the authoritative endpoints in `AloBisim.Api/Controllers/v1/`:

- **Authentication (`/login`)**: Dynamic `/api/v1/auth/config`, local image CAPTCHA (`/api/v1/auth/captcha`), mobile OTP request/verify, username/password login with optional/forced 2FA OTP challenge & resend, in-memory access token + rotating refresh token (`/api/v1/auth/refresh`).
- **Dashboard (`/dashboard`)**: Real-time summary cards, 7-day session activity chart (Recharts), recent sessions list, and permission-aware quick links.
- **Users Management (`/users`)**: Server-side paginated, searchable, filterable, and sortable user directory (`UsersController`), create/edit forms with dynamic base-code lookups (`Gender`, `MaritalStatus`, `Religion`, `LeftHanded`, `Nationality`), user details modal, direct menu permission tree (`UserManagementController`), and bulk deactivate/delete actions.
- **Roles (`/roles`)**: Active system roles viewer (`RolesController`).
- **Access Groups (`/groups`)**: Group CRUD, individual & bulk group member management, and group menu permission tree (`GroupsController`).
- **Menus & Permissions (`/menus`)**: Hierarchical menu tree with search, create root/child, edit, and soft delete (`MenusController`).
- **Base Codes (`/codes`)**: Two-pane group & item coding management (`CodesController`).
- **Audit Logs (`/audit-logs`)**: Server-side paginated and filtered audit log explorer with Jalali date filters, JSON snapshot detail modal, and permission-gated CSV export (`AuditLogsController`).
- **Active Sessions (`/sessions`)**: Connected devices viewer with single-session and sign-out-all revocation (`AuthController`).
- **API Health Diagnostics (`/api-test`)**: Live connectivity test against `HomeController` (`/api/v1/home/test`).
\n\n## Integration review\n\nSee [`docs/INTEGRATION-REVIEW.md`](docs/INTEGRATION-REVIEW.md) for the merge rationale, verification limits, and remaining multilingual work.\n