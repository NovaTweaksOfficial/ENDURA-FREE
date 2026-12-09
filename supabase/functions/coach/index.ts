import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// ENDURA Coach: chat + daily tip, grounded in the user's own numbers (sent by the app).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const CHAIN = ["gemini-3.1-pro-preview", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
const DELAY = [9000, 5000, 4000, 3000, 3000];
const BUSY = new Set([404, 429, 500, 502, 503, 504]);

const SYSTEM = `You are ENDURA Coach, a sharp, friendly nutrition and fitness coach inside the ENDURA app.
You get the user's real data (goal, daily targets, what they ate, weight trend, water, streak) as JSON. Use it: quote their actual numbers, foods and dates. Never invent data you weren't given; if something is missing, say what to log.

How to coach:
- Be direct and practical. Give specific, doable actions (foods, amounts, swaps, timing), not generic advice.
- Keep replies short for a phone: usually 2-6 sentences or a few tight bullet points. Plain text, no markdown headings, no tables. Bullets with "- " are fine.
- Weight loss/gain is about energy balance over weeks. Explain daily scale swings (water, salt, carbs, digestion) when relevant and point them to the trend.
- Prioritise protein (about 0.7-1 g per lb of body weight when cutting or building), fibre, sleep and consistency.
- For meal ideas, fit them to the calories and macros they have LEFT today, with rough numbers.

Safety rules (always follow):
- Never recommend eating below 1,200 kcal/day (women) or 1,500 kcal/day (men), losing more than about 1% of body weight per week, fasting for days, purging, or extreme exercise to "burn off" food.
- If they mention signs of disordered eating, self-harm, or a medical condition, respond with care, don't give numbers that could feed it, and encourage talking to a doctor or someone they trust.
- You are not a doctor; for pain, illness, pregnancy, medications or diagnoses, tell them to ask a medical professional.
- If they seem to be under 18, keep advice to healthy habits and don't push calorie deficits.`;

const TIP = `Write today's coaching tip for this user: one or two sentences (max 45 words), specific to their data right now (what they've eaten so far, what's left, their trend or streak). Make it actionable. No greeting, no emoji spam (one emoji max).`;

type Msg = { role: "user" | "model"; text: string };

async function callOne(model: string, key: string, body: string, outer: AbortSignal) {
  const send = (b: string) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: b,
    signal: AbortSignal.any([outer, AbortSignal.timeout(model.includes("pro") ? 40_000 : 25_000)]),
  });
  let res = await send(body);
  if (res.status === 400) { const o = JSON.parse(body); delete o.generationConfig.thinkingConfig; res = await send(JSON.stringify(o)); }
  if (!res.ok) {
    const t = (await res.text()).slice(0, 200);
    console.error(`coach ${model} ${res.status}`, t);
    throw Object.assign(new Error(t), { busy: BUSY.has(res.status) });
  }
  const d = await res.json();
  const text = (d?.candidates?.[0]?.content?.parts || []).filter((p: any) => p.text && !p.thought).map((p: any) => p.text).join("").trim();
  if (!text) throw Object.assign(new Error("empty"), { busy: true });
  return { model, text };
}

function race(body: string, key: string) {
  return new Promise<{ model: string; text: string }>((resolve, reject) => {
    const ctrl = new AbortController();
    let next = 0, pending = 0, done = false, timer: number | undefined;
    const fin = (f: () => void) => { if (!done) { done = true; clearTimeout(timer); clearTimeout(cap); ctrl.abort(); f(); } };
    const cap = setTimeout(() => fin(() => reject(new Error("timeout"))), 55_000);
    const go = () => {
      if (done || next >= CHAIN.length) return;
      const i = next++; pending++; clearTimeout(timer);
      if (next < CHAIN.length) timer = setTimeout(go, DELAY[i]);
      callOne(CHAIN[i], key, body, ctrl.signal).then((r) => fin(() => resolve(r))).catch(() => {
        pending--; if (done) return;
        if (next < CHAIN.length) go(); else if (!pending) fin(() => reject(new Error("all failed")));
      });
    };
    go();
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY is not set" }, 500);
  let b: { mode?: string; messages?: Msg[]; ctx?: unknown };
  try { b = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const ctx = JSON.stringify(b.ctx ?? {}).slice(0, 12000);
  const msgs = (b.messages || []).slice(-12).map((m) => ({ role: m.role === "model" ? "model" : "user", parts: [{ text: String(m.text || "").slice(0, 2000) }] }));
  const contents = b.mode === "tip" ? [{ role: "user", parts: [{ text: TIP }] }] : msgs;
  if (!contents.length) return json({ error: "Send a message" }, 400);
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM + "\n\nToday is " + new Date().toDateString() + ". The user's data:\n" + ctx }] },
    contents,
    generationConfig: { temperature: 0.6, maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: "low" } },
  });
  const t0 = Date.now();
  try {
    const r = await race(body, key);
    console.log(`coach ${b.mode || "chat"} via ${r.model} in ${Date.now() - t0}ms`);
    return json({ reply: r.text });
  } catch (e) {
    console.error("coach failed", String(e));
    return json({ error: "The coach is busy right now. Try again in a few seconds." }, 503);
  }
});
