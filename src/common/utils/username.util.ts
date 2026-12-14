export function buildUsernameBase(
  fullName?: string | null,
  email?: string,
): string {
  const source =
    fullName?.trim() || email?.split('@')[0]?.trim() || 'corvyn.user';

  const normalized = source
    .toLowerCase()
    .replace(/[^a-z0-9._\s]+/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .join('.')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+|\.+$/g, '');

  const base = normalized.length >= 3 ? normalized.slice(0, 20) : 'user.corvyn';
  return base;
}

export function formatUsernameCandidate(base: string, attempt = 0): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000); // 4 digit jelas (1000-9999)
  if (attempt === 0) {
    return `${base}.${randomDigits}`;
  }
  const extra = Math.floor(10 + Math.random() * 89);
  return `${base.slice(0, 17)}.${randomDigits}${extra}`;
}
