export function parseDeviceLabel(
  userAgent?: string | null,
  clientType?: string | null,
): string {
  const ua = (userAgent ?? '').toLowerCase();

  if (!ua) {
    return clientType === 'mobile' ? 'Mobile App' : 'Web Browser';
  }

  let os = 'Unknown OS';
  if (ua.includes('windows')) os = 'Windows';
  else if (ua.includes('android')) os = 'Android';
  else if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ios'))
    os = 'iOS';
  else if (ua.includes('mac os') || ua.includes('macintosh')) os = 'macOS';
  else if (ua.includes('linux')) os = 'Linux';

  let client = clientType === 'mobile' ? 'Mobile App' : 'Browser';
  if (ua.includes('expo') || ua.includes('okhttp') || ua.includes('dalvik')) {
    client = 'Android App';
  } else if (ua.includes('edg/')) {
    client = 'Edge';
  } else if (ua.includes('chrome/') && !ua.includes('edg/')) {
    client = 'Chrome';
  } else if (ua.includes('firefox/')) {
    client = 'Firefox';
  } else if (ua.includes('safari/') && !ua.includes('chrome/')) {
    client = 'Safari';
  }

  return `${client} • ${os}`;
}