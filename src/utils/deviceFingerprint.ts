import { load, type Agent } from '../../fingerprintjs-5.3.0/src/agent';
import { summarizeDeviceLabel } from './velorixLogic';

export interface DeviceFingerprintSnapshot {
  status: 'LOADING' | 'READY' | 'ERROR';
  visitorId: string;
  confidenceScore: number;
  version: string;
  deviceLabel: string;
  error?: string;
}

let cachedAgentPromise: Promise<Agent> | null = null;

function getFingerprintAgent(): Promise<Agent> {
  if (!cachedAgentPromise) {
    cachedAgentPromise = load({ monitoring: false });
  }
  return cachedAgentPromise;
}

export async function collectDeviceFingerprint(): Promise<DeviceFingerprintSnapshot> {
  try {
    const agent = await getFingerprintAgent();
    const result = await agent.get();
    const visitorId = result.visitorId.trim();
    if (!visitorId || visitorId.length < 8) {
      throw new Error('FingerprintJS returned an empty visitor identifier.');
    }
    return {
      status: 'READY',
      visitorId,
      confidenceScore:
        typeof result.confidence?.score === 'number'
          ? Math.max(0, Math.min(1, result.confidence.score))
          : 0,
      version: result.version || '5.3.0',
      deviceLabel: summarizeDeviceLabel(
        typeof navigator !== 'undefined' ? navigator.userAgent : ''
      ),
    };
  } catch (err) {
    cachedAgentPromise = null;
    return {
      status: 'ERROR',
      visitorId: '',
      confidenceScore: 0,
      version: '5.3.0',
      deviceLabel: summarizeDeviceLabel(
        typeof navigator !== 'undefined' ? navigator.userAgent : ''
      ),
      error: err instanceof Error ? err.message : 'Unable to compute browser fingerprint.',
    };
  }
}
