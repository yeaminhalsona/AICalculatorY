# AI Calculator Y — All Calculations in One Place

A modern, responsive, all-in-one calculator platform featuring **14 specialized calculator categories**, a pure TypeScript calculation engine (zero `eval()`), and a context-aware **Google Gemini AI** assistant (`AI Calculator Y AI`).

## Features

- **Official Branding:** Indian tricolour theme (Saffron `#FF9933`, White `#FFFFFF`, Green `#138808`, Deep Navy `#060918`) with official `/logo.jpg`, subtle animations, loading screen, and Dark/Light modes.
- **14 Live Calculator Categories:**
  1. Basic (General, Percentage, Ratio, Average, Fraction, Square, Cube, HCF, LCM, Rounding)
  2. Scientific (Trig, Inverse Trig, Log/Ln, Roots, Powers, Factorial, `π`, `e`, DEG/RAD/GRAD, SCI notation)
  3. Finance & Investment (Loan, EMI, SIP, Step-up SIP, FD, RD, Compound & Simple Interest, Retirement, Inflation, CAGR)
  4. Tax & Shopping (GST Add/Remove, CGST/SGST/IGST, VAT, Discount, Profit & Loss)
  5. Unit Converter (13 domains with swap)
  6. Engineering (Speed, Distance, Time, Force, Work, Power, Kinetic Energy, Density, Pressure, Ohm's Law)
  7. Mathematics (Dynamic Matrices, Determinant, Adjoint, Inverse, Linear & Quadratic Equations, Statistics)
  8. Health & Fitness (BMI, BMR, Daily Calories, Ideal Weight, Body Fat, Water & Protein Intake — informational estimates)
  9. Daily Life (Age, Date Diff, Time, Fuel Cost, Mileage, Electricity Bill, % Change, BIN/OCT/DEC/HEX)
  10. Currency Converter (Live `open.er-api.com` rates with explicit Live/Cached/Error disclosure)
  11. Construction (Concrete Mix, Cement, Sand, Aggregate, Bricks, Tiles/Flooring, Paint, Roofing)
  12. Education (Marks %, Grade, CGPA/SGPA/GPA, Attendance %, Required Exam Marks)
  13. Business (Margin, Markup, Break-Even, Commission, Salary/Payroll, Business Growth)
  14. Automobile (EV Charging Cost, Mileage, Fuel/Trip Cost, Monthly Running Cost)
- **AI Calculator Y AI:**
  - Dedicated full-page ChatGPT-inspired interface + global floating context-aware assistant.
  - Supports **English**, **Bengali**, and **Hindi** with Markdown & KaTeX LaTeX rendering.
  - Privacy-safe application context (never captures screenshots or passwords).
  - Secure server-side Express proxy using `@google/genai` and `.env`.

## Setup

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY inside .env (never commit .env!)
```

Run both servers:

```bash
# Terminal 1 — Secure AI Backend (port 3001)
npm run server

# Terminal 2 — Frontend Dev Server (port 5173/5174)
npm run dev
```

## Testing & Build

```bash
npm test      # Vitest unit tests across calculation engines
npm run lint  # TypeScript strict typecheck
npm run build # Production bundle
```
