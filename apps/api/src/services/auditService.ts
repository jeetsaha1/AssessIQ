import { AuditLogModel } from '../models/index.js';

export async function recordAuditLog(params: {
  actor: string;
  action: string;
  entity: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
}): Promise<void> {
  try {
    await AuditLogModel.create({
      actor: params.actor,
      action: params.action,
      entity: params.entity,
      before: params.before ?? null,
      after: params.after ?? null,
      ip: params.ip ?? 'unknown',
    });
  } catch (err) {
    // Non-blocking in unit tests if Mongo is disconnected; log explicitly
    console.warn('[AuditLog] Failed to persist audit entry:', (err as Error).message);
  }
}
