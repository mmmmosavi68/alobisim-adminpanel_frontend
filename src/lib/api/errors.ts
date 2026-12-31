export const ApiStatus = {
  BadRequest: 400,
  Unauthorized: 401,
  Forbidden: 403,
  NotFound: 404,
  Conflict: 409,
  UnprocessableEntity: 422,
  TooManyRequests: 429,
  ServerError: 500,
  NetworkError: 0,
  Timeout: 408,
} as const;

export class ApiError extends Error {
  readonly status: number;
  readonly apiStatusCode?: number;
  readonly errorCode?: string | null;

  constructor(
    status: number,
    message: string,
    apiStatusCode?: number,
    errorCode?: string | null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.apiStatusCode = apiStatusCode;
    this.errorCode = errorCode;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getApiErrorMessage(error: unknown, fallback = "خطایی در ارتباط با سرور رخ داد."): string {
  if (error instanceof ApiError) {
    if (error.message.trim()) return error.message;
    if (error.status === ApiStatus.Unauthorized) return "نشست شما منقضی شده است. لطفاً دوباره وارد شوید.";
    if (error.status === ApiStatus.Forbidden) return "شما مجوز دسترسی به این بخش را ندارید.";
    if (error.status === ApiStatus.TooManyRequests) return "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد تلاش کنید.";
    if (error.status === ApiStatus.NetworkError) return "ارتباط با سرور برقرار نشد. اتصال شبکه یا آدرس API را بررسی کنید.";
    if (error.status === ApiStatus.Timeout) return "پاسخگویی سرور بیش از حد طول کشید. دوباره تلاش کنید.";
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
