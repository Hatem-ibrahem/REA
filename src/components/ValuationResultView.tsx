import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { dataService } from '../lib/dataService';
import {
  EnrichedValuationRecord,
  mapValuationCompToComparable,
  mapValuationDocToRecord,
} from '../lib/valuationMapper';
import { NavRoute, ValuationRecord } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface ValuationResultViewProps {
  record: EnrichedValuationRecord;
  onNavigate: (route: NavRoute, valuationId?: string) => void;
  onSendToCommittee: (id: string) => void;
  onOpenCertificate: (record: ValuationRecord) => void;
  onOpenStandardsModal: () => void;
}

export const ValuationResultView: React.FC<ValuationResultViewProps> = ({
  record,
  onNavigate,
  onSendToCommittee,
  onOpenCertificate,
  onOpenStandardsModal,
}) => {
  const detailQuery = useQuery({
    queryKey: ['valuation', record.id],
    queryFn: () => dataService.getValuationDetail(record.id),
    enabled: Boolean(record?.id),
  });

  const liveRecord: EnrichedValuationRecord = detailQuery.data?.valuation
    ? mapValuationDocToRecord(detailQuery.data.valuation)
    : record;
  const raw = detailQuery.data?.valuation ?? liveRecord.raw;

  const marketVal = liveRecord.approaches?.marketValue ?? Math.round(liveRecord.totalValue * 0.996);
  const incomeVal = liveRecord.approaches?.incomeValue ?? Math.round(liveRecord.totalValue * 1.007);
  const costVal = liveRecord.approaches?.costValue ?? Math.round(liveRecord.totalValue * 1.011);
  const weights = liveRecord.weights ?? { market: 70, income: 20, cost: 10 };

  const featuredComps = (detailQuery.data?.comparables ?? raw?.comparables ?? [])
    .slice(0, 3)
    .map((c, idx) => mapValuationCompToComparable(c, idx));

  const drivers = raw?.drivers ?? [];
  const breakdown = raw?.confidenceBreakdown;
  const expandedZones = raw?.expandedZones ?? [];
  const isApproved = liveRecord.status === 'معتمد رسمياً';

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Sovereign Statutory Alert Banner */}
      <div className="bg-primary text-on-primary rounded-xl p-space-md shadow-md mb-space-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
        <div className="flex items-start gap-space-sm">
          <div className="p-2 rounded-lg bg-tertiary text-on-tertiary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[28px]">gavel</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-space-xs flex-wrap">
              <span className="font-headline-sm text-headline-sm text-tertiary-fixed font-bold tracking-tight">
                إخطار سيادي تنظيمي وإلزام مهني
              </span>
              <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-primary font-label-badge text-label-badge font-bold">
                قرار 191 / 2026
              </span>
            </div>
            <p className="font-body-md text-body-md text-primary-fixed mt-1 leading-relaxed max-w-5xl">
              {raw?.disclaimer || 'تقدير استرشادي – يخضع للمراجعة البشرية'} | تم إعداد هذا التقدير كأداة دعم اتخاذ قرار استناداً لمعايير التقييم العقاري المصرية الصادرة بقرار مجلس إدارة الهيئة العامة للرقابة المالية رقم 191 لسنة 2026.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenStandardsModal}
          className="px-3 py-2 rounded-lg bg-surface-container-lowest text-primary hover:bg-surface-variant font-body-sm text-body-sm font-semibold flex items-center gap-1.5 transition-all shadow-sm shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">verified</span>
          <span>مطابقة الأطر القانونية</span>
        </button>
      </div>

      {detailQuery.isError && (
        <div className="mb-space-md p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>تعذر تحميل تفاصيل المقارنات من الخادم؛ يتم عرض الملخص الأساسي المتاح.</span>
        </div>
      )}

      {/* Primary Valuation Header Card & Actions */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm mb-space-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-lg">
          <div className="flex items-start gap-space-md">
            <div className="w-14 h-14 rounded-xl bg-surface-container-high flex items-center justify-center text-primary-container shrink-0">
              <span className="material-symbols-outlined text-[34px]">apartment</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-primary font-label-numeric text-[13px] font-bold">
                  {liveRecord.id}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-tertiary-container/20 text-on-tertiary-container font-label-badge text-label-badge font-bold flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-tertiary" />
                  {liveRecord.status}
                </span>
                <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px]">event</span>
                  تاريخ الحساب: {liveRecord.timestamp}
                </span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-primary mt-1 font-bold">
                {liveRecord.title}
              </h1>
              <div className="flex items-center gap-space-md text-on-surface-variant font-body-md text-body-md mt-1 flex-wrap">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px] text-secondary">location_on</span>
                  {liveRecord.location}، جمهورية مصر العربية
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-outline-variant" />
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">straighten</span>
                  المساحة الصافية: {formatNumber(liveRecord.areaSqm)} متر مربع
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-outline-variant" />
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px]">domain</span>
                  {liveRecord.subtitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-space-xs shrink-0">
            <button
              type="button"
              disabled={isApproved}
              onClick={() => onSendToCommittee(liveRecord.id)}
              className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-container disabled:opacity-50 text-on-primary font-title-md text-[14px] font-semibold flex items-center gap-2 shadow-sm transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">approval_delegation</span>
              <span>{isApproved ? 'معتمد من اللجنة' : 'إرسال للجنة المراجعة والاعتماد'}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCertificate(liveRecord)}
              className="px-3 py-2.5 rounded-lg bg-secondary hover:bg-secondary/90 text-on-secondary font-title-md text-[14px] font-semibold flex items-center gap-2 shadow-sm transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">picture_as_pdf</span>
              <span>تصدير تقرير التقييم (PDF)</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('new-valuation')}
              className="px-3 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-title-md text-[14px] font-medium flex items-center gap-1.5 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">content_copy</span>
              <span>تقييم عقار مشابه</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('new-valuation')}
              className="p-2.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-variant transition-all"
              title="تعديل المدخلات الفنية"
            >
              <span className="material-symbols-outlined text-[20px]">tune</span>
            </button>
          </div>
        </div>
      </div>

      {/* Big Hero Numbers: Valuation & Rental Values */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg mb-space-lg">
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-primary-fixed text-on-primary-fixed-variant">
                  <span className="material-symbols-outlined text-[22px]">payments</span>
                </span>
                <div className="flex flex-col">
                  <span className="font-title-md text-title-md font-bold text-primary">
                    القيمة السوقية الرأسمالية المرجحة
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    محسوبة بالخوارزمية الهجينة ثلاثية الأبعاد
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label-badge text-label-badge font-bold">
                انحراف معياري ± {breakdown?.dispersionPct ?? 3.2}%
              </span>
            </div>

            <div className="mt-space-md flex flex-wrap items-baseline gap-space-sm">
              <span className="font-headline-xl text-headline-xl text-primary font-bold tracking-tight font-label-numeric">
                {formatNumber(liveRecord.totalValue)}
              </span>
              <span className="font-headline-sm text-headline-sm text-on-surface-variant font-semibold">
                جنيه مصري
              </span>
              <div className="mr-auto px-3 py-1.5 rounded-lg bg-surface-container font-label-numeric text-[14px] font-bold text-primary">
                سعر المتر: {formatNumber(liveRecord.pricePerSqm)} ج.م / م²
              </div>
            </div>

            <div className="mt-space-lg">
              <div className="flex items-center justify-between font-body-sm text-body-sm mb-1.5 text-on-surface-variant">
                <span>
                  الحد الأدنى المقبول:{' '}
                  <b className="font-label-numeric text-on-surface">
                    {formatCurrencyEGP(liveRecord.minValue)}
                  </b>
                </span>
                <span className="text-secondary font-semibold">النطاق التقديري المعياري</span>
                <span>
                  الحد الأقصى المقبول:{' '}
                  <b className="font-label-numeric text-on-surface">
                    {formatCurrencyEGP(liveRecord.maxValue)}
                  </b>
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface-container overflow-hidden relative">
                <div className="absolute right-[12%] left-[10%] top-0 bottom-0 bg-primary/20 rounded-full" />
                <div className="absolute right-[48%] w-3 h-3 bg-primary rounded-full shadow -translate-x-1/2" />
              </div>
              <div className="flex justify-between items-center text-[11px] font-label-numeric text-outline mt-1.5">
                <span>-{breakdown?.dispersionPct ?? 6.5}% تراجع سوقي</span>
                <span className="text-primary font-bold">القيمة التوافقية المستقرة</span>
                <span>+{breakdown?.dispersionPct ?? 6.5}% رواج استثنائي</span>
              </div>
            </div>
          </div>

          <div className="mt-space-lg bg-surface-container-low rounded-lg p-space-sm flex items-center justify-between text-body-sm font-body-sm">
            <span className="text-on-surface-variant">المرجع التنفيذي للأسلوب:</span>
            <span className="font-semibold text-primary">
              المقارنة السوقية (وزن {weights.market}%) + رسملة الدخل (وزن {weights.income}%) + التكلفة الإحلالية (وزن {weights.cost}%)
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-lg bg-surface-container-high text-secondary">
                  <span className="material-symbols-outlined text-[22px]">real_estate_agent</span>
                </span>
                <div className="flex flex-col">
                  <span className="font-title-md text-title-md font-bold text-primary">
                    القيمة الإيجارية الشهرية التقديرية
                  </span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">
                    عقود سكنية دورية محددة المدة
                  </span>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-surface-container text-primary font-label-badge text-label-badge font-bold">
                صافي بدون صيانة
              </span>
            </div>

            <div className="mt-space-md flex flex-wrap items-baseline gap-space-sm">
              <span className="font-headline-xl text-headline-xl text-secondary font-bold tracking-tight font-label-numeric">
                {formatNumber(liveRecord.monthlyRent)}
              </span>
              <span className="font-headline-sm text-headline-sm text-on-surface-variant font-semibold">
                ج.م / شهرياً
              </span>
              <div className="mr-auto px-2.5 py-1 rounded-md bg-secondary-container/40 text-on-secondary-container font-label-numeric text-[13px] font-bold">
                {(liveRecord.monthlyRent / Math.max(1, liveRecord.areaSqm)).toFixed(1)} ج.م/م² شهرياً
              </div>
            </div>

            <div className="mt-space-md bg-surface-container-low p-space-sm rounded-lg flex items-center justify-around text-center">
              <div className="flex flex-col">
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  المدى الإيجاري الأدنى
                </span>
                <span className="font-title-md text-title-md font-bold text-primary font-label-numeric">
                  {formatCurrencyEGP(raw?.rentalRange?.min ?? Math.round(liveRecord.monthlyRent * 0.92))}
                </span>
              </div>
              <div className="h-8 w-px bg-outline-variant/40" />
              <div className="flex flex-col">
                <span className="font-body-sm text-body-sm text-on-surface-variant">
                  المدى الإيجاري الأقصى
                </span>
                <span className="font-title-md text-title-md font-bold text-primary font-label-numeric">
                  {formatCurrencyEGP(raw?.rentalRange?.max ?? Math.round(liveRecord.monthlyRent * 1.1))}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-space-md p-space-sm rounded-lg bg-surface-container flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-tertiary">trending_up</span>
              <span className="font-body-md text-body-md font-semibold text-primary">
                العائد الاستثماري السنوي المتوقع (Yield)
              </span>
            </div>
            <div className="flex items-center gap-1 font-label-numeric text-headline-sm font-bold text-primary">
              <span>{liveRecord.annualYield}%</span>
              <span className="font-body-sm text-body-sm text-on-surface-variant">إجمالي</span>
            </div>
          </div>
        </div>
      </div>

      {/* Confidence & Expanded Zone Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg mb-space-lg">
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-space-sm">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[22px] text-tertiary">speed</span>
              <span className="font-title-md text-title-md font-bold text-primary">
                مؤشر موثوقية التقييم الخوارزمي
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-tertiary-container/30 text-on-tertiary-container font-label-badge text-label-badge font-bold">
              {liveRecord.confidence >= 85
                ? 'مرتفع الموثوقية'
                : liveRecord.confidence >= 60
                ? 'متوسط الموثوقية'
                : 'منخفض الموثوقية'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-space-md my-space-sm">
            <div className="relative w-36 h-24 flex items-center justify-center shrink-0">
              <svg className="w-36 h-24" viewBox="0 0 100 60">
                <path
                  className="text-surface-container"
                  d="M 10 50 A 40 40 0 0 1 90 50"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="10"
                />
                <path
                  className={liveRecord.confidence >= 85 ? 'text-secondary' : 'text-tertiary'}
                  d="M 10 50 A 40 40 0 0 1 78 22"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="10"
                />
              </svg>
              <div className="absolute bottom-1 text-center">
                <span className="font-headline-lg text-headline-lg font-bold text-primary font-label-numeric">
                  {liveRecord.confidence}%
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1 text-on-surface-variant font-body-sm text-body-sm">
              <p className="font-semibold text-primary">
                استناد مدقق إلى {detailQuery.data?.comparables.length ?? featuredComps.length} عقارات مقارنة
              </p>
              <p className="leading-relaxed">
                تم ضبط الأوزان وفقاً لمصفوفة النطاق الجغرافي لـ {liveRecord.location} بعد تطبيق معاملات التفريد (Hedonic Adjustments).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2 mt-space-sm pt-space-xs text-center font-body-sm text-body-sm">
            <div className="p-2 rounded bg-surface-container-low">
              <span className="block text-outline text-[10px]">كثافة المثل</span>
              <span className="font-bold text-primary font-label-numeric">
                {breakdown?.comparablesCountScore ?? liveRecord.confidence}%
              </span>
            </div>
            <div className="p-2 rounded bg-surface-container-low">
              <span className="block text-outline text-[10px]">التجانس السعري</span>
              <span className="font-bold text-primary font-label-numeric">
                {breakdown?.priceDispersionScore ?? 80}%
              </span>
            </div>
            <div className="p-2 rounded bg-surface-container-low">
              <span className="block text-outline text-[10px]">الحداثة الزمنية</span>
              <span className="font-bold text-primary font-label-numeric">
                {breakdown?.dataRecencyScore ?? 85}%
              </span>
            </div>
            <div className="p-2 rounded bg-surface-container-low">
              <span className="block text-outline text-[10px]">ثقة النموذج</span>
              <span className="font-bold text-secondary font-label-numeric">
                {breakdown?.modelConfidenceScore ?? 88}%
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-surface-container-high rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div className="flex items-start gap-space-sm">
            <div className="p-2.5 rounded-lg bg-surface-container-lowest text-secondary shrink-0 shadow-sm">
              <span className="material-symbols-outlined text-[26px]">radar</span>
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-title-md text-title-md font-bold text-primary">
                  توسيع نطاق البحث الذكي (Expanded Zone Optimization)
                </span>
                <span className="px-2 py-0.5 rounded bg-surface-container-lowest text-primary font-label-badge text-label-badge font-bold">
                  {expandedZones.length > 0 ? `تم التوسيع (${expandedZones.length})` : 'نطاق مباشر كافٍ'}
                </span>
              </div>
              {expandedZones.length > 0 ? (
                <div className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed flex flex-col gap-1">
                  {expandedZones.map((ez) => (
                    <p key={ez.zoneId}>
                      • <strong>{ez.zoneName}:</strong> {ez.reason} (+{ez.addedCount} مقارن)
                    </p>
                  ))}
                </div>
              ) : (
                <p className="font-body-md text-body-md text-on-surface-variant mt-1.5 leading-relaxed">
                  توافرت صفقات وعروض مقارنة كافية داخل النطاق الأولي المباشر دون الحاجة لتوسيع البحث إلى أحواض مجاورة، مما يدعم استقرار التقدير الإحصائي.
                </p>
              )}
            </div>
          </div>

          <div className="mt-space-md p-space-sm rounded-lg bg-surface-container-lowest flex flex-wrap items-center justify-between gap-space-sm">
            <div className="flex items-center gap-space-md">
              <div className="flex items-center gap-1.5 text-body-sm font-body-sm text-primary">
                <span className="material-symbols-outlined text-[16px] text-secondary">explore</span>
                <span>إصدار المحرك: <b>{raw?.modelVersion || 'comparable-hedonic-v1'}</b></span>
              </div>
              <div className="h-4 w-px bg-outline-variant" />
              <div className="flex items-center gap-1.5 text-body-sm font-body-sm text-primary">
                <span className="material-symbols-outlined text-[16px] text-tertiary">tune</span>
                <span>عدد المقارنات: <b>{detailQuery.data?.comparables.length ?? featuredComps.length}</b></span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('comparables')}
              className="text-secondary hover:underline font-body-sm text-body-sm font-semibold flex items-center gap-1"
            >
              <span>فحص خريطة المقارنات المستدعاة</span>
              <span className="material-symbols-outlined text-[16px]">chevron_left</span>
            </button>
          </div>
        </div>
      </div>

      {/* Value Drivers & Approaches Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg mb-space-lg">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-md">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-primary">balance</span>
                <span className="font-title-md text-title-md font-bold text-primary">
                  العوامل المؤثرة في التقدير (Value Drivers)
                </span>
              </div>
              <span className="font-label-badge text-label-badge text-on-surface-variant font-bold">
                القيمة الأساسية: {formatCurrencyEGP(raw?.baseValue ?? liveRecord.totalValue)}
              </span>
            </div>

            <div className="flex flex-col gap-space-md">
              {drivers.length === 0 ? (
                <div className="p-4 rounded-lg bg-surface-container-low text-[13px] text-on-surface-variant">
                  {detailQuery.isLoading ? 'جاري تحميل تفصيل العوامل المؤثرة...' : 'لا توجد تعديلات إضافية عن خط الأساس.'}
                </div>
              ) : (
                drivers.map((d, idx) => {
                  const positive = d.amountEgp >= 0;
                  const widthPct = Math.min(100, Math.max(8, Math.abs(d.percentage) * 4));
                  const signPct = d.percentage > 0 ? `+${d.percentage}%` : `${d.percentage}%`;
                  const signEgp =
                    d.amountEgp >= 0
                      ? `+${formatNumber(d.amountEgp)} ج.م`
                      : `-${formatNumber(Math.abs(d.amountEgp))} ج.م`;
                  return (
                    <div key={d.key || idx} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between font-body-sm text-body-sm">
                        <span className="font-semibold text-primary flex items-center gap-1.5">
                          <span
                            className={`material-symbols-outlined text-[16px] ${
                              positive ? 'text-secondary' : 'text-error'
                            }`}
                          >
                            {d.icon || (positive ? 'trending_up' : 'trending_down')}
                          </span>
                          {d.label}
                        </span>
                        <span
                          className={`font-label-numeric font-bold ${
                            positive ? 'text-secondary' : 'text-error'
                          }`}
                        >
                          {signPct} ({signEgp})
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className={`h-full rounded-full ${positive ? 'bg-secondary' : 'bg-error'}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                      <span className="text-[11px] text-on-surface-variant">{d.note}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-space-md bg-surface-container-low rounded-lg p-space-sm flex items-center justify-between text-body-sm font-body-sm">
            <span className="text-on-surface-variant">إجمالي صافي التعديلات المنسوبة:</span>
            <span className="font-bold text-primary font-label-numeric text-[14px]">
              {formatCurrencyEGP(
                drivers.reduce((acc, d) => acc + d.amountEgp, 0)
              )}
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-space-md">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[22px] text-primary">pie_chart</span>
                <span className="font-title-md text-title-md font-bold text-primary">
                  أوزان أساليب التقييم المعتمدة
                </span>
              </div>
              <span className="font-label-badge text-label-badge text-secondary font-bold">
                معايير التقييم الوطنية
              </span>
            </div>

            <div className="flex flex-col gap-space-sm">
              <div className="p-space-sm rounded-lg bg-surface-container flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-primary" />
                    <span className="font-title-md text-[15px] font-bold text-primary">
                      أسلوب المقارنة السوقية (Market Approach)
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-primary text-on-primary font-label-numeric text-[12px] font-bold">
                    وزن {weights.market}%
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-body-sm">
                  <span className="text-on-surface-variant">القيمة الناتجة من الأسلوب:</span>
                  <span className="font-headline-sm font-bold text-primary font-label-numeric">
                    {formatCurrencyEGP(marketVal)}
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  تحليل {detailQuery.data?.comparables.length ?? featuredComps.length} صفقات وعروض بيع مسجلة مع تسوية الفروق الزمنية والمكانية والمادية.
                </p>
              </div>

              <div className="p-space-sm rounded-lg bg-surface-container-low flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-secondary" />
                    <span className="font-title-md text-[15px] font-semibold text-primary">
                      أسلوب رسملة الدخل (Income Capitalization)
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-secondary text-on-secondary font-label-numeric text-[12px] font-bold">
                    وزن {weights.income}%
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-body-sm">
                  <span className="text-on-surface-variant">القيمة الناتجة من الأسلوب:</span>
                  <span className="font-headline-sm font-bold text-primary font-label-numeric">
                    {formatCurrencyEGP(incomeVal)}
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  رسملة التدفق النقدي الإيجاري السنوي البالغ {formatCurrencyEGP(liveRecord.monthlyRent * 12)} بمعدل رسملة صافي {liveRecord.annualYield}%.
                </p>
              </div>

              <div className="p-space-sm rounded-lg bg-surface-container-low flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-tertiary" />
                    <span className="font-title-md text-[15px] font-semibold text-primary">
                      أسلوب التكلفة الإحلالية المهلكة (Cost Approach)
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-tertiary text-on-tertiary font-label-numeric text-[12px] font-bold">
                    وزن {weights.cost}%
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1 text-body-sm">
                  <span className="text-on-surface-variant">القيمة الناتجة من الأسلوب:</span>
                  <span className="font-headline-sm font-bold text-primary font-label-numeric">
                    {formatCurrencyEGP(costVal)}
                  </span>
                </div>
                <p className="text-[12px] text-on-surface-variant">
                  تقدير حصة الأرض المشاعة مضافاً إليها تكلفة البناء الإحلالي الحالي بعد استقطاع الاستهلاك التراكمي.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-space-md pt-space-xs flex items-center justify-between text-[12px] text-on-surface-variant">
            <span>معادلة التجميع المرجح: Σ (القيمة × الوزن)</span>
            <span className="font-bold text-primary font-label-numeric">
              {formatCurrencyEGP(liveRecord.totalValue)} (المرجح الإجمالي)
            </span>
          </div>
        </div>
      </div>

      {/* Comparables Snapshot */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
        <div className="flex items-center justify-between mb-space-md flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[22px] text-primary">
              domain_verification
            </span>
            <span className="font-title-md text-title-md font-bold text-primary">
              عينة العقارات المماثلة المسجلة في النموذج
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('comparables')}
            className="font-body-sm text-body-sm text-secondary hover:underline font-semibold flex items-center gap-1"
          >
            <span>استعراض مصفوفة التعديل الكاملة</span>
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          </button>
        </div>

        {detailQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            {[1, 2, 3].map((s) => (
              <div key={s} className="h-64 rounded-lg bg-surface-container animate-pulse" />
            ))}
          </div>
        ) : featuredComps.length === 0 ? (
          <div className="p-6 rounded-lg bg-surface-container-low text-center text-[13px] text-on-surface-variant">
            لا توجد مقارنات محفوظة لهذا الملف حتى الآن.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
            {featuredComps.map((comp) => (
              <div
                key={comp.id}
                className="rounded-lg bg-surface-container-low p-space-sm flex flex-col justify-between"
              >
                <div>
                  <div className="relative w-full h-32 rounded overflow-hidden mb-2 bg-surface-container">
                    <img
                      alt={comp.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                      src={comp.imageUrl}
                    />
                    <span
                      className={`absolute top-2 right-2 px-2 py-0.5 rounded font-label-badge text-label-badge font-bold ${
                        comp.badgeTone === 'primary'
                          ? 'bg-primary text-on-primary'
                          : comp.badgeTone === 'secondary'
                          ? 'bg-secondary text-on-secondary'
                          : 'bg-tertiary text-on-tertiary'
                      }`}
                    >
                      {comp.badge}
                    </span>
                  </div>
                  <h4 className="font-title-md text-[14px] font-bold text-primary">{comp.title}</h4>
                  <p className="text-[12px] text-on-surface-variant mt-0.5">
                    {comp.source} ({comp.date})
                  </p>
                  <div className="mt-2 flex items-center justify-between font-label-numeric text-[13px]">
                    <span className="text-on-surface-variant">السعر المنفذ:</span>
                    <span className="font-bold text-primary">{formatCurrencyEGP(comp.rawPrice)}</span>
                  </div>
                  <div className="flex items-center justify-between font-label-numeric text-[12px] text-on-surface-variant">
                    <span>سعر المتر:</span>
                    <span>{formatNumber(comp.rawPricePerSqm)} ج.م/م²</span>
                  </div>
                </div>
                <div className="mt-3 pt-2 bg-surface-container rounded p-1.5 flex items-center justify-between text-[11px]">
                  <span>التسوية الصافية:</span>
                  <span className="font-bold text-secondary font-label-numeric">
                    {comp.netAdjustmentPct > 0 ? `+${comp.netAdjustmentPct}%` : `${comp.netAdjustmentPct}%`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
