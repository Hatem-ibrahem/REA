import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { dataService } from '../lib/dataService';
import { EnrichedValuationRecord, formatIsoToArabicTime, mapValuationDocToRecord } from '../lib/valuationMapper';
import { NavRoute } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface LowConfidenceViewProps {
  record: EnrichedValuationRecord;
  onNavigate: (route: NavRoute, valuationId?: string) => void;
  onSendToCommittee: (id: string) => void;
  onShowToast: (msg: string) => void;
}

interface DispersionTxRow {
  id: string;
  date: string;
  district: string;
  area: number;
  rawPriceSqm: number;
  adjustedPriceSqm: number;
  distance: string;
  source: string;
  weight: string;
}

export const LowConfidenceView: React.FC<LowConfidenceViewProps> = ({
  record,
  onNavigate,
  onSendToCommittee,
  onShowToast,
}) => {
  const detailQuery = useQuery({
    queryKey: ['valuation', record.id],
    queryFn: () => dataService.getValuationDetail(record.id),
    enabled: Boolean(record?.id),
  });

  const liveRecord = detailQuery.data?.valuation
    ? mapValuationDocToRecord(detailQuery.data.valuation)
    : record;
  const raw = detailQuery.data?.valuation ?? liveRecord.raw;

  const [addedTxs, setAddedTxs] = useState<DispersionTxRow[]>([]);
  const [expandedKm, setExpandedKm] = useState(5.0);
  const [modalOpen, setModalOpen] = useState(false);
  const [customPriceSqm, setCustomPriceSqm] = useState(10200);
  const [customSource, setCustomSource] = useState('عقد بيع موثق من الميدان');

  const baseTransactions: DispersionTxRow[] = useMemo(() => {
    const comps = detailQuery.data?.comparables ?? raw?.comparables ?? [];
    const totalSim = Math.max(1, comps.reduce((acc, c) => acc + c.similarityScore, 0));
    return comps.map((c) => ({
      id: c.marketRecordId || c.id,
      date: formatIsoToArabicTime(c.listingDate),
      district: c.zoneName,
      area: c.areaM2,
      rawPriceSqm: c.rawPricePerM2,
      adjustedPriceSqm: c.adjustedPrice,
      distance: `${c.distanceKm} كم`,
      source: c.source,
      weight: `${Math.round((c.similarityScore / totalSim) * 100)}%`,
    }));
  }, [detailQuery.data?.comparables, raw?.comparables]);

  const transactions = useMemo(
    () => [...addedTxs, ...baseTransactions],
    [addedTxs, baseTransactions]
  );

  const confidenceScore = Math.min(
    92,
    liveRecord.confidence + addedTxs.length * 8 + (expandedKm > 5 ? 4 : 0)
  );
  const avgPriceSqm =
    transactions.length > 0
      ? Math.round(
          transactions.reduce((acc, t) => acc + t.adjustedPriceSqm, 0) / transactions.length
        )
      : liveRecord.pricePerSqm;
  const adjustedTotal =
    addedTxs.length > 0
      ? Math.round((avgPriceSqm * liveRecord.areaSqm) / 1000) * 1000
      : liveRecord.totalValue;
  const dispersionPct = confidenceScore >= 65 ? 8.4 : 18.1;

  const breakdown = raw?.confidenceBreakdown;
  const expandedZones = raw?.expandedZones ?? [];

  const handleAddPrivateTx = (e: React.FormEvent) => {
    e.preventDefault();
    const newTx: DispersionTxRow = {
      id: `TR-FLD-${Math.floor(100 + Math.random() * 899)}`,
      date: 'الآن',
      district: `${liveRecord.location} - توثيق ميداني`,
      area: liveRecord.areaSqm,
      rawPriceSqm: customPriceSqm,
      adjustedPriceSqm: customPriceSqm,
      distance: '0.35 كم',
      source: customSource,
      weight: '18%',
    };
    setAddedTxs((prev) => [newTx, ...prev]);
    setModalOpen(false);
    onShowToast('تم إدراج الصفقة الميدانية وتحديث محاكاة الموثوقية الخوارزمية بنجاح.');
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Critical Article 8 Alert Banner */}
      <div className="bg-error text-on-error rounded-xl p-space-lg shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div className="flex items-start gap-space-md">
          <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[30px]">gpp_maybe</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full bg-white text-error font-label-badge font-bold">
                تنبيه رقابي إلزامي • المادة 8 / قرار 191
              </span>
              <span className="font-label-numeric text-[13px] text-error-container font-bold">
                {liveRecord.id}
              </span>
            </div>
            <h1 className="font-headline-md text-[22px] font-bold text-white mt-1">
              بيانات المثل المباشرة غير كافية للاعتماد الآلي الفوري
            </h1>
            <p className="text-[13px] text-error-container mt-1 max-w-4xl leading-relaxed">
              {raw?.disclaimer || 'تقدير استرشادي – يخضع للمراجعة البشرية'} • انخفضت موثوقية النطاق «{liveRecord.location}» نتيجة محدودية الصفقات المباشرة. يُحظر إصدار اعتماد تلقائي دون معاينة ميدانية أو إحالة للجنة الفنية.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          {(expandedZones.length > 0
            ? expandedZones.map((ez) => ez.zoneName)
            : ['نطاق متجانس مجاور']
          ).map((zone) => (
            <span
              key={zone}
              className="px-2.5 py-1 rounded-lg bg-white/15 text-white font-label-badge text-[11px]"
            >
              توسع: {zone}
            </span>
          ))}
        </div>
      </div>

      {/* Main Valuation Dispersion & Radial Confidence Gauge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Range Dispersion Card */}
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <span className="font-label-badge text-error font-bold">
                  التقدير الاسترشادي المبدئي (نطاق تشتت واسع)
                </span>
                <h2 className="font-title-md text-[18px] font-bold text-primary mt-0.5">
                  {liveRecord.title}
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-error-container text-on-error-container font-label-numeric text-[12px] font-bold">
                تشتت ±{dispersionPct}%
              </span>
            </div>

            <div className="mt-space-md flex items-baseline gap-3 flex-wrap">
              <span className="font-headline-xl font-label-numeric font-bold text-primary">
                {formatNumber(adjustedTotal)}
              </span>
              <span className="font-headline-sm text-on-surface-variant">جنيه مصري</span>
              <span className="mr-auto px-3 py-1 rounded-lg bg-surface-container font-label-numeric font-bold text-primary text-[14px]">
                متوسط المتر: {formatNumber(avgPriceSqm)} ج.م/م²
              </span>
            </div>

            <div className="mt-space-lg">
              <div className="flex justify-between text-[12px] text-on-surface-variant mb-1.5">
                <span>
                  الحد الأدنى:{' '}
                  <strong className="font-label-numeric text-error">
                    {formatCurrencyEGP(
                      addedTxs.length > 0
                        ? Math.round(adjustedTotal * (1 - dispersionPct / 100))
                        : liveRecord.minValue
                    )}
                  </strong>
                </span>
                <span className="font-semibold text-error">نطاق غير مستقر إحصائياً</span>
                <span>
                  الحد الأقصى:{' '}
                  <strong className="font-label-numeric text-error">
                    {formatCurrencyEGP(
                      addedTxs.length > 0
                        ? Math.round(adjustedTotal * (1 + dispersionPct / 100))
                        : liveRecord.maxValue
                    )}
                  </strong>
                </span>
              </div>
              <div className="w-full h-3.5 rounded-full bg-surface-container relative overflow-hidden">
                <div className="absolute right-[8%] left-[8%] top-0 bottom-0 bg-error/25 rounded-full" />
                <div className="absolute right-[49%] w-3.5 h-3.5 rounded-full bg-error shadow" />
              </div>
            </div>
          </div>

          <div className="mt-space-lg pt-3 border-t border-surface-container grid grid-cols-3 gap-3 text-center">
            <div className="p-2.5 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">وزن المقارنة السوقية</div>
              <div className="font-label-numeric font-bold text-primary text-[16px]">
                {liveRecord.weights?.market ?? 70}%
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">وزن رسملة الدخل</div>
              <div className="font-label-numeric font-bold text-secondary text-[16px]">
                {liveRecord.weights?.income ?? 20}%
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">وزن التكلفة الإحلالية</div>
              <div className="font-label-numeric font-bold text-tertiary text-[16px]">
                {liveRecord.weights?.cost ?? 10}%
              </div>
            </div>
          </div>
        </div>

        {/* Radial Confidence Gauge & Breakdown */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="font-title-md text-[16px] font-bold text-primary">
              مقياس الموثوقية الإحصائية
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full font-label-badge font-bold ${
                confidenceScore < 60
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
              }`}
            >
              {confidenceScore < 60 ? 'تحت العتبة (60%)' : 'تحسن نسبي'}
            </span>
          </div>

          <div className="flex items-center gap-space-md my-space-md">
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#e5eeff"
                  strokeWidth="10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={confidenceScore < 60 ? '#ba1a1a' : '#006a6a'}
                  strokeWidth="10"
                  strokeDasharray={`${(confidenceScore / 100) * 264} 264`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute text-center">
                <div
                  className={`font-headline-md font-label-numeric font-bold ${
                    confidenceScore < 60 ? 'text-error' : 'text-secondary'
                  }`}
                >
                  {confidenceScore}%
                </div>
              </div>
            </div>

            <div className="flex-1 flex flex-col gap-2 text-[12px]">
              {[
                { label: 'كثافة الصفقات المباشرة', val: breakdown?.comparablesCountScore ?? 34 },
                { label: 'تجانس الأسعار وتشتتها', val: breakdown?.priceDispersionScore ?? 48 },
                { label: 'حداثة التوثيق الزمني', val: breakdown?.dataRecencyScore ?? 52 },
                { label: 'ثقة النموذج الإحصائي', val: breakdown?.modelConfidenceScore ?? 55 },
              ].map((b) => (
                <div key={b.label}>
                  <div className="flex justify-between mb-0.5">
                    <span className="text-on-surface-variant">{b.label}</span>
                    <span className="font-label-numeric font-bold text-primary">{b.val}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full bg-error rounded-full" style={{ width: `${b.val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-surface-container-low text-[12px] text-on-surface-variant">
            نصف قطر البحث الحالي:{' '}
            <strong className="font-label-numeric text-primary">{expandedKm.toFixed(1)} كم</strong>{' '}
            • عدد العينات المستدعاة:{' '}
            <strong className="font-label-numeric text-primary">{transactions.length} صفقات</strong>
          </div>
        </div>
      </div>

      {/* 3 Remediation Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/50 hover:border-secondary text-right transition-all flex items-start gap-3 group"
        >
          <div className="w-11 h-11 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">add_chart</span>
          </div>
          <div>
            <div className="font-title-md text-[15px] font-bold text-primary group-hover:text-secondary">
              إدخال صفقة خاصة / معاينة ميدانية
            </div>
            <p className="text-[12px] text-on-surface-variant mt-1">
              أضف بيانات عقد بيع موثق من الميدان لرفع الموثوقية وتضييق نطاق التشتت.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setExpandedKm((prev) => Number((prev + 1.5).toFixed(1)));
            onShowToast(`تم توسيع نطاق الاستقراء المكاني إلى ${(expandedKm + 1.5).toFixed(1)} كم.`);
          }}
          className="p-space-md rounded-xl bg-surface-container-lowest shadow-sm border border-outline-variant/50 hover:border-primary text-right transition-all flex items-start gap-3 group"
        >
          <div className="w-11 h-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">radar</span>
          </div>
          <div>
            <div className="font-title-md text-[15px] font-bold text-primary">
              توسيع النطاق إلى أخميم الجديدة
            </div>
            <p className="text-[12px] text-on-surface-variant mt-1">
              زيادة نصف قطر الاستعلام (+1.5 كم) واستدعاء صفقات المربعات التوأم.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSendToCommittee(record.id)}
          className="p-space-md rounded-xl bg-primary text-on-primary shadow-sm hover:bg-primary-container text-right transition-all flex items-start gap-3"
        >
          <div className="w-11 h-11 rounded-lg bg-white/15 text-tertiary-fixed flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">approval_delegation</span>
          </div>
          <div>
            <div className="font-title-md text-[15px] font-bold">
              إحالة الملف للجنة التقييم الفنية
            </div>
            <p className="text-[12px] text-primary-fixed mt-1">
              رفع التقرير فوراً للبت البشري وتوقيع الخبراء وفق المادة 8.
            </p>
          </div>
        </button>
      </div>

      {/* 7 Transactions Dispersion Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-md bg-surface-container-low flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">table_rows</span>
            <h3 className="font-title-md text-[16px] font-bold text-primary">
              جدول الصفقات والعروض المستدعاة في النطاق الموسع ({transactions.length} سجلات)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('comparables')}
            className="text-[13px] font-semibold text-secondary hover:underline flex items-center gap-1"
          >
            <span>فتح مصفوفة التسويات التفصيلية</span>
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-label-badge text-label-badge">
                <th className="p-3">المعرف</th>
                <th className="p-3">التاريخ</th>
                <th className="p-3">النطاق الفرعي</th>
                <th className="p-3">المساحة</th>
                <th className="p-3">سعر المتر الخام</th>
                <th className="p-3">السعر المعدل هيدونياً</th>
                <th className="p-3">المسافة</th>
                <th className="p-3">المصدر</th>
                <th className="p-3">الوزن</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container text-[13px]">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-container-low/60">
                  <td className="p-3 font-label-numeric font-bold text-primary">{tx.id}</td>
                  <td className="p-3 text-on-surface-variant">{tx.date}</td>
                  <td className="p-3 font-medium">{tx.district}</td>
                  <td className="p-3 font-label-numeric">{tx.area} م²</td>
                  <td className="p-3 font-label-numeric">{formatNumber(tx.rawPriceSqm)} ج.م</td>
                  <td className="p-3 font-label-numeric font-bold text-primary">
                    {formatNumber(tx.adjustedPriceSqm)} ج.م
                  </td>
                  <td className="p-3 font-label-numeric text-on-surface-variant">{tx.distance}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 rounded bg-surface-container text-[11px] font-semibold">
                      {tx.source}
                    </span>
                  </td>
                  <td className="p-3 font-label-numeric font-bold text-secondary">{tx.weight}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Private Transaction Input Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddPrivateTx}
            className="bg-surface-container-lowest rounded-xl max-w-md w-full shadow-2xl p-space-lg flex flex-col gap-4"
          >
            <div className="flex items-center justify-between border-b border-surface-container pb-2">
              <h3 className="font-title-md text-[17px] font-bold text-primary">
                إدخال صفقة ميدانية موثقة
              </h3>
              <button type="button" onClick={() => setModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-primary mb-1">
                سعر المتر المربع الفعلي (ج.م/م²)
              </label>
              <input
                type="number"
                required
                min={3000}
                max={60000}
                value={customPriceSqm}
                onChange={(e) => setCustomPriceSqm(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric"
              />
            </div>
            <div>
              <label className="block text-[13px] font-semibold text-primary mb-1">
                مصدر التوثيق الميداني
              </label>
              <input
                type="text"
                required
                value={customSource}
                onChange={(e) => setCustomSource(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-[13px]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-surface-container text-[13px]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-secondary text-on-secondary font-semibold text-[13px]"
              >
                اعتماد وإعادة الحساب
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
