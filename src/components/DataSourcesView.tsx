import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { APP_MODE } from '../config';
import { dataService } from '../lib/dataService';
import { formatIsoToArabicTime } from '../lib/valuationMapper';
import { DataSourceFeed, LedgerIngestionRow } from '../types/valuation';
import { formatNumber } from '../utils/formatters';

interface DataSourcesViewProps {
  onShowToast: (msg: string) => void;
}

export const DataSourcesView: React.FC<DataSourcesViewProps> = ({ onShowToast }) => {
  const queryClient = useQueryClient();
  const [streamPaused, setStreamPaused] = useState(false);
  const [selectedFeed, setSelectedFeed] = useState<DataSourceFeed | null>(null);
  const [certSerial, setCertSerial] = useState('SN-FRA-MTLS-2026-9941A');
  const [pingRows, setPingRows] = useState<LedgerIngestionRow[]>([]);

  const sourcesQuery = useQuery({
    queryKey: ['data-sources'],
    queryFn: () => dataService.getDataSources(),
  });

  const feeds: DataSourceFeed[] = useMemo(
    () =>
      (sourcesQuery.data?.dataSources ?? []).map((ds) => ({
        id: ds.id,
        name: ds.name,
        institution: ds.institution,
        protocol: ds.protocol,
        status: ds.status,
        latencyMs: ds.latencyMs,
        slaPct: ds.slaPct,
        recordsToday: ds.recordsToday,
        lastSync: formatIsoToArabicTime(ds.lastSync),
        icon: ds.icon,
        endpoint: ds.endpoint,
      })),
    [sourcesQuery.data?.dataSources]
  );

  const ledger: LedgerIngestionRow[] = useMemo(() => {
    const baseFromFeeds: LedgerIngestionRow[] = feeds.map((f, idx) => ({
      id: `SYNC-${f.id}`,
      timestamp: f.lastSync,
      sourceName: f.name.split(' (')[0],
      payloadType: `تزامن مجدول (${f.protocol})`,
      recordsCount: f.recordsToday,
      latencyMs: f.latencyMs,
      status: f.status === 'متصل' ? 'نجاح' : 'تحذير',
      hashShort: `0x${(9400 + idx * 17).toString(16)}...a4f${idx}`,
    }));
    return [...pingRows, ...baseFromFeeds].slice(0, 10);
  }, [feeds, pingRows]);

  const pingMutation = useMutation({
    mutationFn: (id: string) => dataService.pingDataSource(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['data-sources'] });
      const ds = res.dataSource;
      setPingRows((prev) => [
        {
          id: `PING-${Date.now().toString().slice(-5)}`,
          timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
          sourceName: ds.name.split(' (')[0],
          payloadType: `فحص نبض الاتصال (${ds.protocol})`,
          recordsCount: ds.recordsToday,
          latencyMs: ds.latencyMs,
          status: 'نجاح',
          hashShort: `0x${ds.id.toLowerCase()}`,
        },
        ...prev.slice(0, 5),
      ]);
      onShowToast(`تم اختبار اتصال "${ds.name}" بنجاح (${ds.latencyMs} مللي ثانية).`);
    },
    onError: (err) => {
      onShowToast(err instanceof Error ? err.message : 'تعذر اختبار اتصال مصدر البيانات.');
    },
  });

  const handleTestSingle = (feed: DataSourceFeed) => {
    pingMutation.mutate(feed.id);
  };

  const handlePingAll = async () => {
    for (const feed of feeds) {
      await pingMutation.mutateAsync(feed.id);
    }
    onShowToast(`اكتمل الفحص الشامل لجميع المصادر (${feeds.length}/${feeds.length} متصل).`);
  };

  const handleRotateCert = () => {
    const nextSerial = `SN-FRA-MTLS-2026-${Math.floor(1000 + Math.random() * 8999)}X`;
    setCertSerial(nextSerial);
    onShowToast(`تم تدوير مفاتيح التشفير بنجاح: ${nextSerial}`);
  };

  const avgSla =
    feeds.length > 0
      ? (feeds.reduce((acc, f) => acc + f.slaPct, 0) / feeds.length).toFixed(2)
      : '0.00';
  const avgLatency =
    feeds.length > 0
      ? Math.round(feeds.reduce((acc, f) => acc + f.latencyMs, 0) / feeds.length)
      : 0;
  const totalRecordsToday = feeds.reduce((acc, f) => acc + f.recordsToday, 0);

  return (
    <div className="flex flex-col w-full gap-space-lg pb-space-xl">
      {/* Header */}
      <div className="bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-badge font-bold">
              البوابة السيادية للتكامل والربط اللحظي
            </span>
            {APP_MODE === 'frontend-only' && (
              <span className="px-2.5 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed-variant font-label-badge font-bold">
                مثال توضيحي • بدون ربط شبكي حي
              </span>
            )}
            <span className="font-label-numeric text-[12px] text-secondary font-semibold">
              mTLS 1.3 + AES-256-GCM
            </span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-primary font-bold">
            مصادر البيانات العقارية والتكامل المؤسسي
          </h1>
          <p className="font-body-md text-on-surface-variant mt-1">
            مراقبة تدفقات البيانات المعتمدة من الجهات الحكومية، البنك المركزي، والمطورين العقاريين بمحافظة سوهاج.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={pingMutation.isPending || feeds.length === 0}
            onClick={handlePingAll}
            className="px-4 py-2.5 rounded-lg bg-primary hover:bg-primary-container disabled:opacity-50 text-on-primary font-semibold text-[13px] flex items-center gap-2 shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">bolt</span>
            <span>فحص كافة الروابط (Ping All)</span>
          </button>
          <button
            type="button"
            onClick={() => setStreamPaused((p) => !p)}
            className="px-4 py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[13px] flex items-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">
              {streamPaused ? 'play_arrow' : 'pause'}
            </span>
            <span>{streamPaused ? 'استئناف البث' : 'إيقاف البث مؤقتاً'}</span>
          </button>
        </div>
      </div>

      {sourcesQuery.isError && (
        <div className="p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold">
          تعذر تحميل مصادر البيانات من الخادم.
        </div>
      )}

      {/* 4 SLA / Latency KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        {[
          { label: 'نسبة التوافر العام (SLA)', val: `${avgSla}%`, sub: 'متوسط كافة المصادر', icon: 'verified' },
          { label: 'متوسط زمن الاستجابة', val: `${avgLatency} ms`, sub: 'عبر الشبكة الحكومية', icon: 'speed' },
          { label: 'السجلات المدمجة اليوم', val: formatNumber(totalRecordsToday), sub: 'صفقة وتخصيص ومؤشر', icon: 'database' },
          { label: 'سلامة التشفير والحوكمة', val: '100%', sub: 'توقيع رقمي HMAC-SHA256', icon: 'shield_lock' },
        ].map((k) => (
          <div key={k.label} className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex items-center justify-between">
            <div>
              <div className="text-[12px] text-on-surface-variant">{k.label}</div>
              <div className="font-headline-md font-label-numeric font-bold text-primary mt-1">
                {k.val}
              </div>
              <div className="text-[11px] text-secondary mt-0.5">{k.sub}</div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-low text-primary flex items-center justify-center">
              <span className="material-symbols-outlined">{k.icon}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Institutional Feed Cards */}
      {sourcesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-xl bg-surface-container animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-space-md">
        {feeds.map((feed) => (
          <div
            key={feed.id}
            className="bg-surface-container-lowest rounded-xl p-space-md shadow-sm flex flex-col justify-between gap-3 border border-outline-variant/30"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined">{feed.icon}</span>
                  </div>
                  <div>
                    <h3 className="font-title-md text-[14px] font-bold text-primary leading-snug">
                      {feed.name}
                    </h3>
                    <span className="text-[11px] text-on-surface-variant">{feed.institution}</span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full font-label-badge text-[10px] shrink-0 ${
                    feed.status === 'متصل'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                  }`}
                >
                  {feed.status}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 text-center bg-surface-container-low p-2.5 rounded-lg">
                <div>
                  <div className="text-[10px] text-on-surface-variant">الاستجابة</div>
                  <div className="font-label-numeric font-bold text-primary text-[13px]">
                    {feed.latencyMs} ms
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-on-surface-variant">SLA</div>
                  <div className="font-label-numeric font-bold text-secondary text-[13px]">
                    {feed.slaPct}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-on-surface-variant">اليوم</div>
                  <div className="font-label-numeric font-bold text-primary text-[13px]">
                    {formatNumber(feed.recordsToday)}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-surface-container text-[11px]">
              <span className="font-label-numeric text-on-surface-variant">{feed.protocol}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedFeed(feed)}
                  className="px-2.5 py-1 rounded bg-surface-container text-primary font-semibold hover:bg-surface-container-high"
                >
                  الإعدادات
                </button>
                <button
                  type="button"
                  onClick={() => handleTestSingle(feed)}
                  className="px-2.5 py-1 rounded bg-secondary text-on-secondary font-semibold flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[14px]">bolt</span>
                  <span>فحص</span>
                </button>
              </div>
            </div>
          </div>
        ))}
        </div>
      )}

      {/* Live Stream Ledger + Security Certificate Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
        <div className="lg:col-span-8 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden">
          <div className="p-space-md bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  streamPaused ? 'bg-tertiary' : 'bg-secondary animate-pulse'
                }`}
              />
              <h3 className="font-title-md text-[15px] font-bold text-primary">
                سجل تدفق البيانات اللحظي (Ingestion Ledger)
              </h3>
            </div>
            <span className="text-[11px] font-label-numeric text-on-surface-variant">
              {streamPaused ? 'PAUSED' : 'STREAMING LIVE'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse text-[12px]">
              <thead>
                <tr className="bg-surface-container text-on-surface-variant font-label-badge">
                  <th className="p-3">الوقت</th>
                  <th className="p-3">المصدر</th>
                  <th className="p-3">نوع الحزمة</th>
                  <th className="p-3">السجلات</th>
                  <th className="p-3">الزمن</th>
                  <th className="p-3">التحقق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {ledger.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low/50">
                    <td className="p-3 font-label-numeric text-primary">{row.timestamp}</td>
                    <td className="p-3 font-semibold">{row.sourceName}</td>
                    <td className="p-3 text-on-surface-variant">{row.payloadType}</td>
                    <td className="p-3 font-label-numeric font-bold">{row.recordsCount}</td>
                    <td className="p-3 font-label-numeric">{row.latencyMs} ms</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-label-badge ${
                          row.status === 'نجاح'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-tertiary-fixed text-on-tertiary-fixed-variant'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* mTLS Certificate & Protocol Health */}
        <div className="lg:col-span-4 bg-surface-container-lowest rounded-xl p-space-lg shadow-sm flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-title-md text-[15px] font-bold text-primary mb-2">
              شهادة الربط والتشفير السيادي
            </h3>
            <div className="p-3 rounded-xl bg-primary text-on-primary">
              <div className="text-[11px] text-primary-fixed">الرقم التسلسلي للشهادة (mTLS)</div>
              <div className="font-label-numeric text-[13px] font-bold mt-1 text-secondary-fixed">
                {certSerial}
              </div>
              <div className="text-[11px] text-primary-fixed mt-2">
                صادرة من مركز التصديق الرقمي للهيئة العامة للرقابة المالية
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-2.5 text-[12px]">
              {[
                { name: 'REST / JSON mTLS 1.3', pct: 99 },
                { name: 'OGC WMS Geospatial', pct: 97 },
                { name: 'ISO-20022 Banking Feed', pct: 100 },
              ].map((p) => (
                <div key={p.name}>
                  <div className="flex justify-between mb-1">
                    <span className="font-label-numeric text-primary">{p.name}</span>
                    <span className="font-label-numeric font-bold text-secondary">{p.pct}%</span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: `${p.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRotateCert}
            className="w-full py-2.5 rounded-lg bg-surface-container hover:bg-surface-container-high text-primary font-semibold text-[13px] flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]">autorenew</span>
            <span>تدوير مفاتيح التشفير (Key Rotation)</span>
          </button>
        </div>
      </div>

      {/* Feed Configuration Modal */}
      {selectedFeed && (
        <div className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-xl max-w-md w-full shadow-2xl p-space-lg flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-surface-container pb-2">
              <h4 className="font-title-md text-[16px] font-bold text-primary">
                إعدادات الربط — {selectedFeed.name}
              </h4>
              <button type="button" onClick={() => setSelectedFeed(null)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="text-[12px] flex flex-col gap-2">
              <div>
                <span className="text-on-surface-variant block">نقطة النهاية السيادية:</span>
                <span className="font-label-numeric text-primary bg-surface-container-low p-2 rounded block mt-1">
                  {selectedFeed.endpoint}
                </span>
              </div>
              <div className="flex justify-between p-2 rounded bg-surface-container-low">
                <span>البروتوكول المعتمد:</span>
                <span className="font-label-numeric font-bold">{selectedFeed.protocol}</span>
              </div>
              <div className="flex justify-between p-2 rounded bg-surface-container-low">
                <span>آخر مزامنة ناجحة:</span>
                <span className="font-bold text-secondary">{selectedFeed.lastSync}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  handleTestSingle(selectedFeed);
                  setSelectedFeed(null);
                }}
                className="px-4 py-2 rounded-lg bg-primary text-on-primary text-[13px] font-semibold"
              >
                اختبار وحفظ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
