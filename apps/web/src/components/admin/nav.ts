import {
  BookOpen,
  CalendarDays,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export type AdminNavKey =
  | 'dashboard'
  | 'students'
  | 'calendar'
  | 'teachers'
  | 'subjects'
  | 'payments'
  | 'expenses'
  | 'settings';

export interface AdminNavItem {
  key: AdminNavKey;
  /** Only implemented routes are links; the rest render as "soon" items. */
  href?: string;
  icon: LucideIcon;
}

export const adminNavItems: readonly AdminNavItem[] = [
  { key: 'dashboard', href: '/dashboard', icon: LayoutDashboard },
  { key: 'students', href: '/students', icon: Users },
  { key: 'calendar', href: '/calendar', icon: CalendarDays },
  { key: 'teachers', href: '/teachers', icon: GraduationCap },
  { key: 'subjects', href: '/subjects', icon: BookOpen },
  { key: 'payments', icon: CreditCard },
  { key: 'expenses', href: '/expenses', icon: Wallet },
  { key: 'settings', icon: Settings },
];

export function isActivePath(pathname: string, href: string | undefined): boolean {
  if (!href) {
    return false;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
