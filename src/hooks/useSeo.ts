import { useEffect } from 'react';
import type { RouteId } from '../types/calculator';

interface RouteSeo {
  title: string;
  description: string;
  robots?: string;
}

const DEFAULT_TITLE = 'AI Calculator Y – All Calculations in One Place';
const DEFAULT_DESC =
  'Free all-in-one online calculator platform with 14 categories and Gemini AI Assistant.';

const ROUTE_SEO: Partial<Record<RouteId, RouteSeo>> = {
  home: {
    title: DEFAULT_TITLE,
    description:
      'AI Calculator Y – All Calculations in One Place. Basic, Scientific, Finance, Tax, Unit Converters, Engineering, Math, Health, Daily, Currency, Construction, Education, Business & Automobile calculators with Gemini AI.',
  },
  basic: {
    title: 'Basic Calculator, Percentage, Ratio & Fraction | AI Calculator Y',
    description: 'Safe arithmetic calculator with step-by-step solutions, percentage, ratio, average, fraction, square, cube, HCF, LCM, and rounding.',
  },
  scientific: {
    title: 'Scientific Calculator (DEG/RAD/GRAD) | AI Calculator Y',
    description: 'Online scientific calculator with trigonometry, inverse trig, log, ln, roots, exponents, factorial, constants, and scientific notation.',
  },
  finance: {
    title: 'EMI, Loan, SIP, FD, RD & Interest Calculators | AI Calculator Y',
    description: 'Calculate Loan EMI, SIP, Step-up SIP, FD, RD, compound interest, simple interest, retirement corpus, inflation, and CAGR.',
  },
  tax: {
    title: 'GST, CGST, SGST, IGST, VAT & Discount Calculator | AI Calculator Y',
    description: 'Add or remove GST with CGST/SGST/IGST breakdown, VAT, shopping discounts, and profit & loss calculations.',
  },
  converters: {
    title: 'Unit Converter (13 Domains) | AI Calculator Y',
    description: 'Convert length, area, volume, weight, temperature, speed, pressure, power, energy, time, data storage, angle, and density.',
  },
  science: {
    title: "Engineering & Ohm's Law Calculators | AI Calculator Y",
    description: "Calculate speed, distance, time, force, work, power, kinetic energy, density, pressure, and Ohm's Law circuits.",
  },
  mathematics: {
    title: 'Matrix, Equation Solver & Statistics Calculator | AI Calculator Y',
    description: 'Dynamic matrix operations, determinant, adjoint, inverse, linear & quadratic equation solvers, and statistics.',
  },
  health: {
    title: 'BMI, BMR, Calories & Ideal Weight Calculators | AI Calculator Y',
    description: 'Informational health estimators for BMI, BMR, daily calories, ideal weight, body fat, water intake, and protein intake.',
  },
  daily: {
    title: 'Age, Date Diff, Fuel, Electricity & Base Converter | AI Calculator Y',
    description: 'Everyday utilities for exact age, date difference, time duration, fuel cost, mileage, electricity bills, and BIN/OCT/DEC/HEX conversion.',
  },
  currency: {
    title: 'Live Currency Converter | AI Calculator Y',
    description: 'Convert INR, USD, EUR, GBP, JPY, AED, BDT, and global currencies with transparent live or cached rate status.',
  },
  construction: {
    title: 'Construction Calculator (Concrete, Bricks, Tiles, Paint) | AI Calculator Y',
    description: 'Estimate cement, sand, aggregate, concrete mix, brick quantity, tiles, flooring, paint, and roofing area.',
  },
  education: {
    title: 'Marks %, Grade, CGPA, GPA & Attendance Calculator | AI Calculator Y',
    description: 'Student calculators for marks percentage, grades, CGPA/SGPA/GPA conversion, attendance tracking, and required exam marks.',
  },
  business: {
    title: 'Margin, Markup, Break-Even & Salary Calculator | AI Calculator Y',
    description: 'Business metrics including profit margin, markup, break-even point, commission, salary/payroll, and growth rate.',
  },
  automobile: {
    title: 'EV Charging, Mileage & Trip Cost Calculator | AI Calculator Y',
    description: 'Calculate vehicle mileage, fuel/trip cost, EV charging cost, and monthly ownership running costs.',
  },
  ai: {
    title: 'AI Calculator Y AI Assistant | Gemini Math & Formula Helper',
    description: 'Ask AI Calculator Y AI to solve math step by step, render LaTeX equations, and explain scientific or financial formulas.',
  },
  about: {
    title: 'About | AI Calculator Y',
    description: 'Learn about AI Calculator Y – All Calculations in One Place.',
  },
  // Private / non-indexable pages
  auth: {
    title: 'Account & Login | AI Calculator Y',
    description: 'Sign in to your AI Calculator Y account.',
    robots: 'noindex, nofollow',
  },
  admin: {
    title: 'Admin Dashboard | AI Calculator Y',
    description: 'Private administrator dashboard.',
    robots: 'noindex, nofollow',
  },
  pricing: {
    title: 'Plans | AI Calculator Y',
    description: 'Plan information for AI Calculator Y.',
    robots: 'noindex, nofollow',
  },
  settings: {
    title: 'Settings | AI Calculator Y',
    description: 'Workspace preferences.',
    robots: 'noindex, nofollow',
  },
  history: {
    title: 'Calculation History | AI Calculator Y',
    description: 'Local calculation history.',
    robots: 'noindex, nofollow',
  },
  favorites: {
    title: 'Favorites | AI Calculator Y',
    description: 'Saved favorite calculators.',
    robots: 'noindex, nofollow',
  },
};

export function useSeo(route: RouteId): void {
  useEffect(() => {
    const seo = ROUTE_SEO[route] ?? { title: DEFAULT_TITLE, description: DEFAULT_DESC };
    document.title = seo.title;

    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', seo.description);

    const robotsMeta = document.querySelector('meta[name="robots"]');
    if (robotsMeta) robotsMeta.setAttribute('content', seo.robots ?? 'index, follow');
  }, [route]);
}
