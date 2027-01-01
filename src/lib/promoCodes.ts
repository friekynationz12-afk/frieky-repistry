import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { PromoCode } from '../types/marketplace';
import { db } from './firebase';

export const PROMO_CODE_PATTERN = /^[A-Z0-9]{3,20}$/;

export function normalizePromoCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
}

export interface PromoEvaluation {
  valid: boolean;
  reason?: string;
  discountUgx: number;
  freeDelivery: boolean;
  promo?: PromoCode;
}

export function evaluatePromoCode(
  promo: PromoCode | null,
  subtotalUgx: number,
  nowMs = Date.now(),
): PromoEvaluation {
  if (!promo) {
    return { valid: false, reason: 'Promo code not found.', discountUgx: 0, freeDelivery: false };
  }
  if (!promo.active) {
    return { valid: false, reason: 'This promo code is currently paused.', discountUgx: 0, freeDelivery: false };
  }
  if (promo.expiresAtMs > 0 && promo.expiresAtMs < nowMs) {
    return { valid: false, reason: 'This promo code has expired.', discountUgx: 0, freeDelivery: false };
  }
  if (promo.usageLimit > 0 && promo.usedCount >= promo.usageLimit) {
    return { valid: false, reason: 'This promo code has reached its usage limit.', discountUgx: 0, freeDelivery: false };
  }
  if (subtotalUgx < promo.minOrderUgx) {
    return {
      valid: false,
      reason: `Minimum order of UGX ${Math.round(promo.minOrderUgx).toLocaleString('en-US')} required.`,
      discountUgx: 0,
      freeDelivery: false,
    };
  }

  if (promo.discountType === 'free_delivery') {
    return { valid: true, discountUgx: 0, freeDelivery: true, promo };
  }
  if (promo.discountType === 'fixed') {
    const disc = Math.min(Math.round(subtotalUgx), Math.max(0, Math.round(promo.discountValue)));
    return { valid: true, discountUgx: disc, freeDelivery: false, promo };
  }
  const pct = Math.max(0, Math.min(90, promo.discountValue));
  let disc = Math.round((subtotalUgx * pct) / 100);
  if (promo.maxDiscountUgx > 0) {
    disc = Math.min(disc, Math.round(promo.maxDiscountUgx));
  }
  disc = Math.min(Math.round(subtotalUgx), Math.max(0, disc));
  return { valid: true, discountUgx: disc, freeDelivery: false, promo };
}

export async function lookupPromoCode(rawCode: string): Promise<PromoCode | null> {
  const code = normalizePromoCode(rawCode);
  if (!PROMO_CODE_PATTERN.test(code)) return null;
  const snap = await getDoc(doc(db, 'promoCodes', code));
  if (!snap.exists()) return null;
  return snap.data() as PromoCode;
}

export async function listAllPromoCodes(): Promise<PromoCode[]> {
  const snap = await getDocs(query(collection(db, 'promoCodes'), limit(100)));
  return snap.docs.map((d) => d.data() as PromoCode);
}

export async function savePromoCode(
  input: Omit<PromoCode, 'createdAt' | 'updatedAt' | 'usedCount'>,
  existingUsedCount = 0,
  isNew = true,
): Promise<void> {
  const code = normalizePromoCode(input.code);
  if (!PROMO_CODE_PATTERN.test(code)) {
    throw new Error('Code must be 3–20 uppercase letters or numbers.');
  }
  const ref = doc(db, 'promoCodes', code);
  if (isNew) {
    await setDoc(ref, {
      code,
      discountType: input.discountType,
      discountValue: Math.max(0, Math.round(input.discountValue)),
      minOrderUgx: Math.max(0, Math.round(input.minOrderUgx)),
      maxDiscountUgx: Math.max(0, Math.round(input.maxDiscountUgx)),
      active: Boolean(input.active),
      usageLimit: Math.max(0, Math.round(input.usageLimit)),
      usedCount: 0,
      expiresAtMs: Math.max(0, Math.round(input.expiresAtMs)),
      note: input.note.trim().slice(0, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    await updateDoc(ref, {
      discountType: input.discountType,
      discountValue: Math.max(0, Math.round(input.discountValue)),
      minOrderUgx: Math.max(0, Math.round(input.minOrderUgx)),
      maxDiscountUgx: Math.max(0, Math.round(input.maxDiscountUgx)),
      active: Boolean(input.active),
      usageLimit: Math.max(0, Math.round(input.usageLimit)),
      usedCount: Math.max(0, Math.round(existingUsedCount)),
      expiresAtMs: Math.max(0, Math.round(input.expiresAtMs)),
      note: input.note.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deletePromoCode(code: string): Promise<void> {
  await deleteDoc(doc(db, 'promoCodes', normalizePromoCode(code)));
}
