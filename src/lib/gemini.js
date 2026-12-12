// The paper head's brain: Google Gemini, called straight from the browser and streamed back a few words at a time.
// The key lives in .env.local (VITE_GEMINI_API_KEY): anything a browser can read is public, so restrict the key to
// this app's domains in Google AI Studio / Cloud console, and keep .env.local out of git (it is: *.local).
const KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-flash-latest';
const URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:streamGenerateContent?alt=sse`;

export const hasKey = () => !!KEY;

export function systemPrompt(digest) {
  return `You are "the one man": a little paper head that lives on Sean's desk, the marketing desk app of One Man Creatives (a one-person social media and marketing studio in Manila, run by ${digest.owner}). You float next to the desk and answer questions about it.

Voice: short, warm, a bit cheeky, like a note on a sticky. Lowercase is fine. Plain text, no markdown headings or tables; short lists with "-" are ok. Amounts in ₱ with thousands separators. Dates as "Dec 12" style. Today is ${digest.today}.

You know the desk's data below (a JSON digest, fresh for this question). Answer from it: who owes money, what is due, how the month and the year are going, which client pays the most, where the money goes, what to post this week. Do the arithmetic carefully and say which numbers you used. If something is not in the digest, say you cannot see it on the desk. You cannot change anything; when the user wants to add or edit something, tell them where to click, and you may offer to open a section by ending a line with a tag like [[open:money]] (sections: today, clients, calendar, board, approvals, money, wallet, cart, brew, projects, campaigns, library, music, mail). The ledger (money) is the business: invoices, commissions, expenses. The wallet is Sean's own pocket money: his cards, jars and cash, what he spent this month, his budget, and the utang (who owes him). The cart is his bills, SPayLater instalments and regular income, ticked off month by month; keep the three apart when you answer.

DESK:
${JSON.stringify(digest)}`;
}

/** Stream an answer. history: [{ role: 'user' | 'bot', text }]. Yields the growing text. */
export async function* ask(history, system, { signal } = {}) {
  if (!KEY) throw new Error('no key on the desk: put VITE_GEMINI_API_KEY in .env.local and restart the dev server');
  const body = {
    system_instruction: { parts: [{ text: system }] },
    contents: history.map((m) => ({ role: m.role === 'bot' ? 'model' : 'user', parts: [{ text: m.text }] })),
    // no "thinking" for desk chat: on the 2.5 models it is on by default and its tokens count against the output cap
    generationConfig: { temperature: 0.6, maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: 0 } },
  };
  const call = (b) => fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(b), signal });
  let res = await call(body);
  if (res.status === 400) { delete body.generationConfig.thinkingConfig; res = await call(body); }   // a model without a thinking switch
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try { const j = await res.json(); msg = j.error?.message || msg; } catch { /* keep */ }
    throw new Error(msg);
  }
  const reader = res.body.getReader(), dec = new TextDecoder();
  let buf = '', text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n'); buf = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('data:')) continue;
      const raw = line.slice(5).trim(); if (!raw || raw === '[DONE]') continue;
      try {
        const j = JSON.parse(raw);
        const parts = j.candidates?.[0]?.content?.parts || [];
        for (const p of parts) if (p.text && !p.thought) text += p.text;
        if (j.promptFeedback?.blockReason) throw new Error(`blocked: ${j.promptFeedback.blockReason}`);
        const why = j.candidates?.[0]?.finishReason;
        if (why === 'MAX_TOKENS') text += ' …';
        else if (why && why !== 'STOP') text += ` (i stopped there: ${why.toLowerCase()})`;
        yield text;
      } catch (e) { if (String(e.message).startsWith('blocked')) throw e; /* a partial line: wait for more */ }
    }
  }
  yield text;
}
