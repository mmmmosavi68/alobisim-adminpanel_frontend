import { apiRequest } from "@/lib/api/client";

export interface HomeTestResponse {
  id: number;
  name: string;
  email: string;
}

export function testHomeGet(signal?: AbortSignal) {
  return apiRequest<HomeTestResponse>("/api/v1/home/test", {
    anonymous: true,
    signal,
  });
}

export function testHomePost(payload: HomeTestResponse) {
  return apiRequest<HomeTestResponse>("/api/v1/home/test", {
    method: "POST",
    body: payload,
    anonymous: true,
  });
}
