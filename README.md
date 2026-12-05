# zu online — Multi-Service Super App & Admin Portal

A Sky-Blue themed **React + Vite** multi-service super app inspired by Zomato, Swiggy, and Bolt, featuring a customer mobile-first PWA and a separate Role-Based Access Control (RBAC) Office Admin Portal.

## Key Features

### Customer Web App (`/`)
- **Animated Splash Screen & OTP Sign-In** with editable per-category Terms & Conditions
- **Auto Location Detection** (GPS / Network IP fallback / 1-Tap areas)
- **Unified Sky-Blue Hero** with auto-scrolling Shop & Company Offer banners
- **Scalable Service Categories** (`Food` live now; `Grocery`, `Pharmacy`, `Mobile Carwash & Repair`, `Taxi`, `Job Application`, `Job Hiring`, `Room Booking & Rental`, `Second Sale` upcoming)
- **Zomato-Style Food Discovery & Shop Menus** (`€2 Deals`, filters, closed shops auto-sorted to bottom, Shop Special Mentions)
- **Cart, Coupons, GST/Fees, Tip & Checkout** (Cash on Delivery & Online Payment simulation + Savings Celebration popup)
- **Profile, Wallet, Orders, Support, Reviews & Dark/Light/System Theme Mode**
- **Installable PWA** with Mobile Bottom Navigation (`Home`, `Wallet`, `zu fresh`, `Games`, `Profile`)

### Separate Office Admin Portal (`/staff`)
- **Split-Screen Admin & Staff Sign-In** with Role-Based Access Control (RBAC)
- **All Orders Table** (`Pending` Red, `Shop Accept` Yellow, `Boy Accept` Orange, `Pickup` Blue, `Delivered` Green) with CSV Export, Print/Share Invoice, 3-Party Direct Call & In-App Chat (`Customer`, `Shop`, `Delivery Boy`), and COD vs Online Paid item replacement rules
- **Cash On Delivery Settlement View** (`Receive` / `Received` tracking)
- **Restaurant & Rider Onboarding** (500×500 auto-cropped food images, FSSAI/GST, Driving Licence/ID proof, Zone Radius, Employee Working Time & Attendance)

## Tech Stack
- **Frontend:** React 19, React Router DOM, Lucide Icons, Vite
- **PWA:** Web App Manifest + Service Worker

## Run Locally
```bash
npm install
npm run dev
```
