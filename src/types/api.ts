export const ApiResultStatusCode = {
  Success: 0,
  ServerError: 1,
  BadRequest: 2,
  NotFound: 3,
  ListEmpty: 4,
  LogicError: 5,
  UnAuthorized: 6,
  NoContent: 7,
  Forbidden: 8,
  Conflict: 9,
  UnprocessableEntity: 10,
  TooManyRequests: 11,
  CaptchaInvalid: 12,
  InvalidCredentials: 13,
  InvalidOtp: 14,
} as const;

export type ApiResultStatusCodeValue =
  (typeof ApiResultStatusCode)[keyof typeof ApiResultStatusCode];

export interface ApiResult<T = unknown> {
  isSuccess: boolean;
  statusCode: number;
  message?: string | null;
  errorCode?: string | null;
  data?: T;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage?: boolean;
  hasNextPage?: boolean;
}
