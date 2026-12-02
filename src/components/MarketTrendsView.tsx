import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { dataService } from '../lib/dataService';
import { mapZoneDocToHomogeneousZone } from '../lib/valuationMapper';
import { HomogeneousZone, NavRoute } from '../types/valuation';
import { formatNumber } from '../utils/formatters';

interface MarketTrendsViewProps {
  onNavigate: (route: NavRoute) => void;
  onShowToast: (msg: string) => void;
}

const SECTORS = [
  'الكل',
  'سكني متميز',
  'تجاري ومحلات',
  'إداري وعيادات',
  'أراضي بناء',
  'صناعي ومخازن',
];

const HORIZONS = ['6 أشهر', 'سنة واحدة', '3 سنوات', '5 سنوات', 'توقع 2027'];

export const MarketTrendsView: React.FC<MarketTrendsViewProps> = ({
  onNavigate,
  onShowToast,
}) => {
  const [sector, setSector] = useState('الكل');
  const [horizon, setHorizon] = useState('سنة واحدة');
  const [zoneChips, setZoneChips] = useState(['مدينة ناصر', 'حي شرق', 'أخميم الجديدة', 'طهطا']);
  const [tableFilter, setTableFilter] = useState('');

  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: () => dataService.getZones(),
  });

  const recordsQuery = useQuery({
    queryKey: ['market-records'],
    queryFn: () => dataService.getMarketRecords(),
  });

  const zones: HomogeneousZone[] = useMemo(
    () => (zonesQuery.data?.zones ?? []).map(mapZoneDocToHomogeneousZone),
    [zonesQuery.data?.zones]
  );

  const horizonFactor =
    horizon === '6 أشهر'
      ? 0.94
      : horizon === 'سنة واحدة'
      ? 1.0
      : horizon === '3 سنوات'
      ? 1.18
      : horizon === '5 سنوات'
      ? 1.35
      : 1.12;

  const sectorPrice = (z: HomogeneousZone) => {
    const base =
      sector === 'تجاري ومحلات'
        ? z.avgPriceCommercial
        : sector === 'إداري وعيادات'
        ? z.avgPriceAdmin
        : sector === 'أراضي بناء'
        ? z.avgPriceLand
        : sector === 'صناعي ومخازن'
        ? z.avgPriceIndustrial
        : z.avgPriceResidential;
    return Math.round(base * horizonFactor);
  };

  const filteredZones = useMemo(() => {
    return zones.filter((z) =>
      tableFilter.trim()
        ? z.name.includes(tableFilter.trim()) || z.districtLabel.includes(tableFilter.trim())
        : true
    );
  }, [zones, tableFilter]);

  const macroKpis = useMemo(() => {
    if (zones.length === 0) {
      return {
        avgGrowth: '0.0',
        avgLiquidity: 0,
        avgYield: '0.0',
        fastestZone: '—',
        fastestGrowth: '0.0',
        txCount: recordsQuery.data?.records.length ?? 0,
      };
    }
    const avgGrowth = (
      zones.reduce((acc, z) => acc + z.annualGrowth, 0) / zones.length
    ).toFixed(1);
    const avgLiquidity = Math.round(
      zones.reduce((acc, z) => acc + z.liquidityDays, 0) / zones.length
    );
    const avgYield = (
      zones.reduce((acc, z) => acc + z.rentalYield, 0) / zones.length
    ).toFixed(1);
    const fastest = [...zones].sort((a, b) => b.annualGrowth - a.annualGrowth)[0];
    const txCount =
      recordsQuery.data?.records.length ??
      zones.reduce((acc, z) => acc + z.transactionsCount, 0);
    return {
      avgGrowth,
      avgLiquidity,
      avgYield,
      fastestZone: fastest.districtLabel.split(' - ')[0],
      fastestGrowth: fastest.annualGrowth.toFixed(1),
      txCount,
    };
  }, [zones, recordsQuery.data?.records.length]);

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Header & Controls */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col gap-space-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
              تحليلات السوق والاتجاهات السعرية — محافظة سوهاج
            </h1>
            <p className="font-body-md text-on-surface-variant mt-1">
              رصد المؤشرات الكلية، سرعة دوران السيولة، ومصفوفة العائد مقابل النمو عبر النطاقات المتجانسة.
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-container-low p-1 rounded-lg flex-wrap">
            {HORIZONS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setHorizon(h)}
                className={`px-3 py-1.5 rounded-md text-[12px] font-semibold transition-colors ${
                  horizon === h
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-container">
          <div className="flex items-center gap-1.5 flex-wrap">
            {SECTORS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSector(sec)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                  sector === sec
                    ? 'bg-secondary text-on-secondary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {zoneChips.map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container text-primary text-[11px] font-semibold"
              >
                <span>{chip}</span>
                <button
                  type="button"
                  onClick={() =>
                    setZoneChips((prev) => (prev.length > 1 ? prev.filter((c) => c !== chip) : prev))
                  }
                  className="hover:text-error"
                  title="إزالة النطاق"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 5 Macro KPIs */}
      {zonesQuery.isError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold">
          تعذر تحميل مؤشرات النطاقات من الخادم.
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md">
        {[
          {
            label: 'متوسط النمو السنوي بسوهاج',
            value: `+${macroKpis.avgGrowth}%`,
            sub: 'مؤشر النطاقات المتجانسة',
            tone: 'text-secondary',
          },
          {
            label: 'مؤشر السيولة (أيام البيع)',
            value: `${macroKpis.avgLiquidity} يوماً`,
            sub: 'متوسط دورة البيع',
            tone: 'text-primary',
          },
          {
            label: 'متوسط العائد الإيجاري',
            value: `${macroKpis.avgYield}%`,
            sub: 'إجمالي سنوي صافي',
            tone: 'text-secondary',
          },
          {
            label: 'أسرع نطاق نمواً',
            value: macroKpis.fastestZone,
            sub: `+${macroKpis.fastestGrowth}% سنوياً`,
            tone: 'text-tertiary',
          },
          {
            label: 'سجلات السوق الموثقة',
            value: `${formatNumber(macroKpis.txCount)} سجل`,
            sub: 'عبر نطاقات سوهاج',
            tone: 'text-primary',
          },
        ].map((k) => (
          <div key={k.label} className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
            <div className="text-[12px] text-on-surface-variant">{k.label}</div>
            <div className={`mt-2 font-headline-md font-label-numeric font-bold ${k.tone}`}>
              {k.value}
            </div>
            <div className="text-[11px] text-on-surface-variant mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Multi-Zone SVG Trend + Bubble Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-title-md text-[16px] font-bold text-primary">
              مسار وتوقعات سعر المتر ({sector} — أفق {horizon})
            </h2>
            <span className="font-label-badge px-2 py-0.5 rounded bg-surface-container text-primary">
              خط متقطع: توقعات AI
            </span>
          </div>
          <svg className="w-full h-64" viewBox="0 0 640 230">
            <line x1="40" y1="30" x2="610" y2="30" stroke="#e5eeff" strokeDasharray="4 4" />
            <line x1="40" y1="85" x2="610" y2="85" stroke="#e5eeff" strokeDasharray="4 4" />
            <line x1="40" y1="140" x2="610" y2="140" stroke="#e5eeff" strokeDasharray="4 4" />
            <line x1="40" y1="195" x2="610" y2="195" stroke="#cbd5e1" />
            {/* Nasser City */}
            <path d="M 55 110 Q 200 92, 360 72 T 490 54" fill="none" stroke="#006a6a" strokeWidth="3" />
            <path d="M 490 54 Q 550 42, 600 32" fill="none" stroke="#006a6a" strokeWidth="2.5" strokeDasharray="5 4" />
            {/* Sharq */}
            <path d="M 55 142 Q 200 128, 360 112 T 490 96" fill="none" stroke="#00263f" strokeWidth="3" />
            <path d="M 490 96 Q 550 86, 600 76" fill="none" stroke="#00263f" strokeWidth="2.5" strokeDasharray="5 4" />
            {/* Akhmim */}
            <path d="M 55 170 Q 200 155, 360 132 T 490 112" fill="none" stroke="#755b00" strokeWidth="2.5" />
            <path d="M 490 112 Q 550 96, 600 84" fill="none" stroke="#755b00" strokeWidth="2" strokeDasharray="5 4" />
            <g fontSize="10" fill="#42474e">
              <text x="55" y="215">Q1 25</text>
              <text x="200" y="215">Q3 25</text>
              <text x="360" y="215">Q1 26</text>
              <text x="490" y="215">الحالي</text>
              <text x="585" y="215">2027</text>
            </g>
          </svg>
        </div>

        {/* Yield vs Growth Bubble Matrix */}
        <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-title-md text-[16px] font-bold text-primary">
              مصفوفة العائد الإيجاري مقابل النمو الرأسمالي
            </h2>
            <span className="text-[11px] text-on-surface-variant">حجم الدائرة = عدد الصفقات</span>
          </div>
          <svg className="w-full h-64" viewBox="0 0 400 230">
            <line x1="40" y1="20" x2="40" y2="195" stroke="#cbd5e1" />
            <line x1="40" y1="195" x2="380" y2="195" stroke="#cbd5e1" />
            <line x1="40" y1="108" x2="380" y2="108" stroke="#e5eeff" strokeDasharray="3 3" />
            <line x1="210" y1="20" x2="210" y2="195" stroke="#e5eeff" strokeDasharray="3 3" />
            {zones.map((z, idx) => {
              const cx = 75 + (z.annualGrowth - 8) * 24;
              const cy = 190 - (z.rentalYield - 4.5) * 42;
              const r = Math.max(12, Math.min(26, z.transactionsCount / 13));
              return (
                <g key={z.id}>
                  <circle
                    cx={Math.min(350, Math.max(60, cx))}
                    cy={Math.min(175, Math.max(40, cy))}
                    r={r}
                    fill={z.color}
                    fillOpacity="0.22"
                    stroke={z.color}
                    strokeWidth="2"
                  />
                  <text
                    x={Math.min(350, Math.max(60, cx))}
                    y={Math.min(175, Math.max(40, cy)) + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="700"
                    fill="#00263f"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}
            <text x="200" y="218" textAnchor="middle" fontSize="11" fill="#42474e">
              معدل النمو السنوي (%)
            </text>
          </svg>
        </div>
      </div>

      {/* Ranked Zones Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-md bg-surface-container-low flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary">leaderboard</span>
            <h3 className="font-title-md text-[16px] font-bold text-primary">
              تصنيف النطاقات المتجانسة وفق السيولة والعائد ({sector})
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={tableFilter}
              onChange={(e) => setTableFilter(e.target.value)}
              placeholder="تصفية حسب اسم النطاق..."
              className="h-9 px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-[12px]"
            />
            <button
              type="button"
              onClick={() => {
                onShowToast('تم فتح الخريطة التفاعلية لعرض النطاقات.');
                onNavigate('interactive-map');
              }}
              className="h-9 px-3 rounded-lg bg-primary text-on-primary text-[12px] font-semibold"
            >
              عرض على الخريطة
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-[13px]">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-label-badge">
                <th className="p-3">النطاق المتجانس</th>
                <th className="p-3">سعر المتر التقديري</th>
                <th className="p-3">النمو السنوي</th>
                <th className="p-3">العائد الإيجاري</th>
                <th className="p-3">متوسط مدة البيع</th>
                <th className="p-3">مؤشر الطلب / العرض</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {filteredZones.map((z) => (
                <tr key={z.id} className="hover:bg-surface-container-low/50">
                  <td className="p-3">
                    <div className="font-bold text-primary">{z.name}</div>
                    <div className="text-[11px] text-on-surface-variant">{z.code}</div>
                  </td>
                  <td className="p-3 font-label-numeric font-bold text-primary">
                    {formatNumber(sectorPrice(z))} ج.م/م²
                  </td>
                  <td className="p-3 font-label-numeric font-bold text-secondary">
                    +{z.annualGrowth}%
                  </td>
                  <td className="p-3 font-label-numeric">{z.rentalYield}%</td>
                  <td className="p-3 font-label-numeric">{z.liquidityDays} يوماً</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-2 rounded-full bg-surface-container overflow-hidden">
                        <div
                          className="h-full bg-secondary rounded-full"
                          style={{ width: `${z.confidenceBase}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-primary">
                        {z.demandLevel}
                      </span>
                    </div>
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
