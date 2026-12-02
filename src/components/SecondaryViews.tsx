import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import type { UserRoleCode } from '../../shared/types';
import { APP_MODE } from '../config';
import { useAuth } from '../context/AuthContext';
import { ASSETS } from '../data/mockData';
import { dataService } from '../lib/dataService';
import { ROLE_CODE_LABELS } from '../lib/valuationMapper';
import { UserProfile, ValuationRecord } from '../types/valuation';
import { formatCurrencyEGP } from '../utils/formatters';

/* ---------------------------------------------------------
   1. Sovereign Login View (Screen 4)
--------------------------------------------------------- */
interface LoginViewProps {
  currentUser: UserProfile;
  onLoginSuccess: () => void;
  onOpenStandardsModal: () => void;
  onShowToast: (msg: string) => void;
}

const DEMO_ROLES: { code: UserRoleCode; label: string; desc: string }[] = [
  { code: 'analyst', label: 'محلل تقييم', desc: 'إعداد التقييمات والمقارنات والتحليل' },
  { code: 'reviewer', label: 'مراجع لجنة', desc: 'مراجعة واعتماد الملفات والأوزان' },
  { code: 'manager', label: 'مدير', desc: 'إشراف القطاع واعتماد اللجان' },
  { code: 'admin', label: 'مسؤول نظام', desc: 'إدارة الحوكمة والأدوار والإعدادات' },
  { code: 'integrator', label: 'مكامل API', desc: 'مراقبة مصادر البيانات والتكامل' },
];

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  onOpenStandardsModal,
  onShowToast,
}) => {
  const { demoMode, demoRole, signInWithGoogle, switchDemoRole } = useAuth();
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setLoginError(null);
    try {
      await signInWithGoogle();
      onShowToast('تم تسجيل الدخول عبر حساب Google بنجاح.');
      onLoginSuccess();
    } catch (err) {
      const rawMsg =
        err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول عبر Google.';
      const msg =
        rawMsg.includes('permission-denied') || rawMsg.includes('suspended')
          ? 'مشروع Firebase المربوط غير متاح حالياً (تم تعليق صلاحية المشروع على Google Cloud). يرجى مراجعة إعدادات مشروع Firebase أو استخدام وضع العرض التجريبي.'
          : rawMsg;
      setLoginError(msg);
    } finally {
      setSigningIn(false);
    }
  };

  const handleEnterDemo = async (role: UserRoleCode) => {
    await switchDemoRole(role);
    onShowToast(`تم تفعيل وضع العرض التجريبي بصلاحية (${ROLE_CODE_LABELS[role]}).`);
    onLoginSuccess();
  };

  return (
    <div
      className="min-h-screen bg-surface flex items-center justify-center p-space-md"
      dir="rtl"
    >
      <main className="w-full max-w-md bg-surface-container-lowest rounded-xl shadow-[0_12px_32px_rgba(11,60,93,0.12)] border border-outline-variant p-space-lg">
        <div className="flex flex-col w-full">
          <div className="flex flex-col items-center text-center mb-space-md">
            <div className="w-20 h-20 rounded-xl bg-surface-container flex items-center justify-center p-2 shadow-sm mb-space-xs">
              <img
                alt="شعار عقاري للذكاء العقاري"
                className="w-full h-full object-contain"
                referrerPolicy="no-referrer"
                src={ASSETS.logo}
              />
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-badge mb-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary" />
              <span>جمهورية مصر العربية</span>
              <span>•</span>
              <span>الهيئة العامة للرقابة المالية</span>
            </div>
            <h1 className="font-headline-md text-headline-md text-primary tracking-tight">
              عقاري <span className="font-label-numeric font-semibold text-secondary">INTELLIGENCE</span>
            </h1>
            <p className="font-body-sm text-on-surface-variant mt-0.5">
              المنظومة الوطنية الموحدة لذكاء وهندسة التقييم العقاري
            </p>
          </div>

          <div className="mb-space-md p-space-sm rounded-lg bg-surface-container-low shadow-sm flex items-start gap-2.5 text-right relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1 bg-tertiary" />
            <span className="material-symbols-outlined text-tertiary shrink-0 mt-0.5 text-[20px]">
              verified_user
            </span>
            <div className="flex-1 pr-1">
              <p className="font-label-badge text-tertiary mb-0.5">إشعار اعتمادي وتنظيمي</p>
              <p className="font-body-sm text-on-surface leading-snug">
                منظومة خاضعة لأحكام قرار مجلس إدارة الهيئة العامة للرقابة المالية رقم{' '}
                <span className="font-label-numeric font-medium">191</span> لسنة{' '}
                <span className="font-label-numeric font-medium">2026</span> لمزاولة التقييم العقاري الآلي.
              </p>
            </div>
          </div>

          {loginError && (
            <div className="mb-space-sm p-3 rounded-lg bg-error-container text-on-error-container text-[12px] font-semibold">
              {loginError}
            </div>
          )}

          {APP_MODE !== 'frontend-only' && (
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="w-full h-12 px-space-md rounded-lg bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary font-semibold text-[15px] flex items-center justify-center gap-2 shadow-sm transition-colors mb-space-md"
            >
              <span className="material-symbols-outlined text-[20px] text-secondary-fixed">
                account_circle
              </span>
              <span>{signingIn ? 'جاري التحقق عبر Google...' : 'تسجيل الدخول عبر Google'}</span>
              <span className="font-label-badge bg-primary-container text-on-primary-container px-2 py-0.5 rounded-full mr-auto">
                Firebase Auth
              </span>
            </button>
          )}

          {(demoMode || APP_MODE === 'frontend-only') && (
            <div className="mt-space-xs p-3.5 rounded-xl bg-surface-container-low border border-tertiary/30 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[13px] text-primary font-bold flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-tertiary text-[18px]">
                    switch_account
                  </span>
                  وضع العرض التجريبي
                </span>
                <span className="font-label-badge bg-tertiary-container/25 text-on-tertiary-container px-2 py-0.5 rounded font-bold">
                  بيانات تجريبية
                </span>
              </div>
              <p className="text-[12px] text-on-surface-variant">
                اختر دوراً وظيفياً للدخول المباشر واستعراض الصلاحيات وسير العمل:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ROLES.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    data-testid={`demo-login-${r.code}`}
                    onClick={() => handleEnterDemo(r.code)}
                    className={`p-2.5 rounded-lg text-right transition-all border ${
                      demoRole === r.code
                        ? 'bg-primary text-on-primary border-primary shadow-sm'
                        : 'bg-surface-bright text-on-surface border-outline-variant/40 hover:bg-surface-container-high shadow-xs'
                    }`}
                  >
                    <div className="text-[13px] font-bold">{r.label}</div>
                    <div
                      className={`text-[10px] mt-0.5 ${
                        demoRole === r.code ? 'text-primary-fixed' : 'text-on-surface-variant'
                      }`}
                    >
                      {r.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-space-md pt-space-sm flex flex-col items-center gap-2 text-center">
            <div className="flex items-center gap-4 text-[12px] text-on-surface-variant">
              <button
                type="button"
                onClick={() => onShowToast('مركز الدعم الفني السيادي متاح على الرقم المختصر 19402.')}
                className="hover:text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">support_agent</span>
                الدعم الفني السيادي
              </button>
              <span>•</span>
              <button
                type="button"
                onClick={onOpenStandardsModal}
                className="hover:text-primary hover:underline flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">policy</span>
                دليل المعايير العقارية
              </button>
            </div>
            <p className="font-label-badge text-on-surface-variant/80">
              جميع الحقوق محفوظة © 2026 المنظومة الرقمية للرقابة المالية والتقييم الذكي.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

/* ---------------------------------------------------------
   2. Reports View (Sidebar: reports)
--------------------------------------------------------- */
export const ReportsView: React.FC<{
  valuations: ValuationRecord[];
  onOpenCertificate: (record: ValuationRecord) => void;
  onShowToast: (msg: string) => void;
}> = ({ valuations, onOpenCertificate, onShowToast }) => {
  const [reportType, setReportType] = useState('التقرير الإشرافي الربع سنوي - سوهاج');

  const templates = [
    {
      title: 'التقرير الإشرافي الربع سنوي — محافظة سوهاج Q1 2026',
      desc: 'ملخص تنفيذي شامل لمتوسطات الأسعار، تشتت السوق، ونسب اعتماد اللجان.',
      code: 'REP-FRA-Q1-2026',
      icon: 'summarize',
    },
    {
      title: 'كشف حالات المادة 8 (الموثوقية دون 60%)',
      desc: 'تقرير رقابي بالملفات المحالة للمعاينة الميدانية وتوسيع نطاق البحث.',
      code: 'REP-ART8-2026',
      icon: 'gpp_maybe',
    },
    {
      title: 'تقرير الأثر التضخمي لعقود التقسيط (PV Audit)',
      desc: 'تحليل الفروق بين القيم الاسمية والتدفقات المخصومة لمطوري سوهاج.',
      code: 'REP-DCF-2026',
      icon: 'calculate',
    },
  ];

  return (
    <div className="flex flex-col gap-space-lg pb-space-xl">
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
            مركز التقارير الرقابية والتنفيذية المعتمدة
          </h1>
          <p className="text-on-surface-variant mt-1">
            توليد وتصدير التقارير الرسمية الموجهة للهيئة العامة للرقابة المالية والبنوك التمويلية.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (valuations[0]) {
              onOpenCertificate(valuations[0]);
              onShowToast(`مثال توضيحي: عرض شهادة قابلة للطباعة لملف ${reportType}.`);
            } else {
              onShowToast(`غير متاح في النسخة التجريبية — أضف تقييماً أولاً للطباعة.`);
            }
          }}
          className="px-5 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-[13px] flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">print</span>
          <span>معاينة للطباعة (PDF)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        {templates.map((t) => (
          <div
            key={t.code}
            onClick={() => setReportType(t.title)}
            className={`cursor-pointer bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border-2 transition-all ${
              reportType === t.title ? 'border-primary' : 'border-transparent hover:border-outline-variant'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined">{t.icon}</span>
              </span>
              <span className="font-label-numeric text-[11px] font-bold text-secondary">{t.code}</span>
            </div>
            <h3 className="font-title-md text-[15px] font-bold text-primary">{t.title}</h3>
            <p className="text-[12px] text-on-surface-variant mt-1">{t.desc}</p>
          </div>
        ))}
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-md bg-surface-container-low font-title-md text-[15px] font-bold text-primary">
          الشهادات الفردية الجاهزة للطباعة والاعتماد ({valuations.length})
        </div>
        <div className="divide-y divide-surface-container">
          {valuations.slice(0, 6).map((v) => (
            <div key={v.id} className="p-space-md flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-label-numeric font-bold text-primary">{v.id}</span>
                  <span className="font-semibold text-[14px]">{v.title}</span>
                </div>
                <div className="text-[12px] text-on-surface-variant">
                  {v.location} • القيمة: {formatCurrencyEGP(v.totalValue)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenCertificate(v)}
                className="px-3 py-1.5 rounded-lg bg-secondary text-on-secondary text-[12px] font-semibold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">picture_as_pdf</span>
                <span>معاينة وطباعة الشهادة</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------
   3. APIs Integration View (Sidebar: apis)
--------------------------------------------------------- */
export const ApisView: React.FC<{ onShowToast: (msg: string) => void }> = ({ onShowToast }) => {
  const [revealKey, setRevealKey] = useState(false);
  const [testResp, setTestResp] = useState<string | null>(null);
  const isFrontendOnly = APP_MODE === 'frontend-only';

  const apiKey = revealKey ? 'aqari_demo_sohag_9981f4a2e71c003b8d12' : 'aqari_demo_sohag_••••••••••••••••••••';

  const handleTestEndpoint = async () => {
    try {
      const res = await dataService.getZones();
      setTestResp(
        JSON.stringify(
          {
            status: '200 OK',
            mode: isFrontendOnly ? 'مثال توضيحي (وضع العرض التجريبي)' : 'live',
            endpoint: 'GET /api/v1/zones',
            zones_count: res.zones.length,
            is_demo: res.isDemo,
          },
          null,
          2
        )
      );
      onShowToast(
        isFrontendOnly
          ? 'تم عرض مثال توضيحي لاستجابة النطاقات من البيانات المحلية.'
          : 'تم تنفيذ استعلام فعلي بنجاح على /api/v1/zones.'
      );
    } catch (err) {
      onShowToast(err instanceof Error ? err.message : 'تعذر اختبار الواجهة البرمجية');
    }
  };

  return (
    <div className="flex flex-col gap-space-lg pb-space-xl">
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
              التكامل البرمجي وواجهات ربط البنوك (REST APIs)
            </h1>
            {isFrontendOnly && (
              <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container/25 text-on-tertiary-container font-label-badge font-bold">
                مثال توضيحي • غير متاح في النسخة التجريبية
              </span>
            )}
          </div>
          <p className="text-on-surface-variant mt-1">
            {isFrontendOnly
              ? 'معاينة توضيحية لواجهات التكامل البنكي — إصدار المفاتيح الحية والربط عبر Webhooks غير متاح في النسخة التجريبية.'
              : 'واجهات برمجية مؤمنة بـ Firebase ID Token لربط أنظمة الائتمان البنكية والتمويل العقاري بمحرك التقييم الذكي.'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleTestEndpoint}
          className="px-4 py-2.5 rounded-lg bg-secondary text-on-secondary font-semibold text-[13px] flex items-center gap-2 shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">play_circle</span>
          <span>{isFrontendOnly ? 'معاينة مثال توضيحي للاستجابة' : 'اختبار نقطة التكامل الحية'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="font-title-md text-[16px] font-bold text-primary">مفاتيح الوصول والتوثيق</h3>
            {isFrontendOnly && (
              <span className="text-[11px] font-bold text-tertiary">مثال توضيحي</span>
            )}
          </div>
          <div className="p-3 rounded-lg bg-surface-container-low flex items-center justify-between gap-2">
            <span className="font-label-numeric text-[13px] text-primary truncate" dir="ltr">
              {apiKey}
            </span>
            <div className="flex gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setRevealKey((r) => !r)}
                className="px-2.5 py-1 rounded bg-surface-container text-[11px] font-semibold"
              >
                {revealKey ? 'إخفاء' : 'إظهار'}
              </button>
              <button
                type="button"
                disabled={isFrontendOnly}
                title={isFrontendOnly ? 'غير متاح في النسخة التجريبية' : 'نسخ'}
                onClick={() => onShowToast('تم نسخ رمز التكامل السيادي.')}
                className="px-2.5 py-1 rounded bg-primary disabled:opacity-50 text-on-primary text-[11px] font-semibold"
              >
                {isFrontendOnly ? 'غير متاح في النسخة التجريبية' : 'نسخ'}
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 text-[12px]">
            {[
              { method: 'POST', path: '/api/v1/valuations/calculate', desc: 'توليد تقدير عقاري استرشادي فوري' },
              { method: 'GET', path: '/api/v1/zones', desc: 'استرجاع مؤشرات النطاقات المتجانسة GeoJSON' },
              { method: 'POST', path: '/api/v1/installments/calculate', desc: 'حساب القيمة الحالية لجدول الأقساط' },
            ].map((ep) => (
              <div key={ep.path} className="p-2.5 rounded-lg bg-surface-container-low flex items-center justify-between gap-2">
                <span className="text-on-surface-variant">{ep.desc}</span>
                <span className="font-label-numeric font-bold text-primary" dir="ltr">
                  {ep.method} {ep.path}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 bg-primary text-on-primary rounded-xl p-space-lg shadow-sm">
          <h3 className="font-title-md text-[15px] font-bold text-secondary-fixed mb-2">
            {isFrontendOnly
              ? 'استجابة الواجهة البرمجية (مثال توضيحي)'
              : 'استجابة الواجهة البرمجية الحية (Live JSON Response)'}
          </h3>
          <pre
            dir="ltr"
            className="p-3 rounded-lg bg-black/30 text-secondary-fixed font-label-numeric text-[12px] overflow-x-auto min-h-[180px]"
          >
            {testResp ||
              `{\n  "endpoint": "GET /api/v1/zones",\n  "governorate": "Sohag",\n  "hint": "اضغط على معاينة الاستجابة لعرض مثال توضيحي"\n}`}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------------------------------------------------
   4. Settings & Governance View (Sidebar: settings-admin)
--------------------------------------------------------- */
export const SettingsAdminView: React.FC<{
  user: UserProfile;
  onShowToast: (msg: string) => void;
}> = ({ user, onShowToast }) => {
  const { authUser, demoMode, demoRole, switchDemoRole, refreshMe } = useAuth();
  const queryClient = useQueryClient();
  const roleCode: UserRoleCode = authUser?.role ?? 'analyst';
  const isAdminOrManager = roleCode === 'admin' || roleCode === 'manager';

  const settingsQuery = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => dataService.getSettings(),
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => dataService.getUsers(),
    enabled: isAdminOrManager,
  });

  const [minConfidence, setMinConfidence] = useState(60);
  const [maxDispersion, setMaxDispersion] = useState(12);
  const [waccRate, setWaccRate] = useState(18.25);
  const [minComparables, setMinComparables] = useState(5);

  useEffect(() => {
    const s = settingsQuery.data?.settings;
    if (s) {
      setMinConfidence(s.minConfidenceThreshold);
      setMaxDispersion(s.maxDispersionPct);
      setWaccRate(s.discountRate);
      setMinComparables(s.minimumComparables);
    }
  }, [settingsQuery.data]);

  const saveSettingsMut = useMutation({
    mutationFn: () =>
      dataService.updateSettings({
        discountRate: waccRate,
        minConfidenceThreshold: minConfidence,
        maxDispersionPct: maxDispersion,
        minimumComparables: minComparables,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      onShowToast('تم حفظ معايير الحوكمة وتحديث محرك القرارات بنجاح.');
    },
    onError: (err) => {
      onShowToast(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
    },
  });

  const updateUserRoleMut = useMutation({
    mutationFn: ({ uid, role }: { uid: string; role: UserRoleCode }) =>
      dataService.updateUserRole(uid, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      onShowToast('تم تحديث صلاحية المستخدم في قاعدة البيانات.');
    },
    onError: (err) => {
      onShowToast(err instanceof Error ? err.message : 'تعذر تحديث الصلاحية.');
    },
  });

  const seedMut = useMutation({
    mutationFn: () => dataService.resetDemoData(),
    onSuccess: (res) => {
      void queryClient.invalidateQueries();
      void refreshMe();
      onShowToast(
        `تمت إعادة ضبط البيانات التجريبية (${res.counts.zones} نطاقات، ${res.counts.marketRecords} سجل سوق).`
      );
    },
    onError: (err) => {
      onShowToast(err instanceof Error ? err.message : 'تعذر إعادة ضبط البيانات.');
    },
  });

  return (
    <div className="flex flex-col gap-space-lg pb-space-xl">
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
            الإعدادات السيادية وحوكمة قرار 191 / 2026
          </h1>
          <p className="text-on-surface-variant mt-1">
            ضبط عتبات الموثوقية الخوارزمية، معدلات الخصم المرجعية، وصلاحيات المستخدمين بمحافظة سوهاج.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(roleCode === 'admin' || APP_MODE === 'frontend-only') && (
            <button
              type="button"
              disabled={seedMut.isPending}
              onClick={() => seedMut.mutate()}
              className="px-4 py-2.5 rounded-lg bg-secondary text-on-secondary font-semibold text-[13px] disabled:opacity-60"
            >
              {seedMut.isPending ? 'جاري إعادة الضبط...' : 'إعادة ضبط البيانات التجريبية'}
            </button>
          )}
          <button
            type="button"
            disabled={!isAdminOrManager || saveSettingsMut.isPending}
            onClick={() => saveSettingsMut.mutate()}
            className="px-5 py-2.5 rounded-lg bg-primary text-on-primary font-semibold text-[13px] disabled:opacity-50"
          >
            {saveSettingsMut.isPending ? 'جاري الحفظ...' : 'حفظ الإعدادات السيادية'}
          </button>
        </div>
      </div>

      {settingsQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
          <div className="h-64 rounded-xl bg-surface-container-low animate-pulse" />
          <div className="h-64 rounded-xl bg-surface-container-low animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-4">
            <h3 className="font-title-md text-[16px] font-bold text-primary">
              عتبات التدقيق الآلي (المادة 8)
            </h3>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="flex justify-between text-[13px] mb-1">
                <span>الحد الأدنى لموثوقية الاعتماد المباشر</span>
                <span className="font-label-numeric font-bold text-primary">{minConfidence}%</span>
              </div>
              <input
                type="range"
                min={50}
                max={85}
                disabled={!isAdminOrManager}
                value={minConfidence}
                onChange={(e) => setMinConfidence(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="flex justify-between text-[13px] mb-1">
                <span>أقصى انحراف تشتت مسموح به (±%)</span>
                <span className="font-label-numeric font-bold text-secondary">±{maxDispersion}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={20}
                disabled={!isAdminOrManager}
                value={maxDispersion}
                onChange={(e) => setMaxDispersion(Number(e.target.value))}
                className="w-full accent-secondary"
              />
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="flex justify-between text-[13px] mb-1">
                <span>معدل خصم WACC الافتراضي للتقسيط</span>
                <span className="font-label-numeric font-bold text-tertiary">{waccRate}%</span>
              </div>
              <input
                type="range"
                min={12}
                max={25}
                step={0.25}
                disabled={!isAdminOrManager}
                value={waccRate}
                onChange={(e) => setWaccRate(Number(e.target.value))}
                className="w-full accent-tertiary"
              />
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="flex justify-between text-[13px] mb-1">
                <span>الحد الأدنى لعدد العقارات المقارنة قبل التوسع</span>
                <span className="font-label-numeric font-bold text-primary">{minComparables} عقارات</span>
              </div>
              <input
                type="range"
                min={3}
                max={10}
                disabled={!isAdminOrManager}
                value={minComparables}
                onChange={(e) => setMinComparables(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-4">
            <h3 className="font-title-md text-[16px] font-bold text-primary">
              صلاحيات الجلسة الحالية ({user.fraId})
            </h3>
            <div className="p-3 rounded-lg bg-surface-container-low flex items-center justify-between text-[13px]">
              <span className="text-on-surface-variant">الدور الحالي في المنظومة:</span>
              <span className="font-bold text-primary">{ROLE_CODE_LABELS[roleCode]}</span>
            </div>

            {demoMode && (
              <div className="flex flex-col gap-2">
                <p className="text-[12px] font-bold text-tertiary">
                  وضع العرض التجريبي — تبديل الدور الفوري للمقيم:
                </p>
                {DEMO_ROLES.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={async () => {
                      await switchDemoRole(r.code);
                      onShowToast(`تم تفعيل صلاحية: ${ROLE_CODE_LABELS[r.code]}`);
                    }}
                    className={`p-3 rounded-xl text-right flex items-center justify-between border transition-all ${
                      demoRole === r.code
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-container-low text-on-surface border-transparent hover:bg-surface-container'
                    }`}
                  >
                    <span className="font-semibold text-[13px]">{ROLE_CODE_LABELS[r.code]}</span>
                    {demoRole === r.code && (
                      <span className="material-symbols-outlined text-[20px]">check_circle</span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {roleCode === 'admin' && usersQuery.data?.users && (
              <div className="mt-2 border-t border-surface-container pt-3">
                <h4 className="font-title-md text-[14px] font-bold text-primary mb-2">
                  إدارة أدوار المستخدمين ({usersQuery.data.users.length})
                </h4>
                <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
                  {usersQuery.data.users.map((u) => (
                    <div
                      key={u.uid}
                      className="p-2.5 rounded-lg bg-surface-container-low flex items-center justify-between gap-2 text-[12px]"
                    >
                      <div>
                        <div className="font-bold text-primary">{u.displayName}</div>
                        <div className="text-[11px] text-on-surface-variant font-label-numeric">
                          {u.email}
                        </div>
                      </div>
                      <select
                        value={u.role}
                        onChange={(e) =>
                          updateUserRoleMut.mutate({
                            uid: u.uid,
                            role: e.target.value as UserRoleCode,
                          })
                        }
                        className="h-8 px-2 rounded bg-surface-container-lowest border border-outline-variant text-[12px] font-semibold text-primary"
                      >
                        {DEMO_ROLES.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
