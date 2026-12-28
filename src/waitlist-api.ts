export function waitlistApiAvailable(): boolean {
  const { hostname, port, protocol } = window.location;
  if (protocol === "file:") return false;
  if (hostname.endsWith("github.io")) return false;
  if ((hostname === "127.0.0.1" || hostname === "localhost") && port !== "5173" && port !== "4173") {
    return false;
  }
  return true;
}

export function waitlistApiUrl(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}
