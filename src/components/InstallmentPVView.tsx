import { useMutation } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import type { InstallmentCalcDoc } from '../../shared/types';
import { dataService } from '../lib/dataService';
import { NavRoute } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface InstallmentPVViewProps {
  onApplyPVToWizard: (gross: number, years: number, discountRate: number) => void;
  onNavigate: (route: NavRoute) => void;
  onShowToast: (msg: string) => void;
}

type FrequencyType = 'شهري' | 'ربع سنوي' | 'نصف سنوي' | 'سنوي';

export const InstallmentPVView: React.FC<InstallmentPVViewProps> = ({
  onApplyPVToWizard,
  onShowToast,
}) => {
  const [grossPrice, setGrossPrice] = useState(2500000);
  const [downPaymentPct, setDownPaymentPct] = useState(15);
  const [areaSqm, setAreaSqm] = useState(145);
  const [tenorYears, setTenorYears] = useState(7);
  const [frequency, setFrequency] = useState<FrequencyType>('ربع سنوي');
  const [balloonPct, setBalloonPct] = useState(10);
  const [discountRate, setDiscountRate] = useState(18.25);
  const [scheduleExpanded, setScheduleExpanded] = useState(false);
  const [calcDoc, setCalcDoc] = useState<InstallmentCalcDoc | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);

  const pvMutation = useMutation({
    mutationFn: () =>
      dataService.calculateInstallmentPV({
        grossPrice,
        downPaymentPct,
        areaM2: areaSqm,
        tenorYears,
        frequency,
        balloonPct,
        discountRate,
      }),
    onSuccess: (res) => {
      setCalcError(null);
      setCalcDoc(res.calc);
    },
    onError: (err) => {
      setCalcError(err instanceof Error ? err.message : 'تعذر حساب القيمة الحالية عبر الخادم.');
    },
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      pvMutation.mutate();
    }, 280);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grossPrice, downPaymentPct, areaSqm, tenorYears, frequency, balloonPct, discountRate]);

  const model = useMemo(() => {
    if (calcDoc) {
      return {
        downPayment: calcDoc.downPayment,
        balloonAmount: calcDoc.balloonAmount,
        installmentAmount: calcDoc.installmentAmount,
        totalPeriods: calcDoc.totalPeriods,
        totalPV: calcDoc.totalPV,
        inflationDistortionPct: calcDoc.inflationDistortionPct,
        nominalPricePerSqm: calcDoc.nominalPricePerM2,
        pvPricePerSqm: calcDoc.pvPricePerM2,
        rows: calcDoc.schedule,
      };
    }
    return {
      downPayment: 0,
      balloonAmount: 0,
      installmentAmount: 0,
      totalPeriods: 0,
      totalPV: 0,
      inflationDistortionPct: 0,
      nominalPricePerSqm: 0,
      pvPricePerSqm: 0,
      rows: [],
    };
  }, [calcDoc]);

  const visibleRows = scheduleExpanded ? model.rows : model.rows.slice(0, 8);

  const svgPoints = useMemo(() => {
    const sample = model.rows.filter(
      (_, idx) =>
        idx === 0 ||
        idx % Math.max(1, Math.floor(model.rows.length / 10)) === 0 ||
        idx === model.rows.length - 1
    );
    if (sample.length === 0) return { nom: '', pv: '' };
    const maxVal = Math.max(grossPrice, 1);
    const nomPts = sample
      .map((r, i) => {
        const x = 40 + (i / Math.max(1, sample.length - 1)) * 520;
        const y = 175 - (r.cumulativeNominal / maxVal) * 145;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    const pvPts = sample
      .map((r, i) => {
        const x = 40 + (i / Math.max(1, sample.length - 1)) * 520;
        const y = 175 - (r.cumulativePV / maxVal) * 145;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
    return { nom: nomPts, pv: pvPts };
  }, [model.rows, grossPrice]);

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Header Banner */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-badge font-bold">
              محرك التدفقات المخصومة DCF / WACC
            </span>
            <span className="font-label-numeric text-[12px] text-on-surface-variant">
              معيار التقييم المالي 2026
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
            محوّل عقود التقسيط إلى القيمة النقدية الحالية (Installment-to-PV)
          </h1>
          <p className="font-body-md text-on-surface-variant mt-1">
            إزالة التشوه التضخمي من أسعار المطورين الآجلة لاستخراج السعر النقدي الحقيقي المكافئ وفق معدلات خصم البنك المركزي.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {pvMutation.isPending && (
            <span className="px-3 py-1.5 rounded-lg bg-surface-container text-primary text-[12px] font-semibold">
              جاري الحساب...
            </span>
          )}
          <button
            type="button"
            onClick={() => onApplyPVToWizard(grossPrice, tenorYears, discountRate)}
            className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-title-md text-[14px] font-semibold flex items-center gap-2 shrink-0 shadow-sm"
          >
            <span className="material-symbols-outlined text-[20px]">add_business</span>
            <span>تطبيق القيمة الحالية في تقييم جديد</span>
          </button>
        </div>
      </div>

      {calcError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{calcError}</span>
        </div>
      )}

      {/* Main Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Controls Panel */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-4">
          <h2 className="font-headline-sm text-[18px] font-bold text-primary border-b border-surface-container pb-2">
            معطيات خطة السداد ومعدل الخصم
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                السعر الإجمالي بالتقسيط (ج.م)
              </label>
              <input
                type="number"
                step={50000}
                value={grossPrice}
                onChange={(e) => setGrossPrice(Math.max(100000, Number(e.target.value) || 0))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric text-[14px] font-bold text-primary"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                المساحة الصافية (م²)
              </label>
              <input
                type="number"
                min={30}
                value={areaSqm}
                onChange={(e) => setAreaSqm(Math.max(20, Number(e.target.value) || 1))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric text-[14px] font-bold text-primary"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                نسبة المقدم التعاقدي (%)
              </label>
              <input
                type="number"
                min={0}
                max={60}
                value={downPaymentPct}
                onChange={(e) => setDownPaymentPct(Math.min(60, Math.max(0, Number(e.target.value) || 0)))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                مدة التقسيط (سنوات)
              </label>
              <input
                type="number"
                min={1}
                max={15}
                value={tenorYears}
                onChange={(e) => setTenorYears(Math.min(15, Math.max(1, Number(e.target.value) || 1)))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                دورية السداد
              </label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as FrequencyType)}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low text-[13px] font-semibold"
              >
                <option value="شهري">شهري</option>
                <option value="ربع سنوي">ربع سنوي</option>
                <option value="نصف سنوي">نصف سنوي</option>
                <option value="سنوي">سنوي</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-on-surface mb-1">
                دفعة استلام / Balloon (%)
              </label>
              <input
                type="number"
                min={0}
                max={40}
                value={balloonPct}
                onChange={(e) => setBalloonPct(Math.min(40, Math.max(0, Number(e.target.value) || 0)))}
                className="w-full h-10 px-3 rounded-lg bg-surface-container-low font-label-numeric text-[14px]"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-container-low">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] font-bold text-primary">معدل الخصم المرجعي (WACC %)</span>
              <span className="font-label-numeric font-bold text-secondary text-[15px]">
                {discountRate.toFixed(2)}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={30}
              step={0.25}
              value={discountRate}
              onChange={(e) => setDiscountRate(Number(e.target.value))}
              className="w-full accent-secondary mb-3"
            />
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'تمويل مدعوم', rate: 14.75 },
                { label: 'مرجعي CBE', rate: 18.25 },
                { label: 'تكلفة تجارية', rate: 21.0 },
              ].map((preset) => (
                <button
                  key={preset.rate}
                  type="button"
                  onClick={() => setDiscountRate(preset.rate)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-colors ${
                    discountRate === preset.rate
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-primary hover:bg-surface-container'
                  }`}
                >
                  <div>{preset.label}</div>
                  <div className="font-label-numeric">{preset.rate}%</div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* PV Output & SVG Chart */}
        <div className="lg:col-span-7 flex flex-col gap-space-md">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
            <div className="bg-primary text-on-primary rounded-xl p-space-md shadow-sm">
              <div className="text-[11px] text-primary-fixed">القيمة النقدية الحالية (PV)</div>
              <div className="mt-1 font-headline-md font-label-numeric font-bold text-white">
                {formatCurrencyEGP(model.totalPV)}
              </div>
              <div className="text-[11px] text-secondary-fixed font-label-numeric mt-1">
                {formatNumber(model.pvPricePerSqm)} ج.م/م² نقدي حقيقي
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
              <div className="text-[11px] text-on-surface-variant">قيمة التشوه التضخمي</div>
              <div className="mt-1 font-headline-md font-label-numeric font-bold text-error">
                -{model.inflationDistortionPct.toFixed(1)}%
              </div>
              <div className="text-[11px] text-on-surface-variant font-label-numeric mt-1">
                فرق {formatCurrencyEGP(grossPrice - model.totalPV)}
              </div>
            </div>

            <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
              <div className="text-[11px] text-on-surface-variant">قيمة القسط ({frequency})</div>
              <div className="mt-1 font-headline-md font-label-numeric font-bold text-secondary">
                {formatCurrencyEGP(model.installmentAmount)}
              </div>
              <div className="text-[11px] text-on-surface-variant font-label-numeric mt-1">
                على {model.totalPeriods} دفعة دورية
              </div>
            </div>
          </div>

          {model.inflationDistortionPct > 25 && (
            <div className="p-3.5 rounded-xl bg-tertiary-fixed/30 border-r-4 border-tertiary flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[13px] text-on-tertiary-fixed-variant">
                <span className="material-symbols-outlined text-tertiary">warning</span>
                <span>
                  تنبيه تشوه سعري: السعر الاسمي بالتقسيط أعلى من القيمة النقدية العادلة بنسبة{' '}
                  <strong className="font-label-numeric">
                    {model.inflationDistortionPct.toFixed(1)}%
                  </strong>
                  ؛ يُحظر إدراجه كمقارن مباشر دون تعديل PV.
                </span>
              </div>
            </div>
          )}

          {/* SVG Nominal vs PV Cumulative Curve */}
          <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex-1">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-title-md text-[15px] font-bold text-primary">
                منحنى التراكم الاسمي مقابل القيمة الحالية المخصومة (PV)
              </h3>
              <div className="flex items-center gap-4 text-[11px]">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-outline inline-block" />
                  <span>التدفق الاسمي التعاقدي</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-1 bg-secondary inline-block" />
                  <span>القيمة الحالية المخصومة</span>
                </span>
              </div>
            </div>
            <svg className="w-full h-48" viewBox="0 0 600 190">
              <line x1="40" y1="30" x2="560" y2="30" stroke="#e5eeff" strokeDasharray="4 4" />
              <line x1="40" y1="100" x2="560" y2="100" stroke="#e5eeff" strokeDasharray="4 4" />
              <line x1="40" y1="175" x2="560" y2="175" stroke="#cbd5e1" />
              <polyline
                fill="none"
                stroke="#72777e"
                strokeWidth="2"
                strokeDasharray="5 4"
                points={svgPoints.nom}
              />
              <polyline fill="none" stroke="#006a6a" strokeWidth="3" points={svgPoints.pv} />
              <text x="40" y="188" fontSize="10" fill="#72777e">بداية العقد (المقدم)</text>
              <text x="520" y="188" fontSize="10" fill="#72777e">نهاية السنة {tenorYears}</text>
            </svg>
          </div>
        </div>
      </div>

      {/* Expandable Schedule Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-md bg-surface-container-low flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">event_note</span>
            <h3 className="font-title-md text-[15px] font-bold text-primary">
              جدول تفصيل التدفقات النقدية المخصومة ({model.rows.length} قسط)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setScheduleExpanded((prev) => !prev);
                onShowToast(scheduleExpanded ? 'تم طي الجدول إلى أول 8 دفعات.' : 'تم عرض كافة الأقساط.');
              }}
              className="px-3 py-1.5 rounded-lg bg-surface-container text-primary text-[12px] font-semibold hover:bg-surface-container-high"
            >
              {scheduleExpanded ? 'عرض مختصر (8 أقساط)' : `عرض الجدول الكامل (${model.rows.length})`}
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-[13px]">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-label-badge">
                <th className="p-3">رقم الدفعة</th>
                <th className="p-3">السنة</th>
                <th className="p-3">القسط الاسمي</th>
                <th className="p-3">معامل الخصم (DF)</th>
                <th className="p-3">القيمة الحالية للدفعة (PV)</th>
                <th className="p-3">الإجمالي المخصوم التراكمي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {visibleRows.map((row) => (
                <tr key={row.period} className="hover:bg-surface-container-low/50">
                  <td className="p-3 font-label-numeric font-bold text-primary">#{row.period}</td>
                  <td className="p-3 font-label-numeric">{row.yearsElapsed}</td>
                  <td className="p-3 font-label-numeric">{formatCurrencyEGP(row.nominalPayment)}</td>
                  <td className="p-3 font-label-numeric text-on-surface-variant">
                    {row.discountFactor.toFixed(4)}
                  </td>
                  <td className="p-3 font-label-numeric font-bold text-secondary">
                    {formatCurrencyEGP(row.presentValue)}
                  </td>
                  <td className="p-3 font-label-numeric font-semibold text-primary">
                    {formatCurrencyEGP(row.cumulativePV)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
