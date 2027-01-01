import type { DeliveryZone, DeliveryZonesSettings, PlatformConfig } from '../types/marketplace';

export const DEFAULT_DELIVERY_ZONES: DeliveryZone[] = [
  {
    id: 'pickup',
    label: 'Pickup at Shop',
    districts: 'Collect directly from seller counter',
    feeUgx: 0,
    eta: 'Same day',
    active: true,
  },
  {
    id: 'kampala',
    label: 'Kampala Metro',
    districts: 'Central, Nakawa, Makindye, Rubaga, Kawempe',
    feeUgx: 6000,
    eta: 'Same day',
    active: true,
  },
  {
    id: 'greater-kla',
    label: 'Greater Kampala',
    districts: 'Wakiso, Kira, Nansana, Mukono, Entebbe',
    feeUgx: 10000,
    eta: 'Same day – 1 day',
    active: true,
  },
  {
    id: 'central-east',
    label: 'Central & Busoga',
    districts: 'Jinja, Masaka, Lugazi, Mpigi, Luwero, Iganga',
    feeUgx: 15000,
    eta: '1–2 business days',
    active: true,
  },
  {
    id: 'major-regional',
    label: 'Regional Cities',
    districts: 'Mbarara, Mbale, Hoima, Soroti, Tororo, Fort Portal',
    feeUgx: 18000,
    eta: '1–2 business days',
    active: true,
  },
  {
    id: 'upcountry',
    label: 'Northern & Remote Districts',
    districts: 'Gulu, Lira, Arua, Kasese, Kabale, All other districts',
    feeUgx: 22000,
    eta: '2–4 business days',
    active: true,
  },
];

export const DEFAULT_DELIVERY_SETTINGS: DeliveryZonesSettings = {
  freeThresholdUgx: 300000,
  zones: DEFAULT_DELIVERY_ZONES,
};

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  maintenanceMode: false,
  maintenanceMessage:
    'We are performing quick scheduled improvements. Browsing remains open and checkout will resume shortly.',
  sellerRegistrationOpen: true,
  heroHeadline: 'Modern tech & everyday essentials across Uganda.',
  heroSubheadline:
    'Shop verified electronics, fashion, home & wholesale items priced in UGX with MTN MoMo, Airtel Money, and Cash on Delivery.',
  supportPhone: '0755 576 121',
};

export function computeDeliveryFee(
  subtotalUgx: number,
  zone: DeliveryZone | undefined,
  freeThresholdUgx: number,
): number {
  if (subtotalUgx <= 0) return 0;
  if (!zone) return 10000;
  if (zone.id === 'pickup' || zone.feeUgx === 0) return 0;
  if (freeThresholdUgx > 0 && subtotalUgx >= freeThresholdUgx) return 0;
  return Math.max(0, Math.round(zone.feeUgx));
}
