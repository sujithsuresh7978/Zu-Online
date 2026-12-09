# Changelog — zu online

All notable daily updates, new features, UI improvements, and version releases for **zu online** are documented here.

---

## [v2.14.0] — 2026-12-09
### Android App Full Website UI/Data Parity & Node.js Express + MongoDB Unification
- **Node.js + Express Backend (`backend/`):**
  - Connected `backend/src/` (`app.js`, `auth.routes.js`, `catalog.routes.js`, `orders.routes.js`, `operations.routes.js`, `mongoBridge.js`) directly to the shared **`zu_online` MongoDB** database (`server/mongoDb.js`), so Customer Website, Super Admin, Vendor Panel, and Android App share **100% identical live data** (`vendors`, `food_items`, `coupons`, `categories`, `banners`, `zones`, `orders`, `customers`, `terms`, `app_settings`, `auth_credentials`).
  - Added `/api/auth/login`, `/api/auth/signup`, `/api/coupons`, `/api/terms`, `/api/app-features`, `/api/zu-db`, `/api/db/status`, live `evaluateShopOpen` (`tempClosed` + `weeklySchedule`), and Store Config / Order Preferences persistence (`orderType`, `scheduledFor`, `needCutlery`, `couponCode`, `tip`, `walletUsed`) with real-time Socket.io sync.
- **Android Mobile App (`mobile-app/` — Expo React Native v2.14.0):**
  - Upgraded `OtpAuth.js` to match Website Login / Sign Up UI (Sky-blue hero showcase card, pill inputs, password + show/hide + OTP demo fallback, Google/Apple quick buttons, live Terms).
  - Upgraded `ShopCard.js` (`tempClosedTitle`, `Pure Veg`, `Take Away`, `Min €X`), `ShopDetail` (`app/shop/[id].js`: Veg/Non-Veg filter, Store Config badges, EN/ML names, `Meta Data`, Mon–Sun Opening Hours without any shop location map), `ProductCustomizeModal.js` (`ItemType`, `#tags`, `#qty` stepper capped at `maxPurchaseLimit`, required addon validation), `Cart` & `Checkout` (`Delivery / Take Away`, `Scheduled Order`, `Cutlery`, `Min Order` enforcement, dynamic `GST %`, full Coupon rules), and `Profile` (`EN / ML` language toggle).

---

## [v2.13.1] — 2026-12-09
### Customer Privacy Polish — Removed Shop Location Map from Customer Shop Pages
- **ShopDetailPage (`ShopDetailPage.jsx`):**
  - Removed the `Shop Location & Map` sidebar card and `ShopLocationMap` embed inside the `Shop Details & Hours` (`More info`) modal so store coordinates/map are no longer shown to customers.

---

## [v2.13.0] — 2026-12-09
### Store-Panel Reports (`Expense`, `Disbursement`, `Transaction`) & Dedicated Vendor Partner Panel (`/vendor`)
- **Vendor Reports Module (`StoreReportsSection.jsx`):**
  - **Expense Report:** Tracks store-funded discounts (Coupon discount, Free Delivery expense, Item discounts) with Time Filter, Search by Order ID, CSV Export, and empty-state display.
  - **Disbursement Report:** Live `Pending Disbursements`, `Completed Disbursements`, and `Canceled Transactions` KPI cards, 3-filter `Search Data` bar (`Payment Method`, `Status`, `Time`), and `Total Disbursements` table with CSV Export.
  - **Transaction Report:** 4 colored KPI summary cards (`Total earnings`, `Missing Orders (Store Cancelled)` with `View Missing Orders (N)`, `Completed orders`, `Total item amount`), `Time Filter` + `Status` filters, and `Transaction List` breakdown (`Total Item Amount`, `Item Discount`, `Vat/Tax`, `Store Discount`, `Net Commission`, `Store Earning`).
- **Dual Access — Admin + Dedicated Vendor Panel (`/vendor` & `/superadmin`):**
  - Enabled direct **Vendor Partner Login** via `/vendor` (or `/vendor/:partnerId` & `/superadmin`) using any shop's `partnerLoginId` / Shop Email + `partnerPassword` (e.g., `SHOP_SPICE` / `shop123`).
  - Scoped Vendor Panel grants shop owners access to their **Dashboard**, **Orders**, **Food**, **Coupons**, **Store Config**, **My Shop**, and **Reports** (`Expense Report`, `Disbursement Report`, `Transaction Report`).
  - Super Admin gets **Reports** in the sidebar with an All-Stores / Single-Vendor filter AND a **Store Reports** tab inside every shop's `Open Page` workspace (`ShopWorkspacePage.jsx`).

---

## [v2.12.0] — 2026-12-09
### Store-Panel Store Config (`Store Setup`, `Store Meta Data`, `Daily Time Schedule`) & Live Customer Rules
- **Admin Store Config UI (`StoreConfigSection.jsx`, `ShopWorkspacePage.jsx`, `StaffPortalPage.jsx`):**
  - Added dedicated **Store Config** navigation module in Admin/Staff sidebar and integrated it directly into each shop's **Store Config & Timing** workspace tab.
  - **Store Temporarily Closed Title:** Instant toggle + customizable message that marks the store temporarily closed on the Customer App (`timeSort.js`, `ShopCard.jsx`, `ShopDetailPage.jsx`).
  - **Store Settings (6 Toggles):** `Scheduled Order`, `Delivery`, `Take Away`, `Veg`, `Non Veg`, and `Cutlery`.
  - **Basic Settings:** `Minimum Order Amount`, `Approx Delivery Time` (`Min`, `Max`, `Minutes`/`Hours`), `Gst` toggle + dynamic GST `%`, plus `Reset` and `Update` controls.
  - **Store Meta Data & Meta Image:** Language underline tabs (`Default`, `English(EN)`, `Malayalam - മലയാളം(ML)`), `Meta title`, `Meta description`, 1:1 `Meta Image`, and `Save Changes`.
  - **Daily Time Schedule:** Clean Monday–Sunday rows with bordered `Opening Time` / `Closing Time` boxes, `+` slot add button, `ⓧ` slot remove button, and `Auto Schedule: ON/OFF` mode.
- **Full Customer App & Billing Wiring (`billing.js`, `CartPage.jsx`, `CheckoutPage.jsx`, `OrdersSection.jsx`, `App.jsx`):**
  - Enforced `Minimum Order Amount` checks on Cart & Checkout CTAs, dynamic store GST (`0%` when disabled), Veg / Non Veg menu filtering on `ShopDetailPage.jsx`, Delivery vs Take Away (`€0` delivery fee pickup), optional Scheduled Order date/time picker, Cutlery request flag, and live Admin Order badges (`Take Away Pickup`, `Scheduled`, `Cutlery Requested`).

---

## [v2.11.0] — 2026-12-09
### Store-Panel Coupons Management (`Add New Coupon`, `Coupon List`) & Live Customer Checkout Integration
- **Admin Coupons Module (`CouponsManagerSection.jsx`, `StaffPortalPage.jsx`):**
  - Added **Coupons** navigation entry right above **Banners** in the Admin/Staff sidebar and permissions.
  - Built **Add New Coupon** Store-Panel form matching the exact layout: **Default / English(EN) / Malayalam - മലയാളം(ML)** language underline tabs (`Title`), `Coupon type` (`Default`, `First Order`, `Zone Wise`, `Store Wise`, `Free Delivery`), `Code` (with auto-generator), `Limit for same user`, `Start date`, `Expire date`, `Discount type` (`Amount (€)` / `Percent (%)`), `Discount`, `Max discount`, `Min purchase`, and `Reset` / `Submit` actions.
  - Built **Coupon List** bottom table card with live count badge, `Ex : Search by title or code` search bar, inline `Status` toggle switch, `Edit`, and `Delete` confirmation popup.
- **MongoDB Persistence & Customer Checkout (`mongoDb.js`, `storage.js`, `billing.js`, `CartPage.jsx`, `CheckoutPage.jsx`, `App.jsx`):**
  - Stored coupons inside dedicated MongoDB `coupons` collection (`zu_online_coupons`) with real-time SSE cross-tab sync.
  - Updated `calculateBill`, `CartPage.jsx`, and `CheckoutPage.jsx` to apply admin-created coupons dynamically and validate active status, start/expire dates, minimum purchase, per-user usage limit, first-order eligibility, and zone/store rules.

---

## [v2.10.0] — 2026-12-09
### Store-Panel Style Food Item Management UI (Item List, Add New Item, Gallery, Import/Export)
- **Food Management Redesign (`FoodManagerSection.jsx`, `StaffPortalPage.jsx`):**
  - Added 6 sidebar sub-pages under **Food**: **Add New**, **List**, **Pending Item List**, **Product Gallery**, **Bulk Import**, and **Bulk Export**.
  - **Item List (`List`):** Added `Search data` 3-dropdown filter card (`All category`, `All sub category`, `All`), `Ex search name` search box, `+ Add New Item` CTA, and tabular table (`#`, `Name` with thumbnail, `Category`, `Price`, inline `Recommended` toggle switch, inline `Status` toggle switch, and outlined `Edit`/`Delete` action buttons).
  - **Add New Item (`Add New`):** Built multi-card form with **Default / English(EN) / Malayalam - മലയാളം(ML)** language underline tabs (`Item Info`), multi-image `Item images` gallery + auto-cropped 1:1 `Item thumbnail *` (`Item Image`), `Item Details` (`Category *`, `Sub category`, `Item type`: Veg/Non veg/Vegan/Halal, `Price`, `Discount type`, `Discount`, `Maximum Purchase Quantity Limit`), `Food Variations`, `Addons`, `Tags`, `Available Time Schedule`, and `Reset` / `Save to Pending List` / `Submit` footer.
- **Customer Website Wiring (`ProductCustomizeModal.jsx`, `ShopDetailPage.jsx`, `CategoryProductsPage.jsx`):**
  - Rendered `Item type` Veg/Non-veg badges, `Tags`, localized English/Malayalam names & descriptions (`translations.ml` / `translations.en`), and enforced `Maximum Purchase Quantity Limit` in the customization stepper.

---

## [v2.9.0] — 2026-12-09
### MongoDB Database Integration with Separate Collections & Salted Scrypt Credentials
- **MongoDB Backend Architecture (`server/mongoDb.js`, `server/index.js`, `vite.config.js`):**
  - Connected `zu online` directly to local MongoDB (`mongodb://127.0.0.1:27017/zu_online`) with automatic JSON fallback when offline.
  - Separated data into **dedicated MongoDB collections**: **`customers`**, **`delivery_boys`**, **`vendors`**, **`employees`**, **`auth_credentials`**, **`orders`**, **`food_items`**, **`food_categories`**, **`service_categories`**, **`zones`**, **`banners`**, **`push_notifications`**, **`terms`**, **`support_tickets`**, **`reviews`**, **`emp_work_logs`**, and **`app_settings`**.
  - Added server-side **`scrypt` salted password hashing** and **`auth_credentials`** ledger across `superadmin`, `staff`, `vendor`, `customer`, and `rider` roles plus `/api/auth/verify` & `/api/collections/:name` & `/api/db/status` endpoints.
- **Security & Admin DB Monitor (`security.js`, `storage.js`, `StaffPortalPage.jsx`):**
  - Added `sealCustomerSecrets` / `unsealCustomerSecrets` in `security.js` + automatic initial seeding into empty MongoDB collections.
  - Added live **MongoDB: zu_online** status badge and Separate Collections document count dashboard inside Super Admin.

---

## [v2.8.0] — 2026-12-08
### Modern Responsive Customer Login & Sign Up UI (Mobile Card + Desktop Split View)
- **Customer Auth Redesign (`OtpAuth.jsx`, `index.css`):**
  - **Mobile View (`< 768px`):** Rounded Sky-Blue Hero Card (`zu online.`, `"Hot meals, fresh groceries & everything right at your door."`, `Avg. 18 min • live kitchens` pill, vector Scooter Rider mascot) stacked over centered **Welcome Back** / **Create Account**, rounded pill inputs (Email/Mobile + Password with Show/Hide toggle), **Keep me signed in**, **Forgot Password?**, gradient pill **Log In / Sign Up** CTA, **Google** & **Apple** quick sign-in buttons, and **Sign Up / Log In** switcher.
  - **Desktop Website View (`>= 768px`):** Clean centered 2-column split card pairing the Showcase panel on the left with the rounded form pane on the right.
  - Preserved passwordless Demo OTP fallback and live Admin Terms & Conditions acceptance.

---

## [v2.7.0] — 2026-12-08
### Deliveryman Table View, Cash In Hand Tracking & Bulk Rider Actions
- **Deliveryman List Redesign (`DeliveryBoysSection.jsx`, `StaffPortalPage.jsx`, `App.jsx`):**
  - Replaced the card list with a clean, searchable, sortable, paginated **Deliveryman Table** (`Sl`, `Name` with photo & star rating, `Contact Info`, `Zone`, `Total Orders`, `Cash In Hand`, `Availability Status` showing `Currently assigned orders` & `Active status: Online/Offline`, and `Actions`).
  - Added header metrics & filters: **`Deliveryman List`** count badge, **`Total Cash In Hand`** live tracker, **`All Zones`** filter dropdown, `Ex : search name` search box, and **CSV Export**.
  - Added bulk management actions with confirmation modals: **`Active All Rider(s)`** (green), **`Deactive All Rider(s)`** (red), and **`Collect COD [All]`** (teal).

---

## [v2.6.1] — 2026-12-08
### Bolt-Style Customer Website Interactive Map UI (Address Picker Modal & Shop Mini-Map)
- **Interactive Address & Zone Map Modal (`LocationGate.jsx`, `CustomerApp.jsx`, `mapUtils.js`):**
  - Clicking the top Location pill on any customer page opens a **Bolt Food–style Address & Map Picker Modal** overlay with live OpenStreetMap + Leaflet map, active Zone delivery circles/polygons, draggable/clickable green customer pin, Nominatim street search, GPS/Network detection, 1-tap Zone presets, and live Zone deliverability status (`Inside <Zone> Zone • Delivery €...`).
- **Shop Location & Coverage Map (`ShopLocationMap.jsx`, `ShopDetailPage.jsx`):**
  - Added a live OpenStreetMap card in the sticky Shop sidebar (`Shop Location & Map`) and inside the `More info >` modal showing the shop pin, active zone coverage circle, customer pin, and live KM distance.

---

## [v2.6.0] — 2026-12-08
### Interactive Free Map (OpenStreetMap + Leaflet) Delivery Zones, Map-Based KM Radius & Polygon Surroundings
- **Interactive Zone Map Manager (`ZonesMapSection.jsx`, `geo.js`, `StaffPortalPage.jsx`, `App.jsx`):**
  - Integrated free **OpenStreetMap + Leaflet** maps (`leaflet`) inside `Delivery Zones & Radius` with zero API keys required.
  - **Add / Edit Zone on Map:** Search any city/area using free Nominatim geocoding or click quick presets (`Sliema`, `Valletta`, `Mellieha`, `Msida`, `Bugibba`, `Kochi`).
  - **Circle Radius (KM) & Measure Mode:** Click or drag the center pin on the map, adjust the **KM radius slider / number input (`0.5 km – 50 km`)** to resize the shaded delivery circle live, or click **Measure Radius on Map** to pick an outer edge landmark and calculate the exact km distance automatically.
  - **Custom Surroundings Boundary (Polygon Mode):** Click multiple points around the map to draw a custom boundary area with `Undo Point` & `Clear Points`.
  - **All Zones Master Map & Full CRUD:** Displays all configured zones on a single overview OpenStreetMap with tooltips, inline KM adjustment, `Edit on Map`, Active/Disabled toggle, and Delete with confirmation popup.
  - Added Haversine distance & point-in-polygon zone matching (`geo.js`, `billing.js`).

---

## [v2.5.0] — 2026-12-08
### Bolt-Style Shop Detail Layout, Working Sticky Menu Sidebar & Product Suggestions / Add-ons Modal
- **Redesigned Shop Page (`ShopDetailPage.jsx`, `index.css`):**
  - Implemented a sticky **Left Menu Sidebar** (`All Food`, `Signature Specials`, and every food category present in the shop, plus `Shop Details & Hours`) mapped 1-to-1 to scrollable menu sections with active highlighting and mobile horizontal scroll support.
  - Centered Shop Hero Cover card with **Favorite ♥ toggle**, **🔍 Inline Search**, **Shop Name**, and **`More info >`** modal (Zone, FSSAI/GST, Monday–Sunday opening hours), plus a 3-column Rating / Delivery / Est. Time stats strip.
- **Product Customization & Suggestions Modal (`ProductCustomizeModal.jsx`, `CategoryProductsPage.jsx`):**
  - Tapping any dish card or circular **`+`** button opens the customization modal (hero banner, Popular/Signature/Offer pills, dietary highlight note, portion variants, Admin-configured `Required` / `Optional` single/multi-choice suggestion groups like `Add Cutlery (+€0.50)` or `Fries + Soft Drink`, live quantity stepper, and **`Add €XX.XX`** button).
- **Admin Suggestions / Add-ons Builder (`AddonGroupsEditor.jsx`, `FoodManagerSection.jsx`, `ShopWorkspacePage.jsx`, `billing.js`):**
  - Added a complete **Suggestions & Required Options Builder** (with 1-click Cutlery, Sides & Drinks Deal, and Spice Level presets plus custom groups) to both `Food -> Add New / Edit` and In-Shop Product CRUD.

---

## [v2.4.1] — 2026-12-08
### Orders-Only Auto-Refresh Bar for Company Employees
- **Orders-Only Auto-Refresh (`OrdersAutoRefreshBar.jsx`, `OrdersSection.jsx`, `CodSettlementSection.jsx`, `storage.js`, `App.jsx`):**
  - Added an automatic background refresh timer (`5s / 10s / 15s / 30s / 60s`) with ON/OFF toggle, countdown, last synced timestamp, `+N New Orders` alert pill, and manual **`Refresh Orders Now`** button.
  - Scoped **strictly to Order pages only** (`All Orders`, `Pending`, `Unassigned`, `Cancel`, `Reject`, `Delivered`, `COD`, `Wallet`, `Online Payment`, `Cash On Delivery View`, and standalone `Unassigned Orders`). Non-order admin tabs (`Vendor`, `Food`, `Banners`, `Employees`, etc.) are never refreshed or interrupted.

---

## [v2.4.0] — 2026-12-07
### Dedicated Category Products Page, Customer Order Delete, Multi-Language Support, Separate Food & Banners Modules & Zone-Wise Push Schedules
- **Separate Category Products Page (`/food/category/:catId`, `CategoryProductsPage.jsx`, `FoodPage.jsx`, `CustomerApp.jsx`):**
  - Clicking a food category on `/food` now navigates to a dedicated `/food/category/:catId` page instead of listing items inline on `/food`, displaying Category Page Banners, subcategory filters, and full shop-menu product rows (Signature badges, `%`/`€` offer badges, description, availability time slot, and matching shops).
- **Customer Delete Option on Booked Order Popup (`BottomOrderTracker.jsx`, `App.jsx`):**
  - Added a Delete button with confirmation modal on the live bottom order popup bar; already-delivered orders remain safely locked in Admin Settlements (`customerHidden: true`) while non-delivered orders are cleanly removed.
- **Multi-Language Support in Profile (`i18n.js`, `ProfilePage.jsx`, `storage.js`):**
  - Added searchable `Language (All Languages)` selector in Customer Profile Preferences covering 18 languages (`English`, `Malayalam`, `Hindi`, `Tamil`, `Telugu`, `Kannada`, `Arabic`, `Maltese`, `Italian`, `Spanish`, `French`, `German`, `Portuguese`, `Chinese`, `Japanese`, `Korean`, `Russian`, `Turkish`).
- **Separate `Food` & `Banners` Modules (`FoodManagerSection.jsx`, `BannersManagerSection.jsx`, `StaffPortalPage.jsx`, `ShopWorkspacePage.jsx`):**
  - **Food Sidebar Module (5 sub-pages):** `List`, `New Request` (approve/reject queue), `Add New`, `Import` (CSV/JSON bulk upload + sample template), and `Export` (CSV/JSON download).
  - **Rich `Add New` Food Form:** Food Name, Select Shop, Description, Offer Type (`None` / `Percentage %` / `Amount €`), 500×500 Image, **Signature Product** checkbox (pinned cleanly at the **TOP** of shop menus in `ShopDetailPage.jsx`), clickable overview of all existing Categories + Subcategories, Price + Portion variants, and Product Available Time (`All Day` or custom `Start–End`).
  - **Banners Sidebar Module (2 sub-pages):** `Home Page Banner` and `Category Page Banner` with delete confirmation popup.
- **Zone-Wise Push Notifications with Monday–Sunday Time Scheduling (`StaffPortalPage.jsx`):**
  - Added Target Zone selection (`All Zones` or any zone) plus a per-day Monday–Sunday enable & Start/End time schedule table on Push Notifications.

---

## [v2.3.0] — 2026-12-07
### Expandable Orders (9 Sub-Pages) & Vendor (4 Sub-Pages) Navigation, Full-Page Order/Invoice Views & Dual Shop Images
- **Orders Sidebar Sub-Pages (`StaffPortalPage.jsx`, `OrdersSection.jsx`, `App.jsx`):**
  - Expanded Orders into **9 dedicated sub-pages**: **All Orders**, **Pending Orders**, **Unassigned Orders**, **Cancel Orders**, **Reject Orders**, **Delivered Orders**, **COD Orders**, **Wallet Orders**, and **Online Payment Orders**.
  - Added `'Rejected'` status cleanly across Orders pipeline & customer notifications while locking Delivered orders from both cancellation and rejection.
  - Converted both **Order Details** and **Invoice** views from modal popups into dedicated full-screen pages (`← Back to <Order List>`).
- **Vendors Sidebar Sub-Pages & Complete Onboarding (`RestaurantsSection.jsx`, `ShopWorkspacePage.jsx`, `ShopDetailPage.jsx`, `imageCrop.js`):**
  - Expanded Vendor into **4 dedicated sub-pages**: **All Restaurants**, **Add Restaurant** (full page), **Pending Restaurant List** (awaiting Admin approval before going live on Customer Website), and **Zone-Wise Restaurants**.
  - Full-Page **Add Restaurant** includes Shop Name, Mobile, Mail ID, mandatory FSSAI, optional GST (not compulsory), Opening/Closing & Mon–Sun 2-slot timing, Bank Payout Details, Commission % & Shop GST %, Partner Login ID/Password, plus **Dual Shop Images** (Outside Cover `500×500` + Shop Top Banner `900×360` displayed at top inside `ShopDetailPage`).

---

## [v2.2.0] — 2026-12-07
### Full-Page Workspaces & Complete CRUD Across Shops, Shop Products, Delivery Boys & Staff
- **Full-Page Shop Management (`ShopWorkspacePage.jsx`, `RestaurantsSection.jsx`):**
  - Replaced the cramped modal with a full-screen workspace (`← Back to Shops`) when clicking any restaurant (e.g., `Ammas Restaurant`).
  - **Date-by-Date Statement Search + WhatsApp & Email:** Filter shop orders and withdrawals by `From Date` – `To Date` (or quick `Today` / `Last 7 Days` / `This Month` / `All Dates`), review Gross Sales, Commission, Net Payout & Payable Balance, export CSV, or send formatted statements straight to the shop via **WhatsApp (`wa.me`)** & **Email (`mailto:`)**.
  - **In-Shop Food Products Menu CRUD:** List all food items belonging to that shop, **Add** new products straight inside the shop (`500×500` photo, Category, Subcategory, Price, €2 Deal, Quarter/Half/Full portions), **Edit/Update**, toggle **In-Stock**, and **Delete** with a confirmation popup.
  - **Earnings, Withdrawals, Profile & Mon–Sun Timing:** Record & delete shop withdrawals/settlements, edit all shop details/KYC docs, and configure Commission %, GST %, Bank Vault, and Monday–Sunday 2-slot schedules.
- **Full-Page Delivery Boys & Staff Workspaces (`DeliveryBoysSection.jsx`, `EmployeesSection.jsx`, `StaffProfileModal.jsx`):**
  - Clicking any Delivery Boy or Staff member now opens a dedicated full-page workspace instead of a popup modal, supporting complete **Add / Edit / Update / Delete** CRUD with confirmation popups, date-by-date order & payout statements, withdrawals, and WhatsApp/Email sharing.

---

## [v2.1.0] — 2026-12-06
### Delete Shop Confirmation, Order Status Guardrails & Live Flying Superman Order Tracker
- **Shop Delete with Confirmation Popup (`RestaurantsSection.jsx`, `App.jsx`):** Added a `Delete` action on restaurants with a custom confirmation popup modal (`Cancel` / `Yes, Delete Shop`) that cleanly removes the shop and its menu items across both Admin Portal and Customer Website.
- **Order Status Confirmation, Delivered Lock & Accounts Entry (`OrdersSection.jsx`, `StaffPortalPage.jsx`, `App.jsx`):**
  - Updated pipeline stages to **`Preparing` → `Ready` → `Pickup` → `Flying` → `Delivered` → `Cancelled`**.
  - Added a confirmation popup before applying any order status update and automatically pushes an instant customer notification alert.
  - Once an order is marked **`Delivered`**, it is finalized into **Settlements & Accounts** (`Delivered Revenue` + settled ledger) and the `Cancelled` option is permanently locked even for Super Admin.
- **Customer Live Bottom Order Tracker with Flying Superman (`BottomOrderTracker.jsx`, `CustomerApp.jsx`, `index.css`):**
  - Renders a live bottom popup bar on Customer pages with a 5-point line (`Preparing` — `Ready` — `Pickup` — `Flying` — `Delivered`) and an animated SVG **Flying Superman carrying hot food** gliding across milestones as statuses change in real time, paired with top-right customer toast notifications.

---

## [v2.0.0] — 2026-12-06
### Super Admin Route (`/superadmin`), Auto Staff Links, Aadhaar/PCC KYC Vault, Calling Duty Logs & Staff Payroll
- **Super Admin URL & Auto-Generated Staff Portal Links (`App.jsx`, `StaffPortalPage.jsx`, `storage.js`):**
  - Renamed main Admin Portal link from `/staff` to **`/superadmin`** (bare `/staff` redirects cleanly to `/superadmin`).
  - Typing **Staff Name** and **Position** automatically generates a unique **Company Staff ID** (`ZU-EMP-102`+) and personal Staff Link (`/staff/<name-position>`), with pre-filled staff login screen, **Copy Link + Credentials**, and **Mail Login Info** (`mailto:`).
- **Complete Staff Profile, KYC & Protected Vault (`StaffProfileModal.jsx`, `EmployeesSection.jsx`, `security.js`):**
  - Captures and displays Aadhaar Number, Mobile Number, Current Residential Address, `500×500` Profile Photo, `500×500` Aadhaar Photo, PCC (Police Clearance Certificate) upload/viewer, and Bank Payout Details.
  - Sensitive staff PII (Password, Aadhaar number/photo, PCC, Bank A/C & IFSC) is sealed via `security.js` Vault storage and masked until explicitly revealed by Admin.
- **Customer-Calling Duty & Working Hours Ledger:**
  - Tracks automatic login/logout working sessions plus manual **Daily Customer-Calling Duty Time** records (`Date`, `Start/End Time`, `Duty Type`, `Calls Handled`, `Duration`).
- **Full Staff Payroll, Increment, Advance/Withdrawal & Pre-Salary Email:**
  - Tracks Current Monthly Salary, Salary Increments (with history), Customer-Calling Incentives, Advance Payments, Withdrawals, Net Payable Balance, **Send Pre-Salary Email Statement** (`mailto:` + copyable slip), and a scheduled **Auto Monthly Salary** setting for the future automated payout phase.

---

## [v1.9.1] — 2026-12-06
### Cross-Browser Shared DB Sync (Chrome / Edge / Mobile) & Zomato/Flipkart Standard Centered Desktop Width
- **True Cross-Browser Real-Time Sync (`vite.config.js`, `storage.js`, `App.jsx`):**
  - Added a local Vite server sync middleware (`/api/zu-db` + SSE `/api/zu-db/stream` persisted to `.zu-shared-db.json`) alongside `localStorage`.
  - Newly added restaurants (such as `Ammas Restaurant`), dishes, banners, categories, orders, and rider updates created in Admin Portal (`/staff`) in any browser now sync instantaneously to **Chrome**, Edge, and mobile devices on the same network.
- **Zomato / Flipkart Standard Centered Desktop Container (`index.css`):**
  - Updated `.app-container`, `.header-inner`, `.y-hero-inner`, and `.z-classic-topbar-inner` from edge-to-edge `max-width: 100%` to a balanced centered desktop layout (`max-width: 1120px; margin: 0 auto`) with clean side gutters, crisp 3-column restaurant cards on desktop, and full-bleed responsive mobile layout (`<= 640px`).

---

## [v1.9.0] — 2026-12-06
### Live Multi-Tab Sync, Full Shop & Rider Profiles, Mon–Sun 2-Slot Auto Schedule & Protected Document Vault
- **Real-Time Cross-Tab Store Sync (`App.jsx`):** Added `window.addEventListener('storage', ...)` so newly added restaurants, dishes, categories, and status updates in `/staff` reflect immediately on open Customer Website tabs without stale state.
- **Full Restaurant Profile & Settings (`RestaurantProfileModal.jsx`, `RestaurantsSection.jsx`):**
  - Replaced plain outside ON/OFF buttons with animated **Green/Red Moving Toggle Switches** (`.status-moving-toggle`).
  - Clicking any restaurant opens its full profile: **Daily Earnings**, **Net Payout**, **Completed / Rejected / Refunded / Active Order Stats** (read-only ledger), full **Edit Details** (FSSAI, optional GST, Mobile, Email, Password, 500×500 Shop Image), and **Settings** (Commission %, GST %, Bank Details).
- **Monday–Sunday Automatic 2-Slot Schedule (`timeSort.js`):** Each shop now supports an automatic Monday–Sunday weekly schedule with **up to 2 time slots per day** (morning + evening split) and Day-Off toggles (e.g. Sunday off -> automatically displays Closed in the Customer App!).
- **Delivery Boy Full Profile & Protected KYC Vault (`DeliveryBoysSection.jsx`, `security.js`):**
  - Clicking a rider opens their full profile with Delivered Orders, COD Collected, Working Time, Bank Details & KYC Documents.
  - Sensitive document IDs (`FSSAI`, `GST`, `Driving Licence`, `Aadhaar/Passport`, `Bank Account`, `Partner Password`, `ID Photos`) are sealed in storage via `security.js` vault encoding and masked by default in Admin UI until explicitly revealed.

---

## [v1.8.0] — 2026-12-06
### Stylish 4-Category Hero Home, Super Zu AI Chatbot & Full Admin Feature Controls
- **Yumitto/Swiggy-Style 4-Card Category Page (`HomePage.jsx`):** Unified Sky-Blue + Royal-Blue hero (Location + Search + Offer Banner Carousel) paired with a stylish 2×2 card grid displaying ONLY 4 active/preview cards (`Food Delivery`, `zu fresh`, `Super Zu`, `Pharmacy`) with studio white-cutout sample visuals (`cat-food-cutout.jpg`, `cat-fresh-cutout.jpg`, `cat-superzu-cutout.jpg`). Upcoming services stay hidden until enabled by Admin.
- **Super Zu AI Chatbot (`/super-zu` — `SuperZuPage.jsx`):** Added an interactive smart assistant that answers food searches (`Biryani`, `Mandhi`, `Porotta`), €2 deals, open shop lists, coupon codes, wallet balance, and order status with clickable navigation links.
- **Full Admin Parity (`CategoryManagerSection.jsx`, `StaffPortalPage.jsx`):**
  - Added `Show on Home / Hidden` toggle, inline **Offer Badge & Subtitle editor**, and **500×500 Sample Photo upload** on App Service Categories.
  - Added a dedicated **`Features & AI`** tab in Admin Panel to control `Super Zu` chatbot status/name/greeting, Home Hero Offer Banners, and Portion Sizes (`Quarter / Half / Full`), plus 500×500 auto-cropping on Banner uploads.

---

## [v1.7.0] — 2026-12-06
### Clean Super App Flow: Splash -> Auth -> Category Page (/) -> Food Home (/food)
- **Fixed Empty Cart Redirect (`CheckoutPage.jsx`, `CustomerApp.jsx`):** Opening or refreshing the app while on `/checkout` or `/cart` with an empty cart after Splash now redirects automatically to the Category Page (`/`) instead of showing `"Your cart is empty."`
- **Dedicated Super App Category Page (`HomePage.jsx` at `/`):** Displays Super App service categories (`Food`, `Grocery`, `Pharmacy`, `Mobile Carwash & Repair`, `Taxi`, `Job Application`, `Job Hiring`, `Room Booking & Rental`, `Second Sale`). Tapping `Food` opens the Food Home Page (`/food`).
- **Dedicated Food Home Page (`FoodPage.jsx` at `/food`):** Hosts the pure Zomato-style Food experience (Filters, Food Categories with `>` scroll arrow, Matching Products First with Shop Name & Quarter/Half/Full `+ Add`, Top Brands strip, 3-col Desktop / 1-col Phone Shop Grid, and Expandable Bottom Cart Popup).
- **Logged-Out Onboarding Flow (`CustomerApp.jsx`, `OtpAuth.jsx`):** Logged-out customers transition smoothly from Splash -> Login/Register (`Name + Mobile` or `Name + Email`) -> Category Page (`/`) -> Food Home Page (`/food`).

---

## [v1.6.0] — 2026-12-06
### Expandable Bottom Cart Popup, Single-Shop Cart Rule & Quarter/Half/Full Portions
- **Full-Width Shop Menu + Expandable Bottom Cart (`ShopDetailPage.jsx`, `BottomCartBar.jsx`):** Removed permanent `Cart & Bill Summary` sidebar on shop pages. Cart only appears as a sleek expandable bottom popup when items are added, with `+`/`-` controls, per-item **Remove** (trash) button, and **Clear Cart**.
- **Strict Single-Shop Cart Rule (`App.jsx`, `CustomerApp.jsx`):** Prevents mixing items from two different restaurants at once; adding an item from a new shop prompts cleanly to replace the previous shop's cart.
- **Portion / Variant Suggestions (`Quarter` / `Half` / `Full`):** Added portion options to Biryani/Mandhi dishes (`initialData.js`, `billing.js`, `CustomerApp.jsx`); clicking `ADD +` suggests Quarter / Half / Full sizes with prices and carries the selected portion cleanly into Cart, Checkout & Admin Orders.
- **Admin Audit & Pre-Testing Fixes:** Added 500×500 auto-compression to Shop & Category photo uploads (`RestaurantsSection.jsx`, `CategoryManagerSection.jsx`) to prevent localStorage overflow, plus `Available / Out of Stock` toggle and optional `Quarter / Half / Full` portion pricing in Admin `Add Food Item`.

---

## [v1.5.0] — 2026-12-06
### Pure Food Zomato Home, Category Products First & Right-Side Scroll Buttons
- **Pure Food Home Feed (`HomePage.jsx`):** Removed non-food service pills (`Grocery`, `Pharmacy`, `Carwash`, `Taxi`, `Jobs`, etc.) from the Food Home feed and removed `Clear` / `Full Food Menu` clutter links from `"Inspiration for your order"`.
- **Sample Categories & Dishes (`initialData.js`, `storage.js`):** Added `Porotta`, `Chapati`, `Evening Special` (`15:30–19:00`), and `Night Special` (`19:00–23:59`) categories along with matching sample dishes across open restaurants.
- **Category Click -> Products First with Direct Shop Add-to-Cart (`CategoryProductList.jsx`):** Clicking `Biryani`, `Porotta`, `Mandhi`, or any category on Home now immediately lists all matching dishes first (each showing its exact Shop Name link and direct shop-bound `+ Add` / Qty button).
- **Right-Side Circular `>` Scroll Buttons:** Added Zomato-style circular right-scroll arrow controls on both `"Inspiration for your order"` and `"Top brands for you"` horizontal strips.

---

## [v1.4.0] — 2026-12-05
### Classic Standard Zomato-Style Home Page & Code Optimization
- **Classic Home Redesign (`HomePage.jsx`):** Replaced oversized home promo hero with a sleek Sky-Blue + Royal-Blue search header, top-mounted Super App service categories strip, classic filter pills (`All`, `Free Delivery`, `Rating 4.6+`, `Top Offers`, `Nearest`), circular Food Categories (`Inspiration for your order`), **"Top brands for you"** circular strip (`TopBrandsStrip.jsx`), and Delivery Restaurants grid.
- **3-Column Desktop / 1-Column Phone Shop Grid:** Updated `.z-shops-grid` in `index.css` to strictly show **3 shops per row** on Desktop, 2 on Tablet, and **1 shop per row** stacked cleanly on Mobile phones.
- **Code Optimization & Deduplication:** Extracted shared `ShopCard.jsx` and `TopBrandsStrip.jsx` components (eliminating duplicate shop card logic between `HomePage` and `FoodPage`) and added route-level lazy loading for secondary customer pages in `CustomerApp.jsx`.

---

## [v1.3.0] — 2026-12-05
### AI Superman First Page & Sky-Blue + Royal-Blue Theme
- **Bolt-Style AI 3D Superman Splash Screen (`SplashScreen.jsx`):** Added a custom AI-generated 3D stylized Superman delivery superhero illustration (`public/images/zu-superman-splash.jpg`) over a Sky-Blue + Royal-Blue canvas, responsive for both mobile portrait and widescreen desktop.
- **Auto-Routing After Splash:** Logged-in users route straight to Home; logged-out users route cleanly to Login/Register.
- **Login & Register Upgrade (`OtpAuth.jsx`):** Added dedicated **Login** and **Register** mode tabs supporting **Name + Mobile Number** or **Name + Email ID** verification with existing account wallet restoration.
- **Super-App Blue Color Tone (`index.css`):** Unified Sky Blue (`#38bdf8`) + Ocean/Royal Blue (`#0284c7`, `#1d4ed8`) gradients across primary buttons, heroes, and auth cards.

---

## [v1.2.0] — 2026-12-05
### Performance & Optimization
- **Route-Based Code Splitting:** Implemented `React.lazy` & `Suspense` in `src/App.jsx` to lazily split `CustomerApp` (`/`) and `AdminApp` (`/staff`), plus vendor chunk splitting (`react-vendor`, `icons`) in `vite.config.js` so initial customer loads stay ultra-fast.
- **Dead Code Cleanup:** Removed deprecated duplicate `FoodCategoriesSection.jsx`.

### Modern Sky-Blue UI & First-Page Anime Splash
- **Anime Superhero Launch Screen:** Upgraded `SplashScreen.jsx` with a Sky-Speed anime hero flight illustration, billowing gradient cape, sonic shockwave rings, manga speed streaks, and floating clouds.
- **Modern Glass & Card Polish:** Enhanced Sky-Blue elevation, crisp loader states, and uniform dark/light card styling.

### Documentation & GitHub Portfolio Readiness
- Added `CHANGELOG.md` and upgraded `README.md` with architecture diagrams, RBAC role details, feature highlights, and setup steps.

---

## [v1.1.0] — 2026-12-05
### Admin Panel — Category Manager & Granular RBAC
- **Dedicated `Category` Section (`CategoryManagerSection.jsx`):** Separated Categories from Vendor Management. Admins can create Food Categories with silent active time windows (`startTime` / `endTime`), quickly add/remove Subcategories, and manage App Service Categories.
- **Granular Sub-Permissions (`EmployeesSection.jsx`, `storage.js`):** Staff permissions now expand per module into fine-grained sub-permissions (instead of opening entire sections at once), with support for editing existing staff access.
- **Shop-Scoped Employee Access:** Added `assignedShopIds` so specific employees only view and manage Orders, Vendors, and Menu items for their assigned shop(s).
- **Delivery Boy Details-Only Mode (`DeliveryBoysSection.jsx`):** Staff granted only `Basic Details Only` see rider contact, vehicle, and zone while hiding Working Time / Duty toggles, Add Rider, and DL / ID documents.

### Customer Food Experience
- **Silent Time-Based Category Auto-Sorting (`FoodPage.jsx`):** Removed clutter labels (`Active Now`, time badges) from customer Food Category chips while silently keeping active time-window categories first on the left and expired breakfast/morning windows last on the right.
- **Stock & Closed-Shop Filtering:** Unavailable items (`isAvailable === false`) and closed restaurants are automatically hidden from active food feeds.

---

## [v1.0.0] — 2026-12-05
### Initial Release & Layered Architecture
- **3-Layer Architecture:** Organized codebase cleanly into `src/customer-website/`, `src/admin-panel/`, and `src/shared/`.
- **Customer Super App (`/`):** Superman Splash auto-home skip-login for returning users, OTP Auth, Auto Location detection, Sky-Blue Hero & Offer Carousel, Food & Shop Menus (`€2 Deals`, Special Mentions), Cart, Coupons, GST/Fee Billing Engine, Wallet & Refunds, Support Tickets, Reviews, and Dark/Light/System Theme modes.
- **Office Admin Portal (`/staff`):** Split-screen Staff Login, All Orders Management (5-color status pipeline, CSV Export, Print/Share Invoice, 3-Party Direct Call & In-App Chat, COD vs Online Paid item replacement rules), COD Settlement View, Restaurant & Rider Onboarding, Zone Radius, and Employee Working Time logs.
