const FIRESTORE_BASE =
  'https://firestore.googleapis.com/v1/projects/xamfix-analytics/databases/(default)/documents';

export type XamFixEventType =
  | 'page_view'
  | 'funding_helpful'
  | 'funding_more_grants'
  | 'funding_incorrect'
  | 'exam_select'
  | 'download_single'
  | 'download_kit_zip'
  | 'pdf_download'
  | 'ai_cutout'
  | 'tour_open'
  | 'share_template';

function getSessionId(): string {
  try {
    const key = 'xamfix_session_id';
    let id = window.sessionStorage.getItem(key);
    if (!id) {
      id = `xf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      window.sessionStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `xf_${Date.now().toString(36)}`;
  }
}

function getDeviceType(): string {
  const ua = navigator.userAgent;
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) return 'Tablet';
  if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function getBrowserName(): string {
  const ua = navigator.userAgent;
  if (/instagram/i.test(ua)) return 'Instagram In-App';
  if (/whatsapp/i.test(ua)) return 'WhatsApp In-App';
  if (/telegram/i.test(ua)) return 'Telegram In-App';
  if (/edg/i.test(ua)) return 'Edge';
  if (/opr|opera/i.test(ua)) return 'Opera';
  if (/chrome|crios/i.test(ua)) return 'Chrome';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/safari/i.test(ua)) return 'Safari';
  return 'Browser';
}

function getTrafficSource(): string {
  const ua = navigator.userAgent;
  const ref = (document.referrer || '').toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const utm = (params.get('utm_source') || params.get('ref') || '').toLowerCase();

  if (utm.includes('wa') || utm.includes('whatsapp') || /whatsapp/i.test(ua) || ref.includes('wa.me') || ref.includes('whatsapp')) {
    return 'WhatsApp';
  }
  if (utm.includes('tg') || utm.includes('telegram') || /telegram/i.test(ua) || ref.includes('t.me') || ref.includes('telegram')) {
    return 'Telegram';
  }
  if (utm.includes('ig') || utm.includes('insta') || /instagram/i.test(ua) || ref.includes('instagram')) {
    return 'Instagram';
  }
  if (utm.includes('reddit') || ref.includes('reddit.com')) return 'Reddit';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('github.com')) return 'GitHub';
  if (ref) {
    try {
      return new URL(ref).hostname.replace(/^www\./, '');
    } catch {
      return 'Referral';
    }
  }
  return 'Direct';
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { timestampValue: string };

function toFsFields(obj: Record<string, string | number | undefined>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    if (typeof v === 'number') {
      fields[k] = { integerValue: String(Math.round(v)) };
    } else {
      fields[k] = { stringValue: v };
    }
  }
  fields.timestamp = { timestampValue: new Date().toISOString() };
  return fields;
}

async function region(mode?: string) {
  try {
        const scope = mode === 'funding' ? 'funding' : 'studio';
    const response = await fetch('/api/visit-counts?mode=' + scope, {
      method: 'POST', keepalive: true, signal: AbortSignal.timeout(2500),
    });
    return (await response.json()).region || 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function trackXamFixEvent(
  eventType: XamFixEventType,
  meta: {
    examId?: string;
    examName?: string;
    coreId?: string;
    slotKind?: string;
    mode?: string;
  } = {}
): Promise<boolean> {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return false;
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return false;

  const sessionId = getSessionId();
  const payload = {
    fields: toFsFields({
      site: 'xamfix',
      eventType,
      sessionId,
      device: getDeviceType(),
      browser: getBrowserName(),
      source: getTrafficSource(),
      examId: meta.examId,
      examName: meta.examName,
      coreId: meta.coreId,
      slotKind: meta.slotKind,
      mode: meta.mode,
      page: window.location.pathname,
      region: eventType === 'page_view' ? await region(meta.mode) : undefined,
    }),
  };

  return fetch(`${FIRESTORE_BASE}/analytics_events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).then(response => response.ok).catch(() => false);
}

export function startXamFixSessionHeartbeat(getContext: () => { examName: string; mode: string }): () => void {
  if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) return () => {};
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') return () => {};

  const sessionId = getSessionId();
  const ping = () => {
    if (document.visibilityState === 'hidden') return;
    const ctx = getContext();
    const nowIso = new Date().toISOString();
    fetch(`${FIRESTORE_BASE}/active_sessions/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          site: { stringValue: 'xamfix' },
          sessionId: { stringValue: sessionId },
          device: { stringValue: getDeviceType() },
          browser: { stringValue: getBrowserName() },
          source: { stringValue: getTrafficSource() },
          examName: { stringValue: ctx.examName },
          mode: { stringValue: ctx.mode },
          lastSeen: { timestampValue: nowIso },
        },
      }),
      keepalive: true,
    }).catch(() => {
      // non-blocking
    });
  };

  ping();
  const timer = window.setInterval(ping, 45000);
  return () => window.clearInterval(timer);
}
