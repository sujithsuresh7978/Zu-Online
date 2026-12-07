# zu online — Multi-Service Super App & RBAC Super Admin Portal (`v2.4.0`)

A modern, Zomato/Flipkart-proportioned responsive **Sky-Blue** React + Vite multi-service delivery & lifestyle super app featuring:
1. **Customer Web & PWA Application (`/`)** — fast food discovery, smart time-sorted categories, cart, coupons, wallet, live order tracking, and Dark/Light/System theme support.
2. **Separate Super Admin & Staff Portal (`/superadmin` & `/staff/<name-position>`)** — Role-Based Access Control (RBAC) with granular sub-permissions, auto-generated staff login URLs, Aadhaar/PCC KYC Vault, daily customer-calling duty records, payroll (increments, incentives, advances, withdrawals, pre-salary emails), and rider/vendor onboarding.

> Built & maintained by **Sujith Suresh** (`@sujithsuresh7978`) • Version history in [CHANGELOG.md](./CHANGELOG.md)

---

## Key Highlights

### 1. Customer Web App (`/`)
- **Anime Superhero Launch Page (`SplashScreen.jsx`):** Dynamic sky-speed hero animation that automatically routes logged-in customers straight to Home while showing OTP Login only to new/logged-out users.
- **Auto Location Gate:** GPS + IP geolocation fallback + 1-tap area selector.
- **Smart Time-Sorted Food Categories:** Food categories silently reorder in real time so active meal windows (e.g., Lunch / Mandhi) appear first and ended windows (e.g., Breakfast Special) move to the end cleanly.
- **Shop Menus, Deals & Billing Engine:** `€2 Deals`, Top Offers, Shop Special Mentions, coupon discounts (`ZU50`, `FREEDEL`, `FLAT2`), GST calculation, rider tips, wallet balance deductions, and instant savings celebration popup.
- **Installable PWA + Responsive Design:** Full-width fluid desktop grid + mobile bottom navigation bar (`Home`, `Wallet`, `zu fresh`, `Games`, `Profile`).

### 2. Separate Super Admin & Staff Portal (`/superadmin`)
- **Split-Screen Branded Auth & Attendance:** Automatic clock-in / clock-out working time tracking for office employees.
- **Granular RBAC + Shop Scoping:** Super Admin assigns main modules **plus exact sub-permissions** (e.g., `Delivery Boys -> Basic Details Only` hides DL/Aadhaar docs & working-time toggles) and optionally restricts an employee to specific shop(s) only.
- **Orders Pipeline & 3-Party Communication:**
  - Status badges (`Pending`, `Shop Accept`, `Boy Accept`, `Pickup`, `Delivered`, `Cancelled`)
  - Direct Call (`tel:`) & in-app chat threads for **Customer**, **Shop**, and **Delivery Boy**
  - Smart Unavailable-Product Replacement (`COD` allows replacing/adding any product; `Online Paid` restricts replacements to same-price items)
  - Print & Share Invoices + CSV Export
- **Dedicated `Category` & `Vendor` Managers:** Create categories with time schedules, attach subcategories, onboard restaurants (with FSSAI/GST & partner credentials), upload 500×500 auto-cropped food images, manage delivery riders & zones, and settle Cash On Delivery balances.

---

## Layered Folder Architecture

```text
Zu-Online/
├── public/                      # PWA manifest, service worker, app icons & category assets
├── CHANGELOG.md                 # Daily release notes & version history
├── vite.config.js               # Manual chunk optimization (react-vendor, icons)
└── src/
    ├── App.jsx                  # Root coordinator with React.lazy route code-splitting
    ├── main.jsx
    ├── customer-website/        # Layer 1: Customer Web Application (/)
    │   ├── components/          # SplashScreen, OtpAuth, LocationGate, Header, BannerCarousel, MobileBottomNav
    │   ├── pages/               # HomePage, FoodPage, CategoryProductsPage, ShopDetailPage, CartPage, CheckoutPage, ProfilePage, ZuFreshPage, GamesPage
    │   └── CustomerApp.jsx
    ├── admin-panel/             # Layer 2: Super Admin Portal (/superadmin) & Staff Links (/staff/<slug>)
    │   ├── components/          # OrdersSection, CodSettlementSection, CategoryManagerSection, RestaurantsSection, ShopWorkspacePage, FoodManagerSection, BannersManagerSection, DeliveryBoysSection, EmployeesSection, StaffProfileModal, CustomerProfileModal
    │   ├── pages/               # StaffPortalPage
    │   └── AdminApp.jsx
    └── shared/                  # Layer 3: Shared Data, Business Services & Design System
        ├── data/                # Service categories, initial shops, food items, terms & sample orders
        ├── services/            # localStorage persistence & RBAC helpers, billing engine, 500x500 image crop, timeSort
        └── styles/              # Modern Sky-Blue & Dark/Light responsive CSS system
```

---

## Tech Stack & Performance
- **Frontend:** React 19, React Router DOM 7, Lucide React Icons
- **Build & Optimization:** Vite 6 with route-level `React.lazy` splitting between Customer Website and Admin Portal + `manualChunks` vendor bundling
- **Styling:** Custom CSS Design System (`--sky-50` to `--sky-700`, adaptive Dark Mode, CSS Grid/Flex responsive layout)

---

## Quick Demo Access (Local Setup)

```bash
npm install
npm run dev
```

- **Customer App:** `http://localhost:5173/`
- **Super Admin Portal:** `http://localhost:5173/superadmin`
  - **Super Admin:** ID `SUJITH` / Password `admin123` (Full Access)
  - **Staff Auto-Links:** `http://localhost:5173/staff/<name-position>` (e.g. `EMP101` / Password `staff123`)
