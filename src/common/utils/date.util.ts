export function addSeconds(seconds: number, from: Date = new Date()): Date {
  return new Date(from.getTime() + seconds * 1000);
}

export function addMinutes(minutes: number, from: Date = new Date()): Date {
  return addSeconds(minutes * 60, from);
}

export function addDays(days: number, from: Date = new Date()): Date {
  return addSeconds(days * 86_400, from);
}

export function isExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return now.getTime() >= expiresAt.getTime();
}
