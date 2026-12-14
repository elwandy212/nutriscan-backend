export type ApiSuccess<T> = {
  success: true;
  data: T;
  meta: null;
};

export type ApiError = {
  success: false;
  error: {
    code: string;
    message: string;
    details: unknown | null;
  };
  meta: null;
};

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

export function successResponse<T>(data: T): ApiSuccess<T> {
  return {
    success: true,
    data,
    meta: null,
  };
}

export function errorResponse(
  code: string,
  message: string,
  details: unknown | null = null,
): ApiError {
  return {
    success: false,
    error: {
      code,
      message,
      details,
    },
    meta: null,
  };
}
