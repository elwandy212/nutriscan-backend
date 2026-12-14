export function hasPostgresErrorCode(error: unknown, code: string): boolean {
  let current: unknown = error;

  // Batasi kedalaman agar tidak terjadi traversal tanpa akhir.
  for (let depth = 0; depth < 5; depth++) {
    if (current === null || typeof current !== "object") {
      return false;
    }

    const errorObject = current as Record<string, unknown>;

    if (errorObject.code === code) {
      return true;
    }

    current = errorObject.cause;
  }

  return false;
}
