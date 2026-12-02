import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { APP_MODE } from '../config';
import { ASSETS, DEFAULT_WIZARD_FORM } from '../data/mockData';
import { dataService } from '../lib/dataService';
import { resolveZoneForInputs } from '../lib/valuation/engine';
import {
  mapValuationDocToRecord,
  mapWizardToValuationInputs,
} from '../lib/valuationMapper';
import { ValuationRecord, WizardFormData } from '../types/valuation';
import { calculateValuationFromWizard, formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface NewValuationWizardViewProps {
  initialDraft?: Partial<WizardFormData>;
  onCompleteValuation: (record: ValuationRecord, isDraft?: boolean) => void;
  onShowToast: (msg: string) => void;
}

const PROPERTY_TYPES: {
  id: WizardFormData['propertyType'];
  label: string;
  desc: string;
  icon: string;
}[] = [
  { id: 'residential', label: 'سكني', desc: 'شقق، دوبلكس، بنتهاوس', icon: 'apartment' },
  { id: 'commercial', label: 'تجاري', desc: 'محلات، معارض، مولات', icon: 'storefront' },
  { id: 'admin', label: 'إداري', desc: 'مكاتب، مقرات شركات', icon: 'corporate_fare' },
  { id: 'industrial', label: 'صناعي', desc: 'مستودعات، ورش، هناجر', icon: 'factory' },
  { id: 'hospitality', label: 'فندقي', desc: 'أجنحة، شقق مخدومة', icon: 'hotel' },
  { id: 'land', label: 'أراضي', desc: 'فضاء، استثمارية، زراعية', icon: 'terrain' },
];

const STEPS = [
  { num: 1, title: 'البيانات الأساسية', sub: 'النوع والملكية' },
  { num: 2, title: 'المواصفات الإنشائية', sub: 'الهيكل والتشطيب' },
  { num: 3, title: 'الموقع والنطاق الجغرافي', sub: 'القطاع والخرائط' },
  { num: 4, title: 'العوامل البيئية والخدمات', sub: 'المرافق والتأثيرات' },
  { num: 5, title: 'المراجعة والقيمة الحالية', sub: 'التقسيط والحساب PV' },
];

export const NewValuationWizardView: React.FC<NewValuationWizardViewProps> = ({
  initialDraft,
  onCompleteValuation,
  onShowToast,
}) => {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<WizardFormData>({
    ...DEFAULT_WIZARD_FORM,
    ...initialDraft,
  });
  const [attachedFile, setAttachedFile] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: () => dataService.getZones(),
    staleTime: 60_000,
  });

  const previewCalc = useMemo(() => {
    const base = calculateValuationFromWizard(form);
    const liveZone = zonesQuery.data?.zones.find(
      (z) => z.districtLabel.includes(form.district) || z.name.includes(form.district)
    );
    if (!liveZone) return base;
    const zoneAvg =
      form.propertyType === 'commercial'
        ? liveZone.avgPriceCommercial
        : form.propertyType === 'admin'
        ? liveZone.avgPriceAdmin
        : form.propertyType === 'land'
        ? liveZone.avgPriceLand
        : form.propertyType === 'industrial'
        ? liveZone.avgPriceIndustrial
        : form.propertyType === 'hospitality'
        ? liveZone.avgPriceHospitality
        : liveZone.avgPriceResidential;
    const adjustedSqm = Math.round((base.pricePerSqm * 0.4 + zoneAvg * 0.6));
    const totalValue = Math.round((adjustedSqm * form.areaSqm) / 1000) * 1000;
    return {
      ...base,
      pricePerSqm: adjustedSqm,
      totalValue,
      confidence: liveZone.confidenceBase,
      isLowConfidence: liveZone.confidenceBase < 60,
    };
  }, [form, zonesQuery.data]);

  const toggleArrayItem = (field: 'amenities' | 'utilities', value: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const pvCashEquivalent = useMemo(() => {
    if (!form.useInstallmentPV) return previewCalc.totalValue;
    const n = Math.max(1, form.installmentYears);
    const r = form.installmentDiscountRate / 100;
    const down = form.installmentGross * 0.15;
    const annualInstallment = (form.installmentGross - down) / n;
    let pv = down;
    for (let t = 1; t <= n; t++) {
      pv += annualInstallment / Math.pow(1 + r, t);
    }
    return Math.round(pv / 1000) * 1000;
  }, [
    form.useInstallmentPV,
    form.installmentGross,
    form.installmentYears,
    form.installmentDiscountRate,
    previewCalc.totalValue,
  ]);

  const calculateMutation = useMutation({
    mutationFn: (asDraft: boolean) => {
      const inputs = mapWizardToValuationInputs(form);
      if (asDraft) {
        return dataService.createDraftValuation({ inputs, status: 'draft' });
      }
      return dataService.calculateValuation({
        inputs,
        save: true,
        saveAsDraft: false,
      });
    },
    onSuccess: (res, asDraft) => {
      setSubmitError(null);
      const mapped = mapValuationDocToRecord(res.valuation);
      onCompleteValuation(mapped, asDraft);
    },
    onError: (err) => {
      const msg =
        err instanceof Error ? err.message : 'تعذر تشغيل محرك التقييم على الخادم.';
      setSubmitError(msg);
      onShowToast(msg);
    },
  });

  const isCalculating = calculateMutation.isPending;

  const handleSubmit = (asDraft = false) => {
    setSubmitError(null);
    calculateMutation.mutate(asDraft);
  };

  return (
    <div className="flex flex-col w-full pb-space-xl">
      {/* Top Bar & Context */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md mb-space-lg">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-label-badge text-label-badge bg-primary-fixed text-on-primary-fixed-variant px-2.5 py-0.5 rounded-full font-bold">
              نظام التقييم الخوارزمي v4.2
            </span>
            <span className="text-outline text-body-sm">•</span>
            <span className="font-label-numeric text-[13px] text-secondary font-semibold">
              REF: VAL-EG-2026-9042
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold tracking-tight">
            معالج التقييم العقاري الذكي
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            أدخل مواصفات الأصل العقاري لاستخراج القيمة السوقية العادلة وحساب القيمة الحالية للنقدية بدقة متناهية
          </p>
        </div>

        <div className="flex items-center gap-space-sm bg-surface-container-lowest p-space-sm rounded-xl shadow-sm self-start lg:self-center">
          <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">verified</span>
          </div>
          <div className="flex flex-col">
            <span className="font-label-badge text-label-badge text-on-surface-variant font-medium">
              معايير التدقيق الحكومي
            </span>
            <span className="font-title-md text-[14px] font-semibold text-secondary">
              متوافق مع الهيئة العامة للرقابة المالية
            </span>
          </div>
        </div>
      </div>

      {/* 5-Step Stepper Progress Bar */}
      <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm mb-space-lg overflow-x-auto">
        <div className="min-w-[740px] flex items-center justify-between">
          {STEPS.map((s, idx) => {
            const isActive = step === s.num;
            const isCompleted = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`flex items-center gap-3 text-right transition-opacity ${
                    isActive || isCompleted ? 'opacity-100' : 'opacity-60 hover:opacity-100'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-label-numeric font-bold shadow-sm transition-colors ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : isCompleted
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {isCompleted ? (
                      <span className="material-symbols-outlined text-[18px]">check</span>
                    ) : (
                      s.num
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-title-md text-[14px] font-semibold text-primary">
                      {s.title}
                    </span>
                    <span className="font-label-badge text-label-badge text-secondary font-medium">
                      {s.sub}
                    </span>
                  </div>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className="flex-1 h-0.5 bg-surface-container mx-3 relative">
                    <div
                      className="absolute inset-y-0 right-0 bg-primary transition-all duration-300"
                      style={{ width: step > s.num ? '100%' : '0%' }}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Wizard Body */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
        {/* STEP 1 */}
        {step === 1 && (
          <div>
            <div className="flex items-center justify-between pb-space-md mb-space-lg border-b border-surface-container">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
                  الخطوة 1: تحديد هوية وطبيعة الأصل العقاري
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  اختر التصنيف الأساسي، ثم أدخل قياسات الوحدة ووضع التوثيق الرسمي
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-surface-container rounded-full text-on-surface-variant font-label-badge text-label-badge">
                <span className="material-symbols-outlined text-[16px] text-tertiary">info</span>
                <span>التصنيف العقاري الوطني كود 2026</span>
              </div>
            </div>

            <div className="mb-space-lg">
              <label className="block font-title-md text-[15px] font-semibold text-on-surface mb-3">
                نوع العقار الأساسي
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {PROPERTY_TYPES.map((pt) => {
                  const selected = form.propertyType === pt.id;
                  return (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => setForm({ ...form, propertyType: pt.id })}
                      className={`p-4 rounded-xl transition-all flex flex-col items-center text-center gap-2 border-2 ${
                        selected
                          ? 'bg-surface-container-low border-primary shadow-sm'
                          : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                      }`}
                    >
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          selected
                            ? 'bg-primary text-on-primary shadow-sm'
                            : 'bg-surface text-on-surface-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[26px]">{pt.icon}</span>
                      </div>
                      <span
                        className={`font-title-md text-[14px] font-semibold ${
                          selected ? 'text-primary' : 'text-on-surface'
                        }`}
                      >
                        {pt.label}
                      </span>
                      <span className="font-body-sm text-[11px] text-on-surface-variant">
                        {pt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md mb-space-lg">
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  الغرض من التقييم
                </label>
                <select
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md"
                >
                  <option>تمويل عقاري (مبادرة البنك المركزي / بنوك تجارية)</option>
                  <option>شراء / بيع حر وتحديد القيمة السوقية</option>
                  <option>تأجير تمويلي وإصدار صكوك</option>
                  <option>ضمان ائتماني وتسهيلات بنكية</option>
                </select>
              </div>
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  المساحة الإجمالية
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={30}
                    max={10000}
                    value={form.areaSqm}
                    onChange={(e) =>
                      setForm({ ...form, areaSqm: Math.max(20, Number(e.target.value) || 0) })
                    }
                    className="w-full h-11 pr-3 pl-12 bg-surface-container-low text-on-surface rounded-lg font-label-numeric text-[15px]"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-label-badge text-on-surface-variant font-bold">
                    م²
                  </span>
                </div>
              </div>
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  الدور / الطابق
                  {form.propertyType === 'land' && (
                    <span className="mr-1.5 text-[11px] font-normal text-on-surface-variant">
                      (غير منطبق على الأراضي)
                    </span>
                  )}
                </label>
                <select
                  disabled={form.propertyType === 'land'}
                  value={form.floorNumber}
                  onChange={(e) => setForm({ ...form, floorNumber: e.target.value })}
                  className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option>الدور الأرضي</option>
                  <option>الدور الأول</option>
                  <option>الدور الثاني</option>
                  <option>الدور الثالث</option>
                  <option>الدور الرابع</option>
                  <option>الدور الخامس فما فوق</option>
                </select>
              </div>
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  عمر العقار
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={form.buildingAge}
                    onChange={(e) =>
                      setForm({ ...form, buildingAge: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full h-11 pr-3 pl-14 bg-surface-container-low text-on-surface rounded-lg font-label-numeric text-[15px]"
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-label-badge text-on-surface-variant font-bold">
                    سنوات
                  </span>
                </div>
              </div>
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  مستوى التشطيب الداخلي
                  {form.propertyType === 'land' && (
                    <span className="mr-1.5 text-[11px] font-normal text-on-surface-variant">
                      (غير منطبق على الأراضي)
                    </span>
                  )}
                </label>
                <select
                  disabled={form.propertyType === 'land'}
                  value={form.finishing}
                  onChange={(e) =>
                    setForm({ ...form, finishing: e.target.value as WizardFormData['finishing'] })
                  }
                  className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <option value="سوبر لوكس">سوبر لوكس</option>
                  <option value="لوكس">لوكس</option>
                  <option value="نصف تشطيب">نصف تشطيب</option>
                  <option value="على الطوب الأحمر">على الطوب الأحمر</option>
                </select>
              </div>
              <div>
                <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                  الواجهة والإطلالة
                </label>
                <select
                  value={form.facade}
                  onChange={(e) =>
                    setForm({ ...form, facade: e.target.value as WizardFormData['facade'] })
                  }
                  className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md"
                >
                  <option value="بحرية رئيسية">بحرية رئيسية</option>
                  <option value="شرقية نيلية">شرقية نيلية</option>
                  <option value="قبلية">قبلية</option>
                  <option value="جانبية / ناصية">جانبية / ناصية</option>
                </select>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-xl p-space-md flex flex-col md:flex-row items-center justify-between gap-space-md">
              <div className="flex items-center gap-space-sm">
                <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-secondary shadow-sm">
                  <span className="material-symbols-outlined text-[28px]">description</span>
                </div>
                <div>
                  <h4 className="font-title-md text-[15px] font-semibold text-on-surface">
                    إرفاق كشف الإشهار العقاري / العقد المسجل
                  </h4>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {attachedFile
                      ? `تم إرفاق المستند للمعاينة: ${attachedFile}${APP_MODE === 'frontend-only' ? ' (قراءة العقود الآلية غير متاحة في النسخة التجريبية)' : ''}`
                      : APP_MODE === 'frontend-only'
                      ? 'قراءة العقود بالذكاء الاصطناعي غير متاحة في النسخة التجريبية — يمكنك إرفاق ملف للمعاينة التوضيحية (PDF, JPG)'
                      : 'يدعم الذكاء الاصطناعي قراءة المستندات وتدقيق أرقام القطع تلقائياً (PDF, JPG)'}
                  </p>
                </div>
              </div>
              <label className="px-4 py-2 bg-surface-container-lowest text-primary rounded-lg font-title-md text-[14px] font-semibold hover:bg-surface-container transition-colors flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap">
                <span className="material-symbols-outlined text-[18px]">cloud_upload</span>
                <span>{attachedFile ? 'تغيير المستند' : 'رفع مستند الملكية'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setAttachedFile(file.name);
                      onShowToast(`تم التحقق الأولي من المستند: ${file.name}`);
                    }
                  }}
                />
              </label>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div>
            <div className="flex items-center justify-between pb-space-md mb-space-lg border-b border-surface-container">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
                  الخطوة 2: المعايير والمواصفات الإنشائية والتجهيزات
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  تحديد الهيكل الحامل، التجهيزات والكماليّات التي تؤثر في معاملات التفريد الهيدوني
                </p>
              </div>
              <span className="px-3 py-1 bg-secondary/10 text-secondary rounded-full font-label-badge text-label-badge font-bold">
                كود البناء المصري 119
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md mb-space-lg">
              <div className="p-space-md rounded-xl bg-surface-container-low">
                <label className="block font-title-md text-[14px] font-semibold text-primary mb-2">
                  عرض الشارع المحيط (متر)
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min={6}
                    max={40}
                    value={form.streetWidth}
                    onChange={(e) => setForm({ ...form, streetWidth: Number(e.target.value) })}
                    className="flex-1 accent-primary"
                  />
                  <span className="font-label-numeric font-bold text-primary bg-surface-container-lowest px-3 py-1 rounded-lg">
                    {form.streetWidth} م
                  </span>
                </div>
              </div>
              <div className="p-space-md rounded-xl bg-surface-container-low">
                <div className="font-title-md text-[14px] font-semibold text-primary mb-1">
                  أثر التشطيب والواجهة المختارة
                </div>
                <p className="text-[13px] text-on-surface-variant">
                  مستوى التشطيب: <strong className="text-primary">{form.finishing}</strong> • الواجهة:{' '}
                  <strong className="text-primary">{form.facade}</strong>
                </p>
              </div>
            </div>

            <div>
              <label className="block font-title-md text-[15px] font-semibold text-primary mb-3">
                الكماليات والمزايا الإضافية بالوحدة
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[
                  'مصعد حديث شغال بمولد طوارئ',
                  'غاز طبيعي مركزي',
                  'عداد كهرباء كودي',
                  'جراج خاص / موقف سيارات',
                  'أمن وحراسة 24 ساعة وكاميرات',
                  'حصة مشاعة في أرض العقار',
                ].map((amenity) => {
                  const checked = form.amenities.includes(amenity);
                  return (
                    <button
                      key={amenity}
                      type="button"
                      onClick={() => toggleArrayItem('amenities', amenity)}
                      className={`p-3 rounded-xl flex items-center gap-3 text-right border transition-all ${
                        checked
                          ? 'bg-secondary-container/25 border-secondary text-primary font-semibold'
                          : 'bg-surface-container-low border-transparent text-on-surface-variant hover:bg-surface-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px] text-secondary">
                        {checked ? 'check_box' : 'check_box_outline_blank'}
                      </span>
                      <span className="text-[13px]">{amenity}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div>
            <div className="flex items-center justify-between pb-space-md mb-space-lg border-b border-surface-container">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
                  الخطوة 3: الموقع الجغرافي والربط مع النطاقات المتجانسة
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  اختر المركز والحي بسوهاج. ملاحظة: اختيار «حي الكوثر» يحفّز سيناريو قلة بيانات المقارنة (المادة 8).
                </p>
              </div>
              <span className="px-3 py-1 bg-primary/10 text-primary rounded-full font-label-numeric text-[12px] font-bold">
                {form.lat.toFixed(4)}° N, {form.lng.toFixed(4)}° E
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
              <div className="lg:col-span-6 flex flex-col gap-space-md">
                <div>
                  <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                    المحافظة
                  </label>
                  <input
                    type="text"
                    value={form.governorate}
                    readOnly
                    className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md"
                  />
                </div>
                <div>
                  <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                    المركز / الحي / النطاق المتجانس
                  </label>
                  <select
                    value={form.district}
                    onChange={(e) => {
                      const nextDistrict = e.target.value as WizardFormData['district'];
                      const matchedZone = zonesQuery.data?.zones.find(
                        (z) =>
                          z.districtLabel.includes(nextDistrict) ||
                          z.name.includes(nextDistrict) ||
                          nextDistrict.includes(z.districtLabel.split(' - ')[0])
                      );
                      setForm({
                        ...form,
                        district: nextDistrict,
                        lat: matchedZone?.centroid.lat ?? form.lat,
                        lng: matchedZone?.centroid.lng ?? form.lng,
                      });
                    }}
                    className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md font-semibold text-primary"
                  >
                    <option value="حي شرق">حي شرق (نطاق متوازن - موثوقية 78%)</option>
                    <option value="مدينة ناصر">مدينة ناصر (أعلى سيولة - موثوقية 94%)</option>
                    <option value="مركز طهطا">مركز طهطا (نطاق تجاري نشط - موثوقية 91%)</option>
                    <option value="أخميم الجديدة">أخميم الجديدة (امتداد عمراني - موثوقية 85%)</option>
                    <option value="حي الكوثر">حي الكوثر (بيانات مثل محدودة - المادة 8 / 46%)</option>
                    <option value="أخميم القديمة">أخميم القديمة (حوض الستات - 72%)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-title-md text-[14px] font-semibold text-on-surface mb-2">
                    العنوان التفصيلي وأقرب معلم
                  </label>
                  <input
                    type="text"
                    value={form.streetAddress}
                    onChange={(e) => setForm({ ...form, streetAddress: e.target.value })}
                    className="w-full h-11 px-3 bg-surface-container-low text-on-surface rounded-lg font-body-md"
                  />
                </div>

                <div className="p-3 rounded-xl bg-surface-container-low flex items-center justify-between">
                  <span className="text-[13px] text-on-surface-variant">سعر المتر المرجعي للنطاق:</span>
                  <span className="font-label-numeric font-bold text-primary text-[16px]">
                    {formatNumber(previewCalc.pricePerSqm)} ج.م/م²
                  </span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div
                  className="relative w-full h-72 rounded-xl overflow-hidden bg-surface-container-high shadow-inner cursor-crosshair"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const dx = (e.clientX - rect.left) / rect.width - 0.5;
                    const dy = (e.clientY - rect.top) / rect.height - 0.5;
                    const nextLat = Number((26.5569 - dy * 0.04).toFixed(4));
                    const nextLng = Number((31.6948 + dx * 0.05).toFixed(4));
                    let detectedDistrict = form.district;
                    const liveZones = zonesQuery.data?.zones ?? [];
                    if (liveZones.length > 0) {
                      const mappedZone = resolveZoneForInputs(
                        {
                          ...mapWizardToValuationInputs({ ...form, lat: nextLat, lng: nextLng }),
                          zoneId: undefined,
                        },
                        liveZones
                      );
                      const keyToDistrict: Record<string, WizardFormData['district']> = {
                        nasser: 'مدينة ناصر',
                        sharq: 'حي شرق',
                        kawthar: 'حي الكوثر',
                        akhmim: 'أخميم الجديدة',
                        tahta: 'مركز طهطا',
                      };
                      detectedDistrict = keyToDistrict[mappedZone.zoneKey] ?? form.district;
                    }
                    setForm({
                      ...form,
                      lat: nextLat,
                      lng: nextLng,
                      district: detectedDistrict,
                    });
                  }}
                  style={{
                    backgroundImage: `url('${ASSETS.dashboardMap}')`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }}
                >
                  <div className="absolute inset-0 bg-primary/20" />
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-lg ring-4 ring-white/80 animate-bounce">
                      <span className="material-symbols-outlined text-[22px]">location_on</span>
                    </div>
                    <span className="mt-1 px-2.5 py-0.5 rounded bg-surface-container-lowest/95 text-primary font-label-badge text-[11px] shadow">
                      {form.district}
                    </span>
                  </div>
                  <div className="absolute bottom-3 right-3 left-3 bg-surface-container-lowest/90 backdrop-blur-sm px-3 py-2 rounded-lg flex items-center justify-between text-[12px]">
                    <span>انقر على الخريطة لضبط الإحداثي المساحي الدقيق</span>
                    <span className="font-label-numeric font-bold text-secondary">GIS-SOHAG</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div>
            <div className="flex items-center justify-between pb-space-md mb-space-lg border-b border-surface-container">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
                  الخطوة 4: العوامل البيئية والقرب من المحاور الخدمية والمرافق
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  تؤثر المسافة إلى كورنيش النيل والجامعة وكثافة المرافق مباشرة في العلاوات المكانية
                </p>
              </div>
              <span className="px-3 py-1 bg-tertiary-fixed/40 text-tertiary rounded-full font-label-badge font-bold">
                مؤشرات القرب الجيومكاني
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md mb-space-lg">
              <div className="p-space-md rounded-xl bg-surface-container-low">
                <div className="flex justify-between text-[13px] mb-2">
                  <span className="font-semibold text-primary">القرب من كورنيش النيل</span>
                  <span className="font-label-numeric font-bold text-secondary">
                    {form.nileProximityMeters} م
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={3000}
                  step={50}
                  value={form.nileProximityMeters}
                  onChange={(e) =>
                    setForm({ ...form, nileProximityMeters: Number(e.target.value) })
                  }
                  className="w-full accent-secondary"
                />
              </div>

              <div className="p-space-md rounded-xl bg-surface-container-low">
                <div className="flex justify-between text-[13px] mb-2">
                  <span className="font-semibold text-primary">البعد عن جامعة سوهاج / المراكز</span>
                  <span className="font-label-numeric font-bold text-primary">
                    {form.universityProximityKm} كم
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={10}
                  step={0.2}
                  value={form.universityProximityKm}
                  onChange={(e) =>
                    setForm({ ...form, universityProximityKm: Number(e.target.value) })
                  }
                  className="w-full accent-primary"
                />
              </div>

              <div className="p-space-md rounded-xl bg-surface-container-low">
                <div className="flex justify-between text-[13px] mb-2">
                  <span className="font-semibold text-primary">كثافة الخدمات والمدارس</span>
                  <span className="font-label-numeric font-bold text-tertiary">
                    {form.servicesDensity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={2}
                  value={form.servicesDensity}
                  onChange={(e) => setForm({ ...form, servicesDensity: Number(e.target.value) })}
                  className="w-full accent-tertiary"
                />
              </div>
            </div>

            <div>
              <label className="block font-title-md text-[15px] font-semibold text-primary mb-3">
                المرافق الحكومية المتصلة فعلياً بالعقار
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  'مياه شرب حكومية',
                  'صرف صحي متكامل',
                  'شبكة ألياف ضوئية',
                  'رخصة بناء معتمدة 2026',
                ].map((u) => {
                  const checked = form.utilities.includes(u);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => toggleArrayItem('utilities', u)}
                      className={`p-3 rounded-xl flex items-center gap-2.5 border transition-all ${
                        checked
                          ? 'bg-primary/10 border-primary text-primary font-semibold'
                          : 'bg-surface-container-low border-transparent text-on-surface-variant'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">
                        {checked ? 'task_alt' : 'radio_button_unchecked'}
                      </span>
                      <span className="text-[13px]">{u}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div>
            <div className="flex items-center justify-between pb-space-md mb-space-lg border-b border-surface-container">
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-primary">
                  الخطوة 5: المراجعة النهائية وتحويل التقسيط للقيمة الحالية (PV)
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                  تأكد من صحة المواصفات قبل تشغيل محرك التقييم السيادي وإصدار التقرير المرجعي
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-full font-label-badge font-bold ${
                  previewCalc.isLowConfidence
                    ? 'bg-error-container text-on-error-container'
                    : 'bg-secondary-container text-on-secondary-container'
                }`}
              >
                الموثوقية المتوقعة: {previewCalc.confidence}%
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="p-4 rounded-xl bg-surface-container-low grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <div className="text-[11px] text-on-surface-variant">الموقع المختار</div>
                    <div className="font-bold text-primary text-[14px]">{form.district}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-on-surface-variant">المساحة الصافية</div>
                    <div className="font-label-numeric font-bold text-primary text-[14px]">
                      {formatNumber(form.areaSqm)} م²
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-on-surface-variant">التشطيب والواجهة</div>
                    <div className="font-bold text-primary text-[14px]">
                      {form.finishing} • {form.facade}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-on-surface-variant">الدور وعمر العقار</div>
                    <div className="font-bold text-primary text-[14px]">
                      {form.floorNumber} ({form.buildingAge} سنوات)
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-on-surface-variant">الكماليات والمرافق</div>
                    <div className="font-bold text-secondary text-[14px]">
                      {form.amenities.length + form.utilities.length} عنصر موثق
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-on-surface-variant">الغرض</div>
                    <div className="font-bold text-primary text-[13px] truncate">{form.purpose}</div>
                  </div>
                </div>

                {/* Optional Installment to PV Box */}
                <div className="p-4 rounded-xl border border-outline-variant/60 bg-surface-bright">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary">calculate</span>
                      <span className="font-title-md text-[14px] font-bold text-primary">
                        تضمين خصم جدول التقسيط إلى القيمة النقدية الحالية (PV)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({ ...form, useInstallmentPV: !form.useInstallmentPV })
                      }
                      className={`px-3 py-1 rounded-full font-label-badge font-bold transition-colors ${
                        form.useInstallmentPV
                          ? 'bg-secondary text-on-secondary'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {form.useInstallmentPV ? 'مفعل' : 'تفعيل'}
                    </button>
                  </div>

                  {form.useInstallmentPV && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <div>
                        <label className="text-[11px] text-on-surface-variant block mb-1">
                          إجمالي سعر التعاقد الآجل (ج.م)
                        </label>
                        <input
                          type="number"
                          value={form.installmentGross}
                          onChange={(e) =>
                            setForm({ ...form, installmentGross: Number(e.target.value) || 0 })
                          }
                          className="w-full h-9 px-2.5 rounded bg-surface-container-lowest border border-outline-variant font-label-numeric text-[13px]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-on-surface-variant block mb-1">
                          عدد سنوات السداد
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={15}
                          value={form.installmentYears}
                          onChange={(e) =>
                            setForm({ ...form, installmentYears: Number(e.target.value) || 1 })
                          }
                          className="w-full h-9 px-2.5 rounded bg-surface-container-lowest border border-outline-variant font-label-numeric text-[13px]"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] text-on-surface-variant block mb-1">
                          معدل الخصم السنوي (WACC %)
                        </label>
                        <input
                          type="number"
                          step={0.25}
                          value={form.installmentDiscountRate}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              installmentDiscountRate: Number(e.target.value) || 14,
                            })
                          }
                          className="w-full h-9 px-2.5 rounded bg-surface-container-lowest border border-outline-variant font-label-numeric text-[13px]"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 bg-primary text-on-primary rounded-xl p-space-lg flex flex-col justify-between">
                <div>
                  <span className="font-label-badge text-secondary-fixed">
                    المعاينة الفورية قبل الحساب النهائي
                  </span>
                  <div className="mt-2 font-headline-xl font-label-numeric font-bold text-white">
                    {formatNumber(previewCalc.totalValue)}
                    <span className="text-[16px] font-normal mr-2 text-primary-fixed">ج.م</span>
                  </div>
                  <div className="text-[13px] text-primary-fixed mt-1 font-label-numeric">
                    متوسط المتر: {formatNumber(previewCalc.pricePerSqm)} ج.م/م²
                  </div>
                  {form.useInstallmentPV && (
                    <div className="mt-3 p-2.5 rounded-lg bg-white/10 text-[12px]">
                      القيمة الحالية المكافئة للتقسيط (PV):{' '}
                      <strong className="font-label-numeric text-secondary-fixed">
                        {formatCurrencyEGP(pvCashEquivalent)}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-white/15 text-[12px] text-primary-fixed">
                  {previewCalc.isLowConfidence
                    ? 'تنبيه المادة 8: بيانات المثل في حي الكوثر محدودة، سيُوجّه التقرير لشاشة التنبيه الرقابي.'
                    : 'تتوافر صفقات مقارنة كافية لإصدار تقرير التقييم المتكامل وإحالته للجنة.'}
                </div>
              </div>
            </div>
          </div>
        )}

        {submitError && (
          <div className="mt-space-md p-3 rounded-lg bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            <span>{submitError}</span>
          </div>
        )}

        {/* Wizard Footer Navigation */}
        <div className="mt-space-xl pt-space-md border-t border-surface-container flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1 || isCalculating}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="px-4 py-2.5 rounded-lg bg-surface-container text-on-surface hover:bg-surface-container-high disabled:opacity-40 font-title-md text-[14px] font-semibold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            <span>الخطوة السابقة</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="text-[12px] text-on-surface-variant font-label-numeric">
              الخطوة {step} من 5
            </span>
          </div>

          {step < 5 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCalculating}
                onClick={() => handleSubmit(true)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-primary font-title-md text-[13px] font-semibold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                <span>حفظ كمسودة</span>
              </button>
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-title-md text-[14px] font-semibold flex items-center gap-1.5 shadow-sm"
              >
                <span>متابعة للخطوة التالية</span>
                <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isCalculating}
                onClick={() => handleSubmit(true)}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest disabled:opacity-50 text-primary font-title-md text-[13px] font-semibold flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[18px]">save</span>
                <span>حفظ كمسودة</span>
              </button>
              <button
                type="button"
                disabled={isCalculating}
                onClick={() => handleSubmit(false)}
                className="px-6 py-2.5 rounded-lg bg-secondary hover:bg-secondary/90 disabled:opacity-60 text-on-secondary font-title-md text-[14px] font-bold flex items-center gap-2 shadow-md"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isCalculating ? 'hourglass_top' : 'auto_awesome'}
                </span>
                <span>{isCalculating ? 'جاري الحساب الهيدوني...' : 'احسب القيمة الاسترشادية الآن'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
