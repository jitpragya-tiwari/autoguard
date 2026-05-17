# AutoGuard vNEXT — Vehicle Safety Intelligence Platform

> **Real-time automotive risk analysis powered by live NHTSA data.**  
> Built for automotive analysts, fleet managers, insurance teams, and ADAS engineers.

🔗 **Live Demo:** [autoguard-neon.vercel.app](https://autoguard-neon.vercel.app/)

---

## What is AutoGuard?

AutoGuard is a production-grade Vehicle Safety Intelligence Platform that queries the **National Highway Traffic Safety Administration (NHTSA)** live database and delivers comprehensive risk analysis for any vehicle — make, model, and year.

A user can determine whether a vehicle is safe **in under 3 seconds** from the Executive Summary alone.

---

## Features

### 🔍 Smart Vehicle Search
- Natural language search — type `Toyota Camry 2024`, `BMW X5`, or just `Wrangler`
- **Smart Year Resolution** — if no year is entered, the system automatically probes NHTSA from the current year backwards until it finds real records
- 88-entry autocomplete suggestion database spanning 2008–2025 across 16 manufacturers

### 📊 6 Analytics Modules

| # | Module | What it shows |
|---|--------|---------------|
| 01 | **Executive Summary** | Vehicle image, brand, model, safety score, 4 critical KPIs |
| 02 | **Risk Diagnostics** | Safety score, complaint rate vs industry benchmark, recall campaigns |
| 03 | **Failure Pattern Analysis** | Defect component breakdown, full NHTSA recall record |
| 04 | **ADAS Intelligence** | ADAS-related recalls and complaints, affected systems |
| 05 | **Historical Trends** | 5-year recall trend chart, defect frequency distribution |
| 06 | **Actionable Insights** | AI-generated analyst briefing cards with severity classification |

### ⚡ Safety Score Engine
- Proprietary 0–100 index derived from NHTSA recall campaigns and complaint volume
- **85–100** → Low Risk (Emerald)
- **68–84** → Medium Risk (Amber)  
- **0–67** → High Risk (Crimson)

### 🚗 ADAS Intelligence
Dedicated module for Advanced Driver Assistance Systems analysis — critical for autonomous vehicle safety audits, fleet liability assessment, and insurance underwriting. Detects ADAS-related defects across 16 keyword categories including lane departure, forward collision, adaptive cruise, and autopilot systems.

### 🌗 Dark / Light Mode
Full theme system using CSS Custom Properties. One-click toggle — same layout, same data, different colour context. Dark mode is default (Bloomberg Terminal aesthetic). Light mode uses white cards on warm off-white background.

### 📡 Live Data Tickers
- **Complaint ticker** — scrolls live complaint summaries at the bottom
- **Trust ticker** — displays NHTSA verification metadata confirming data source and resolved model year

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | React 18 + TypeScript |
| Build Tool | Vite |
| Charts | Recharts (AreaChart, CartesianGrid) |
| Styling | Inline JSX + CSS Custom Properties |
| Typography | Inter + IBM Plex Mono (Google Fonts) |
| Data Source | NHTSA Live Public API (no API key required) |
| Images | Wikipedia Pageimages API |
| Deployment | Vercel |

---

## Data Sources

All data is fetched live — zero estimates, zero cached data.

```
Recalls:     https://api.nhtsa.gov/recalls/recallsByVehicle
Complaints:  https://api.nhtsa.gov/complaints/complaintsByVehicle
Images:      https://en.wikipedia.org/w/api.php (pageimages)
Logos:       https://en.wikipedia.org/w/api.php (file API)
```

---

## How to Run Locally

### Prerequisites
- Node.js 18+
- npm

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/jitpragya-tiwari/autoguard.git

# 2. Navigate into the project
cd autoguard

# 3. Install dependencies
npm install

# 4. Install Recharts (required for charts)
npm install recharts

# 5. Start the development server
npm run dev
```

Open `http://localhost:5173` in your browser.

### Build for Production

```bash
npm run build
```

Output will be in the `dist/` folder — ready to deploy to Vercel, Netlify, or any static host.

---

## Project Structure

```
autoguard/
├── src/
│   ├── App.tsx          # Entire application (single-file architecture)
│   ├── App.css          # Base styles
│   └── main.tsx         # React entry point
├── public/
├── index.html
├── package.json
├── vite.config.ts
└── tsconfig.json
```

---

## What I Built & Learned

This project demonstrates end-to-end data product development:

- **API Integration** — parallel async calls to multiple NHTSA endpoints with smart fallback logic
- **Data Normalisation** — converting raw NHTSA JSON into structured, comparable analytics
- **Benchmark Analysis** — complaint rates and recall frequencies compared against industry averages
- **ADAS Domain Knowledge** — keyword detection across recall and complaint text for 16 ADAS system categories
- **Enterprise UI Design** — premium dark/light dashboard inspired by Bloomberg Terminal + Tesla UI
- **Production Deployment** — full lifecycle from StackBlitz development to Vercel live URL

---

## Why This Project

As an engineer working on Honda's ADAS camera programme, vehicle safety data is my daily domain. AutoGuard bridges the gap between raw NHTSA records and actionable intelligence — the same kind of data analysis that supports real-world ADAS validation, fleet safety decisions, and automotive risk assessment.

---

## Industry Benchmarks Used

| Metric | Industry Average |
|--------|-----------------|
| Recall campaigns per model year | 2.8 |
| Consumer complaints per 1,000 vehicles | 14.2 |

---

## Live Demo

🔗 [https://autoguard-neon.vercel.app/](https://autoguard-neon.vercel.app/)

Try searching:
- `Toyota Camry 2024` — low recall activity
- `Ford F-150 2022` — elevated complaint volume
- `Tesla Model 3 2023` — ADAS defect exposure
- `Jeep Grand Cherokee` — smart year resolution in action

---

## Author

**Jitpragya Tiwari**  
Associate Engineer — KPIT Technologies  
Honda ADAS Camera Programme  

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-blue)](https://linkedin.com/in/jitpragya-tiwari)
[![GitHub](https://img.shields.io/badge/GitHub-Follow-black)](https://github.com/jitpragya-tiwari)

---

*Data sourced from NHTSA public database. AutoGuard is a portfolio project and not affiliated with NHTSA or any automotive manufacturer.*
