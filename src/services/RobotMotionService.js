import { NETWORK_CONFIG } from '../config/network';

/**
 * Contrôle HTTP du robot ESP32 (même routes que le WebServer Arduino : /F, /B, /L, /R, /S, /AUTO, /MANUAL).
 */
export async function sendRobotMotionCommand(robotIP, cmd, timeoutMs = 5000) {
  if (!robotIP) return { ok: false, error: 'IP manquante' };

  const port = NETWORK_CONFIG.ESP32_HTTP_PORT;
  const url = `http://${robotIP}:${port}/${encodeURIComponent(cmd)}`;

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    clearTimeout(t);

    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }

    let text = '';
    try {
      text = await res.text();
    } catch {
      /* ignore */
    }
    return { ok: true, text };
  } catch (e) {
    clearTimeout(t);
    const msg =
      e?.name === 'AbortError' ? 'Délai dépassé (robot injoignable ?)' : e?.message || 'Erreur réseau';
    return { ok: false, error: msg };
  }
}
