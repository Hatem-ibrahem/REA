import { useQuery } from '@tanstack/react-query';
import React, { useEffect, useMemo, useState } from 'react';
import { ASSETS } from '../data/mockData';
import { dataService } from '../lib/dataService';
import { mapZoneDocToHomogeneousZone } from '../lib/valuationMapper';
import { HomogeneousZone, NavRoute } from '../types/valuation';
import { formatNumber } from '../utils/formatters';

interface InteractiveMapViewProps {
  onNavigate: (route: NavRoute) => void;
  onStartValuationInZone: (district: string) => void;
}

type LayerType = 'سكني' | 'تجاري' | 'إداري' | 'أراضي' | 'صناعي' | 'فندقي';
const QUARTERS = ['Q1 2024', 'Q2 2024', 'Q3 2024', 'Q4 2024', 'Q1 2025', 'Q3 2025', 'Q1 2026'];

export const InteractiveMapView: React.FC<InteractiveMapViewProps> = ({
  onNavigate,
  onStartValuationInZone,
}) => {
  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: () => dataService.getZones(),
  });

  const zones: HomogeneousZone[] = useMemo(
    () => (zonesQuery.data?.zones ?? []).map(mapZoneDocToHomogeneousZone),
    [zonesQuery.data?.zones]
  );

  const [layer, setLayer] = useState<LayerType>('سكني');
  const [selectedZoneId, setSelectedZoneId] = useState<string>('');
  const [quarterIdx, setQuarterIdx] = useState(QUARTERS.length - 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [satellite, setSatellite] = useState(false);
  const [searchZone, setSearchZone] = useState('');

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setQuarterIdx((q) => (q + 1) % QUARTERS.length);
    }, 1100);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const timeMultiplier = 0.78 + quarterIdx * 0.036;

  const getZonePrice = (z: HomogeneousZone) => {
    const base =
      layer === 'تجاري'
        ? z.avgPriceCommercial
        : layer === 'إداري'
        ? z.avgPriceAdmin
        : layer === 'أراضي'
        ? z.avgPriceLand
        : layer === 'صناعي'
        ? z.avgPriceIndustrial
        : layer === 'فندقي'
        ? z.avgPriceHospitality
        : z.avgPriceResidential;
    return Math.round((base * timeMultiplier) / 50) * 50;
  };

  const visibleZones = zones.filter((z) =>
    searchZone.trim()
      ? z.name.includes(searchZone.trim()) || z.districtLabel.includes(searchZone.trim())
      : true
  );

  const selectedZone =
    zones.find((z) => z.id === selectedZoneId) || visibleZones[0] || zones[0];

  if (zonesQuery.isLoading) {
    return (
      <div className="flex flex-col w-full gap-space-md pb-space-xl">
        <div className="h-16 rounded-xl bg-surface-container animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
          <div className="lg:col-span-8 h-[480px] rounded-xl bg-surface-container animate-pulse" />
          <div className="lg:col-span-4 h-[480px] rounded-xl bg-surface-container animate-pulse" />
        </div>
      </div>
    );
  }

  if (zonesQuery.isError || !selectedZone) {
    return (
      <div className="p-space-lg rounded-xl bg-error-container text-on-error-container text-[14px] font-semibold flex items-center gap-2">
        <span className="material-symbols-outlined">error</span>
        <span>تعذر تحميل بيانات النطاقات الجيومكانية من الخادم.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-space-md pb-space-xl">
      {/* Top Layer Bar */}
      <div className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="material-symbols-outlined text-primary">layers</span>
          <span className="font-title-md text-[15px] font-bold text-primary ml-2">
            طبقة التسعير الجيومكاني:
          </span>
          {(['سكني', 'تجاري', 'إداري', 'أراضي', 'صناعي', 'فندقي'] as LayerType[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLayer(l)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                layer === l
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">
            search
          </span>
          <input
            type="search"
            value={searchZone}
            onChange={(e) => setSearchZone(e.target.value)}
            placeholder="ابحث عن نطاق أو حوض بسوهاج..."
            className="w-full h-9 pr-9 pl-3 rounded-lg bg-surface-container-low text-[12px]"
          />
        </div>
      </div>

      {/* Main Map + Zone Drawer Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        {/* Interactive GIS Canvas */}
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col gap-3">
          <div className="relative w-full h-[460px] rounded-xl overflow-hidden bg-surface-container-high border border-outline-variant/40">
            <div
              className="absolute inset-0 transition-transform duration-300"
              style={{
                transform: `scale(${zoom})`,
                backgroundImage: `url('${satellite ? ASSETS.dashboardMap : ASSETS.gisMap}')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: satellite ? 'contrast(1.1) saturate(1.15)' : 'none',
              }}
            >
              <div className="absolute inset-0 bg-primary/15" />
              <svg className="w-full h-full" viewBox="0 0 800 450">
                {visibleZones.map((zone) => {
                  const isSel = selectedZone.id === zone.id;
                  return (
                    <g
                      key={zone.id}
                      onClick={() => setSelectedZoneId(zone.id)}
                      className="cursor-pointer"
                    >
                      <polygon
                        points={zone.polygonPoints}
                        fill={zone.color}
                        fillOpacity={isSel ? 0.55 : 0.3}
                        stroke={isSel ? '#ffffff' : zone.color}
                        strokeWidth={isSel ? 3 : 1.5}
                      />
                      <rect
                        x={zone.labelCoords.x - 56}
                        y={zone.labelCoords.y - 20}
                        width="112"
                        height="38"
                        rx="6"
                        fill="#ffffff"
                        fillOpacity="0.94"
                      />
                      <text
                        x={zone.labelCoords.x}
                        y={zone.labelCoords.y - 4}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        fill="#00263f"
                      >
                        {zone.districtLabel.split(' - ')[0]}
                      </text>
                      <text
                        x={zone.labelCoords.x}
                        y={zone.labelCoords.y + 11}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="JetBrains Mono"
                        fontWeight="700"
                        fill="#006a6a"
                      >
                        {formatNumber(getZonePrice(zone))} ج.م
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Map Floating Controls */}
            <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
                className="w-9 h-9 rounded-lg bg-surface-container-lowest/95 shadow flex items-center justify-center text-primary hover:bg-surface-container"
                title="تكبير"
              >
                <span className="material-symbols-outlined text-[20px]">add</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
                className="w-9 h-9 rounded-lg bg-surface-container-lowest/95 shadow flex items-center justify-center text-primary hover:bg-surface-container"
                title="تصغير"
              >
                <span className="material-symbols-outlined text-[20px]">remove</span>
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="w-9 h-9 rounded-lg bg-surface-container-lowest/95 shadow flex items-center justify-center text-primary hover:bg-surface-container"
                title="توسيط سوهاج"
              >
                <span className="material-symbols-outlined text-[20px]">my_location</span>
              </button>
              <button
                type="button"
                onClick={() => setSatellite((s) => !s)}
                className={`w-9 h-9 rounded-lg shadow flex items-center justify-center ${
                  satellite
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest/95 text-primary'
                }`}
                title="تبديل العرض الفضائي"
              >
                <span className="material-symbols-outlined text-[20px]">satellite_alt</span>
              </button>
            </div>

            {/* Legend */}
            <div className="absolute bottom-3 right-3 bg-surface-container-lowest/95 backdrop-blur-sm px-3 py-2 rounded-lg shadow text-[11px] flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-secondary" /> سيولة مرتفعة
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-primary" /> متوازن
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-tertiary" /> قليل الصفقات
              </span>
            </div>
          </div>

          {/* Playable Time Slider Q1 2024 - Q1 2026 */}
          <div className="p-3 rounded-xl bg-surface-container-low flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0"
              title={isPlaying ? 'إيقاف' : 'تشغيل التسلسل الزمني'}
            >
              <span className="material-symbols-outlined text-[20px]">
                {isPlaying ? 'pause' : 'play_arrow'}
              </span>
            </button>
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex justify-between text-[11px] text-on-surface-variant font-label-numeric">
                <span>Q1 2024</span>
                <span className="font-bold text-primary">
                  الفترة المعروضة: {QUARTERS[quarterIdx]}
                </span>
                <span>Q1 2026</span>
              </div>
              <input
                type="range"
                min={0}
                max={QUARTERS.length - 1}
                value={quarterIdx}
                onChange={(e) => setQuarterIdx(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          </div>
        </div>

        {/* Zone Detail Drawer */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-numeric text-[11px] font-bold">
                {selectedZone.code}
              </span>
              <span className="text-[11px] text-on-surface-variant">{selectedZone.sectorTag}</span>
            </div>
            <h2 className="font-headline-sm text-[20px] font-bold text-primary mt-2">
              {selectedZone.name}
            </h2>
            <p className="text-[13px] text-on-surface-variant mt-1 leading-relaxed">
              {selectedZone.description}
            </p>

            <div className="mt-4 p-4 rounded-xl bg-primary text-on-primary">
              <div className="text-[11px] text-primary-fixed">
                متوسط سعر المتر ({layer} — {QUARTERS[quarterIdx]})
              </div>
              <div className="mt-1 font-headline-md font-label-numeric font-bold text-white">
                {formatNumber(getZonePrice(selectedZone))} ج.م/م²
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <div className="p-3 rounded-lg bg-surface-container-low">
                <div className="text-[11px] text-on-surface-variant">النمو السنوي</div>
                <div className="font-label-numeric font-bold text-secondary text-[16px]">
                  +{selectedZone.annualGrowth}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-low">
                <div className="text-[11px] text-on-surface-variant">العائد الإيجاري</div>
                <div className="font-label-numeric font-bold text-primary text-[16px]">
                  {selectedZone.rentalYield}%
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-low">
                <div className="text-[11px] text-on-surface-variant">الصفقات الموثقة</div>
                <div className="font-label-numeric font-bold text-primary text-[16px]">
                  {selectedZone.transactionsCount}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-surface-container-low">
                <div className="text-[11px] text-on-surface-variant">ثقة النموذج</div>
                <div className="font-label-numeric font-bold text-secondary text-[16px]">
                  {selectedZone.confidenceBase}%
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-3 border-t border-surface-container">
            <button
              type="button"
              onClick={() => onStartValuationInZone(selectedZone.districtLabel.split(' - ')[0])}
              className="w-full py-2.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary font-semibold text-[13px] flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add_business</span>
              <span>بدء تقييم في هذا النطاق</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('comparables')}
              className="w-full py-2 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[13px]"
            >
              استعراض عقارات المقارنة بالنطاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
