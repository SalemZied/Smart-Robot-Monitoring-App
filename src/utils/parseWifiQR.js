export function parseWifiQR(raw) {
  if (!raw || typeof raw !== 'string') return null;

  console.log('QR RAW:', raw);

  // 1. Format Wi‑Fi standard
  if (raw.startsWith('WIFI:')) {
    try {
      const data = raw.replace('WIFI:', '').replace(/;;$/, '');
      const parts = data.split(';');
      let ssid = '';
      let password = '';
      let type = '';
      for (let part of parts) {
        if (part.startsWith('S:')) ssid = part.slice(2);
        if (part.startsWith('P:')) password = part.slice(2);
        if (part.startsWith('T:')) type = part.slice(2);
      }
      if (!ssid) return null;
      return { ssid, password, type: type || 'WPA' };
    } catch (e) {
      console.error('Parse error (WIFI format):', e);
      return null;
    }
  }

  // 2. Format demandé: "SSID|password"
  const pipeParts = raw.split('|');
  if (pipeParts.length >= 2) {
    const ssid = (pipeParts[0] || '').trim();
    const password = pipeParts.slice(1).join('|').trim();
    if (!ssid) return null;
    return { ssid, password, type: 'WPA' };
  }

  // 3. Format personnalisé : "SSID PASSWORD"
  const trimmed = raw.trim();
  const parts = trimmed.split(/\s+/); // gère plusieurs espaces
  if (parts.length === 1) {
    // SSID seul, pas de mot de passe
    return { ssid: parts[0], password: '', type: 'WPA' };
  }
  if (parts.length >= 2) {
    const ssid = parts[0];
    const password = parts.slice(1).join(' '); // au cas où le mot de passe contient des espaces
    return { ssid, password, type: 'WPA' };
  }

  // Format inconnu
  console.warn('QR non reconnu :', raw);
  return null;
}