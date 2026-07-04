import * as Network from 'expo-network';
import { NETWORK_CONFIG } from '../config/network';

export function validateIP(ip) {
  const regex =
    /^(25[0-5]|2[0-4][0-9]|[01]?\d\d?)\.(25[0-5]|2[0-4][0-9]|[01]?\d\d?)\.(25[0-5]|2[0-4][0-9]|[01]?\d\d?)\.(25[0-5]|2[0-4][0-9]|[01]?\d\d?)$/;
  return regex.test(ip);
}

async function fetchWithTimeout(url, timeout) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { method: 'GET', signal: controller.signal });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function checkRobotReachable(robotIP, timeout = NETWORK_CONFIG.HTTP_TIMEOUT) {
  const errors = [];

  for (const path of NETWORK_CONFIG.REACHABILITY_PATHS) {
    const url = `http://${robotIP}:${NETWORK_CONFIG.ESP32_HTTP_PORT}${path}`;
    try {
      const response = await fetchWithTimeout(url, timeout);
      if (!response.ok) {
        errors.push(`${path}:${response.status}`);
        continue;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('application/json')) {
        const data = await response.json();
        const device = data?.device || data?.name || data?.id;
        if (device && `${device}`.toLowerCase().includes(NETWORK_CONFIG.ESP32_DEVICE_ID.toLowerCase())) {
          console.log(`[Network] Confirmed ${NETWORK_CONFIG.ESP32_DEVICE_ID} device at ${robotIP} via ${path}`);
          return { ok: true, path, data };
        }
      }

      console.log(`[Network] Robot reachable at ${robotIP} via ${path}`);
      return { ok: true, path, data: null };
    } catch (error) {
      errors.push(`${path}:${error?.name || error?.message || 'unknown'}`);
    }
  }

  console.warn(`[Network] Robot unreachable at ${robotIP} (${errors.join(', ')})`);
  return { ok: false, errors };
}

export async function isNetworkConnected() {
  const state = await Network.getNetworkStateAsync();
  return Boolean(state.isConnected && state.type === Network.NetworkStateType.WIFI);
}
