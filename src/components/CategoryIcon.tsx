import {
  ArrowLeftRight,
  Atom,
  BarChart3,
  Box,
  Calculator,
  Clock,
  Divide,
  FlaskConical,
  Globe2,
  HeartPulse,
  HelpCircle,
  Landmark,
  Percent,
  PiggyBank,
  Receipt,
  Scale,
  Sigma,
  Square,
  TrendingUp,
} from 'lucide-react';

interface CategoryIconProps {
  name: string;
  className?: string;
}

const ICON_MAP = {
  Calculator,
  FlaskConical,
  TrendingUp,
  Receipt,
  ArrowLeftRight,
  Atom,
  Sigma,
  HeartPulse,
  Clock,
  Globe2,
  Percent,
  Scale,
  BarChart3,
  Divide,
  Square,
  Box,
  Landmark,
  PiggyBank,
};

export function CategoryIcon({ name, className = 'h-5 w-5' }: CategoryIconProps) {
  const Icon = ICON_MAP[name as keyof typeof ICON_MAP] ?? HelpCircle;
  return <Icon className={className} />;
}
