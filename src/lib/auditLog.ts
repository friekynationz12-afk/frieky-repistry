import { addDoc, collection, getDocs, limit, orderBy, query, serverTimestamp } from 'firebase/firestore';
import type { AuditLogEntry } from '../types/marketplace';
import { ADMIN_EMAIL, db } from './firebase';

export async function logAdminAction(
  action: string,
  targetType: string,
  targetLabel: string,
  detail = '',
): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      action: action.slice(0, 80),
      targetType: targetType.slice(0, 40),
      targetLabel: targetLabel.slice(0, 120),
      adminEmail: ADMIN_EMAIL,
      detail: detail.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Audit logging should never block the primary admin action
  }
}

export async function fetchRecentAuditLogs(max = 40): Promise<AuditLogEntry[]> {
  const snap = await getDocs(
    query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(max)),
  );
  return snap.docs.map((d) => ({
    ...(d.data() as Omit<AuditLogEntry, 'id'>),
    id: d.id,
  }));
}
