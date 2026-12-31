import { apiRequest } from "@/lib/api/client";
import type {
  AuthConfigDto,
  AuthResponseDto,
  CaptchaImageDto,
  LoginChallengeDto,
  MeDto,
  PasswordLoginDto,
  PasswordLoginResponseDto,
  RequestOtpDto,
  RequestOtpResponseDto,
  ResendLoginChallengeDto,
  SessionDto,
  VerifyLoginChallengeDto,
  VerifyOtpDto,
} from "@/types/auth";

export function getAuthConfig(signal?: AbortSignal) {
  return apiRequest<AuthConfigDto>("/api/v1/auth/config", {
    anonymous: true,
    signal,
  });
}

export function getCaptcha(signal?: AbortSignal) {
  return apiRequest<CaptchaImageDto>("/api/v1/auth/captcha", {
    anonymous: true,
    signal,
  });
}

export function requestOtp(dto: RequestOtpDto) {
  return apiRequest<RequestOtpResponseDto>("/api/v1/auth/otp/request", {
    method: "POST",
    body: dto,
    anonymous: true,
  });
}

export function verifyOtp(dto: VerifyOtpDto) {
  return apiRequest<AuthResponseDto>("/api/v1/auth/otp/verify", {
    method: "POST",
    body: dto,
    anonymous: true,
  });
}

export function passwordLogin(dto: PasswordLoginDto) {
  return apiRequest<PasswordLoginResponseDto>("/api/v1/auth/login", {
    method: "POST",
    body: dto,
    anonymous: true,
  });
}

export function verifyLoginChallenge(dto: VerifyLoginChallengeDto) {
  return apiRequest<AuthResponseDto>("/api/v1/auth/login/verify", {
    method: "POST",
    body: dto,
    anonymous: true,
  });
}

export function resendLoginChallenge(dto: ResendLoginChallengeDto) {
  return apiRequest<LoginChallengeDto>("/api/v1/auth/login/resend", {
    method: "POST",
    body: dto,
    anonymous: true,
  });
}

export function getMe(signal?: AbortSignal) {
  return apiRequest<MeDto>("/api/v1/auth/me", { signal });
}

export function logout() {
  return apiRequest<void>("/api/v1/auth/logout", { method: "POST" });
}

export function logoutAll() {
  return apiRequest<void>("/api/v1/auth/logout-all", { method: "POST" });
}

export function listSessions(signal?: AbortSignal) {
  return apiRequest<SessionDto[]>("/api/v1/auth/sessions", { signal });
}

export function revokeSession(id: string) {
  return apiRequest<void>(`/api/v1/auth/sessions/${id}`, {
    method: "DELETE",
  });
}
