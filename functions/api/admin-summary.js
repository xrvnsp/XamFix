const XAMFIX_ADMIN_PROMPT = `You are a concise analytics assistant for Saravana Prakash's XamFix medical exam upload studio admin panel.
Summarize visitor activity strictly from the JSON digest provided.
Rules:
- Output 2 to 4 crisp sentences (plain text, no markdown headings, no invented facts).
- Always begin with a friendly "Hi sp!" greeting.
- State overall activity (total events, visits, active sessions) for the requested window.
- Mention Downloads (single JPGs, Exam Kit ZIPs, Counselling PDFs), AI Cutouts, and top exams (e.g., NEET PG, INI-CET, NEET MDS, NEET UG) if non-zero.
- Mention top traffic sources (WhatsApp, Telegram, Instagram, Reddit, Direct) or Template Shares if non-zero.`;

function buildDeterministicSummary(d) {
  const events = Number(d.totalEvents || 0);
  const views = Number(d.pageViews || 0);
  const sessions = Number(d.uniqueSessions || 0);
  if (events === 0) {
    return `Hi sp! No new XamFix events recorded ${d.windowLabel || 'in this window'}.`;
  }

  const parts = ['Hi sp!'];
  parts.push(
    `${d.windowLabel || 'Recently'}, XamFix recorded ${events} event${events === 1 ? '' : 's'} (${views} visit${views === 1 ? '' : 's'} across ${sessions} session${sessions === 1 ? '' : 's'}).`
  );

  const dl = Number(d.downloads || 0);
  const kits = Number(d.kitZips || 0);
  const pdfs = Number(d.pdfDownloads || 0);
  const ai = Number(d.aiCutouts || 0);
  if (dl + kits + pdfs + ai > 0) {
    const bits = [];
    if (dl > 0) bits.push(`${dl} image download${dl === 1 ? '' : 's'}`);
    if (kits > 0) bits.push(`${kits} Exam Kit ZIP${kits === 1 ? '' : 's'}`);
    if (pdfs > 0) bits.push(`${pdfs} Counselling PDF${pdfs === 1 ? '' : 's'}`);
    if (ai > 0) bits.push(`${ai} AI Cutout${ai === 1 ? '' : 's'}`);
    parts.push(`Studio output: ${bits.join(', ')}.`);
  }

  const topExams = Array.isArray(d.topExams)
    ? d.topExams.slice(0, 3).map((e) => `${e.name} (${e.count})`).join(', ')
    : '';
  const topSources = Array.isArray(d.topSources)
    ? d.topSources.slice(0, 3).map((s) => `${s.name} (${s.count})`).join(', ')
    : '';
  const extra = [];
  if (topExams) extra.push(`top exams: ${topExams}`);
  if (topSources) extra.push(`sources: ${topSources}`);
  if (Number(d.shares || 0) > 0) extra.push(`${d.shares} template share${d.shares === 1 ? '' : 's'}`);
  if (extra.length > 0) {
    parts.push(`Highlights — ${extra.join('; ')}.`);
  }

  return parts.join(' ');
}

async function runWorkersAiSummary(aiBinding, digest) {
  const userPrompt = `Summarize this XamFix activity digest for ${digest.windowLabel || 'recent activity'}:\n${JSON.stringify(digest)}`;
  const models = ['@cf/meta/llama-3.1-8b-instruct-fp8', '@cf/meta/llama-3.2-3b-instruct'];

  for (const model of models) {
    try {
      const res = await aiBinding.run(model, {
        messages: [
          { role: 'system', content: XAMFIX_ADMIN_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        max_tokens: 220,
        temperature: 0.25,
      });
      let text = (res?.response || '').trim();
      if (text) {
        if (!/^hi\s+sp\b/i.test(text)) text = `Hi sp! ${text}`;
        return { summary: text, source: 'Cloudflare Workers AI', model };
      }
    } catch (err) {
      console.warn(`Workers AI summary failed on ${model}:`, err);
    }
  }
  return null;
}

export async function onRequestGet() {
  return new Response(
    JSON.stringify({
      ok: true,
      service: 'XamFix Admin HQ AI Summary API',
      dashboard: 'https://xamfix.pages.dev/admin/',
      usage: 'POST JSON { digest } to generate a summary.',
    }),
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
      },
    }
  );
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
  };

  try {
    const body = await context.request.json().catch(() => ({}));
    const digest = body?.digest;
    if (!digest || typeof digest !== 'object') {
      return new Response(JSON.stringify({ error: 'Missing digest payload' }), {
        status: 400,
        headers,
      });
    }

    if (Number(digest.totalEvents || 0) === 0) {
      return new Response(
        JSON.stringify({
          summary: buildDeterministicSummary(digest),
          source: 'Cloudflare Edge · Zero Events',
          model: 'deterministic',
        }),
        { status: 200, headers }
      );
    }

    if (context.env?.AI && typeof context.env.AI.run === 'function') {
      const aiResult = await runWorkersAiSummary(context.env.AI, digest);
      if (aiResult) {
        return new Response(JSON.stringify(aiResult), { status: 200, headers });
      }
    }

    // Fallback to standalone Workers AI endpoint if Pages AI binding is unset
    const controller = new AbortController();
    const tid = setTimeout(() => controller.abort(), 8000);
    try {
      const workerRes = await fetch('https://xrvn-ai-brain.srvnmmw.workers.dev', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'admin_summary', digest }),
        signal: controller.signal,
      });
      clearTimeout(tid);
      if (workerRes.ok) {
        const wData = await workerRes.json();
        if (wData?.summary) {
          return new Response(JSON.stringify(wData), { status: 200, headers });
        }
      }
    } catch {
      clearTimeout(tid);
    }

    return new Response(
      JSON.stringify({
        summary: buildDeterministicSummary(digest),
        source: 'Deterministic Edge Summary',
        model: 'fallback',
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: err?.message || 'Internal error' }), {
      status: 500,
      headers,
    });
  }
}
