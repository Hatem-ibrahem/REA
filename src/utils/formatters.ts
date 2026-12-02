export function formatNumber(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatCurrencyEGP(n: number): string {
  return `${Math.round(n).toLocaleString('en-US')} ج.م`;
}

export function calculateValuationFromWizard(form: {
  areaSqm: number;
  district: string;
  finishing: string;
  facade: string;
  floorNumber: string;
  propertyType: string;
  buildingAge: number;
  amenities: string[];
  nileProximityMeters: number;
}): {
  pricePerSqm: number;
  totalValue: number;
  minValue: number;
  maxValue: number;
  monthlyRent: number;
  annualYield: number;
  confidence: number;
  isLowConfidence: boolean;
  zoneKey: 'sharq' | 'nasser' | 'kawthar' | 'akhmim' | 'tahta';
} {
  const districtBaseMap: Record<string, { base: number; zoneKey: 'sharq' | 'nasser' | 'kawthar' | 'akhmim' | 'tahta'; conf: number }> = {
    'مدينة ناصر': { base: 18500, zoneKey: 'nasser', conf: 94 },
    'حي شرق': { base: 11500, zoneKey: 'sharq', conf: 78 },
    'حي الكوثر': { base: 9400, zoneKey: 'kawthar', conf: 46 },
    'أخميم الجديدة': { base: 11200, zoneKey: 'akhmim', conf: 85 },
    'مركز طهطا': { base: 14900, zoneKey: 'tahta', conf: 91 },
    'أخميم القديمة': { base: 10400, zoneKey: 'akhmim', conf: 72 },
  };

  const typeMultMap: Record<string, number> = {
    residential: 1.0,
    commercial: 2.35,
    admin: 1.55,
    land: 0.85,
    industrial: 0.48,
    hospitality: 1.85,
  };

  const finishingMultMap: Record<string, number> = {
    'سوبر لوكس': 1.12,
    'لوكس': 1.0,
    'نصف تشطيب': 0.84,
    'على الطوب الأحمر': 0.72,
  };

  const info = districtBaseMap[form.district] || districtBaseMap['حي شرق'];
  const typeMult = typeMultMap[form.propertyType] || 1.0;
  const finishMult = finishingMultMap[form.finishing] || 1.0;
  const facadeMult = form.facade === 'شرقية نيلية' ? 1.08 : form.facade === 'بحرية رئيسية' ? 1.04 : 0.99;
  const agePenalty = Math.max(0.78, 1 - form.buildingAge * 0.008);
  const amenityBonus = 1 + Math.min(0.08, form.amenities.length * 0.015);
  const nileBonus = form.nileProximityMeters <= 500 ? 1.05 : 1.0;

  const pricePerSqm = Math.round(info.base * typeMult * finishMult * facadeMult * agePenalty * amenityBonus * nileBonus);
  const totalValue = Math.round((pricePerSqm * form.areaSqm) / 1000) * 1000;
  const spread = info.conf < 60 ? 0.181 : 0.065;
  const minValue = Math.round((totalValue * (1 - spread)) / 1000) * 1000;
  const maxValue = Math.round((totalValue * (1 + spread)) / 1000) * 1000;
  const annualYield = form.propertyType === 'commercial' ? 7.4 : form.propertyType === 'industrial' ? 8.2 : 5.4;
  const monthlyRent = Math.round(((totalValue * (annualYield / 100)) / 12) / 100) * 100;

  return {
    pricePerSqm,
    totalValue,
    minValue,
    maxValue,
    monthlyRent,
    annualYield,
    confidence: info.conf,
    isLowConfidence: info.conf < 60,
    zoneKey: info.zoneKey,
  };
}
