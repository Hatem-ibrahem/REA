export type NavRoute =
  | 'dashboard'
  | 'new-valuation'
  | 'valuation-history'
  | 'comparables'
  | 'interactive-map'
  | 'market-trends'
  | 'installment-to-pv'
  | 'committee-review'
  | 'data-sources'
  | 'reports'
  | 'apis'
  | 'settings-admin'
  | 'valuation-result'
  | 'low-confidence-result'
  | 'login';

export type AssetCategory =
  | 'سكني'
  | 'تجاري'
  | 'إداري'
  | 'صناعي'
  | 'أراضي'
  | 'فندقي / نيلي';

export type ValuationStatus =
  | 'معتمد رسمياً'
  | 'قيد مراجعة اللجنة'
  | 'مسودة تقييم'
  | 'فحص ميداني تكميلي'
  | 'مؤرشف / ملغى';

export type UserRole =
  | 'محلل تقييم عقاري معتمد'
  | 'مراجع لجنة الرقابة'
  | 'رئيس قطاع التقييم';

export interface UserProfile {
  name: string;
  role: UserRole;
  fraId: string;
  govId: string;
  avatarUrl: string;
}

export interface ValuationRecord {
  id: string;
  timestamp: string;
  title: string;
  subtitle: string;
  location: string;
  zoneKey: 'sharq' | 'nasser' | 'kawthar' | 'akhmim' | 'tahta';
  assetType: AssetCategory;
  purpose: string;
  areaSqm: number;
  pricePerSqm: number;
  totalValue: number;
  minValue: number;
  maxValue: number;
  monthlyRent: number;
  annualYield: number;
  confidence: number;
  status: ValuationStatus;
  decisionNumber?: string;
  methodology: string;
  methodologyNote: string;
  appraiserName: string;
  appraiserFraId: string;
  sha256: string;
  isLowConfidence?: boolean;
  expandedZoneUsed?: boolean;
  address?: string;
  floor?: string;
  finishing?: string;
  weights?: {
    market: number;
    income: number;
    cost: number;
  };
  approaches?: {
    marketValue: number;
    incomeValue: number;
    costValue: number;
  };
}

export interface WizardFormData {
  purpose: string;
  propertyType: 'residential' | 'commercial' | 'admin' | 'land' | 'industrial' | 'hospitality';
  governorate: string;
  district: 'مدينة ناصر' | 'حي شرق' | 'حي الكوثر' | 'أخميم الجديدة' | 'مركز طهطا' | 'أخميم القديمة';
  streetAddress: string;
  areaSqm: number;
  buildingAge: number;
  floorNumber: string;
  finishing: 'سوبر لوكس' | 'لوكس' | 'نصف تشطيب' | 'على الطوب الأحمر';
  facade: 'بحرية رئيسية' | 'قبلية' | 'شرقية نيلية' | 'جانبية / ناصية';
  amenities: string[];
  streetWidth: number;
  utilities: string[];
  nileProximityMeters: number;
  universityProximityKm: number;
  servicesDensity: number;
  useInstallmentPV: boolean;
  installmentGross: number;
  installmentYears: number;
  installmentDiscountRate: number;
  lat: number;
  lng: number;
}

export interface HomogeneousZone {
  id: string;
  code: string;
  name: string;
  districtLabel: string;
  sectorTag: string;
  avgPriceResidential: number;
  avgPriceCommercial: number;
  avgPriceAdmin: number;
  avgPriceLand: number;
  avgPriceIndustrial: number;
  avgPriceHospitality: number;
  annualGrowth: number;
  rentalYield: number;
  demandLevel: 'مرتفع جداً' | 'مرتفع' | 'متوسط' | 'محدود';
  liquidityDays: number;
  transactionsCount: number;
  confidenceBase: number;
  polygonPoints: string;
  labelCoords: { x: number; y: number };
  color: string;
  description: string;
}

export interface ComparableProperty {
  id: string;
  badge: string;
  badgeTone: 'primary' | 'secondary' | 'tertiary';
  title: string;
  source: string;
  date: string;
  district: string;
  zoneKey: string;
  assetType: AssetCategory;
  areaSqm: number;
  rawPrice: number;
  rawPricePerSqm: number;
  adjustedPricePerSqm: number;
  netAdjustmentPct: number;
  distanceKm: number;
  floor: string;
  finishing: string;
  yearBuilt: number;
  verificationScore: number;
  imageUrl: string;
  hedonicMatrix: {
    location: number;
    time: number;
    area: number;
    finishing: number;
    floor: number;
  };
}

export interface DataSourceFeed {
  id: string;
  name: string;
  institution: string;
  protocol: string;
  status: 'متصل' | 'مراقبة' | 'تحديث مجدول';
  latencyMs: number;
  slaPct: number;
  recordsToday: number;
  lastSync: string;
  icon: string;
  endpoint: string;
}

export interface LedgerIngestionRow {
  id: string;
  timestamp: string;
  sourceName: string;
  payloadType: string;
  recordsCount: number;
  latencyMs: number;
  status: 'نجاح' | 'تحذير' | 'مكرر';
  hashShort: string;
}

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  type: 'warning' | 'success' | 'info';
  targetRoute: NavRoute;
  targetValuationId?: string;
  unread: boolean;
}
