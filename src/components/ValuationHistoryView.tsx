import React, { useMemo, useState } from 'react';
import { NavRoute, ValuationRecord, ValuationStatus } from '../types/valuation';
import { formatNumber } from '../utils/formatters';

interface ValuationHistoryViewProps {
  valuations: ValuationRecord[];
  isLoading?: boolean;
  hasError?: boolean;
  onDeleteDraft?: (id: string) => void;
  onNavigate: (route: NavRoute, valuationId?: string) => void;
  onOpenCertificate: (record: ValuationRecord) => void;
  onOpenAuditTrail: (record: ValuationRecord) => void;
  onOpenStandardsModal: () => void;
  onShowToast: (msg: string) => void;
}

export const ValuationHistoryView: React.FC<ValuationHistoryViewProps> = ({
  valuations,
  isLoading = false,
  hasError = false,
  onDeleteDraft,
  onNavigate,
  onOpenCertificate,
  onOpenAuditTrail,
  onOpenStandardsModal,
  onShowToast,
}) => {
  const [statusTab, setStatusTab] = useState<string>('الكل');
  const [search, setSearch] = useState('');
  const [zoneFilter, setZoneFilter] = useState('');
  const [assetFilter, setAssetFilter] = useState('');
  const [confFilter, setConfFilter] = useState('');

  const filtered = useMemo(() => {
    return valuations.filter((v) => {
      if (statusTab !== 'الكل' && v.status !== statusTab) return false;
      if (zoneFilter && v.zoneKey !== zoneFilter) return false;
      if (assetFilter && v.assetType !== assetFilter) return false;
      if (confFilter === 'high' && v.confidence <= 85) return false;
      if (confFilter === 'medium' && (v.confidence < 70 || v.confidence > 85)) return false;
      if (confFilter === 'audit' && v.confidence >= 70) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          v.id.toLowerCase().includes(q) ||
          v.title.toLowerCase().includes(q) ||
          v.location.toLowerCase().includes(q) ||
          v.appraiserName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [valuations, statusTab, zoneFilter, assetFilter, confFilter, search]);

  const handleExportCsv = () => {
    const headers = ['ID', 'Title', 'Location', 'Area_Sqm', 'Total_Value_EGP', 'Confidence_Pct', 'Status'];
    const lines = filtered.map((v) =>
      [v.id, `"${v.title}"`, `"${v.location}"`, v.areaSqm, v.totalValue, v.confidence, `"${v.status}"`].join(',')
    );
    const blob = new Blob(['\uFEFF' + [headers.join(','), ...lines].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aqari-sohag-valuations-2026.csv';
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('تم تصدير سجل التقييمات إلى ملف Excel (CSV) بنجاح.');
  };

  const totalCount = valuations.length;
  const approvedCount = valuations.filter((v) => v.status === 'معتمد رسمياً').length;
  const reviewCount = valuations.filter((v) => v.status === 'قيد مراجعة اللجنة').length;
  const draftCount = valuations.filter((v) => v.status === 'مسودة تقييم').length;
  const fieldReviewCount = valuations.filter((v) => v.status === 'فحص ميداني تكميلي').length;
  const archivedCount = valuations.filter((v) => v.status === 'مؤرشف / ملغى').length;
  const approvedPct = totalCount > 0 ? ((approvedCount / totalCount) * 100).toFixed(1) : '0.0';
  const pendingTotal = reviewCount + fieldReviewCount;
  const totalMarketSum = valuations.reduce((acc, v) => acc + v.totalValue, 0);
  const formattedTotalSum =
    totalMarketSum >= 1_000_000_000
      ? { num: (totalMarketSum / 1_000_000_000).toFixed(2), unit: 'مليار ج.م' }
      : { num: (totalMarketSum / 1_000_000).toFixed(1), unit: 'مليون ج.م' };

  const tabs: { key: string; label: string; count: number; dotColor?: string }[] = [
    { key: 'الكل', label: 'الكل', count: totalCount },
    { key: 'معتمد رسمياً', label: 'معتمد نهائياً', count: approvedCount, dotColor: 'bg-secondary' },
    { key: 'قيد مراجعة اللجنة', label: 'قيد تدقيق اللجنة الفنية', count: reviewCount, dotColor: 'bg-tertiary' },
    { key: 'مسودة تقييم', label: 'مسودة ذكاء اصطناعي استرشادي', count: draftCount, dotColor: 'bg-primary-container' },
    { key: 'فحص ميداني تكميلي', label: 'معاينة ميدانية تكميلية مطلوبة', count: fieldReviewCount, dotColor: 'bg-error' },
    { key: 'مؤرشف / ملغى', label: 'مؤرشف / ملغى', count: archivedCount, dotColor: 'bg-outline' },
  ];

  const getStatusBadge = (status: ValuationStatus, decision?: string) => {
    if (status === 'معتمد رسمياً') {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-fixed text-secondary font-label-badge font-semibold">
          <span className="material-symbols-outlined text-[13px]">verified</span>
          <span>معتمد {decision ? `- قرار ${decision}` : ''}</span>
        </div>
      );
    }
    if (status === 'قيد مراجعة اللجنة') {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container-high text-tertiary font-label-badge font-semibold">
          <span className="material-symbols-outlined text-[13px]">gavel</span>
          <span>قيد تدقيق اللجنة الفنية</span>
        </div>
      );
    }
    if (status === 'فحص ميداني تكميلي') {
      return (
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-error-container text-on-error-container font-label-badge font-semibold">
          <span className="material-symbols-outlined text-[13px]">warning</span>
          <span>معاينة ميدانية مطلوبة</span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant font-label-badge font-semibold">
        <span className="material-symbols-outlined text-[13px]">edit_note</span>
        <span>{status}</span>
      </div>
    );
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Top SHA-256 Sovereign Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-space-md p-space-md rounded-xl bg-surface-container-low shadow-sm">
        <div className="flex items-center gap-space-md">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-container text-tertiary">
            <span className="material-symbols-outlined text-[24px]">verified_user</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-space-sm flex-wrap">
              <span className="font-headline-sm text-headline-sm text-primary">
                سجل التقييمات والأرشيف السيادي المركزي
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-badge">
                سلسلة كتل SHA-256 مشفرة
              </span>
            </div>
            <span className="font-body-sm text-body-sm text-on-surface-variant">
              مستند رسمي محمي - خاضع لأحكام اللائحة التنفيذية رقم 191 لسنة 2026 الصادرة عن الهيئة العامة للرقابة المالية
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenStandardsModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors font-body-sm text-primary font-medium w-fit"
        >
          <span className="material-symbols-outlined text-[16px] text-tertiary">gavel</span>
          <span>ضوابط المعايير المصرية (EVS)</span>
        </button>
      </div>

      {/* Header & Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-space-md">
        <div className="flex flex-col gap-1">
          <nav className="flex items-center gap-2 font-body-sm text-on-surface-variant">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="hover:text-primary transition-colors"
            >
              لوحة التحكم
            </button>
            <span className="material-symbols-outlined text-[14px]">chevron_left</span>
            <span className="text-primary font-semibold">سجل التقييمات الشامل والأرشيف المعتمد</span>
          </nav>
          <h1 className="font-headline-lg text-headline-lg text-primary tracking-tight">
            سجل التقييمات والوديعة الرقمية المركزية
          </h1>
          <p className="font-body-md text-on-surface-variant max-w-4xl">
            الأرشيف السيادي الموحد لتقارير التقييم العقاري الاسترشادية والنهائية المعتمدة لمحافظة سوهاج ومحافظات الوجه القبلي، متضمناً سجل التدقيق اللحظي والهاش المشفر.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-space-sm shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container transition-all font-body-md"
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">table_view</span>
            <span>تصدير السجل (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const target = filtered[0] || valuations[0];
              if (target) {
                onOpenCertificate(target);
              } else {
                onShowToast('لا توجد تقارير متاحة للطباعة حالياً.');
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container-lowest text-on-surface shadow-sm hover:bg-surface-container transition-all font-body-md"
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary">picture_as_pdf</span>
            <span>طباعة كشف رقابي (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('new-valuation')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary shadow hover:bg-primary transition-all font-title-md text-[15px] font-semibold"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>بدء تقييم عقاري جديد</span>
          </button>
        </div>
      </div>

      {hasError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold">
          تعذر تحميل سجل التقييمات من قاعدة البيانات.
        </div>
      )}

      {/* 4 Summary Metric Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-surface-container-low animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter">
          <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-body-sm text-on-surface-variant">إجمالي التقارير المؤرشفة</span>
              <div className="h-9 w-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[20px]">inventory_2</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="flex items-baseline gap-2">
                <span className="font-headline-lg font-bold text-primary font-label-numeric">
                  {formatNumber(totalCount)}
                </span>
                <span className="font-body-sm text-on-surface-variant">تقريراً مسجلاً</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-badge text-secondary font-semibold">
                <span className="material-symbols-outlined text-[14px]">trending_up</span>
                <span>بيانات حية من قاعدة البيانات</span>
              </div>
            </div>
          </div>

          <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-body-sm text-on-surface-variant">التقييمات المعتمدة نهائياً</span>
              <div className="h-9 w-9 rounded-lg bg-secondary-fixed flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined text-[20px]">approval</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="flex items-baseline gap-2">
                <span className="font-headline-lg font-bold text-primary font-label-numeric">
                  {formatNumber(approvedCount)}
                </span>
                <span className="font-body-sm text-on-surface-variant">بختم اللجنة</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-badge text-secondary font-semibold">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                <span className="font-label-numeric">{approvedPct}%</span>
                <span>معدل المطابقة والاعتماد الرسمي</span>
              </div>
            </div>
          </div>

          <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-body-sm text-on-surface-variant">قيد الفحص والمراجعة الفنية</span>
              <div className="h-9 w-9 rounded-lg bg-surface-container-high flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined text-[20px]">pending_actions</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="flex items-baseline gap-2">
                <span className="font-headline-lg font-bold text-primary font-label-numeric">
                  {formatNumber(pendingTotal)}
                </span>
                <span className="font-body-sm text-on-surface-variant">معاملة نشطة</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-badge text-on-surface-variant">
                <span className="material-symbols-outlined text-[14px] text-tertiary">schedule</span>
                <span>مسودات قيد الاستكمال:</span>
                <span className="font-label-numeric font-semibold text-primary">{draftCount}</span>
              </div>
            </div>
          </div>

          <div className="p-space-lg rounded-xl bg-surface-container-lowest shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <span className="font-body-sm text-on-surface-variant">إجمالي القيمة السوقية المقيمة</span>
              <div className="h-9 w-9 rounded-lg bg-surface-container-low flex items-center justify-center text-primary-container">
                <span className="material-symbols-outlined text-[20px]">account_balance</span>
              </div>
            </div>
            <div className="mt-space-md">
              <div className="flex items-baseline gap-2">
                <span className="font-headline-lg font-bold text-primary font-label-numeric">
                  {formattedTotalSum.num}
                </span>
                <span className="font-title-md font-semibold text-primary">{formattedTotalSum.unit}</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 font-label-badge text-on-surface-variant">
                <span className="material-symbols-outlined text-[14px] text-secondary">domain</span>
                <span>تغطي قطاعات محافظة سوهاج</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Query Strip & Filters */}
      <div className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm flex flex-col gap-space-md">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {tabs.map((tab) => {
            const active = statusTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusTab(tab.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-body-sm transition-all shrink-0 ${
                  active
                    ? 'bg-primary text-on-primary font-semibold'
                    : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                }`}
              >
                {tab.dotColor && !active && (
                  <span className={`h-2 w-2 rounded-full ${tab.dotColor}`} />
                )}
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full font-label-numeric text-[11px] font-semibold ${
                    active
                      ? 'bg-surface-container-lowest/20 text-white'
                      : 'bg-surface-container text-primary'
                  }`}
                >
                  {formatNumber(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-space-sm pt-1">
          <div className="md:col-span-4 relative">
            <span className="material-symbols-outlined absolute right-3.5 top-1/2 -translate-y-1/2 text-outline text-[20px]">
              filter_alt
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث برقم التقييم، الموقع أو اسم المقيم..."
              className="w-full h-11 pr-11 pl-4 rounded-lg bg-surface-container-low text-on-surface placeholder:text-outline font-body-sm focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-surface-container-low text-on-surface font-body-sm"
            >
              <option value="">كافة الأحواض بسوهاج</option>
              <option value="sharq">حي شرق - حوض داير الناحية</option>
              <option value="nasser">مدينة ناصر - امتداد الاستاد</option>
              <option value="kawthar">حي الكوثر - المنطقة الصناعية</option>
              <option value="akhmim">مركز ومدينة أخميم</option>
              <option value="tahta">مركز طهطا - كورنيش النيل</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={assetFilter}
              onChange={(e) => setAssetFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-surface-container-low text-on-surface font-body-sm"
            >
              <option value="">نوع الأصل (الكل)</option>
              <option value="سكني">سكني (شقق / فلل)</option>
              <option value="تجاري">تجاري (معارض / محلات)</option>
              <option value="صناعي">صناعي ولوجستي</option>
              <option value="أراضي">أراضي فضاء</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={confFilter}
              onChange={(e) => setConfFilter(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-surface-container-low text-on-surface font-body-sm"
            >
              <option value="">الموثوقية الخوارزمية</option>
              <option value="high">مرتفع (&gt;85%) مؤكد</option>
              <option value="medium">متوسط (70% - 85%)</option>
              <option value="audit">يتطلب تدقيق إضافي (&lt;70%)</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStatusTab('الكل');
                setSearch('');
                setZoneFilter('');
                setAssetFilter('');
                setConfFilter('');
              }}
              className="flex-1 h-11 inline-flex items-center justify-center gap-1.5 px-3 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors font-body-sm"
            >
              <span className="material-symbols-outlined text-[16px]">restart_alt</span>
              <span>إعادة ضبط</span>
            </button>
          </div>
        </div>
      </div>

      {/* Registry Table */}
      <div className="rounded-xl bg-surface-container-lowest shadow-sm overflow-hidden flex flex-col">
        <div className="px-space-md py-3 bg-surface-container-low flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[18px]">dataset</span>
            <span className="font-title-md text-[15px] font-semibold text-primary">
              جدول المعاملات والأرصدة التقييمية المؤرشفة
            </span>
            <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface-variant font-label-numeric text-[12px] font-semibold">
              {filtered.length} سجل معروض
            </span>
          </div>
          <div className="flex items-center gap-space-sm text-on-surface-variant font-label-badge">
            <span className="inline-block w-2 h-2 rounded-full bg-secondary" />
            <span>تزامن شبكة البلوك تشين: العقدة المركزية FRA-NODE-01</span>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-body-sm">
                <th className="py-3 px-space-md font-semibold">رقم التقييم & الرمز الرقمي</th>
                <th className="py-3 px-space-md font-semibold">العقار والموقع الجغرافي</th>
                <th className="py-3 px-space-md font-semibold">الغرض والاستخدام</th>
                <th className="py-3 px-space-md font-semibold">القيمة التقديرية السوقية</th>
                <th className="py-3 px-space-md font-semibold">المنهجية المعتمدة</th>
                <th className="py-3 px-space-md font-semibold">معامل الموثوقية AI</th>
                <th className="py-3 px-space-md font-semibold">حالة الاعتماد والقرار</th>
                <th className="py-3 px-space-md font-semibold">المقيم والخبير المعتمد</th>
                <th className="py-3 px-space-md font-semibold text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-low font-body-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-on-surface-variant">
                    لا توجد سجلات تطابق معايير البحث الحالية.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-4 px-space-md whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="font-label-numeric font-bold text-primary">{item.id}</span>
                          <span
                            className={`material-symbols-outlined text-[15px] ${
                              item.confidence < 60
                                ? 'text-error'
                                : item.status === 'معتمد رسمياً'
                                ? 'text-secondary'
                                : 'text-tertiary'
                            }`}
                          >
                            {item.confidence < 60
                              ? 'warning'
                              : item.status === 'معتمد رسمياً'
                              ? 'fingerprint'
                              : 'pending'}
                          </span>
                        </div>
                        <span className="font-label-badge text-[11px] text-on-surface-variant mt-0.5">
                          {item.timestamp}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md">
                      <div className="flex flex-col">
                        <span className="font-semibold text-on-surface text-[14px]">
                          {item.title}
                        </span>
                        <span className="text-on-surface-variant text-[12px]">{item.location}</span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-md bg-surface-container text-on-surface font-label-badge">
                        {item.purpose}
                      </span>
                    </td>
                    <td className="py-4 px-space-md whitespace-nowrap">
                      <div className="flex flex-col">
                        <div className="flex items-baseline gap-1">
                          <span className="font-label-numeric font-bold text-primary text-[14px]">
                            {formatNumber(item.totalValue)}
                          </span>
                          <span className="font-label-badge text-on-surface-variant">ج.م</span>
                        </div>
                        <span className="font-label-numeric text-[11px] text-on-surface-variant">
                          {formatNumber(item.pricePerSqm)} ج.م/م²
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md">
                      <div className="flex flex-col">
                        <span className="text-on-surface">{item.methodology}</span>
                        <span className="font-label-badge text-[11px] text-on-surface-variant">
                          {item.methodologyNote}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 rounded-full bg-surface-container overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              item.confidence >= 85
                                ? 'bg-secondary'
                                : item.confidence >= 70
                                ? 'bg-tertiary'
                                : 'bg-error'
                            }`}
                            style={{ width: `${item.confidence}%` }}
                          />
                        </div>
                        <span
                          className={`font-label-numeric font-semibold ${
                            item.confidence >= 85
                              ? 'text-secondary'
                              : item.confidence >= 70
                              ? 'text-tertiary'
                              : 'text-error'
                          }`}
                        >
                          {item.confidence}%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md whitespace-nowrap">
                      {getStatusBadge(item.status, item.decisionNumber)}
                    </td>
                    <td className="py-4 px-space-md whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-semibold text-on-surface">{item.appraiserName}</span>
                        <span className="font-label-numeric text-[11px] text-on-surface-variant">
                          {item.appraiserFraId}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-space-md text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(
                              item.isLowConfidence || item.confidence < 60
                                ? 'low-confidence-result'
                                : 'valuation-result',
                              item.id
                            )
                          }
                          className="p-1.5 rounded-lg text-primary hover:bg-surface-container transition-colors"
                          title="استعراض التقرير"
                        >
                          <span className="material-symbols-outlined text-[18px]">visibility</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(item)}
                          className="p-1.5 rounded-lg text-tertiary hover:bg-surface-container transition-colors"
                          title="تحميل الشهادة الرسمية (PDF)"
                        >
                          <span className="material-symbols-outlined text-[18px]">download</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenAuditTrail(item)}
                          className="p-1.5 rounded-lg text-on-surface-variant hover:bg-surface-container transition-colors"
                          title="سجل التدقيق التشفيري SHA-256"
                        >
                          <span className="material-symbols-outlined text-[18px]">fingerprint</span>
                        </button>
                        {item.status === 'مسودة تقييم' && onDeleteDraft && (
                          <button
                            type="button"
                            aria-label={`حذف المسودة ${item.id}`}
                            onClick={() => onDeleteDraft(item.id)}
                            className="p-1.5 rounded-lg text-error hover:bg-error-container/40 transition-colors"
                            title="حذف المسودة"
                          >
                            <span className="material-symbols-outlined text-[18px]">delete</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
