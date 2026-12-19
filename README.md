# zu online — Multi-Service Delivery Super App (Web, Mobile & Admin Platform)

> **Concept & Portfolio Prototype Notice:**  
> `zu online` is a **Concept / Multi-Region Prototype** built to demonstrate end-to-end delivery operations across Customer Web, React Native Mobile (`mobile-app/`), Vendor Portal (`/vendor`), Super Admin Console (`/superadmin`), and a Node/Express + MongoDB/Prisma backend (`backend/`).

---

## Multi-Region & Currency Consistency

- **Active Showcase Currency (`€ EUR`):** Default pricing, `€2 Deals`, cart/wallet math, and delivery zones (`Sliema`, `Valletta`, `Msida`, `St. Julian's`) are configured in **Euro (`€`)** for a Mediterranean/EU storefront showcase.
- **Adaptable Regional Compliance & KYC Fields:** Admin and Vendor modules include configurable compliance/KYC placeholders (such as `FSSAI` license numbers and national ID / Police Clearance Certificate (`PCC`) onboarding fields) to demonstrate how the platform adapts to different regulatory markets (e.g., **Malta/EU** or **India**).
- For any production deployment in a single target country, currency formatting and region-specific KYC/tax labels should be locked to that market's regulations.

---

## Data Privacy, Mock Data & `localStorage` Policy

- **Mock / Sample Data Only:** All seeded stores, staff profiles, rider IDs (`DEMO-ID-*`, `DEMO-DL-*`), sample KYC strings (`DEMO-KYC-*`), bank placeholders (`MT00DEMO...`), and sample orders included in this repository are **100% synthetic portfolio fixtures** — no real personal data exists in the codebase.
- **No Raw KYC Documents in Browser `localStorage`:** Real customer or staff identity documents (such as Aadhaar images, Passport scans, or Police Clearance Certificates) **must never** be stored in browser `localStorage`.  
  - Client persistence helpers in [src/shared/services/security.js](src/shared/services/security.js) and [src/shared/services/storage.js](src/shared/services/storage.js) explicitly **strip** raw KYC binary files (`aadhaarPhoto`, `pccFile`, `idPhoto`) and credentials (`password`, `partnerPassword`), and **mask** sensitive ID/bank strings (`••••0101`) before writing to `localStorage` or syncing fallback state.
- **Production Storage Recommendation:** Store uploaded KYC documents strictly in encrypted server-side object storage (e.g., private S3/GCS buckets) behind role-based backend authorization.

---

## Security & Authentication Setup (Environment Variables)

Hardcoded production credentials have been removed from source files and UI login screens. Configure credentials through environment files (`.env` files are gitignored):

- **Root Web App ([.env.example](.env.example)):**
  - `VITE_API_URL` — Backend API base URL (e.g., `https://your-backend.example.com`)
  - `VITE_SHOW_DEMO_HINTS` — Optional local dev (`import.meta.env.DEV`) flag (`false` by default; ignored in production builds)
  - `VITE_DEMO_ADMIN_ID`, `VITE_DEMO_ADMIN_EMAIL`, `VITE_DEMO_ADMIN_PASS`, `VITE_DEMO_STAFF_PASS`, `VITE_DEMO_VENDOR_PASS` — Optional local-only fallback vars during offline Vite development
- **Backend API ([backend/.env.example](backend/.env.example)):**
  - `JWT_SECRET` — **Required** strong secret in `NODE_ENV=production` (server throws an error on startup if omitted or left as a known placeholder in production)
  - `ENABLE_DEMO_AUTH` — Keep `false` in production; only allows demo OTP/test shortcuts in non-production environments
  - `SUPERADMIN_ID`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`, `DEMO_STAFF_PASSWORD` — Required via `.env` when running `backend/prisma/seed.js` in production
- **Mobile App ([mobile-app/.env.example](mobile-app/.env.example)):**
  - `EXPO_PUBLIC_API_URL` — Live/local backend URL
  - `EXPO_PUBLIC_SHOW_DEMO_LOGIN` — Keep `false` for production/release APKs

---

## Architecture & Portals

- `/` — **Customer Website (`src/customer-website/`):** Landing screen, Category Hub (`Food Delivery`, `zu fresh`, `Super Zu`, `Pharmacy`), Storefront & Menu, Cart, Payment Checkout, Wallet, Games, Profile, and Order Tracking with bottom Order Tracker pill.
- `/superadmin` & `/staff/:staffSlug` — **Admin & Operations Panel (`src/admin-panel/`):** Orders Management, Unassigned Queue, COD Settlement, Vendor Stores, Menus, Offers/Banners, Zones, Staff Attendance/Payroll, Rider Management, and Midnight Session Auto-Logout.
- `/vendor` — **Vendor Partner Portal:** Restricted single-shop order & menu management scoped to the authenticated restaurant partner.
- `/app` & `mobile-app/` — **React Native / Expo Android App (`Expo SDK 53`):** Customer mobile experience featuring Sky-Blue iOS-inspired UI, haptic feedback (`expo-haptics`), interactive Order Tracker auto-dismiss + history sync, location picker, cart, and order tracking.
- `backend/` — **Node.js / Express + Socket.io + MongoDB / Prisma API:** JWT authentication (`/api/auth/*`), real-time order updates, and catalog sync.

---

## Local Development

```bash
# 1. Copy environment templates and fill in local values
cp .env.example .env
cp backend/.env.example backend/.env
cp mobile-app/.env.example mobile-app/.env

# 2. Install & run Web Frontend
npm install
npm run dev

# 3. Install & run Backend API (in a separate terminal)
cd backend
npm install
npm run seed   # optional sample seed using backend/.env credentials
npm run dev

# 4. Run Mobile App (in a separate terminal)
cd mobile-app
npm install
npx expo start
```

---

## Pre-Push 2-Minute Smoke Test Checklist (Scope Freeze Gate)

Run through this quick verification before every Git push or deploy:

1. **Login & Session:** Customer login (`OTP` or password) + Admin/Vendor login (`/superadmin` or `/vendor`, verify `/staff/<invalid>` guardrail & midnight auto-logout stamp).
2. **Category Filter & Catalog:** Home Hub (`Food Delivery`, `zu fresh`, `Super Zu`, `Pharmacy`) -> open `Food Delivery` -> filter shops/products -> verify `500×500` & `< 75 KB` `public/images/` load smoothly.
3. **Cart, Coupon & Single Billing Source:** Add items + Quarter/Half/Full variants -> apply coupon (e.g., `ZU50` / `FREEDEL`) & Wallet -> place COD order -> confirm totals match `calculateBill()` ([src/shared/services/billing.js](src/shared/services/billing.js)).
4. **Admin Order Update & RBAC:** Update order status / assign rider in Admin Orders (`OrdersSection`) -> verify `Online Paid` replacement blocks non-matching prices and `Delivered` locks cancel/reject -> check Error Boundaries keep sibling sections intact.
5. **Refresh & Cache Persistence:** Hard-refresh Customer & Admin tabs -> verify schema check (`STORAGE_SCHEMA_VERSION = '2.4.0'`), multi-tab sync without clobbering, and network-fresh HTML navigation via [public/sw.js](public/sw.js) (re-verify cleanly in Incognito after deploys).

