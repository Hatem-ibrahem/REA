import { useQuery } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { dataService } from '../lib/dataService';
import { mapMarketRecordToComparable } from '../lib/valuationMapper';
import { formatCurrencyEGP, formatNumber } from '../utils/formatters';

interface ComparablesViewProps {
  onShowToast: (msg: string) => void;
}

export const ComparablesView: React.FC<ComparablesViewProps> = ({ onShowToast }) => {
  const [districtFilter, setDistrictFilter] = useState('الكل');
  const [maxDistance, setMaxDistance] = useState(5);
  const [minScore, setMinScore] = useState(70);
  const [searchQuery, setSearchQuery] = useState('');

  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: () => dataService.getZones(),
  });

  const recordsQuery = useQuery({
    queryKey: ['market-records'],
    queryFn: () => dataService.getMarketRecords(),
  });

  const allComparables = useMemo(() => {
    const zoneMap = new Map((zonesQuery.data?.zones ?? []).map((z) => [z.id, z]));
    return (recordsQuery.data?.records ?? []).map((rec, idx) => {
      const z = zoneMap.get(rec.zoneId);
      return mapMarketRecordToComparable(
        rec,
        z?.name || rec.zoneId,
        z?.zoneKey || 'sharq',
        idx
      );
    });
  }, [recordsQuery.data?.records, zonesQuery.data?.zones]);

  const filtered = useMemo(() => {
    return allComparables.filter((c) => {
      if (districtFilter !== 'الكل' && !c.district.includes(districtFilter)) return false;
      if (c.distanceKm > maxDistance) return false;
      if (c.verificationScore < minScore) return false;
      if (searchQuery.trim() && !c.title.includes(searchQuery.trim())) return false;
      return true;
    });
  }, [allComparables, districtFilter, maxDistance, minScore, searchQuery]);

  const stats = useMemo(() => {
    if (filtered.length === 0) {
      return { avg: 0, median: 0, dispersion: 0, avgScore: 0 };
    }
    const prices = filtered.map((c) => c.adjustedPricePerSqm).sort((a, b) => a - b);
    const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
    const median = prices[Math.floor(prices.length / 2)];
    const variance =
      prices.reduce((acc, p) => acc + Math.pow(p - avg, 2), 0) / Math.max(1, prices.length);
    const dispersion = avg > 0 ? Number(((Math.sqrt(variance) / avg) * 100).toFixed(1)) : 0;
    const avgScore = Number(
      (
        filtered.reduce((acc, c) => acc + c.verificationScore, 0) / filtered.length
      ).toFixed(1)
    );
    return { avg, median, dispersion, avgScore };
  }, [filtered]);

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Expanded Search Notice */}
      <div className="bg-surface-container-high rounded-xl p-space-md flex flex-col md:flex-row md:items-center justify-between gap-3 border-r-4 border-secondary">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-surface-container-lowest text-secondary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined">radar</span>
          </div>
          <div>
            <h1 className="font-headline-sm text-[18px] font-bold text-primary">
              مصفوفة العقارات المماثلة والتعديلات الهيدونية (Hedonic Adjustments)
            </h1>
            <p className="text-[12px] text-on-surface-variant">
              تحليل مقارن للوحدات المسجلة بسوهاج مع تسوية فروق الموقع، الزمن، المساحة، التشطيب، والدور.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            recordsQuery.refetch();
            onShowToast('تم تحديث مصفوفة المقارنات من قاعدة البيانات.');
          }}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[12px] font-semibold shrink-0"
        >
          تحديث عينة المثل
        </button>
      </div>

      {recordsQuery.isError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>تعذر تحميل سجلات المقارنات السوقية من الخادم.</span>
        </div>
      )}

      {/* 6 Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'عدد العقارات المماثلة', val: `${filtered.length} عقارات` },
          { label: 'متوسط السعر المعدل', val: `${formatNumber(stats.avg)} ج.م/م²` },
          { label: 'الوسيط السعري', val: `${formatNumber(stats.median)} ج.م/م²` },
          { label: 'الانحراف المعياري', val: `±${stats.dispersion}%` },
          { label: 'نطاق البحث الفعلي', val: `${maxDistance} كم` },
          { label: 'موثوقية التطابق', val: `${stats.avgScore}%` },
        ].map((k) => (
          <div key={k.label} className="bg-surface-container-lowest rounded-xl p-3.5 shadow-xs">
            <div className="text-[11px] text-on-surface-variant">{k.label}</div>
            <div className="font-label-numeric font-bold text-primary text-[15px] mt-1">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Filters Row */}
      <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث في وصف المقارن..."
          className="h-10 px-3 rounded-lg bg-surface-container-low text-[13px]"
        />
        <select
          value={districtFilter}
          onChange={(e) => setDistrictFilter(e.target.value)}
          className="h-10 px-3 rounded-lg bg-surface-container-low text-[13px]"
        >
          <option value="الكل">كل نطاقات سوهاج</option>
          <option value="حي شرق">حي شرق سوهاج</option>
          <option value="مدينة ناصر">مدينة ناصر</option>
          <option value="الكوثر">حي الكوثر</option>
          <option value="أخميم">أخميم الجديدة</option>
          <option value="طهطا">طهطا</option>
        </select>
        <div className="flex items-center gap-2 bg-surface-container-low px-3 rounded-lg h-10">
          <span className="text-[12px] text-on-surface-variant shrink-0">نطاق كم:</span>
          <input
            type="range"
            min={1}
            max={10}
            value={maxDistance}
            onChange={(e) => setMaxDistance(Number(e.target.value))}
            className="flex-1 accent-primary"
          />
          <span className="font-label-numeric text-[12px] font-bold text-primary">{maxDistance}</span>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-low px-3 rounded-lg h-10">
          <span className="text-[12px] text-on-surface-variant shrink-0">دقة التوثيق ≥</span>
          <input
            type="range"
            min={60}
            max={98}
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="flex-1 accent-secondary"
          />
          <span className="font-label-numeric text-[12px] font-bold text-secondary">{minScore}%</span>
        </div>
      </div>

      {recordsQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-md">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-xl bg-surface-container animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-space-md">
        {filtered.slice(0, 3).map((comp) => (
          <div
            key={comp.id}
            className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col justify-between"
          >
            <div>
              <div className="relative h-40 bg-surface-container">
                <img
                  src={comp.imageUrl}
                  alt={comp.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded bg-primary text-on-primary font-label-badge">
                  {comp.badge}
                </span>
                <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-surface-container-lowest/90 text-primary font-label-numeric text-[11px] font-bold">
                  توثيق {comp.verificationScore}%
                </span>
              </div>

              <div className="p-space-md">
                <h3 className="font-title-md text-[15px] font-bold text-primary">{comp.title}</h3>
                <p className="text-[12px] text-on-surface-variant mt-0.5">
                  {comp.source} • {comp.date} • يبعد {comp.distanceKm} كم
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-surface-container-low font-label-numeric text-[12px]">
                  <div>
                    <div className="text-on-surface-variant text-[10px]">السعر الخام</div>
                    <div className="font-bold text-primary">{formatCurrencyEGP(comp.rawPrice)}</div>
                  </div>
                  <div>
                    <div className="text-on-surface-variant text-[10px]">المعدل هيدونياً/م²</div>
                    <div className="font-bold text-secondary">
                      {formatNumber(comp.adjustedPricePerSqm)} ج.م
                    </div>
                  </div>
                </div>

                {/* 5-cell Hedonic Adjustment Matrix */}
                <div className="mt-3">
                  <div className="text-[11px] font-semibold text-primary mb-1.5">
                    مصفوفة التسويات التفصيلية (%)
                  </div>
                  <div className="grid grid-cols-5 gap-1 text-center text-[10px]">
                    {[
                      { label: 'موقع', val: comp.hedonicMatrix.location },
                      { label: 'زمن', val: comp.hedonicMatrix.time },
                      { label: 'مساحة', val: comp.hedonicMatrix.area },
                      { label: 'تشطيب', val: comp.hedonicMatrix.finishing },
                      { label: 'دور', val: comp.hedonicMatrix.floor },
                    ].map((cell) => (
                      <div key={cell.label} className="p-1.5 rounded bg-surface-container-low">
                        <div className="text-on-surface-variant">{cell.label}</div>
                        <div
                          className={`font-label-numeric font-bold ${
                            cell.val > 0
                              ? 'text-secondary'
                              : cell.val < 0
                              ? 'text-error'
                              : 'text-on-surface'
                          }`}
                        >
                          {cell.val > 0 ? `+${cell.val}` : cell.val}%
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="px-space-md py-2.5 bg-surface-container-low flex items-center justify-between text-[12px]">
              <span>صافي التسوية المرجحة:</span>
              <span className="font-label-numeric font-bold text-primary">
                {comp.netAdjustmentPct > 0 ? `+${comp.netAdjustmentPct}%` : `${comp.netAdjustmentPct}%`}
              </span>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Spatial Radius Map + Dispersion Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
          <h3 className="font-title-md text-[15px] font-bold text-primary mb-2">
            التوزيع المكاني للعقارات المماثلة (نطاق {maxDistance} كم)
          </h3>
          <div
            className="relative w-full h-56 rounded-xl overflow-hidden bg-surface-container-high"
            style={{
              backgroundImage: `url('${ASSETS.comparablesMap}')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
              <div className="w-40 h-40 rounded-full border-2 border-dashed border-secondary bg-secondary/10 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-primary ring-4 ring-white" title="العقار محل التقييم" />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 bg-surface-container-lowest rounded-xl p-space-md shadow-sm">
          <h3 className="font-title-md text-[15px] font-bold text-primary mb-2">
            توزيع التشتت السعري للعينة (ج.م/م²)
          </h3>
          <svg className="w-full h-56" viewBox="0 0 420 190">
            {[
              { x: 40, h: 35, label: '10.5K' },
              { x: 105, h: 70, label: '11.0K' },
              { x: 170, h: 125, label: '11.5K', active: true },
              { x: 235, h: 80, label: '12.0K' },
              { x: 300, h: 40, label: '12.5K' },
            ].map((bar) => (
              <g key={bar.label}>
                <rect
                  x={bar.x}
                  y={155 - bar.h}
                  width="46"
                  height={bar.h}
                  rx="6"
                  fill={bar.active ? '#006a6a' : '#cee5ff'}
                />
                <text
                  x={bar.x + 23}
                  y="175"
                  textAnchor="middle"
                  fontSize="11"
                  fontFamily="JetBrains Mono"
                  fill="#42474e"
                >
                  {bar.label}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* Side-by-Side Spec Audit Comparison Table */}
      <div className="bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
        <div className="p-space-md bg-surface-container-low font-title-md text-[15px] font-bold text-primary">
          جدول المقارنة الهندسية والمواصفات جنباً إلى جنب
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-[13px]">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant font-label-badge">
                <th className="p-3">المعرف</th>
                <th className="p-3">المساحة</th>
                <th className="p-3">الدور</th>
                <th className="p-3">التشطيب</th>
                <th className="p-3">سنة البناء</th>
                <th className="p-3">سعر المتر الخام</th>
                <th className="p-3">المعدل هيدونياً</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-surface-container-low/50">
                  <td className="p-3 font-label-numeric font-bold text-primary">{c.id}</td>
                  <td className="p-3 font-label-numeric">{c.areaSqm} م²</td>
                  <td className="p-3">{c.floor}</td>
                  <td className="p-3">{c.finishing}</td>
                  <td className="p-3 font-label-numeric">{c.yearBuilt}</td>
                  <td className="p-3 font-label-numeric">{formatNumber(c.rawPricePerSqm)} ج.م</td>
                  <td className="p-3 font-label-numeric font-bold text-secondary">
                    {formatNumber(c.adjustedPricePerSqm)} ج.م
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
