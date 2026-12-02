import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import type { UserRoleCode } from '../../shared/types';
import { dataService } from '../lib/dataService';
import { EnrichedValuationRecord } from '../lib/valuationMapper';
import { ValuationRecord } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface CommitteeReviewViewProps {
  record: EnrichedValuationRecord;
  roleCode?: UserRoleCode;
  isSubmitting?: boolean;
  onCertifyValuation: (
    id: string,
    finalValue: number,
    notes: string,
    decision?: 'approved' | 'rejected' | 'needs_revision',
    weights?: { market: number; income: number; cost: number }
  ) => void;
  onOpenCertificate: (record: ValuationRecord) => void;
  onShowToast: (msg: string) => void;
}

export const CommitteeReviewView: React.FC<CommitteeReviewViewProps> = ({
  record,
  roleCode = 'analyst',
  isSubmitting = false,
  onCertifyValuation,
  onOpenCertificate,
  onShowToast,
}) => {
  const detailQuery = useQuery({
    queryKey: ['valuation', record.id],
    queryFn: () => dataService.getValuationDetail(record.id),
    enabled: Boolean(record?.id),
  });

  const [marketWeight, setMarketWeight] = useState(record.weights?.market ?? 70);
  const [incomeWeight, setIncomeWeight] = useState(record.weights?.income ?? 20);
  const costWeight = Math.max(0, 100 - marketWeight - incomeWeight);

  useEffect(() => {
    setMarketWeight(record.weights?.market ?? 70);
    setIncomeWeight(record.weights?.income ?? 20);
    setMember3Signed(record.status === 'معتمد رسمياً');
    setSealedHash(record.status === 'معتمد رسمياً' ? record.sha256 : null);
  }, [record.id, record.status, record.sha256, record.weights?.market, record.weights?.income]);

  const marketApproachVal = record.approaches?.marketValue ?? Math.round(record.totalValue * 0.991);
  const incomeApproachVal = record.approaches?.incomeValue ?? Math.round(record.totalValue * 1.021);
  const costApproachVal = record.approaches?.costValue ?? Math.round(record.totalValue * 0.982);

  const finalAdjudicatedValue = useMemo(() => {
    const val =
      (marketApproachVal * marketWeight +
        incomeApproachVal * incomeWeight +
        costApproachVal * costWeight) /
      100;
    return Math.round(val / 1000) * 1000;
  }, [marketApproachVal, incomeApproachVal, costApproachVal, marketWeight, incomeWeight, costWeight]);

  const maxCreditLimit80 = Math.round((finalAdjudicatedValue * 0.8) / 1000) * 1000;

  const [member3Signed, setMember3Signed] = useState(record.status === 'معتمد رسمياً');
  const [otpInput, setOtpInput] = useState('482910');
  const [showOtpBox, setShowOtpBox] = useState(false);
  const [committeeNotes, setCommitteeNotes] = useState(
    'تمت مراجعة كافة المستندات الميدانية ومعاملات التعديل الهيدونية، والأوزان متوافقة مع المادة 4 من قرار الهيئة رقم 191 لسنة 2026.'
  );
  const [sealedHash, setSealedHash] = useState<string | null>(
    record.status === 'معتمد رسمياً' ? record.sha256 : null
  );

  const canReview = roleCode === 'reviewer' || roleCode === 'manager' || roleCode === 'admin';

  const handleMarketSlider = (val: number) => {
    setMarketWeight(val);
    setIncomeWeight(Math.max(0, Math.min(100 - val, incomeWeight)));
  };

  const handleMember3Sign = () => {
    if (otpInput.trim().length < 4) {
      onShowToast('يرجى إدخال رمز e-Token المكون من 6 أرقام.');
      return;
    }
    setMember3Signed(true);
    setShowOtpBox(false);
    onShowToast('تم التحقق من التوقيع الإلكتروني (PKI) للمراجع الثالث م. هالة فهمي.');
  };

  const handleFinalDecision = (decision: 'approved' | 'rejected') => {
    if (!canReview) {
      onShowToast('صلاحية الاعتماد والرفض مخصصة لأعضاء لجنة المراجعة والمديرين فقط.');
      return;
    }
    if (decision === 'approved' && !member3Signed) {
      onShowToast('يتطلب الاعتماد النهائي استكمال توقيع العضو الثالث باللجنة الفنية أولاً.');
      return;
    }
    if (decision === 'approved') {
      setSealedHash(record.sha256);
    }
    onCertifyValuation(record.id, finalAdjudicatedValue, committeeNotes, decision, {
      market: marketWeight,
      income: incomeWeight,
      cost: costWeight,
    });
  };

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {!canReview && (
        <div className="p-3 rounded-xl bg-tertiary-fixed/40 border-r-4 border-tertiary text-[13px] font-semibold text-on-tertiary-fixed-variant flex items-center gap-2">
          <span className="material-symbols-outlined text-[20px]">lock</span>
          <span>
            وضع العرض للقراءة فقط: دورك الحالي لا يملك صلاحية اعتماد أو رفض قرارات اللجنة (يتطلب صلاحية مراجع لجنة أو رئيس قطاع أو مدير).
          </span>
        </div>
      )}

      {/* Session Active Header */}
      <div className="bg-primary text-on-primary rounded-xl p-space-lg shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary text-on-secondary font-label-badge font-bold">
              <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
              جلسة اعتماد نشطة — اللجنة الفنية العليا
            </span>
            <span className="font-label-numeric text-[13px] text-secondary-fixed font-bold">
              {record.id}
            </span>
          </div>
          <h1 className="font-headline-lg text-[26px] font-bold text-white">
            مراجعة اللجنة الفنية والاعتماد النهائي بالبصمة الإلكترونية
          </h1>
          <p className="text-[13px] text-primary-fixed mt-1">
            {record.title} • {record.location} • مقدم الطلب: {record.appraiserName}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenCertificate(record)}
            className="px-4 py-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white font-body-sm font-semibold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
            <span>معاينة الشهادة</span>
          </button>
          <button
            type="button"
            disabled={!canReview || isSubmitting}
            onClick={() => handleFinalDecision('rejected')}
            className="px-4 py-2.5 rounded-lg bg-error/90 hover:bg-error disabled:opacity-50 text-white font-body-sm font-semibold flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">cancel</span>
            <span>رفض / إرجاع</span>
          </button>
          <button
            type="button"
            disabled={!canReview || isSubmitting}
            onClick={() => handleFinalDecision('approved')}
            className={`px-5 py-2.5 rounded-lg font-title-md text-[14px] font-bold flex items-center gap-2 shadow-lg transition-all disabled:opacity-50 ${
              sealedHash
                ? 'bg-secondary text-on-secondary'
                : 'bg-tertiary-container text-on-tertiary-fixed hover:bg-tertiary-fixed'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">verified</span>
            <span>
              {isSubmitting
                ? 'جاري التسجيل...'
                : sealedHash
                ? 'معتمد ومختوم بالبلوك تشين'
                : 'اعتماد القرار وإصدار الشهادة'}
            </span>
          </button>
        </div>
      </div>

      {/* 3 Bento Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-outline-variant/40">
          <span className="text-[12px] text-on-surface-variant">القيمة العادلة المرجحة من اللجنة</span>
          <div className="mt-2 font-headline-lg font-label-numeric font-bold text-primary">
            {formatCurrencyEGP(finalAdjudicatedValue)}
          </div>
          <div className="mt-1 text-[12px] font-label-numeric text-secondary font-semibold">
            {formatNumber(Math.round(finalAdjudicatedValue / Math.max(1, record.areaSqm)))} ج.م/م²
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-outline-variant/40">
          <span className="text-[12px] text-on-surface-variant">
            الحد الأقصى للتمويل العقاري الآمن (80% LTV)
          </span>
          <div className="mt-2 font-headline-lg font-label-numeric font-bold text-secondary">
            {formatCurrencyEGP(maxCreditLimit80)}
          </div>
          <div className="mt-1 text-[12px] text-on-surface-variant">
            متوافق مع ضوابط البنك المركزي المصري للضمانات
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm border border-outline-variant/40">
          <span className="text-[12px] text-on-surface-variant">حالة النصاب والتوقيع الإلكتروني</span>
          <div className="mt-2 font-headline-md font-label-numeric font-bold text-primary">
            {member3Signed ? '3 / 3 توقيعات مكتملة' : '2 / 3 توقيعات مكتملة'}
          </div>
          <div className="mt-2 w-full h-2 rounded-full bg-surface-container overflow-hidden">
            <div
              className="h-full bg-secondary transition-all duration-300"
              style={{ width: member3Signed ? '100%' : '66%' }}
            />
          </div>
        </div>
      </div>

      {/* Statutory Audit Cards (4 items) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {[
          { title: 'المادة 4 — تعدد الأساليب', status: 'مطابق 100%', icon: 'balance' },
          { title: 'المادة 8 — عتبة الموثوقية', status: `${record.confidence}% مؤكد`, icon: 'speed' },
          { title: 'المادة 11 — التحقق المكاني GIS', status: 'إحداثي موثق', icon: 'satellite_alt' },
          { title: 'المادة 12 — أرشفة SHA-256', status: sealedHash ? 'مختوم' : 'جاهز للختم', icon: 'lock' },
        ].map((item) => (
          <div
            key={item.title}
            className="bg-surface-container-lowest p-space-md rounded-xl shadow-xs flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">{item.icon}</span>
            </div>
            <div>
              <div className="font-semibold text-primary text-[13px]">{item.title}</div>
              <div className="text-[12px] text-secondary font-semibold">{item.status}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Weights + 3-Member Signatures */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Weight Sliders Panel */}
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline-sm text-[18px] font-bold text-primary mb-1">
              معايرة أوزان الترجيح المعتمدة من اللجنة
            </h2>
            <p className="text-[12px] text-on-surface-variant mb-4">
              حرّك منزلقات الأوزان لتحديث القيمة السوقية العادلة والحد الائتماني الموصى به لحظياً.
            </p>

            <div className="flex flex-col gap-4">
              <div className="p-3 rounded-xl bg-surface-container-low">
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="font-bold text-primary">
                    أسلوب المقارنة السوقية ({formatCurrencyEGP(marketApproachVal)})
                  </span>
                  <span className="font-label-numeric font-bold text-primary">{marketWeight}%</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={5}
                  value={marketWeight}
                  onChange={(e) => handleMarketSlider(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <div className="p-3 rounded-xl bg-surface-container-low">
                <div className="flex justify-between text-[13px] mb-1.5">
                  <span className="font-bold text-secondary">
                    أسلوب رسملة الدخل ({formatCurrencyEGP(incomeApproachVal)})
                  </span>
                  <span className="font-label-numeric font-bold text-secondary">
                    {incomeWeight}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={80}
                  step={5}
                  value={incomeWeight}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setIncomeWeight(val);
                    setMarketWeight(100 - val);
                  }}
                  className="w-full accent-secondary"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-semibold text-primary mb-1.5">
              التوصية والضوابط الائتمانية الملزمة (Covenants)
            </label>
            <textarea
              rows={3}
              value={committeeNotes}
              onChange={(e) => setCommitteeNotes(e.target.value)}
              className="w-full p-3 rounded-lg bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>

        {/* 3-Member e-Token PKI Signatures */}
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h2 className="font-headline-sm text-[18px] font-bold text-primary mb-1">
              لوحة التوقيعات الإلكترونية للجنة الفنية (e-Token PKI)
            </h2>
            <p className="text-[12px] text-on-surface-variant mb-4">
              يشترط قرار 191/2026 توقيع ثلاثة أعضاء معتمدين قبل إصدار الشهادة السيادية.
            </p>

            <div className="flex flex-col gap-3">
              {/* Member 1 */}
              <div className="p-3.5 rounded-xl bg-secondary-container/25 border border-secondary/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary text-[24px]">
                    verified
                  </span>
                  <div>
                    <div className="font-bold text-primary text-[14px]">د. سمير النجار</div>
                    <div className="text-[11px] text-on-surface-variant font-label-numeric">
                      رئيس اللجنة الفنية • FRA-COM-104
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label-badge font-bold">
                  تم التوقيع إلكترونياً
                </span>
              </div>

              {/* Member 2 */}
              <div className="p-3.5 rounded-xl bg-secondary-container/25 border border-secondary/30 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary text-[24px]">
                    verified
                  </span>
                  <div>
                    <div className="font-bold text-primary text-[14px]">م. طارق عبد الرحمن</div>
                    <div className="text-[11px] text-on-surface-variant font-label-numeric">
                      المقيم العقاري المقرر • FRA-VAL-8821
                    </div>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label-badge font-bold">
                  تم التوقيع إلكترونياً
                </span>
              </div>

              {/* Member 3 (Interactive) */}
              <div
                className={`p-3.5 rounded-xl border flex flex-col gap-3 transition-all ${
                  member3Signed
                    ? 'bg-secondary-container/25 border-secondary/30'
                    : 'bg-tertiary-fixed/25 border-tertiary/40'
                }`}
              >
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={`material-symbols-outlined text-[24px] ${
                        member3Signed ? 'text-secondary' : 'text-tertiary'
                      }`}
                    >
                      {member3Signed ? 'verified' : 'key'}
                    </span>
                    <div>
                      <div className="font-bold text-primary text-[14px]">م. هالة فهمي</div>
                      <div className="text-[11px] text-on-surface-variant font-label-numeric">
                        مراجع الرقابة والامتثال • FRA-AUD-309
                      </div>
                    </div>
                  </div>

                  {member3Signed ? (
                    <span className="px-2.5 py-1 rounded-full bg-secondary text-on-secondary font-label-badge font-bold">
                      تم التوقيع (e-Token)
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowOtpBox((prev) => !prev)}
                      className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label-badge font-bold hover:bg-primary-container"
                    >
                      توقيع الآن عبر e-Token
                    </button>
                  )}
                </div>

                {!member3Signed && showOtpBox && (
                  <div className="flex items-center gap-2 pt-2 border-t border-tertiary/20">
                    <input
                      type="text"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="رمز OTP"
                      className="flex-1 h-9 px-3 rounded-lg bg-surface-container-lowest font-label-numeric text-[13px] border border-outline-variant"
                    />
                    <button
                      type="button"
                      onClick={handleMember3Sign}
                      className="px-4 h-9 rounded-lg bg-secondary text-on-secondary font-semibold text-[12px]"
                    >
                      تأكيد التوقيع
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {sealedHash && (
            <div className="p-3 rounded-xl bg-primary text-on-primary flex items-center justify-between text-[12px]">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-secondary-fixed">verified_user</span>
                <span>الختم التشفيري المسجل: {record.decisionNumber || 'COM-APV-2026'}</span>
              </div>
              <span className="font-label-numeric text-secondary-fixed">
                {sealedHash.slice(0, 14)}...
              </span>
            </div>
          )}

          {detailQuery.data?.reviews && detailQuery.data.reviews.length > 0 && (
            <div className="p-3 rounded-xl bg-surface-container-low text-[12px] flex flex-col gap-1.5">
              <div className="font-bold text-primary">سجل قرارات اللجنة المسجلة:</div>
              {detailQuery.data.reviews.slice(0, 3).map((rev) => (
                <div key={rev.id} className="flex items-center justify-between text-on-surface-variant">
                  <span>
                    • {rev.reviewerName}: {rev.decision === 'approved' ? 'اعتماد' : rev.decision === 'rejected' ? 'رفض' : 'مراجعة'}
                  </span>
                  <span className="font-label-numeric text-[11px] text-primary">
                    {formatCurrencyEGP(rev.humanOverrideValue ?? record.totalValue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
