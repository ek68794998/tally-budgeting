const fallbackPath = "/";
const placeholderOrigin = "http://localhost";

export const getSafeRedirectPath = (value: unknown): string => {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.startsWith("/\\")
  ) {
    return fallbackPath;
  }

  try {
    const url = new URL(value, placeholderOrigin);

    return url.origin === placeholderOrigin
      ? `${url.pathname}${url.search}${url.hash}`
      : fallbackPath;
  } catch {
    return fallbackPath;
  }
};
