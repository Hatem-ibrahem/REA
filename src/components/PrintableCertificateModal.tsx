import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ASSETS } from '../data/mockData';
import { dataService } from '../lib/dataService';
import { formatIsoToArabicTime } from '../lib/valuationMapper';
import { ValuationRecord } from '../types/valuation';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface PrintableCertificateModalProps {
  record: ValuationRecord | null;
  mode: 'certificate' | 'audit' | 'standards' | null;
  onClose: () => void;
}

export const PrintableCertificateModal: React.FC<PrintableCertificateModalProps> = ({
  record,
  mode,
  onClose,
}) => {
  const detailQuery = useQuery({
    queryKey: ['valuation', record?.id],
    queryFn: () => dataService.getValuationDetail(record!.id),
    enabled: Boolean(record?.id && mode === 'audit'),
  });

  if (!mode) return null;

  if (mode === 'standards') {
    return (
      <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-surface-container-lowest rounded-xl max-w-2xl w-full shadow-2xl border border-outline-variant overflow-hidden">
          <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-tertiary-fixed">gavel</span>
              <h3 className="font-headline-sm text-[18px] font-bold">
                ضوابط الدليل الوطني للتقييم العقاري — قرار 191 لسنة 2026
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded hover:bg-primary-container transition-colors"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <div className="p-space-lg flex flex-col gap-3 text-body-md text-on-surface">
            <div className="p-3 rounded-lg bg-surface-container-low border-r-4 border-secondary">
              <div className="font-bold text-primary">المادة 4 — الأوزان المرجعية للأساليب الثلاثة</div>
              <p className="text-[13px] text-on-surface-variant mt-1">
                يلتزم المحلل العقاري بتطبيق أسلوب المقارنة السوقية بحد أدنى 50% للأصول السكنية ذات السيولة، مع موازنته برسملة الدخل والتكلفة الإحلالية المهلكة.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low border-r-4 border-tertiary">
              <div className="font-bold text-primary">المادة 8 — عتبة الموثوقية والتوسع المكاني</div>
              <p className="text-[13px] text-on-surface-variant mt-1">
                في حال انخفاض معامل الموثوقية الخوارزمية عن 60% أو تجاوز التشتت السعري ±12%، يُحظر إصدار اعتماد آلي ويُحال الملف إلزامياً إلى اللجنة الفنية والمعاينة الميدانية.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low border-r-4 border-primary">
              <div className="font-bold text-primary">المادة 12 — التوقيع الإلكتروني والتوثيق التشفيري</div>
              <p className="text-[13px] text-on-surface-variant mt-1">
                تُختم كافة التقارير النهائية بثلاثة توقيعات إلكترونية معتمدة (e-Token PKI) وتُحفظ بصمتها التشفيرية SHA-256 بالوديعة الرقمية للهيئة العامة للرقابة المالية.
              </p>
            </div>
          </div>
          <div className="px-space-lg py-3 bg-surface-container-low flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-primary text-on-primary font-semibold text-body-sm"
            >
              إغلاق الدليل
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!record) return null;

  if (mode === 'audit') {
    const auditItems =
      detailQuery.data?.auditLogs && detailQuery.data.auditLogs.length > 0
        ? detailQuery.data.auditLogs.map((a) => ({
            step: `${a.method} ${a.path}`,
            time: formatIsoToArabicTime(a.timestamp),
            actor: `${a.actorEmail} (${a.actorRole})`,
          }))
        : [
            {
              step: '1. إنشاء وحساب نموذج التقييم العقاري',
              time: record.timestamp,
              actor: `الخوارزمية الهجينة (${record.confidence}% ثقة)`,
            },
            {
              step: '2. المراجعة المهنية والتوثيق',
              time: record.timestamp,
              actor: `${record.appraiserName} (${record.appraiserFraId})`,
            },
          ];

    return (
      <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-surface-container-lowest rounded-xl max-w-2xl w-full shadow-2xl border border-outline-variant overflow-hidden">
          <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary-fixed">fingerprint</span>
              <h3 className="font-headline-sm text-[18px] font-bold">
                سجل التدقيق التشفيري (Audit Trail) — {record.id}
              </h3>
            </div>
            <button type="button" onClick={onClose} className="p-1 rounded hover:bg-primary-container">
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
          <div className="p-space-lg flex flex-col gap-4">
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant mb-1">البصمة التشفيرية (SHA-256)</div>
              <div className="font-label-numeric text-[12px] text-primary break-all bg-surface-container-lowest p-2 rounded border border-outline-variant/40">
                {record.sha256}
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              {auditItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between p-3 rounded-lg bg-surface-container-low"
                >
                  <div>
                    <div className="font-semibold text-primary text-[13px]">{item.step}</div>
                    <div className="text-[12px] text-on-surface-variant">{item.actor}</div>
                  </div>
                  <span className="font-label-numeric text-[11px] text-secondary font-semibold">
                    {item.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="px-space-lg py-3 bg-surface-container-low flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold text-body-sm"
            >
              تم التحقق
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-primary/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-surface-container-lowest rounded-xl max-w-3xl w-full shadow-2xl border border-outline-variant overflow-hidden my-auto">
        <div className="bg-primary text-on-primary px-space-lg py-space-md flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-secondary-fixed">picture_as_pdf</span>
            <h3 className="font-headline-sm text-[18px] font-bold">
              معاينة شهادة التقييم العقاري الرسمية — {record.id}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-primary-container">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-space-lg flex flex-col gap-4">
          <div className="flex items-center justify-between border-b-2 border-primary pb-4">
            <div className="flex items-center gap-3">
              <img
                src={ASSETS.logo}
                alt="شعار عقاري"
                referrerPolicy="no-referrer"
                className="w-12 h-12 object-contain rounded bg-surface-container-low p-1"
              />
              <div>
                <h4 className="font-headline-sm font-bold text-primary">
                  شهادة تقدير عقاري استرشادية
                </h4>
                <p className="text-[12px] text-on-surface-variant">
                  جمهورية مصر العربية • منظومة عقاري Intelligence • قرار 191 / 2026
                </p>
              </div>
            </div>
            <div className="text-left">
              <div className="font-label-numeric font-bold text-primary text-[15px]">{record.id}</div>
              <div className="text-[11px] text-on-surface-variant">{record.timestamp}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-surface-container-low p-4 rounded-xl">
            <div>
              <div className="text-[11px] text-on-surface-variant">بيان الأصل العقاري</div>
              <div className="font-bold text-primary text-[14px]">{record.title}</div>
              <div className="text-[12px] text-on-surface-variant mt-0.5">{record.location}</div>
            </div>
            <div className="flex flex-col md:items-end">
              <div className="text-[11px] text-on-surface-variant">القيمة السوقية المقدرة</div>
              <div className="font-headline-md font-bold text-primary font-label-numeric">
                {formatCurrencyEGP(record.totalValue)}
              </div>
              <div className="text-[12px] text-secondary font-label-numeric font-semibold">
                {formatNumber(record.pricePerSqm)} ج.م/م² • المساحة {formatNumber(record.areaSqm)} م²
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">معامل الموثوقية</div>
              <div className="font-label-numeric font-bold text-primary text-[18px]">
                {record.confidence}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">المنهجية المرجعية</div>
              <div className="font-bold text-primary text-[13px] mt-1">{record.methodology}</div>
            </div>
            <div className="p-3 rounded-lg bg-surface-container-low">
              <div className="text-[11px] text-on-surface-variant">الحالة الرقابية</div>
              <div className="font-bold text-secondary text-[13px] mt-1">{record.status}</div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-tertiary-container/10 border-r-4 border-tertiary text-[12px] text-on-tertiary-container">
            إخلاء مسؤولية قانوني: تقدير استرشادي ذكي – يخضع للمراجعة والاعتماد البشري وفقاً لأحكام قرار مجلس إدارة الهيئة العامة للرقابة المالية رقم 191 لسنة 2026.
          </div>

          <div className="flex items-center justify-between text-[11px] text-on-surface-variant pt-2 border-t border-surface-container">
            <span>المقيم المسؤول: {record.appraiserName} ({record.appraiserFraId})</span>
            <span className="font-label-numeric">SHA-256: {record.sha256.slice(0, 18)}...</span>
          </div>
        </div>

        <div className="px-space-lg py-3 bg-surface-container-low flex items-center justify-end gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-secondary text-on-secondary font-semibold text-body-sm flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">print</span>
            <span>طباعة / حفظ كـ PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-surface-container text-on-surface font-semibold text-body-sm"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
