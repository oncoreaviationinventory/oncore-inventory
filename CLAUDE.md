# OnCore Aviation — Inventory Management System
## Project Context for Claude Code

---

## Version History
- **v1.0** — June 2026 — Full build, deployed to Vercel.
- **v1.2** — September 2026 — Bug fixes (iOS print, iOS links, UNDEFINED profile), category filter, UOM field, cores full edit, reorder enhancements (PO status/snooze/lead time/owner), 4-tier role system, User Management page.

---

## What This App Is
A full-stack inventory management web app for OnCore Aviation, a Part 61 flight school with 3 locations (KBUF Buffalo, KGVQ Batavia, KROC Rochester), ~15 employees, and 7 aircraft. Replaces a manual Excel process.

**Live URL:** https://oncore-inventory.vercel.app (or custom domain inventory.oncoreaviation.com)
**GitHub:** https://github.com/oncoreaviationinventory/oncore-inventory
**Supabase Project:** oncore-inventory (US East region)

---

## Tech Stack
- **Frontend:** React 18 + Vite + React Router v6
- **Database/Auth:** Supabase (PostgreSQL + Supabase Auth)
- **Hosting:** Vercel (auto-deploys on push to `main`)
- **Styling:** Plain CSS (src/styles/globals.css) + inline styles

## Environment Variables (Vercel + local .env)
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

---

## Project Structure
```
oncore-inventory/
├── public/logo.png                    # OnCore Aviation logo (1774x1061px, ratio 1.672:1)
├── src/
│   ├── components/
│   │   ├── AppShell.jsx               # Topbar + nav tabs + External Resources + gear menu
│   │   ├── ProtectedRoute.jsx
│   │   ├── Badge.jsx                  # Status/type badges
│   │   ├── Modal.jsx
│   │   └── InfoTip.jsx                # Hover tooltip (renders via React portal to avoid modal clipping)
│   ├── pages/
│   │   ├── Login.jsx
│   │   ├── Register.jsx
│   │   ├── ResetPassword.jsx
│   │   ├── Dashboard.jsx              # Clickable metric cards → filtered pages
│   │   ├── MasterInventory.jsx        # Full CRUD, Check Out cart icon, Print Tag, InfoTips
│   │   ├── TransactionLog.jsx         # Insert-only audit trail, print with date range
│   │   ├── CoresOverhaul.jsx          # Cores tracking with inline status update
│   │   ├── ReorderAlerts.jsx          # Read-only computed view
│   │   ├── VendorStock.jsx
│   │   └── Profile.jsx
│   ├── context/AuthContext.jsx        # Session + profile state
│   ├── lib/
│   │   ├── supabase.js
│   │   ├── constants.js               # All dropdown reference data
│   │   ├── backup.js                  # Backup/restore to JSON file
│   │   ├── printTag.js                # 6.5"x3.9" part tag with QR code
│   │   └── printTransactions.js       # Landscape transaction log report
│   ├── hooks/useProfile.js
│   ├── styles/globals.css             # Design system + responsive breakpoints
│   └── App.jsx                        # Routes
└── supabase/migrations/
    ├── 001_initial_schema.sql
    ├── 002_add_product_specs_and_system_txn_types.sql
    ├── 003_external_resources.sql
    ├── 004_inventory_edit_txn_type.sql
    └── 005_clear_data.sql             # Run once before go-live (already done)
```

---

## Database Tables
| Table | Purpose |
|---|---|
| `profiles` | Extends auth.users — first_name, last_name, phone, role |
| `inventory` | Master parts list — all CRUD, includes product_specs_url |
| `transactions` | Insert-only audit trail — NEVER deletable by app users |
| `cores` | Parts sent out for rebuild/overhaul |
| `vendor_stock` | Parts held by maintenance vendors |
| `external_resources` | Shared links shown in topbar dropdown |

## Transaction Types (txn_type CHECK constraint)
`New Inventory`, `Inventory Transfer`, `Maintenance Use`, `Inventory Edit`, `System Backup`, `System Restore`

---

## Key Features Built in v1.0

### Authentication
- Supabase email/password auth
- Auto-profile creation on signup
- Logged-in user's name auto-stamped on all records (no manual selection)

### AppShell (every page)
- Navy topbar (#1F3864), 112px tall
- OnCore logo 88px tall (ratio 1.672:1, never distort)
- **External Resources widget** — center of topbar, yellow/black hazard stripes with jagged sawtooth clip-path, dropdown opens links in new tab. On tablet/mobile moves to a dedicated bar below the topbar.
- **⚙ Gear menu** → Backup Data, Restore Data, External Resources manager
- Backup downloads timestamped JSON of all tables; Restore upserts from file; both log to transactions
- Avatar dropdown → My Profile, Change Password, Sign Out
- 6 nav tabs, horizontally scrollable on mobile

### Dashboard
- 3 rows of metric cards (location counts, ownership summary, cores summary)
- Every metric card is clickable — navigates to relevant page with filter pre-applied
- Recent transactions table (last 5)

### Master Inventory
- Full CRUD with search + location + ownership filters
- **Add Inventory** button → new part form
- **🛒 Check Out** icon per row → opens transaction form pre-filled with that part
- **🖨️ Print Tag** icon per row → 6.5"×3.9" printable card with logo, part details, QR code (links to specs URL)
- **🔗 Specs** column — chain link icon opens product_specs_url in new tab
- Edit logs diff to transaction log as `Inventory Edit` (orange badge)
- New part auto-logs `New Inventory` transaction
- All form fields have **InfoTip** hover tooltips (renders via React portal, not clipped by modal)

### Parts Transaction Log
- Insert-only (no edit/delete — permanent audit trail)
- Transaction types with color badges: New Inventory (green), Inventory Transfer (blue), Maintenance Use (purple), Inventory Edit (orange), System Backup/Restore (gray)
- Part # and Part Name fields have live autocomplete from inventory
- **Airframe** dropdown (N592CA, N568CA, N268DS, N723MG, N64BE, N223NH, N8334Y, N/A)
- 🖨️ Print button → prompts date range → landscape-formatted report with logo

### Cores — Rebuild & Overhaul
- Status badges: Out (blue), Overdue (red), Returned (green), Pending Credit (amber)
- Inline status update via dropdown in table
- Clickable dashboard cards filter by status

### Reorder Alerts
- Auto-computed: School-Owned parts where qty_on_hand <= reorder_level
- Red left border on each row

### Vendor Stock Register
- Separate from school-owned inventory
- Not included in value totals or reorder alerts

### Profile Page
- Edit personal info, change password
- Read-only audit identity card

---

## Design System
| Token | Value | Usage |
|---|---|---|
| Navy | #1F3864 | Topbar, primary buttons |
| Blue | #2E75B6 | Secondary buttons, links, avatar |
| Red | #CC2222 | Errors, low-stock |
| Amber | #F59E0B | Pending credit, warnings |
| Green | #22863A | Success, returned |
| Off-white | #F4F6F9 | Page background |

## Responsive Breakpoints
- **Desktop** 1024px+ — full layout, hazard widget in topbar center
- **Tablet** 768–1023px — shorter topbar (72px), hazard widget moves to bar below topbar
- **Mobile** <768px — 60px topbar, username hidden, single-column forms, tables scroll horizontally

---

## Reference Data (constants.js)
**Locations:** KBUF – Buffalo, KGVQ – Batavia, KROC – Rochester
**Aircraft:** N592CA, N568CA, N268DS, N723MG, N223NH, N64BE, N8334Y, N140GB, GTX Simulator, Redbird Simulator, N/A
**Maintenance Vendors:** AVFlight Maintenance, Signature Maintenance, Boshart Enterprises, Other, N/A
**Part Categories:** Consumables, Filters, Ignition, Brakes, Electrical, Fuel System, Avionics/Elec, Tires/Wheels, Safety Equip, Airframe, Hardware, Other

---

## Known Users
| Name | Email | Role |
|---|---|---|
| Todd Cameron | todd@oncoreaviation.com | CEO / Chief Instructor |
| Amy Beechler | amy@oncoreaviation.com | Operations Manager |
| Alexis Boyer | alexis@oncoreaviation.com | Chief Instructor |
| Mario Cataffo | mario@oncoreaviation.com | Outreach Coordinator |

---

## Deployment Process
1. Make code changes locally
2. `git add . && git commit -m "description" && git push`
3. Vercel auto-deploys within 60 seconds — zero downtime

## Database Changes
Write a new migration SQL file (e.g. `006_add_field.sql`), run it in Supabase SQL Editor, then deploy code changes via git push.

---

## Role System (v1.2)
Four roles enforced client-side via `useRole()` hook:
| Role | Level | Key permissions |
|---|---|---|
| Viewer | 0 | Read-only; no edit, no check-out |
| Inventory Operator | 1 | Add/edit inventory, log transactions |
| Purchasing and Parts Manager | 2 | + cores, vendor stock, reorder management |
| System Administrator | 3 | + User Management, backup/restore, settings |

`useRole()` exposes: `role`, `isViewer`, `canEdit`, `canManageVendors`, `isAdmin`

## v1.3 Ideas / Known Gaps
- [ ] Discrepancy reporting (Viewer role)
- [ ] Photo uploads on inventory items
- [ ] Location Manager role with location scoping
- [ ] Bulk import from CSV/Excel
- [ ] Email notifications for low stock
- [ ] Aircraft maintenance log integration
- [ ] Mobile barcode scanning for Check Out
- [ ] Separate inventory views by type (consumables / parts / owned)
