import { apiRequest } from "@/lib/api/client";
import type { AuditLogPagedDto, AuditLogQuery } from "@/types/audit-logs";

export function searchAuditLogs(query: AuditLogQuery, signal?: AbortSignal) {
  return apiRequest<AuditLogPagedDto>("/api/v1/auditlogs", {
    query: {
      pageNumber: query.pageNumber,
      pageSize: query.pageSize,
      fromUtc: query.fromUtc,
      toUtc: query.toUtc,
      userId: query.userId,
      userName: query.userName,
      ipAddress: query.ipAddress,
      eventType: query.eventType,
      action: query.action,
      entityName: query.entityName,
      entityId: query.entityId,
      statusCode: query.statusCode,
      search: query.search,
    },
    signal,
  });
}
