# SwiggyEvents — Smart Food Court Ordering & Queue Management Platform

A web-based university food court ordering, queue management, and prepared-order reallocation platform built with **Java 21 + Spring Boot** and **React + Vite + Tailwind CSS**.

> **Current Stage:** Phase 2 (QR Tickets & Pickup Verification)

---

## Architecture & Folder Structure

```text
swiggy_food_court/
├── .env.example
├── README.md
├── backend/
│   ├── build.gradle
│   ├── settings.gradle
│   └── src/
│       ├── main/java/com/foodcourt/
│       │   ├── FoodCourtApplication.java
│       │   ├── common/          # CORS config, BaseEntity, GlobalExceptionHandler, ApiError
│       │   ├── user/            # Guest user entities & lookup/creation
│       │   ├── stall/           # Food stalls, status, live queue counts
│       │   ├── menu/            # Menu items & structured customization schemas
│       │   ├── queue/           # Transactional per-stall queue numbering & QueueEntry
│       │   ├── order/           # Order lifecycle, server-side pricing, customer & vendor APIs
│       │   ├── qrticket/        # Unique QR ticket generation, state validation & pickup verification
│       │   ├── organiser/       # Live event KPIs, stall-wise demand & bottleneck telemetry
│       │   └── seed/            # Initial 5 university food court stalls & menus
│       └── test/java/com/foodcourt/
│           ├── FoodCourtPhase1IntegrationTest.java
│           ├── FoodCourtPhase2QrPickupIntegrationTest.java
│           └── FoodCourtPresentationSyncIntegrationTest.java
└── frontend/
    ├── package.json
    ├── vite.config.js           # Proxies /api -> http://localhost:8080
    └── src/
        ├── api/client.js        # REST API wrapper
        ├── context/CartContext.jsx
        ├── components/          # Navbar, AnimatedQrTicket, QrScannerModal, EventQrModal, CartDrawer, ActiveOrderBar
        ├── pages/               # HomePage, StallMenuPage, CheckoutPage, OrderTrackingPage, OrderHistoryPage, VendorDashboardPage, OrganiserPage
        └── utils/               # format.js, motion.js
```

---

## Prerequisites

- **Java 21** (e.g., Eclipse Adoptium Temurin 21)
- **Node.js 20+** and **npm**
- **Gradle 8.14+** (or generated Gradle Wrapper `./gradlew`)
- Optional for production profile: **PostgreSQL 15+**

---

## Running Locally (Phase 2)

### 1. Start the Backend (Spring Boot on port `8080`)

By default the backend runs with the `dev` profile using **H2 in PostgreSQL compatibility mode** (`./data/foodcourt_dev`):

```powershell
cd backend
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.8.9-hotspot"
.\gradlew.bat bootRun
```

*(If `gradlew.bat` is not generated yet, run `gradle bootRun` with Gradle 8.14+.)*

To run against **PostgreSQL** instead:

```powershell
$env:SPRING_PROFILES_ACTIVE = "prod"
$env:DATABASE_URL = "jdbc:postgresql://localhost:5432/foodcourt"
$env:DATABASE_USERNAME = "foodcourt"
$env:DATABASE_PASSWORD = "your_password"
.\gradlew.bat bootRun
```

Backend API base: `http://localhost:8080/api`
H2 Dev Console: `http://localhost:8080/h2-console` (JDBC URL: `jdbc:h2:file:./data/foodcourt_dev`)

### 2. Start the Frontend (Vite on port `5173`)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Testing Phases 1 & 2

### Automated Backend Integration Test

```powershell
cd backend
.\gradlew.bat test
```

### Manual End-to-End Walkthrough

1. Open `http://localhost:5173` to see the 5 seeded food stalls (`Flame & Bun`, `Crust & Fire`, `Dakshin Express`, `Wok & Roll`, `Chill & Brew`) with live queue counts.
2. Select a stall, choose food items and customizations, and add them to the cart.
3. Proceed to Checkout, enter guest name and phone number, and submit (uses clearly labeled **Simulated Payment Mode** for Phase 1).
4. Note your assigned Queue Token (e.g., `#101`) and Order Code (`FC-XXXXXX`) on the Live Order Tracking screen.
5. Open `/vendor` (click **Vendor** in the top bar, or open it in a second tab) and select the same stall. Use **OPEN/BUSY/PAUSED/CLOSED**, **Cap**, **Menu Stock**, and **Reject** controls as needed.
6. Click **Start Preparing** (`PREPARING`) and then **Mark Ready** (`READY`).
7. On the customer's Live Order Tracking screen, copy the QR ticket payload (or display the animated QR code).
8. In **Vendor**, click **Scan / Verify Pickup QR**, scan or paste the QR payload, click **Check**, and click **Confirm Handover & Mark Collected**.
9. Switch back to the customer's Live Order Tracking tab — within 3 seconds, the ticket updates to **VERIFIED & COLLECTED** and cannot be reused.
10. Open `/organiser` (**Organiser**) to monitor live Event GMV, Fulfilment Rate, Bottleneck Detection, Stall-wise Demand, and export a CSV report.
