import React, { useState } from 'react';
import type { UserRoleCode } from '../../shared/types';
import { ASSETS } from '../data/mockData';
import { ROLE_CODE_LABELS } from '../lib/valuationMapper';
import { AppNotification, NavRoute, UserProfile } from '../types/valuation';

interface LayoutShellProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute, valuationId?: string) => void;
  user: UserProfile;
  roleCode?: UserRoleCode;
  demoMode?: boolean;
  demoRole?: UserRoleCode;
  onSwitchDemoRole?: (role: UserRoleCode) => void;
  isDemoData?: boolean;
  onSignOut?: () => void;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  onOpenStandardsModal: () => void;
  children: React.ReactNode;
}

interface NavItem {
  path: NavRoute;
  label: string;
  icon: string;
  roles: UserRoleCode[];
}

const NAV_ITEMS: NavItem[] = [
  {
    path: 'dashboard',
    label: 'لوحة التحكم',
    icon: 'grid_view',
    roles: ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  },
  {
    path: 'new-valuation',
    label: 'تقييم جديد',
    icon: 'add_business',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'valuation-history',
    label: 'سجل التقييمات',
    icon: 'receipt_long',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'comparables',
    label: 'العقارات المماثلة',
    icon: 'difference',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'interactive-map',
    label: 'الخريطة التفاعلية',
    icon: 'map',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'market-trends',
    label: 'تحليلات السوق',
    icon: 'trending_up',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'installment-to-pv',
    label: 'محوّل التقسيط',
    icon: 'calculate',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'committee-review',
    label: 'مراجعة اللجنة',
    icon: 'approval_delegation',
    roles: ['reviewer', 'manager', 'admin'],
  },
  {
    path: 'data-sources',
    label: 'مصادر البيانات',
    icon: 'database',
    roles: ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  },
  {
    path: 'reports',
    label: 'التقارير',
    icon: 'summarize',
    roles: ['analyst', 'reviewer', 'manager', 'admin'],
  },
  {
    path: 'apis',
    label: 'التكامل وواجهات API',
    icon: 'integration_instructions',
    roles: ['admin', 'integrator', 'manager'],
  },
  {
    path: 'settings-admin',
    label: 'الإعدادات والإدارة',
    icon: 'admin_panel_settings',
    roles: ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  },
];

const DEMO_ROLES: { code: UserRoleCode; label: string }[] = [
  { code: 'analyst', label: 'محلل عقاري' },
  { code: 'reviewer', label: 'مراجع لجنة' },
  { code: 'manager', label: 'رئيس قطاع' },
  { code: 'admin', label: 'مدير نظام' },
  { code: 'integrator', label: 'مكامل API' },
];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeRoute,
  onNavigate,
  user,
  roleCode = 'analyst',
  demoMode = false,
  demoRole = 'analyst',
  onSwitchDemoRole,
  isDemoData = true,
  onSignOut,
  notifications,
  onMarkAllRead,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  onOpenStandardsModal,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(roleCode));

  const isNavItemActive = (path: NavRoute) => {
    if (activeRoute === path) return true;
    if (
      path === 'new-valuation' &&
      (activeRoute === 'valuation-result' || activeRoute === 'low-confidence-result')
    ) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface" dir="rtl">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-primary/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Fixed Right Sovereign Sidebar */}
      <aside
        className={`fixed right-0 top-0 h-full w-72 bg-surface-container-lowest shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-50 flex flex-col justify-between select-none transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          <div className="p-space-md border-b border-surface-container flex flex-col gap-space-xs">
            <div className="flex items-center justify-between gap-space-sm">
              <button
                type="button"
                onClick={() => {
                  onNavigate('dashboard');
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-space-sm text-right"
              >
                <img
                  alt="Aqari Intelligence Logo"
                  className="h-8 w-8 rounded object-contain bg-surface-container-low p-0.5"
                  referrerPolicy="no-referrer"
                  src={ASSETS.logo}
                />
                <div className="flex flex-col">
                  <span className="font-headline-sm text-headline-sm font-bold text-primary tracking-tight">
                    عقاري Intelligence
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    منظومة الذكاء التقييمي السيادية
                  </span>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="lg:hidden p-1 rounded-lg text-on-surface-variant hover:bg-surface-container"
                aria-label="إغلاق القائمة"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="mt-space-xs flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label-badge text-label-badge w-fit">
                <span className="material-symbols-outlined text-[13px] text-tertiary">
                  verified_user
                </span>
                <span>الهيئة العامة للرقابة المالية - قرار 191</span>
              </div>
              {isDemoData && (
                <span
                  data-testid="demo-data-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tertiary-container/25 text-on-tertiary-container font-label-badge text-[11px] font-bold"
                >
                  <span className="material-symbols-outlined text-[12px]">science</span>
                  <span>بيانات تجريبية</span>
                </span>
              )}
            </div>
          </div>

          <nav className="flex flex-col gap-1 p-space-sm overflow-y-auto flex-1">
            {visibleNavItems.map((item) => {
              const active = isNavItemActive(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onNavigate(item.path);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-right w-full ${
                    active
                      ? 'bg-primary text-on-primary font-semibold shadow-sm'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface font-body-md'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-space-md border-t border-surface-container bg-surface-container-low flex flex-col gap-2">
          {demoMode && onSwitchDemoRole && (
            <div
              data-testid="demo-role-switcher"
              className="p-2 rounded-lg bg-surface-container-lowest border border-tertiary/30"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-tertiary mb-1">
                <span>وضع العرض التجريبي</span>
                <span className="font-label-numeric">{demoRole}</span>
              </div>
              <select
                aria-label="تبديل الدور في وضع العرض التجريبي"
                value={demoRole}
                onChange={(e) => onSwitchDemoRole(e.target.value as UserRoleCode)}
                className="w-full h-8 px-2 rounded bg-surface-container-low text-[12px] font-semibold text-primary border border-outline-variant/50"
              >
                {DEMO_ROLES.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.label} ({r.code})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-secondary animate-pulse" />
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                محدث حتى اليوم
              </span>
            </div>
            <span className="font-label-numeric text-[12px] text-primary font-semibold">
              {ROLE_CODE_LABELS[roleCode].split(' ')[0]}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="lg:pr-72">
        {/* Top Glassmorphic Header */}
        <header className="fixed top-0 right-0 lg:right-72 left-0 h-16 bg-surface/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)] z-30 px-4 lg:px-space-lg flex items-center justify-between border-b border-surface-container gap-3">
          <div className="flex items-center gap-space-md flex-1 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-surface-container-low text-primary hover:bg-surface-container"
              aria-label="فتح القائمة"
            >
              <span className="material-symbols-outlined text-[22px]">menu</span>
            </button>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSearchSubmit();
              }}
              className="relative w-full"
            >
              <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-[20px]">
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="بحث عن عقار، رقم تقييم (مثال: VAL-EG-2026-0842) أو الحوض الجغرافي..."
                className="w-full h-10 pr-10 pl-4 bg-surface-container-lowest border border-outline-variant rounded-lg font-body-sm text-body-sm text-on-surface placeholder:text-outline focus:outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
              />
            </form>

            {isDemoData && (
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-tertiary-container/20 text-on-tertiary-container font-label-badge text-label-badge font-bold whitespace-nowrap">
                <span className="material-symbols-outlined text-[14px]">science</span>
                <span>بيانات تجريبية</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 md:gap-space-md relative">
            <div className="hidden 2xl:flex flex-col text-left">
              <span className="font-body-sm text-body-sm font-semibold text-primary">
                جمهورية مصر العربية
              </span>
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                نظام دعم القرار التقييمي
              </span>
            </div>
            <div className="h-8 w-px bg-surface-container hidden 2xl:block" />

            {/* Notifications Button & Popover */}
            <div className="relative">
              <button
                type="button"
                aria-label="التنبيهات والإشعارات"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                className="relative p-2 rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors"
              >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute top-1 left-1 flex h-4 w-4 items-center justify-center rounded-full bg-error text-on-error font-label-numeric text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute left-0 top-12 w-80 sm:w-96 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/60 p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-surface-container">
                    <span className="font-title-md text-[14px] font-bold text-primary">
                      الإشعارات والتنبيهات الرقابية
                    </span>
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-[11px] font-semibold text-secondary hover:underline"
                    >
                      تحديد الكل كمقروء
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          onNavigate(n.targetRoute, n.targetValuationId);
                        }}
                        className={`text-right p-2.5 rounded-lg border transition-colors ${
                          n.unread
                            ? 'bg-surface-container-low border-primary/15 hover:bg-surface-container'
                            : 'bg-surface-bright border-transparent hover:bg-surface-container-low'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-body-sm font-bold text-primary">{n.title}</span>
                          <span className="text-[10px] text-on-surface-variant shrink-0">
                            {n.time}
                          </span>
                        </div>
                        <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                          {n.detail}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-3 pr-2 border-r border-surface-container text-right hover:opacity-90 transition-opacity"
              >
                <div className="hidden sm:flex flex-col items-end">
                  <span className="font-title-md text-[14px] font-semibold text-on-surface leading-tight">
                    {user.name}
                  </span>
                  <span className="font-label-badge text-label-badge text-secondary font-medium">
                    {ROLE_CODE_LABELS[roleCode]}
                  </span>
                </div>
                <img
                  alt={user.name}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-surface-variant"
                  referrerPolicy="no-referrer"
                  src={user.avatarUrl}
                />
              </button>

              {profileMenuOpen && (
                <div className="absolute left-0 top-12 w-64 bg-surface-container-lowest rounded-xl shadow-xl border border-outline-variant/60 p-3 z-50">
                  <div className="pb-2 mb-2 border-b border-surface-container">
                    <div className="font-bold text-primary text-[14px]">{user.name}</div>
                    <div className="font-label-numeric text-[11px] text-on-surface-variant">
                      {user.fraId} • {roleCode}
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onNavigate('settings-admin');
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] text-on-surface hover:bg-surface-container"
                    >
                      <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
                      <span>إعدادات الحساب والصلاحيات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        if (onSignOut) onSignOut();
                        onNavigate('login');
                      }}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-lg text-[13px] text-error hover:bg-error-container/40"
                    >
                      <span className="material-symbols-outlined text-[18px]">logout</span>
                      <span>تبديل الدور / تسجيل الخروج</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="relative pt-16 bg-surface min-h-screen">
          <div className="w-full px-4 lg:px-gutter py-space-md">
            {/* Mandatory FRA Regulatory Disclaimer Banner */}
            <div className="bg-tertiary-container/10 border-r-4 border-tertiary px-space-md py-space-sm rounded-l-lg mb-space-md flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[0_1px_3px_rgba(11,60,93,0.04)] no-print">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="material-symbols-outlined text-[20px] text-tertiary">shield</span>
                <span className="font-body-md text-body-md font-semibold text-on-tertiary-container">
                  تقدير استرشادي – يخضع للمراجعة البشرية
                </span>
                {isDemoData && (
                  <span className="px-2 py-0.5 rounded bg-tertiary-container/25 text-on-tertiary-container text-[11px] font-bold">
                    بيانات تجريبية استرشادية
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenStandardsModal}
                className="font-body-sm text-body-sm text-primary hover:underline flex items-center gap-1 font-semibold w-fit"
              >
                <span>معايير الدليل الوطني للتقييم العقاري</span>
                <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              </button>
            </div>

            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
