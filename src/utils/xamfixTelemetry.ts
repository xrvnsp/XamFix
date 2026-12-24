export type XamFixEventType =
  | 'page_view'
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
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua))
    return 'Tablet';
  if (/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle/i.test(ua))
    return 'Mobile';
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
  const utm = (
    params.get('utm_source') ||
    params.get('ref') ||
    ''
  ).toLowerCase();

  if (
    utm.includes('wa') ||
    utm.includes('whatsapp') ||
    /whatsapp/i.test(ua) ||
    ref.includes('wa.me') ||
    ref.includes('whatsapp')
  ) {
    return 'WhatsApp';
  }
  if (
    utm.includes('tg') ||
    utm.includes('telegram') ||
    /telegram/i.test(ua) ||
    ref.includes('t.me') ||
    ref.includes('telegram')
  ) {
    return 'Telegram';
  }
  if (
    utm.includes('ig') ||
    utm.includes('insta') ||
    /instagram/i.test(ua) ||
    ref.includes('instagram')
  ) {
    return 'Instagram';
  }
  if (utm.includes('reddit') || ref.includes('reddit.com')) return 'Reddit';
  if (ref.includes('google.')) return 'Google Search';
  if (ref.includes('github.com')) return 'GitHub';
  return ref ? 'Referral' : 'Direct';
}

export async function trackXamFixEvent(
  eventType: XamFixEventType,
  meta: {
    examId?: string;
    examName?: string;
    coreId?: string;
    slotKind?: string;
    mode?: string;
  } = {},
): Promise<boolean> {
  if (
    typeof window === 'undefined' ||
    window.location.pathname.startsWith('/admin')
  )
    return false;
  if (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  )
    return false;

  return send({
    eventType,
    sessionId: getSessionId(),
    device: getDeviceType(),
    browser: getBrowserName(),
    source: getTrafficSource(),
    examId: meta.examId,
    examName: meta.examName,
    mode: meta.mode,
  });
}

function send(body: Record<string, string | undefined>) {
  return fetch('/api/analytics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
  })
    .then((response) => response.ok)
    .catch(() => false);
}

export function startXamFixSessionHeartbeat(): () => void {
  if (
    typeof window === 'undefined' ||
    location.pathname.startsWith('/admin') ||
    ['localhost', '127.0.0.1'].includes(location.hostname)
  )
    return () => {};
  const ping = () => {
    if (document.visibilityState === 'visible')
      void send({ eventType: 'heartbeat', sessionId: getSessionId() });
  };
  const first = window.setTimeout(ping, 0);
  const timer = window.setInterval(ping, 90000);
  document.addEventListener('visibilitychange', ping);
  return () => {
    clearTimeout(first);
    clearInterval(timer);
    document.removeEventListener('visibilitychange', ping);
  };
}
