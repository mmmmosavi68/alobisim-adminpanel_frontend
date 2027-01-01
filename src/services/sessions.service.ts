import { apiRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/constants/endpoints";
import type { AdminSessionListDto } from "@/types/ecommerce";

export function listAdministratorSessions(signal?: AbortSignal) {
  return apiRequest<AdminSessionListDto[]>(API_ENDPOINTS.adminSessions.administrators, {
    signal,
  });
}

export function revokeAdministratorSession(userId: string, sessionId: string) {
  return apiRequest<void>(API_ENDPOINTS.adminSessions.revokeAdministrator(userId, sessionId), {
    method: "DELETE",
  });
}

export function listCustomerSessions(customerId: string, signal?: AbortSignal) {
  return apiRequest<AdminSessionListDto[]>(API_ENDPOINTS.adminSessions.customer(customerId), {
    signal,
  });
}

export function revokeCustomerSession(customerId: string, sessionId: string) {
  return apiRequest<void>(API_ENDPOINTS.adminSessions.revokeCustomer(customerId, sessionId), {
    method: "DELETE",
  });
}
