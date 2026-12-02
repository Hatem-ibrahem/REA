import React, { useMemo, useState } from 'react';
import type { MarketAlertDoc, ZoneDoc } from '../../shared/types';
import { ASSETS } from '../data/mockData';
import { NavRoute, ValuationRecord } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface DashboardViewProps {
  valuations: ValuationRecord[];
  zones?: ZoneDoc[];
  alerts?: MarketAlertDoc[];
  userName?: string;
  isLoading?: boolean;
  hasError?: boolean;
  onRefresh?: () => void;
  onNavigate: (route: NavRoute, valuationId?: string) => void;
  onOpenCertificate: (record: ValuationRecord) => void;
  onExportSummary: () => void;
  onShowToast: (msg: string) => void;
}

type RegionFilter = 'محافظة سوهاج عام' | 'مدينة ناصر' | 'أخميم' | 'طهطا';

const REGION_CHART_CURVES: Record<
  RegionFilter,
  {
    commercial: string;
    hospitality: string;
    admin: string;
    residentialPath: string;
    land: string;
    industrial: string;
    tooltipTitle: string;
    tooltipSub: string;
  }
> = {
  'محافظة سوهاج عام': {
    commercial: 'M 60 70 Q 180 62, 300 58 T 540 45 T 760 35',
    hospitality: 'M 60 95 Q 200 90, 320 85 T 560 72 T 760 62',
    admin: 'M 60 145 Q 180 140, 310 130 T 540 120 T 760 108',
    residentialPath: 'M 60 195 Q 180 188, 300 180 T 540 172 T 760 158',
    land: 'M 60 215 Q 190 212, 320 205 T 560 198 T 760 188',
    industrial: 'M 60 230 Q 180 228, 320 225 T 550 222 T 760 216',
    tooltipTitle: 'المتر التجاري: 39,200 ج.م',
    tooltipSub: 'السكني المتوسط: 13,850 ج.م/م²',
  },
  'مدينة ناصر': {
    commercial: 'M 60 55 Q 180 48, 300 44 T 540 32 T 760 22',
    hospitality: 'M 60 80 Q 200 72, 320 68 T 560 55 T 760 44',
    admin: 'M 60 132 Q 180 126, 310 116 T 540 104 T 760 92',
    residentialPath: 'M 60 176 Q 180 168, 300 160 T 540 148 T 760 136',
    land: 'M 60 198 Q 190 194, 320 186 T 560 178 T 760 166',
    industrial: 'M 60 225 Q 180 222, 320 219 T 550 214 T 760 208',
    tooltipTitle: 'المتر التجاري: 44,800 ج.م',
    tooltipSub: 'السكني بمدينة ناصر: 18,500 ج.م/م²',
  },
  أخميم: {
    commercial: 'M 60 102 Q 180 96, 300 90 T 540 78 T 760 68',
    hospitality: 'M 60 125 Q 200 118, 320 112 T 560 102 T 760 92',
    admin: 'M 60 164 Q 180 158, 310 148 T 540 138 T 760 126',
    residentialPath: 'M 60 205 Q 180 198, 300 192 T 540 182 T 760 172',
    land: 'M 60 222 Q 190 218, 320 212 T 560 205 T 760 195',
    industrial: 'M 60 234 Q 180 231, 320 228 T 550 224 T 760 219',
    tooltipTitle: 'المتر التجاري: 24,500 ج.م',
    tooltipSub: 'السكني بأخميم الجديدة: 11,200 ج.م/م²',
  },
  طهطا: {
    commercial: 'M 60 65 Q 180 58, 300 50 T 540 40 T 760 29',
    hospitality: 'M 60 105 Q 200 100, 320 96 T 560 88 T 760 79',
    admin: 'M 60 152 Q 180 146, 310 138 T 540 128 T 760 116',
    residentialPath: 'M 60 190 Q 180 183, 300 175 T 540 166 T 760 152',
    land: 'M 60 210 Q 190 206, 320 199 T 560 192 T 760 182',
    industrial: 'M 60 232 Q 180 230, 320 226 T 550 222 T 760 217',
    tooltipTitle: 'المتر التجاري بطهطا: 42,500 ج.م',
    tooltipSub: 'السكني بطهطا: 14,900 ج.م/م²',
  },
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  valuations,
  zones = [],
  alerts = [],
  userName,
  isLoading = false,
  hasError = false,
  onRefresh,
  onNavigate,
  onOpenCertificate,
  onExportSummary,
  onShowToast,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('محافظة سوهاج عام');
  const [statusFilter, setStatusFilter] = useState<string>('جميع الحالات');
  const [usageFilter, setUsageFilter] = useState<string>('كل الاستخدامات');
  const [page, setPage] = useState(1);

  const curve = REGION_CHART_CURVES[regionFilter];

  const filteredValuations = useMemo(() => {
    return valuations.filter((v) => {
      const statusOk = statusFilter === 'جميع الحالات' || v.status === statusFilter;
      const usageOk = usageFilter === 'كل الاستخدامات' || v.assetType === usageFilter;
      return statusOk && usageOk;
    });
  }, [valuations, statusFilter, usageFilter]);

  const pageSize = 4;
  const totalPages = Math.max(1, Math.ceil(filteredValuations.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredValuations.slice((safePage - 1) * pageSize, safePage * pageSize);

  const totalCount = valuations.length;
  const approvedCount = valuations.filter((v) => v.status === 'معتمد رسمياً').length;
  const approvedPct = totalCount > 0 ? ((approvedCount / totalCount) * 100).toFixed(1) : '0.0';
  const reviewCount = valuations.filter((v) => v.status === 'قيد مراجعة اللجنة').length;
  const fieldReviewCount = valuations.filter((v) => v.status === 'فحص ميداني تكميلي').length;
  const avgPricePerSqm =
    totalCount > 0
      ? Math.round(valuations.reduce((sum, v) => sum + v.pricePerSqm, 0) / totalCount)
      : 0;
  const avgConfidence =
    totalCount > 0
      ? Math.round(valuations.reduce((sum, v) => sum + v.confidence, 0) / totalCount)
      : 0;
  const topZone = useMemo(
    () => [...zones].sort((a, b) => b.avgPriceResidential - a.avgPriceResidential)[0],
    [zones]
  );
  const lowConfidenceTarget = useMemo(
    () =>
      valuations.find((v) => v.isLowConfidence || v.confidence < 60)?.id ??
      valuations[0]?.id,
    [valuations]
  );

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {hasError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center justify-between gap-2">
          <span>تعذر مزامنة بعض بيانات لوحة التحكم من الخادم.</span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1 rounded bg-surface-container-lowest text-error text-[12px] font-bold"
            >
              إعادة المحاولة
            </button>
          )}
        </div>
      )}

      {/* Top Greeting & Scope Indicator */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary font-label-badge text-label-badge font-semibold">
              <span className="material-symbols-outlined text-[15px]">verified</span>
              منظومة التحليل الإقليمي السيادية
            </span>
            <span className="font-label-numeric text-[13px] text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-tertiary">location_on</span>
              نطاق التحليل: محافظة سوهاج (القطاع المركزي والظهير الصناعي)
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight mt-1">
            مرحباً، {userName || 'خبير التقييم العقاري'}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            نظرة عامة على حركة التقييمات الآلية ومؤشرات السوق العقاري بمحافظة سوهاج وفقاً لمعايير الدليل الوطني.
          </p>
        </div>

        <div className="flex items-center gap-space-sm flex-wrap">
          <div className="flex items-center gap-2 bg-surface-container-low px-3 py-2 rounded-lg text-on-surface">
            <span className="material-symbols-outlined text-[18px] text-secondary">calendar_today</span>
            <span className="font-label-numeric text-[14px]">مارس 2026</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('new-valuation')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary transition-all shadow-sm font-title-md text-[14px] font-semibold"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>طلب تقييم عقاري جديد</span>
          </button>
          <button
            type="button"
            onClick={onExportSummary}
            className="inline-flex items-center gap-2 px-3 py-2.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-all font-body-md text-body-md"
          >
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            <span>تصدير الملخص التنفيذي</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid (5 Core Sovereign Metrics) */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-space-md">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-36 rounded-xl bg-surface-container-low animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-space-md">
          <div className="flex flex-col justify-between p-space-md bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                تقييمات السجل الحالي
              </span>
              <span className="w-8 h-8 rounded-lg bg-primary/5 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">domain</span>
              </span>
            </div>
            <div className="mt-space-md flex flex-col">
              <div className="flex items-baseline gap-2">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  {totalCount}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">تقييماً</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-numeric text-[13px] text-secondary font-medium">
                <span className="material-symbols-outlined text-[16px]">trending_up</span>
                <span>{zones.length}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-normal">
                  نطاقاً متجانساً نشطاً
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
              <span>مكتمل ومعتمد: {approvedCount}</span>
              <span className="font-label-numeric">{approvedPct}%</span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-space-md bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                متوسط سعر المتر المربع
              </span>
              <span className="w-8 h-8 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">payments</span>
              </span>
            </div>
            <div className="mt-space-md flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  {formatNumber(avgPricePerSqm)}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-semibold">
                  ج.م/م²
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-numeric text-[13px] text-secondary font-medium">
                <span className="material-symbols-outlined text-[16px]">arrow_outward</span>
                <span>+{topZone?.annualGrowth ?? 4.2}%</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant font-normal">
                  مؤشر عام سوهاج
                </span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
              <span>أعلى قطاع: {topZone?.districtLabel ?? 'مدينة ناصر'}</span>
              <span className="font-label-numeric text-primary font-medium">
                {formatNumber(topZone?.avgPriceResidential ?? 18500)} ج.م
              </span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-space-md bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                حداثة التغذية اللحظية
              </span>
              <span className="w-8 h-8 rounded-lg bg-surface-container-high text-on-surface flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">cloud_sync</span>
              </span>
            </div>
            <div className="mt-space-md flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  99.4%
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">كفاءة</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-body-sm text-body-sm text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-secondary" />
                <span>تزامن حي مع قاعدة البيانات</span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
              <span>تغطية {zones.length} أحواض جغرافية</span>
              <span className="material-symbols-outlined text-secondary text-[16px]">done_all</span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-space-md bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                قيد مراجعة اللجنة
              </span>
              <span className="w-8 h-8 rounded-lg bg-tertiary-fixed/40 text-tertiary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">assignment_late</span>
              </span>
            </div>
            <div className="mt-space-md flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  {reviewCount}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">طلباً بالانتظار</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-body-sm text-body-sm text-tertiary font-medium">
                <span className="material-symbols-outlined text-[16px]">pending_actions</span>
                <span>{fieldReviewCount} طلبات تتطلب فحصاً ميدانياً</span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
              <span>إجمالي التنبيهات:</span>
              <span className="font-label-numeric">{alerts.length}</span>
            </div>
          </div>

          <div className="flex flex-col justify-between p-space-md bg-surface-container-lowest rounded-xl shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <span className="font-label-badge text-label-badge text-on-surface-variant">
                متوسط الموثوقية العام
              </span>
              <span className="w-8 h-8 rounded-lg bg-secondary-container/40 text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">speed</span>
              </span>
            </div>
            <div className="mt-space-md flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  {avgConfidence}%
                </span>
                <span className="font-body-sm text-body-sm text-secondary font-semibold">
                  {avgConfidence >= 75 ? 'مرتفع ومؤكد' : avgConfidence >= 60 ? 'متوسط' : 'يتطلب تدقيق'}
                </span>
              </div>
              <div className="mt-2 w-full bg-surface-container h-2 rounded-full overflow-hidden">
                <div className="bg-secondary h-full rounded-full" style={{ width: `${avgConfidence}%` }} />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-surface-container flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
              <span>تقدير استرشادي (المادة 8):</span>
              <span className="font-label-numeric">≥ 60%</span>
            </div>
          </div>
        </div>
      )}

      {/* Smart Market Alerts Ticker */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-space-md p-space-md bg-surface-container-low rounded-xl">
        <div className="flex items-center gap-space-md flex-1">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-secondary text-on-secondary font-label-badge text-label-badge font-bold shrink-0">
            <span className="material-symbols-outlined text-[16px] animate-pulse">campaign</span>
            <span>تنبيهات خوارزمية السوق</span>
          </div>
          <div className="flex flex-col md:flex-row md:items-center gap-3 text-on-surface text-body-md font-body-md">
            {alerts.slice(0, 2).map((al, idx) => (
              <React.Fragment key={al.id}>
                {idx > 0 && <span className="hidden md:inline text-outline-variant">|</span>}
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      al.severity === 'critical'
                        ? 'bg-error'
                        : al.severity === 'warning'
                        ? 'bg-tertiary'
                        : 'bg-secondary'
                    }`}
                  />
                  <span>
                    <strong>{al.title}:</strong> {al.detail}
                  </span>
                </div>
              </React.Fragment>
            ))}
            {alerts.length === 0 && (
              <span className="text-on-surface-variant">لا توجد تنبيهات سوقية حرجة مسجلة حالياً.</span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('low-confidence-result', lowConfidenceTarget)}
          className="text-primary hover:underline font-body-sm text-body-sm font-semibold shrink-0 flex items-center gap-1"
        >
          <span>سجل التنبيهات ({alerts.length})</span>
          <span className="material-symbols-outlined text-[16px]">chevron_left</span>
        </button>
      </div>

      {/* Analytical Middle Section: Interactive Chart & Homogeneous Zones Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Chart: Price Trends across 6 Real Estate Segments in Sohag */}
        <div className="lg:col-span-8 flex flex-col bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-space-md gap-3">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">show_chart</span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                  اتجاهات متوسط سعر المتر المربع (12 شهراً)
                </h2>
              </div>
              <span className="font-body-sm text-body-sm text-on-surface-variant">
                مؤشر تحليلي مقارن لـ 6 استخدامات عقارية في نطاق محافظة سوهاج (الأسعار بالجنيه المصري)
              </span>
            </div>

            <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg flex-wrap">
              {(
                ['محافظة سوهاج عام', 'مدينة ناصر', 'أخميم', 'طهطا'] as RegionFilter[]
              ).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`px-2.5 py-1 rounded font-label-badge text-label-badge transition-colors ${
                    regionFilter === region
                      ? 'text-on-primary bg-primary font-semibold shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {region}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 py-3 bg-surface-container-low/50 px-3 rounded-lg my-2 text-on-surface-variant font-body-sm text-body-sm">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-primary" />
              <span className="font-medium text-on-surface">سكني (فاخر/متوسط)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-secondary" />
              <span className="font-medium text-on-surface">تجاري ومحلات</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-tertiary" />
              <span className="font-medium text-on-surface">إداري وعيادات</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#396285]" />
              <span className="font-medium text-on-surface">أراضي فضاء</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#004f50]" />
              <span className="font-medium text-on-surface">صناعي (الكوثر/غرب جرجا)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-[#d97706]" />
              <span className="font-medium text-on-surface">فندقي / نيلي</span>
            </div>
          </div>

          <div className="relative w-full h-72 mt-2">
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 800 280">
              <defs>
                <linearGradient id="primaryAreaGrad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#00263f" stopOpacity="0.15" />
                  <stop offset="100%" stopColor="#00263f" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line stroke="#e5eeff" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="780" y1="30" y2="30" />
              <text fill="#72777e" fontFamily="JetBrains Mono" fontSize="10" textAnchor="end" x="32" y="34">
                40K
              </text>
              <line stroke="#e5eeff" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="780" y1="85" y2="85" />
              <text fill="#72777e" fontFamily="JetBrains Mono" fontSize="10" textAnchor="end" x="32" y="89">
                30K
              </text>
              <line stroke="#e5eeff" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="780" y1="140" y2="140" />
              <text fill="#72777e" fontFamily="JetBrains Mono" fontSize="10" textAnchor="end" x="32" y="144">
                20K
              </text>
              <line stroke="#e5eeff" strokeDasharray="4 4" strokeWidth="1" x1="40" x2="780" y1="195" y2="195" />
              <text fill="#72777e" fontFamily="JetBrains Mono" fontSize="10" textAnchor="end" x="32" y="199">
                10K
              </text>
              <line stroke="#cbd5e1" strokeWidth="1" x1="40" x2="780" y1="245" y2="245" />
              <text fill="#72777e" fontFamily="JetBrains Mono" fontSize="10" textAnchor="end" x="32" y="249">
                0
              </text>

              <path d={curve.commercial} fill="none" stroke="#006a6a" strokeWidth="2.5" />
              <path d={curve.hospitality} fill="none" stroke="#d97706" strokeDasharray="5 3" strokeWidth="2" />
              <path d={curve.admin} fill="none" stroke="#755b00" strokeWidth="2" />
              <path d={`${curve.residentialPath} L 760 245 L 60 245 Z`} fill="url(#primaryAreaGrad)" />
              <path d={curve.residentialPath} fill="none" stroke="#00263f" strokeWidth="3" />
              <path d={curve.land} fill="none" stroke="#396285" strokeWidth="2" />
              <path d={curve.industrial} fill="none" stroke="#004f50" strokeDasharray="3 3" strokeWidth="1.8" />

              <circle className="animate-pulse" cx="760" cy="158" fill="#00263f" r="5" />
              <circle cx="760" cy="35" fill="#006a6a" r="5" />

              <g fill="#42474e" fontFamily="IBM Plex Sans Arabic" fontSize="11">
                <text textAnchor="middle" x="60" y="265">أبريل 25</text>
                <text textAnchor="middle" x="150" y="265">يونيو</text>
                <text textAnchor="middle" x="240" y="265">أغسطس</text>
                <text textAnchor="middle" x="340" y="265">أكتوبر</text>
                <text textAnchor="middle" x="440" y="265">ديسمبر</text>
                <text textAnchor="middle" x="540" y="265">يناير 26</text>
                <text textAnchor="middle" x="650" y="265">فبراير</text>
                <text textAnchor="middle" x="760" y="265">مارس 26</text>
              </g>
            </svg>

            <div className="absolute top-2 left-6 bg-primary text-on-primary p-3 rounded-lg shadow-xl text-right hidden sm:block">
              <div className="flex items-center gap-2 font-label-badge text-label-badge text-secondary-fixed">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-fixed" />
                <span>القراءة الحالية ({regionFilter}): مارس 2026</span>
              </div>
              <div className="font-title-md text-[13px] font-bold mt-1">{curve.tooltipTitle}</div>
              <div className="font-body-sm text-[12px] text-surface-variant font-label-numeric">
                {curve.tooltipSub}
              </div>
            </div>
          </div>

          <div className="mt-space-md pt-3 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-body-sm font-body-sm text-on-surface-variant">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-tertiary">lightbulb</span>
              <span>
                أكبر تسارع سنوي سجلته الأراضي الإدارية بطريق الجامعة القديمة بنمو <strong>18.9%</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('market-trends')}
              className="text-primary font-semibold hover:underline flex items-center gap-1"
            >
              <span>فتح نموذج التحليل القياسي الكامل</span>
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            </button>
          </div>
        </div>

        {/* Homogeneous Zones Mini-Map & Regional Distribution */}
        <div className="lg:col-span-4 flex flex-col justify-between bg-surface-container-lowest p-space-lg rounded-xl shadow-sm">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[22px]">layers</span>
                <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                  النطاقات المتجانسة
                </h2>
              </div>
              <span className="font-label-badge text-label-badge px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-semibold">
                خريطة حرارية
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              توزيع أحواض التقييم المعتمدة بمحافظة سوهاج وفق الكثافة والطلب.
            </p>
          </div>

          <div
            className="relative w-full h-52 rounded-lg overflow-hidden my-space-md bg-surface-container-high group"
            style={{
              backgroundImage: `url('${ASSETS.dashboardMap}')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-transparent" />

            <button
              type="button"
              onClick={() => onNavigate('interactive-map')}
              className="absolute top-1/4 right-1/3 bg-surface-container-lowest/95 backdrop-blur-sm px-2 py-1 rounded shadow-md flex items-center gap-1.5 hover:scale-105 transition-transform"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-secondary" />
              <span className="font-label-badge text-[10px] font-bold text-primary">
                مدينة ناصر (عالي)
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('interactive-map')}
              className="absolute bottom-1/3 left-1/4 bg-surface-container-lowest/95 backdrop-blur-sm px-2 py-1 rounded shadow-md flex items-center gap-1.5 hover:scale-105 transition-transform"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
              <span className="font-label-badge text-[10px] font-bold text-primary">
                حي الكوثر (متوسط)
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('interactive-map')}
              className="absolute top-1/2 right-1/4 bg-surface-container-lowest/95 backdrop-blur-sm px-2 py-1 rounded shadow-md flex items-center gap-1.5 hover:scale-105 transition-transform"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-primary" />
              <span className="font-label-badge text-[10px] font-bold text-primary">
                شرق النيل / أخميم
              </span>
            </button>

            <div className="absolute bottom-3 right-3 left-3 bg-surface-container-lowest/90 backdrop-blur-md p-2.5 rounded-lg flex items-center justify-between text-on-surface">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary text-[18px]">travel_explore</span>
                <span className="font-body-sm text-body-sm font-semibold">
                  {zones.length} نطاقات متجانسة نشطة
                </span>
              </div>
              <span className="font-label-numeric text-[11px] text-on-surface-variant font-medium">
                Turf GeoJSON
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {zones.slice(0, 3).map((z, idx) => (
              <div
                key={z.id}
                className="flex items-center justify-between p-2 rounded bg-surface-container-low font-body-sm text-body-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      idx === 0 ? 'bg-secondary' : idx === 1 ? 'bg-primary' : 'bg-tertiary'
                    }`}
                  />
                  <span className="font-medium text-on-surface">{z.name}</span>
                </div>
                <span className="font-label-numeric font-bold text-primary">
                  {formatNumber(z.avgPriceResidential)} ج.م/م²
                </span>
              </div>
            ))}
          </div>

          <div className="mt-space-md pt-2 border-t border-surface-container">
            <button
              type="button"
              onClick={() => onNavigate('interactive-map')}
              className="w-full py-2 bg-surface-container hover:bg-surface-container-high rounded-lg text-primary font-body-md text-body-md font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">map</span>
              <span>فتح الخريطة التفاعلية الموسعة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Real Estate Valuation Orders Table Section */}
      <div className="flex flex-col bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-lg flex flex-col md:flex-row md:items-center justify-between gap-space-md border-b border-surface-container">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="material-symbols-outlined text-primary text-[24px]">receipt_long</span>
              <h2 className="font-headline-sm text-headline-sm text-primary font-bold">
                أحدث طلبات التقييم العقاري الجارية
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-label-numeric text-[12px] font-bold">
                {totalCount} معاملة مسجلة
              </span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              سجل المعاملات الخاضعة للذكاء الخوارزمي والمراجعة من قبل لجنة التقييم المعتمدة بسوهاج.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                filter_list
              </span>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 pr-8 pl-3 bg-surface-container-low rounded-lg font-body-sm text-body-sm text-on-surface border-0 focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="جميع الحالات">جميع الحالات</option>
                <option value="معتمد رسمياً">معتمد رسمياً</option>
                <option value="قيد مراجعة اللجنة">قيد مراجعة اللجنة</option>
                <option value="مسودة تقييم">مسودة تقييم</option>
                <option value="فحص ميداني تكميلي">فحص ميداني تكميلي</option>
              </select>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px]">
                category
              </span>
              <select
                value={usageFilter}
                onChange={(e) => {
                  setUsageFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 pr-8 pl-3 bg-surface-container-low rounded-lg font-body-sm text-body-sm text-on-surface border-0 focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="كل الاستخدامات">كل الاستخدامات</option>
                <option value="سكني">سكني</option>
                <option value="تجاري">تجاري</option>
                <option value="إداري">إداري</option>
                <option value="صناعي">صناعي</option>
                <option value="أراضي">أراضي</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('جميع الحالات');
                setUsageFilter('كل الاستخدامات');
                setPage(1);
                onRefresh?.();
                onShowToast('تم تحديث جدول الطلبات ومزامنة القراءات اللحظية بنجاح.');
              }}
              className="h-9 px-3 bg-surface-container hover:bg-surface-container-high rounded-lg text-primary font-body-sm text-body-sm font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>تحديث</span>
            </button>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-label-badge text-label-badge border-b border-surface-container">
                <th className="p-space-md font-semibold">رقم التقييم</th>
                <th className="p-space-md font-semibold">نوع العقار والاستخدام</th>
                <th className="p-space-md font-semibold">الموقع والحوض الجغرافي</th>
                <th className="p-space-md font-semibold">المساحة الإجمالية</th>
                <th className="p-space-md font-semibold">سعر المتر الاسترشادي</th>
                <th className="p-space-md font-semibold">القيمة التقديرية الكلية</th>
                <th className="p-space-md font-semibold">مؤشر الموثوقية</th>
                <th className="p-space-md font-semibold">الحالة والاعتماد</th>
                <th className="p-space-md font-semibold text-center">إجراءات سريعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container font-body-md text-body-md text-on-surface">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-on-surface-variant">
                    لا توجد معاملات مطابقة لمرشحات البحث المختارة.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const isApproved = row.status === 'معتمد رسمياً';
                  const isReview = row.status === 'قيد مراجعة اللجنة';
                  const isDraft = row.status === 'مسودة تقييم';
                  const isLow = row.confidence < 60;

                  return (
                    <tr key={row.id} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="p-space-md whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-primary text-[18px]">
                            description
                          </span>
                          <span className="font-label-numeric font-bold text-primary">{row.id}</span>
                        </div>
                        <span className="font-body-sm text-[11px] text-on-surface-variant">
                          {row.timestamp}
                        </span>
                      </td>
                      <td className="p-space-md">
                        <div className="flex flex-col">
                          <span className="font-semibold text-primary">{row.title}</span>
                          <span className="font-body-sm text-body-sm text-on-surface-variant">
                            {row.subtitle}
                          </span>
                        </div>
                      </td>
                      <td className="p-space-md whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] text-tertiary">
                            location_on
                          </span>
                          <span>{row.location}</span>
                        </div>
                      </td>
                      <td className="p-space-md whitespace-nowrap font-label-numeric">
                        {formatNumber(row.areaSqm)} م²
                      </td>
                      <td className="p-space-md whitespace-nowrap font-label-numeric font-medium text-primary">
                        {formatNumber(row.pricePerSqm)} ج.م
                      </td>
                      <td className="p-space-md whitespace-nowrap font-label-numeric font-bold text-primary">
                        {formatCurrencyEGP(row.totalValue)}
                      </td>
                      <td className="p-space-md whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-12 bg-surface-container h-2 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                row.confidence >= 85
                                  ? 'bg-secondary'
                                  : row.confidence >= 70
                                  ? 'bg-tertiary-container'
                                  : 'bg-error'
                              }`}
                              style={{ width: `${row.confidence}%` }}
                            />
                          </div>
                          <span
                            className={`font-label-numeric font-bold text-body-sm ${
                              row.confidence >= 85
                                ? 'text-secondary'
                                : row.confidence >= 70
                                ? 'text-tertiary'
                                : 'text-error'
                            }`}
                          >
                            {row.confidence}%
                          </span>
                        </div>
                        <span className="font-body-sm text-[10px] text-on-surface-variant font-medium">
                          {row.confidence >= 85
                            ? 'موثوقية خوارزمية مؤكدة'
                            : row.confidence >= 70
                            ? 'مطلوب تدقيق إضافي'
                            : 'نقص مقاييس المعاينة الميدانية'}
                        </span>
                      </td>
                      <td className="p-space-md whitespace-nowrap">
                        {isApproved && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary-container/40 text-on-secondary-container font-label-badge text-label-badge font-semibold">
                            <span className="material-symbols-outlined text-[14px]">verified</span>
                            معتمد رسمياً
                          </span>
                        )}
                        {isReview && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-tertiary-fixed/40 text-on-tertiary-fixed-variant font-label-badge text-label-badge font-semibold">
                            <span className="material-symbols-outlined text-[14px]">pending_actions</span>
                            قيد مراجعة اللجنة
                          </span>
                        )}
                        {isDraft && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-badge text-label-badge font-semibold">
                            <span className="material-symbols-outlined text-[14px]">edit_note</span>
                            مسودة إدخال
                          </span>
                        )}
                        {!isApproved && !isReview && !isDraft && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error-container text-on-error-container font-label-badge text-label-badge font-semibold">
                            <span className="material-symbols-outlined text-[14px]">warning</span>
                            {row.status}
                          </span>
                        )}
                      </td>
                      <td className="p-space-md whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1">
                          {isReview ? (
                            <button
                              type="button"
                              onClick={() => onNavigate('committee-review', row.id)}
                              className="px-2.5 py-1 rounded bg-primary text-on-primary font-body-sm text-body-sm font-semibold hover:bg-primary-container transition-colors flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[16px]">rate_review</span>
                              <span>مراجعة</span>
                            </button>
                          ) : isDraft ? (
                            <button
                              type="button"
                              onClick={() => onNavigate('new-valuation')}
                              className="px-2 py-1 rounded bg-surface-container hover:bg-surface-container-high text-on-surface font-body-sm text-body-sm font-semibold transition-colors flex items-center gap-1"
                            >
                              <span className="material-symbols-outlined text-[16px]">edit</span>
                              <span>استكمال الإدخال</span>
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  onNavigate(
                                    isLow ? 'low-confidence-result' : 'valuation-result',
                                    row.id
                                  )
                                }
                                className="p-1.5 rounded hover:bg-surface-container text-primary transition-colors"
                                title="عرض التقرير الكامل"
                              >
                                <span className="material-symbols-outlined text-[20px]">visibility</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenCertificate(row)}
                                className="p-1.5 rounded hover:bg-surface-container text-secondary transition-colors"
                                title="تحميل شهادة التقييم الرسمية (PDF)"
                              >
                                <span className="material-symbols-outlined text-[20px]">
                                  picture_as_pdf
                                </span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Pagination */}
        <div className="p-space-md bg-surface-container-low/40 border-t border-surface-container flex flex-col sm:flex-row sm:items-center justify-between gap-space-md">
          <div className="flex items-center gap-2 text-on-surface-variant font-body-sm text-body-sm">
            <span>إظهار</span>
            <span className="font-label-numeric font-bold text-primary">{visibleRows.length}</span>
            <span>من أصل</span>
            <span className="font-label-numeric font-bold text-primary">
              {filteredValuations.length}
            </span>
            <span>طلب تقييم نشط بسوهاج</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-8 h-8 rounded flex items-center justify-center bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`w-8 h-8 rounded flex items-center justify-center font-label-numeric text-[13px] ${
                  num === safePage
                    ? 'bg-primary text-on-primary font-bold'
                    : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="w-8 h-8 rounded flex items-center justify-center bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container disabled:opacity-40"
            >
              <span className="material-symbols-outlined text-[18px]">chevron_left</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Sovereign Trust & System Interoperability Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        <div className="flex items-start gap-3 p-space-md bg-surface-container-lowest rounded-xl shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">policy</span>
          </div>
          <div className="flex flex-col">
            <span className="font-title-md text-[14px] font-bold text-primary">
              حوكمة التقييم المعتمدة
            </span>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              الخوارزميات مراجعة طبقاً لقرار الهيئة العامة للرقابة المالية رقم 191 وتحديثات البنك المركزي المصري.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-space-md bg-surface-container-lowest rounded-xl shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">hub</span>
          </div>
          <div className="flex flex-col">
            <span className="font-title-md text-[14px] font-bold text-primary">
              التكامل الجيومكاني المفتوح
            </span>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              ربط لحظي مع شبكة مرافق سوهاج، المتغيرات المكانية، وخرائط التوسع العمراني للمدن الجديدة.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 p-space-md bg-surface-container-lowest rounded-xl shadow-xs">
          <div className="w-10 h-10 rounded-lg bg-tertiary-fixed/30 text-tertiary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[22px]">lock_reset</span>
          </div>
          <div className="flex flex-col">
            <span className="font-title-md text-[14px] font-bold text-primary">
              سلسلة تدقيق غير قابلة للتلاعب
            </span>
            <p className="font-body-sm text-[12px] text-on-surface-variant mt-0.5">
              كل تقييم رقمي مختوم ببصمة تشفيرية (SHA-256) وسجل تدقيق للقرارات الوزارية والتصالحات العقارية.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
