import type { RouteId } from '../types/calculator';

export type AILanguage = 'English' | 'Bengali' | 'Hindi';

export interface ScreenContextSnapshot {
  route: RouteId;
  pageName: string;
  activeHeading: string;
  activeSubTab?: string | null;
  visibleFields: string[];
  visibleSummary: string;
}

const ROUTE_NAMES: Record<RouteId, string> = {
  home: 'Home Dashboard',
  basic: 'Basic Calculators',
  scientific: 'Scientific Calculator',
  finance: 'Finance & Investment',
  tax: 'GST & Tax Calculators',
  converters: 'Unit Converters',
  science: 'Science & Engineering',
  mathematics: 'Mathematics Suite',
  health: 'Health & Lifestyle',
  daily: 'Daily Tools',
  currency: 'Currency Converter',
  construction: 'Construction Calculators',
  education: 'Education Calculators',
  business: 'Business Calculators',
  automobile: 'Automobile Calculators',
  ai: 'AI Calculator Y AI',
  auth: 'Account & Login',
  pricing: 'Plans & UPI Payment',
  admin: 'Admin Dashboard',
  favorites: 'Favorites',
  history: 'Calculation History',
  settings: 'Settings',
  about: 'About AI Calculator Y',
};

export function getPageDisplayName(route: RouteId): string {
  return ROUTE_NAMES[route] ?? 'AI Calculator Y';
}

export function getSuggestedQuestions(route: RouteId): string[] {
  switch (route) {
    case 'basic':
      return [
        'What does this calculator do?',
        'How is this result calculated?',
        'Give me a practical example.',
        'Explain in Bengali.',
      ];
    case 'scientific':
      return [
        'Explain the functions on this calculator.',
        'What is the difference between DEG, RAD, and GRAD?',
        'Explain the current expression step by step.',
        'Explain in Bengali.',
      ];
    case 'finance':
      return [
        'Explain how this financial formula works.',
        'What should I enter in each field?',
        'How do interest rate and tenure affect the result?',
        'Explain in Bengali.',
      ];
    case 'tax':
      return [
        'Explain CGST, SGST, and IGST simply.',
        'What is the difference between Add GST and Remove GST?',
        'Give me a practical GST example.',
        'Explain in Bengali.',
      ];
    case 'converters':
      return [
        'Explain how this unit conversion works.',
        'What is the conversion formula used here?',
        'Give me a real-world example.',
        'Explain in Bengali.',
      ];
    case 'science':
      return [
        'Explain this physics/engineering formula.',
        'What SI units should I use here?',
        'Give me a practical worked example.',
        'Explain in Bengali.',
      ];
    case 'mathematics':
      return [
        'Explain this matrix/equation operation simply.',
        'What do the current dimensions and rules mean?',
        'Walk me through a small example.',
        'Explain in Bengali.',
      ];
    case 'health':
      return [
        'What does this health metric mean?',
        'How is this estimate calculated?',
        'What are the limitations of this formula?',
        'Explain in Bengali.',
      ];
    case 'daily':
      return [
        'How does this daily utility calculator work?',
        'Give me a practical example.',
        'What values should I enter here?',
        'Explain in Bengali.',
      ];
    case 'currency':
      return [
        'Explain how live vs cached exchange rates work.',
        'How is the converted currency amount calculated?',
        'Give me a quick travel conversion example.',
        'Explain in Bengali.',
      ];
    default:
      return [
        'What can I do on this page?',
        'Which calculator should I try first?',
        'How does CalcFusion Pro keep calculations safe?',
        'Explain in Bengali.',
      ];
  }
}

/**
 * Privacy-safe DOM context reader scoped strictly to `<main>`.
 * NEVER captures screenshots, passwords, hidden fields, or API keys.
 */
export function captureScreenContext(
  route: RouteId,
  activeSubTab?: string | null,
): ScreenContextSnapshot {
  const pageName = getPageDisplayName(route);
  const main = document.querySelector('main');
  if (!main) {
    return {
      route,
      pageName,
      activeHeading: pageName,
      activeSubTab,
      visibleFields: [],
      visibleSummary: '',
    };
  }

  const headings = Array.from(main.querySelectorAll('h1, h2, h3'))
    .map((el) => el.textContent?.trim() ?? '')
    .filter(Boolean);
  const activeHeading = headings.slice(0, 2).join(' — ') || pageName;

  // Collect visible, non-sensitive input labels and values inside <main>
  const visibleFields: string[] = [];
  const controls = Array.from(main.querySelectorAll('input, select, textarea')).slice(0, 14);

  for (const el of controls) {
    if (el.closest('[data-ai-ignore="true"]')) continue;
    const htmlEl = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    if (htmlEl instanceof HTMLInputElement) {
      if (
        htmlEl.type === 'password' ||
        htmlEl.type === 'hidden' ||
        htmlEl.type === 'file' ||
        htmlEl.type === 'email'
      ) {
        continue;
      }
    }

    const aria = htmlEl.getAttribute('aria-label');
    const prevLabel = htmlEl.parentElement?.querySelector('label')?.textContent?.trim();
    const label = aria || prevLabel || htmlEl.getAttribute('placeholder') || 'Field';

    let val = '';
    if (htmlEl instanceof HTMLSelectElement) {
      val = htmlEl.selectedOptions[0]?.textContent?.trim() || htmlEl.value;
    } else if (htmlEl instanceof HTMLInputElement && htmlEl.type === 'checkbox') {
      val = htmlEl.checked ? 'Checked' : 'Unchecked';
    } else {
      val = htmlEl.value?.trim() || '';
    }

    // Truncate long free-text inputs for privacy & prompt hygiene
    if (val.length > 80) {
      val = `${val.slice(0, 80)}…`;
    }

    if (val) {
      visibleFields.push(`${label}: ${val}`);
    } else if (label !== 'Field') {
      visibleFields.push(`${label} (empty)`);
    }
  }

  // Extract concise visible text summary (formulas, result cards, headings)
  const rawText = (main as HTMLElement).innerText || '';
  const cleanedLines = rawText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && l.length < 180);

  const visibleSummary = cleanedLines.slice(0, 32).join(' | ').slice(0, 1400);

  return {
    route,
    pageName,
    activeHeading,
    activeSubTab,
    visibleFields: visibleFields.slice(0, 12),
    visibleSummary,
  };
}
