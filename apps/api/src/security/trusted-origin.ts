const privateIpv4Pattern = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

export function configuredWebOrigins() {
  return (process.env.WEB_ORIGIN ?? 'http://localhost:3000').split(',').map((value) => value.trim());
}

export function isTrustedWebOrigin(origin: string) {
  const configuredOrigins = configuredWebOrigins();
  if (configuredOrigins.includes(origin)) return true;
  if (process.env.NODE_ENV === 'production') return false;
  try {
    const candidate = new URL(origin);
    if (candidate.protocol !== 'http:' || !privateIpv4Pattern.test(candidate.hostname)) return false;
    return configuredOrigins.some((configuredOrigin) => new URL(configuredOrigin).port === candidate.port);
  } catch {
    return false;
  }
}
