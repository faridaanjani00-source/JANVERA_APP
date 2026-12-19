const DEFAULT_DEV_ORIGIN = "http://localhost:3000";

function parseOrigin(value: string): URL {
  const url = new URL(value);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error("Alamat aplikasi harus menggunakan HTTP atau HTTPS.");
  }
  return url;
}

function isLocalOrigin(url: URL): boolean {
  return ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
}

/**
 * Resolve the canonical app origin for OAuth/email callbacks.
 * OAuth callbacks must stay on the same host that created the PKCE verifier
 * cookie. Development follows the local origin; production follows the active
 * deployment origin and uses NEXT_PUBLIC_SITE_URL only when no request origin
 * is available.
 */
export function getAppOrigin(currentOrigin?: string): string {
  const isDevelopment = process.env.NODE_ENV === "development";
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const browserOrigin =
    typeof window !== "undefined" ? window.location.origin : undefined;

  if (isDevelopment) {
    const developmentOrigin = currentOrigin || browserOrigin || DEFAULT_DEV_ORIGIN;
    return parseOrigin(developmentOrigin).origin;
  }

  const activeOrigin = currentOrigin || browserOrigin;
  if (activeOrigin) {
    const activeUrl = parseOrigin(activeOrigin);
    if (isLocalOrigin(activeUrl)) {
      throw new Error(
        "Login production tidak boleh memakai localhost. Buka domain Vercel JANVÉRA.",
      );
    }
    return activeUrl.origin;
  }

  if (configuredSiteUrl) {
    const productionOrigin = parseOrigin(configuredSiteUrl);
    if (!isLocalOrigin(productionOrigin)) return productionOrigin.origin;
  }

  throw new Error("Origin aplikasi tidak tersedia untuk membuat URL autentikasi.");
}

export function getAuthRedirectUrl(path: string, currentOrigin?: string): string {
  const safePath = path.startsWith("/") && !path.startsWith("//") ? path : "/";
  return new URL(safePath, getAppOrigin(currentOrigin)).toString();
}
