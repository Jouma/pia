# PIA — Prosperity In Action
### Welfare Group Contribution Tracker

---

## Quick Start (Local Demo)

### Prerequisites
- [Node.js](https://nodejs.org/) v18 or higher installed on your machine

### Steps

```bash
# 1. Enter the project folder
cd pia-welfare-tracker

# 2. Install dependencies (only needed once)
npm install

# 3. Start the dev server
npm run dev
```

The app will open automatically at **http://localhost:3000**

---

## Demo Credentials

| Role  | Email             | Password  |
|-------|-------------------|-----------|
| Admin | admin@pia.org     | admin123  |
| Member| jane@email.com    | pass123   |
| Member| peter@email.com   | pass123   |

---

## Features
- M-Pesa C2B integration (Welfare + Investment accounts)
- Member self-registration & admin activation
- Monthly contribution tracking (KES 5,000 each × 2 = KES 10,000/month)
- Aggregated reports — one row per member per month
- Loan requests (member) + approve/reject (admin)
- Welfare events tracking (hospitalization, bereavement, etc.)
- Persistent data via localStorage

---

## Build for Production

```bash
npm run build
npm run preview   # preview the production build locally
```

The built files will be in the `dist/` folder — ready to deploy to any static host.
