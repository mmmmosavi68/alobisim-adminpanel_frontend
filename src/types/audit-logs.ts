export interface AuditLogDto {
  id: string;
  userId?: string | null;
  userName?: string | null;
  eventType: string;
  action: string;
  description?: string | null;
  entityName?: string | null;
  entityId?: string | null;
  httpMethod?: string | null;
  path?: string | null;
  statusCode?: number | null;
  durationMs?: number | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
  oldValuesJson?: string | null;
  newValuesJson?: string | null;
  occurredAtUtc: string;
}

export interface AuditLogPagedDto {
  items: AuditLogDto[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogQuery {
  pageNumber: number;
  pageSize: number;
  fromUtc?: string;
  toUtc?: string;
  userId?: string;
  userName?: string;
  ipAddress?: string;
  eventType?: string;
  action?: string;
  entityName?: string;
  entityId?: string;
  statusCode?: number;
  search?: string;
}
