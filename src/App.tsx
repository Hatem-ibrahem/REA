import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import type { UserRoleCode } from '../shared/types';
import { CommitteeReviewView } from './components/CommitteeReviewView';
import { ComparablesView } from './components/ComparablesView';
import { DashboardView } from './components/DashboardView';
import { DataSourcesView } from './components/DataSourcesView';
import { InstallmentPVView } from './components/InstallmentPVView';
import { InteractiveMapView } from './components/InteractiveMapView';
import { LayoutShell } from './components/LayoutShell';
import { LowConfidenceView } from './components/LowConfidenceView';
import { MarketTrendsView } from './components/MarketTrendsView';
import { NewValuationWizardView } from './components/NewValuationWizardView';
import { PrintableCertificateModal } from './components/PrintableCertificateModal';
import {
  ApisView,
  LoginView,
  ReportsView,
  SettingsAdminView,
} from './components/SecondaryViews';
import { ValuationHistoryView } from './components/ValuationHistoryView';
import { ValuationResultView } from './components/ValuationResultView';
import { useAuth } from './context/AuthContext';
import { ASSETS } from './data/mockData';
import { dataService } from './lib/dataService';
import {
  type EnrichedValuationRecord,
  mapNotificationDoc,
  mapUserDocToProfile,
  mapValuationDocToRecord,
} from './lib/valuationMapper';
import {
  NavRoute,
  UserProfile,
  ValuationRecord,
  WizardFormData,
} from './types/valuation';

const ROLE_ALLOWED_ROUTES: Record<NavRoute, UserRoleCode[]> = {
  login: ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  dashboard: ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  'new-valuation': ['analyst', 'reviewer', 'manager', 'admin'],
  'valuation-result': ['analyst', 'reviewer', 'manager', 'admin'],
  'low-confidence-result': ['analyst', 'reviewer', 'manager', 'admin'],
  'valuation-history': ['analyst', 'reviewer', 'manager', 'admin'],
  comparables: ['analyst', 'reviewer', 'manager', 'admin'],
  'interactive-map': ['analyst', 'reviewer', 'manager', 'admin'],
  'market-trends': ['analyst', 'reviewer', 'manager', 'admin'],
  'installment-to-pv': ['analyst', 'reviewer', 'manager', 'admin'],
  'committee-review': ['reviewer', 'manager', 'admin'],
  'data-sources': ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
  reports: ['analyst', 'reviewer', 'manager', 'admin'],
  apis: ['admin', 'integrator', 'manager'],
  'settings-admin': ['analyst', 'reviewer', 'manager', 'admin', 'integrator'],
};

export default function App() {
  const queryClient = useQueryClient();
  const {
    authUser,
    loading: authLoading,
    error: authError,
    demoMode,
    demoRole,
    switchDemoRole,
    signOutUser,
  } = useAuth();

  const [activeRoute, setActiveRoute] = useState<NavRoute>('dashboard');
  const [selectedValuationId, setSelectedValuationId] = useState<string>('VAL-EG-2026-0419');
  const [committeeValuationId, setCommitteeValuationId] = useState<string>('VAL-EG-2026-0842');
  const [searchQuery, setSearchQuery] = useState('');
  const [wizardDraft, setWizardDraft] = useState<Partial<WizardFormData> | undefined>(undefined);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    mode: 'certificate' | 'audit' | 'standards' | null;
    record: ValuationRecord | null;
  }>({ mode: null, record: null });

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((current) => (current === msg ? null : current));
    }, 4200);
  };

  const roleCode: UserRoleCode = authUser?.role ?? 'analyst';

  const valuationsQuery = useQuery({
    queryKey: ['valuations', authUser?.uid, roleCode],
    queryFn: () => dataService.getValuations(),
    enabled: Boolean(authUser),
  });

  const zonesQuery = useQuery({
    queryKey: ['zones'],
    queryFn: () => dataService.getZones(),
    enabled: Boolean(authUser),
  });

  const alertsQuery = useQuery({
    queryKey: ['market-alerts'],
    queryFn: () => dataService.getMarketAlerts(),
    enabled: Boolean(authUser),
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications', authUser?.uid, roleCode],
    queryFn: () => dataService.getNotifications(),
    enabled: Boolean(authUser),
  });

  const valuations: EnrichedValuationRecord[] = useMemo(
    () => (valuationsQuery.data?.valuations ?? []).map(mapValuationDocToRecord),
    [valuationsQuery.data?.valuations]
  );

  const zones = zonesQuery.data?.zones ?? [];
  const alerts = alertsQuery.data?.alerts ?? [];
  const notifications = useMemo(
    () => (notificationsQuery.data?.notifications ?? []).map(mapNotificationDoc),
    [notificationsQuery.data?.notifications]
  );

  const user: UserProfile = useMemo(() => {
    if (authUser) return mapUserDocToProfile(authUser);
    return {
      name: 'مستخدم المنظومة',
      role: 'محلل تقييم عقاري معتمد',
      fraId: 'FRA-GUEST',
      govId: '-',
      avatarUrl: ASSETS.avatar,
    };
  }, [authUser]);

  const isDemoData = Boolean(
    valuationsQuery.data?.isDemo ?? zonesQuery.data?.isDemo ?? true
  );

  const handleNavigate = (route: NavRoute, valuationId?: string) => {
    if (route !== 'login' && !ROLE_ALLOWED_ROUTES[route]?.includes(roleCode)) {
      showToast('هذه الشاشة غير متاحة لصلاحية دورك الوظيفي الحالي.');
      return;
    }
    if (valuationId) {
      if (route === 'committee-review') {
        setCommitteeValuationId(valuationId);
      } else {
        setSelectedValuationId(valuationId);
      }
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedRecord = useMemo(
    () => valuations.find((v) => v.id === selectedValuationId) ?? valuations[0],
    [valuations, selectedValuationId]
  );

  const committeeRecord = useMemo(
    () =>
      valuations.find((v) => v.id === committeeValuationId) ??
      valuations.find((v) => v.status === 'قيد مراجعة اللجنة') ??
      valuations[0],
    [valuations, committeeValuationId]
  );

  const lowConfidenceRecord = useMemo(
    () =>
      valuations.find(
        (v) => v.id === selectedValuationId && (v.isLowConfidence || v.confidence < 60)
      ) ??
      valuations.find((v) => v.isLowConfidence || v.confidence < 60) ??
      valuations[0],
    [valuations, selectedValuationId]
  );

  const sendToCommitteeMutation = useMutation({
    mutationFn: (id: string) => dataService.patchValuation(id, { status: 'under_review' }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: ['valuations'] });
      void queryClient.invalidateQueries({ queryKey: ['valuation', res.valuation.id] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setCommitteeValuationId(res.valuation.id);
      if (ROLE_ALLOWED_ROUTES['committee-review'].includes(roleCode)) {
        setActiveRoute('committee-review');
      }
      showToast(`تمت إحالة التقييم ${res.valuation.id} إلى اللجنة الفنية العليا للمراجعة والاعتماد.`);
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'تعذر إحالة التقييم للجنة.');
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      decision: 'approved' | 'rejected' | 'needs_revision';
      finalValue: number;
      notes: string;
      weights?: { market: number; income: number; cost: number };
    }) =>
      dataService.reviewValuation(payload.id, {
        decision: payload.decision,
        comment: payload.notes,
        humanOverrideValue: payload.finalValue,
        justification: payload.notes,
        weights: payload.weights,
      }),
    onSuccess: (res, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['valuations'] });
      void queryClient.invalidateQueries({ queryKey: ['valuation', vars.id] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast(
        vars.decision === 'approved'
          ? `تم اعتماد القرار وإصدار الشهادة الرقمية المختومة للملف ${res.valuation.id}.`
          : `تم تسجيل قرار اللجنة (${vars.decision}) للملف ${res.valuation.id}.`
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'تعذر تسجيل قرار اللجنة.');
    },
  });

  const deleteDraftMutation = useMutation({
    mutationFn: (id: string) => dataService.deleteValuation(id),
    onSuccess: (_res, id) => {
      void queryClient.invalidateQueries({ queryKey: ['valuations'] });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      showToast(`تم حذف مسودة التقييم ${id} بنجاح.`);
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'تعذر حذف المسودة.');
    },
  });

  const markNotificationsMutation = useMutation({
    mutationFn: () => dataService.markNotificationsRead(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  const handleCompleteWizard = (newRecord: ValuationRecord, isDraft?: boolean) => {
    void queryClient.invalidateQueries({ queryKey: ['valuations'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    setSelectedValuationId(newRecord.id);
    setWizardDraft(undefined);
    if (isDraft) {
      setActiveRoute('valuation-history');
      showToast(`تم حفظ مسودة التقييم ${newRecord.id} في السجل.`);
      return;
    }
    if (newRecord.isLowConfidence || newRecord.confidence < 60) {
      setActiveRoute('low-confidence-result');
      showToast(`تنبيه المادة 8: تم توجيه الملف ${newRecord.id} للمراجعة الإلزامية.`);
    } else {
      setActiveRoute('valuation-result');
      showToast(`تم حساب القيمة الاسترشادية للملف ${newRecord.id} بنجاح.`);
    }
  };

  const handleSearchSubmit = () => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const match = valuations.find(
      (v) =>
        v.id.toLowerCase().includes(q) ||
        v.title.toLowerCase().includes(q) ||
        v.location.toLowerCase().includes(q)
    );
    if (match) {
      setSelectedValuationId(match.id);
      if (match.isLowConfidence || match.confidence < 60) {
        setActiveRoute('low-confidence-result');
      } else {
        setActiveRoute('valuation-result');
      }
      showToast(`تم فتح التقييم المطابق: ${match.id}`);
    } else {
      setActiveRoute('valuation-history');
      showToast(`عرض سجل التقييمات للبحث عن: "${searchQuery}"`);
    }
  };

  const handleApplyPVToWizard = (gross: number, years: number, discountRate: number) => {
    setWizardDraft({
      useInstallmentPV: true,
      installmentGross: gross,
      installmentYears: years,
      installmentDiscountRate: discountRate,
    });
    setActiveRoute('new-valuation');
    showToast('تم ترحيل معطيات التقسيط والخصم إلى معالج التقييم الجديد.');
  };

  const handleStartValuationInZone = (districtName: string) => {
    const validDistricts: WizardFormData['district'][] = [
      'مدينة ناصر',
      'حي شرق',
      'حي الكوثر',
      'أخميم الجديدة',
      'مركز طهطا',
    ];
    const matched = validDistricts.find(
      (d) => districtName.includes(d) || d.includes(districtName)
    );
    setWizardDraft({ district: matched || 'مدينة ناصر' });
    setActiveRoute('new-valuation');
    showToast(`تم تهيئة معالج التقييم لنطاق: ${matched || districtName}`);
  };

  const handleRefreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['valuations'] });
    void queryClient.invalidateQueries({ queryKey: ['zones'] });
    void queryClient.invalidateQueries({ queryKey: ['market-alerts'] });
    void queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };

  if (authLoading) {
    return (
      <div
        className="min-h-screen bg-surface flex flex-col items-center justify-center gap-4 p-6 text-center"
        dir="rtl"
      >
        <div className="w-12 h-12 rounded-xl bg-primary text-on-primary flex items-center justify-center animate-pulse shadow-md">
          <span className="material-symbols-outlined text-[26px]">account_balance</span>
        </div>
        <div className="font-headline-sm text-primary font-bold">
          جاري التحقق من الجلسة السيادية وتهيئة منظومة عقاري...
        </div>
        <div className="w-56 h-2 rounded-full bg-surface-container overflow-hidden">
          <div className="h-full w-1/2 bg-secondary animate-pulse rounded-full" />
        </div>
      </div>
    );
  }

  if (!authUser || activeRoute === 'login') {
    return (
      <>
        {authError && (
          <div
            className="fixed top-4 right-4 left-4 max-w-md mx-auto z-50 p-3 rounded-xl bg-error-container text-on-error-container text-[13px] font-semibold text-center shadow-lg"
            dir="rtl"
          >
            {authError}
          </div>
        )}
        <LoginView
          currentUser={user}
          onLoginSuccess={() => setActiveRoute('dashboard')}
          onOpenStandardsModal={() => setModalState({ mode: 'standards', record: null })}
          onShowToast={showToast}
        />
        <PrintableCertificateModal
          record={modalState.record}
          mode={modalState.mode}
          onClose={() => setModalState({ mode: null, record: null })}
        />
        {toastMsg && (
          <div
            dir="rtl"
            className="fixed bottom-5 left-5 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-[13px] font-semibold"
          >
            <span className="material-symbols-outlined text-secondary-fixed text-[18px]">
              check_circle
            </span>
            <span>{toastMsg}</span>
          </div>
        )}
      </>
    );
  }

  const effectiveRoute: NavRoute = ROLE_ALLOWED_ROUTES[activeRoute]?.includes(roleCode)
    ? activeRoute
    : 'dashboard';

  const renderRecordSkeletonOrEmpty = (routeLabel: string) => {
    if (valuationsQuery.isLoading) {
      return (
        <div className="flex flex-col gap-space-md">
          <div className="h-24 rounded-xl bg-surface-container-low animate-pulse" />
          <div className="h-64 rounded-xl bg-surface-container-low animate-pulse" />
        </div>
      );
    }
    return (
      <div className="bg-surface-container-lowest rounded-xl p-space-xl text-center shadow-sm flex flex-col items-center gap-3">
        <span className="material-symbols-outlined text-[42px] text-primary">inventory_2</span>
        <h2 className="font-headline-sm text-primary font-bold">
          لا توجد ملفات تقييم متاحة لعرض {routeLabel}
        </h2>
        <button
          type="button"
          onClick={() => handleNavigate('new-valuation')}
          className="px-4 py-2 rounded-lg bg-primary text-on-primary font-semibold text-[13px]"
        >
          بدء تقييم عقاري جديد
        </button>
      </div>
    );
  };

  return (
    <>
      <LayoutShell
        activeRoute={effectiveRoute}
        onNavigate={handleNavigate}
        user={user}
        roleCode={roleCode}
        demoMode={demoMode}
        demoRole={demoRole}
        onSwitchDemoRole={(nextRole) => {
          void switchDemoRole(nextRole).then(() => {
            showToast(`تم تبديل دور العرض التجريبي إلى: ${nextRole}`);
          });
        }}
        isDemoData={isDemoData}
        onSignOut={() => {
          void signOutUser().then(() => {
            setActiveRoute('login');
          });
        }}
        notifications={notifications}
        onMarkAllRead={() => markNotificationsMutation.mutate()}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onOpenStandardsModal={() => setModalState({ mode: 'standards', record: null })}
      >
        {effectiveRoute === 'dashboard' && (
          <DashboardView
            valuations={valuations}
            zones={zones}
            alerts={alerts}
            userName={user.name}
            isLoading={valuationsQuery.isLoading || zonesQuery.isLoading}
            hasError={valuationsQuery.isError || zonesQuery.isError}
            onRefresh={handleRefreshAll}
            onNavigate={handleNavigate}
            onOpenCertificate={(rec) => setModalState({ mode: 'certificate', record: rec })}
            onExportSummary={() => {
              if (valuations[0]) {
                setModalState({ mode: 'certificate', record: valuations[0] });
              } else {
                showToast('لا توجد تقارير متاحة للتصدير حالياً.');
              }
            }}
            onShowToast={showToast}
          />
        )}

        {effectiveRoute === 'new-valuation' && (
          <NewValuationWizardView
            initialDraft={wizardDraft}
            onCompleteValuation={handleCompleteWizard}
            onShowToast={showToast}
          />
        )}

        {effectiveRoute === 'valuation-result' &&
          (selectedRecord ? (
            <ValuationResultView
              record={selectedRecord}
              onNavigate={handleNavigate}
              onSendToCommittee={(id) => sendToCommitteeMutation.mutate(id)}
              onOpenCertificate={(rec) => setModalState({ mode: 'certificate', record: rec })}
              onOpenStandardsModal={() => setModalState({ mode: 'standards', record: null })}
            />
          ) : (
            renderRecordSkeletonOrEmpty('نتيجة التقييم')
          ))}

        {effectiveRoute === 'low-confidence-result' &&
          (lowConfidenceRecord ? (
            <LowConfidenceView
              record={lowConfidenceRecord}
              onNavigate={handleNavigate}
              onSendToCommittee={(id) => sendToCommitteeMutation.mutate(id)}
              onShowToast={showToast}
            />
          ) : (
            renderRecordSkeletonOrEmpty('تقرير الموثوقية المنخفضة')
          ))}

        {effectiveRoute === 'valuation-history' && (
          <ValuationHistoryView
            valuations={valuations}
            isLoading={valuationsQuery.isLoading}
            hasError={valuationsQuery.isError}
            onDeleteDraft={(id) => deleteDraftMutation.mutate(id)}
            onNavigate={handleNavigate}
            onOpenCertificate={(rec) => setModalState({ mode: 'certificate', record: rec })}
            onOpenAuditTrail={(rec) => setModalState({ mode: 'audit', record: rec })}
            onOpenStandardsModal={() => setModalState({ mode: 'standards', record: null })}
            onShowToast={showToast}
          />
        )}

        {effectiveRoute === 'comparables' && <ComparablesView onShowToast={showToast} />}

        {effectiveRoute === 'interactive-map' && (
          <InteractiveMapView
            onNavigate={handleNavigate}
            onStartValuationInZone={handleStartValuationInZone}
          />
        )}

        {effectiveRoute === 'market-trends' && (
          <MarketTrendsView onNavigate={handleNavigate} onShowToast={showToast} />
        )}

        {effectiveRoute === 'installment-to-pv' && (
          <InstallmentPVView
            onApplyPVToWizard={handleApplyPVToWizard}
            onNavigate={handleNavigate}
            onShowToast={showToast}
          />
        )}

        {effectiveRoute === 'committee-review' &&
          (committeeRecord ? (
            <CommitteeReviewView
              record={committeeRecord}
              roleCode={roleCode}
              isSubmitting={reviewMutation.isPending}
              onCertifyValuation={(id, finalValue, notes, decision = 'approved', weights) =>
                reviewMutation.mutate({
                  id,
                  decision,
                  finalValue,
                  notes,
                  weights,
                })
              }
              onOpenCertificate={(rec) => setModalState({ mode: 'certificate', record: rec })}
              onShowToast={showToast}
            />
          ) : (
            renderRecordSkeletonOrEmpty('مراجعة اللجنة')
          ))}

        {effectiveRoute === 'data-sources' && <DataSourcesView onShowToast={showToast} />}

        {effectiveRoute === 'reports' && (
          <ReportsView
            valuations={valuations}
            onOpenCertificate={(rec) => setModalState({ mode: 'certificate', record: rec })}
            onShowToast={showToast}
          />
        )}

        {effectiveRoute === 'apis' && <ApisView onShowToast={showToast} />}

        {effectiveRoute === 'settings-admin' && (
          <SettingsAdminView user={user} onShowToast={showToast} />
        )}
      </LayoutShell>

      <PrintableCertificateModal
        record={modalState.record}
        mode={modalState.mode}
        onClose={() => setModalState({ mode: null, record: null })}
      />

      {toastMsg && (
        <div
          dir="rtl"
          className="fixed bottom-5 left-5 z-50 bg-primary text-on-primary px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 text-[13px] font-semibold no-print"
        >
          <span className="material-symbols-outlined text-secondary-fixed text-[18px]">
            check_circle
          </span>
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
}
