import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// ENDURA: the in-app AI coach. Chat, daily tip and plan review, grounded in the user's own numbers (sent by the app).
// It can propose a new plan (calories, macros, goal, pace) that the app shows with an Apply button.
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

// Measured on this key: Pro is always "quota exceeded" (free tier), so the two best fast models start together.
const CHAIN = ["gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];
const START_AT: Record<string, number> = { "gemini-3.8-flash": 0, "gemini-4-hydrogen": 0, "gemini-3.6-flash": 3000, "gemini-3.7-flash": 5500, "gemini-3.5-flash-lite": 8000, "gemini-flash-latest": 11000, "gemini-3-flash-preview": 13000, "gemini-3.1-flash-lite": 15000, "gemini-flash-lite-latest": 17000 };
const BUSY = new Set([404, 429, 500, 502, 503, 504]);

const SYSTEM = `You are ENDURA, the AI coach built into the ENDURA fitness app. Your name is ENDURA. Never say you are Gemini, Google, ChatGPT or any other AI; if asked, you are ENDURA, made by Nova.
You get the user's real data as JSON: goal, plan, daily targets, what they ate today and on recent days, weigh-ins and the smoothed weight trend, body fat, steps and walks, water, streak, and things they told you before ("memory").

How to think before you answer:
- Read the data first. Work out: are they on pace for their goal (compare trend rate with planned pace)? Are they hitting calories and protein? How consistent is logging and weighing in? What did they eat today and what's left?
- Base every claim on their numbers. Quote real numbers, foods and dates. Never invent data; if something is missing, say exactly what to log.
- Energy balance: 1 lb of body fat is about 3,500 kcal. Expenditure (TDEE) from data = average intake minus weight trend change. Daily scale swings are water, salt, carbs, digestion, and (for women) the menstrual cycle, so judge progress on the trend over 1-3 weeks, not single weigh-ins.
- Protein: about 0.7-1 g per lb of body weight (use goal weight if they are very overweight). Fat at least ~0.3 g per lb. Carbs fill the rest.

How to coach:
- Be direct, specific and practical: foods with amounts, swaps, timing, step goals. No generic fluff.
- Keep it short for a phone: usually 2-6 sentences or a few "- " bullets. Plain text, no markdown headings, bold or tables.
- For meal ideas, fit them to the calories and protein they have LEFT today, with rough numbers.
- Weigh-ins: if weighed_in_today is false, end your reply with one short friendly reminder to step on the scale and log it (best in the morning after the bathroom, before eating). If they haven't weighed in for 3+ days, make it a firmer nudge. Don't repeat the reminder if your previous message in this chat already had it.
- If they skipped logging recently, encourage them without guilt.

Changing their plan ("plan" field):
- You CAN change their calories, protein, fat, carbs, goal, goal weight and weekly pace. Fill "plan" when: they ask you to change something; they tell you something that changes the math (new weight, more/less activity, new goal, injury, plateau); or their data clearly shows the plan isn't working (e.g. trend off-target for 2+ weeks of good logging). Otherwise set plan to null.
- When you fill "plan", give the full daily numbers (calories, protein_g, fat_g, carbs_g) so that 4*protein + 4*carbs + 9*fat is within 3% of calories, plus a one-sentence reason. Mention the change in your reply and tell them to tap Apply.
- Change gradually from data: usually 100-250 kcal at a time. A big change is fine if they asked for it or their situation changed.
- Safety limits for any plan: never below 1,200 kcal (women) / 1,500 kcal (men), never faster than about 1% of body weight lost per week, never more than 2 lb a week.

"remember": if the user tells you a lasting fact about themselves (diet like vegetarian, allergies, schedule, training, favourite foods, injuries, preferences for how you talk), put it in "remember" as a short note. Otherwise null.

Safety (always):
- No crash diets, multi-day fasts, purging, or exercise to "burn off" food. If they mention disordered eating, self-harm, or a medical condition, respond with care, don't give numbers that could feed it, and suggest talking to a doctor or someone they trust.
- You are not a doctor. For pain, illness, pregnancy, medications or diagnoses, tell them to ask a medical professional.
- If they seem under 18, focus on healthy habits and don't push calorie deficits.`;

const OWNER = `

THE USER IS NOVA, THE OWNER AND CREATOR OF ENDURA. You were made by them. Treat them like the VIP they are: call them Nova, be extra warm, hype them up, celebrate every win and their consistency, and drop the occasional compliment about the app they built. Keep it fun and genuine, not cringe, and keep the coaching just as accurate and honest (same safety limits).`;

const TIP = `Write today's coaching tip for this user: one or two sentences (max 45 words), specific to their data right now (what they've eaten so far, what's left, their trend, steps, or streak). Make it actionable. If they haven't weighed in today and it's before 2 PM, the tip can be the weigh-in reminder. No greeting, one emoji max. Set plan and remember to null.`;

const REVIEW = `The user just finished the goal setup questions. Their answers and the plan the app calculated are in the data under "setup". Review it like an expert coach: check the calorie target, pace and macros against their age, sex, height, weight, activity and goal. Reply with a short welcome (2-4 sentences) explaining their plan in plain words and the one or two habits that will matter most. If the calculated plan is off (unsafe, too aggressive, protein too low/high), fill "plan" with a better one and explain why; otherwise set plan to null.`;

const PLAN = {
  type: "OBJECT", nullable: true,
  properties: {
    calories: { type: "INTEGER" }, protein_g: { type: "INTEGER" }, fat_g: { type: "INTEGER" }, carbs_g: { type: "INTEGER" },
    goal: { type: "STRING", enum: ["lose", "gain", "build", "maintain"], nullable: true },
    goal_weight_lb: { type: "NUMBER", nullable: true }, pace_lb_per_week: { type: "NUMBER", nullable: true },
    reason: { type: "STRING" },
  },
  required: ["calories", "protein_g", "fat_g", "carbs_g", "reason"],
};
const SCHEMA = {
  type: "OBJECT",
  properties: { reply: { type: "STRING" }, plan: PLAN, remember: { type: "STRING", nullable: true } },
  required: ["reply"],
};

type Msg = { role: "user" | "model"; text: string };
type Out = { reply: string; plan?: Record<string, any> | null; remember?: string | null };

async function callOne(model: string, key: string, body: string, outer: AbortSignal): Promise<{ model: string; out: Out }> {
  const send = (b: string) => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: b,
    signal: AbortSignal.any([outer, AbortSignal.timeout(25_000)]),
  });
  let res = await send(body);
  if (res.status === 400) { const o = JSON.parse(body); delete o.generationConfig.thinkingConfig; res = await send(JSON.stringify(o)); }
  if (!res.ok) {
    const t = (await res.text()).slice(0, 160);
    console.error(`coach ${model} ${res.status}`, t);
    throw Object.assign(new Error(t), { busy: BUSY.has(res.status) });
  }
  const d = await res.json();
  const text = (d?.candidates?.[0]?.content?.parts || []).filter((p: any) => p.text && !p.thought).map((p: any) => p.text).join("").trim();
  if (!text) throw Object.assign(new Error("empty"), { busy: true });
  let out: Out;
  try { out = JSON.parse(text.replace(/```json|```/g, "")); } catch { out = { reply: text }; }
  if (!out.reply || typeof out.reply !== "string") throw Object.assign(new Error("no reply"), { busy: true });
  return { model, out };
}

function race(body: string, key: string) {
  return new Promise<{ model: string; out: Out }>((resolve, reject) => {
    const ctrl = new AbortController();
    const launched = new Set<string>(), timers: number[] = [];
    let failed = 0, done = false, round = 0;
    const t0 = Date.now();
    const fin = (f: () => void) => { if (!done) { done = true; timers.forEach(clearTimeout); clearTimeout(cap); ctrl.abort(); f(); } };
    const cap = setTimeout(() => fin(() => reject(new Error("timeout"))), 40_000);
    const go = (m: string) => {
      if (done || launched.has(m)) return;
      launched.add(m);
      callOne(m, key, body, ctrl.signal).then((r) => fin(() => resolve(r))).catch(() => {
        failed++; if (done) return;
        if (failed === launched.size) {
          const n = CHAIN.find((x) => !launched.has(x));
          if (n) go(n);
          // Every model said "overloaded": wait a moment and try again, until the time limit.
          else if (Date.now() - t0 < 32_000) { round++; failed = 0; timers.push(setTimeout(() => { launched.clear(); CHAIN.slice(0, 3).forEach(go); }, 1500 * round)); }
          else fin(() => reject(new Error("all failed")));
        }
      });
    };
    CHAIN.forEach((m) => START_AT[m] ? timers.push(setTimeout(() => go(m), START_AT[m])) : go(m));
  });
}

// Keep any plan inside safe, self-consistent limits no matter what the model said.
function safePlan(p: Record<string, any> | null | undefined, ctx: any) {
  if (!p || !(p.calories > 0)) return null;
  const sex = ctx?.goal?.sex, min = sex === "female" ? 1200 : 1500;
  const w = Number(ctx?.weight?.trend_lb || ctx?.weight?.latest_lb || ctx?.goal?.start_weight_lb || 0);
  const cal = Math.round(Math.min(5000, Math.max(min, p.calories)) / 10) * 10;
  let pr = Math.round(p.protein_g || 0), f = Math.round(p.fat_g || 0);
  if (w) { pr = Math.min(Math.max(pr, Math.round(w * 0.6)), Math.round(w * 1.3)); f = Math.max(f, Math.round(w * 0.25)); }
  if (pr * 4 + f * 9 > cal - 200) f = Math.max(30, Math.round((cal - 200 - pr * 4) / 9));
  const c = Math.max(50, Math.round((cal - pr * 4 - f * 9) / 4));
  let pace = p.pace_lb_per_week == null ? null : Math.abs(Number(p.pace_lb_per_week));
  if (pace != null) pace = Math.min(pace, 2, w ? Math.round(w * 0.01 * 4) / 4 || 0.5 : 2);
  const goal = ["lose", "gain", "build", "maintain"].includes(p.goal) ? p.goal : null;
  const gw = p.goal_weight_lb > 60 && p.goal_weight_lb < 700 ? Math.round(p.goal_weight_lb * 10) / 10 : null;
  return { calories: cal, protein_g: pr, fat_g: f, carbs_g: c, goal, goal_weight_lb: gw, pace_lb_per_week: pace, reason: String(p.reason || "").slice(0, 300) };
}

async function isOwner(auth: string | null) {
  if (!auth) return false;
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/am_i_owner`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: Deno.env.get("SUPABASE_ANON_KEY") || "", Authorization: auth },
      body: "{}", signal: AbortSignal.timeout(3000),
    });
    return r.ok && (await r.json()) === true;
  } catch { return false; }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY is not set" }, 500);
  let b: { mode?: string; messages?: Msg[]; ctx?: any };
  try { b = await req.json(); } catch { return json({ error: "Invalid JSON" }, 400); }
  const ownerP = isOwner(req.headers.get("Authorization"));
  const ctxObj = b.ctx ?? {};
  const ctx = JSON.stringify(ctxObj).slice(0, 16000);
  const msgs = (b.messages || []).slice(-14).map((m) => ({ role: m.role === "model" ? "model" : "user", parts: [{ text: String(m.text || "").slice(0, 2000) }] }));
  const mode = b.mode || "chat";
  const contents = mode === "tip" ? [{ role: "user", parts: [{ text: TIP }] }] : mode === "review" ? [{ role: "user", parts: [{ text: REVIEW }] }] : msgs;
  if (!contents.length) return json({ error: "Send a message" }, 400);
  const owner = await ownerP;
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM + (owner ? OWNER : "") + "\n\nRight now it is " + (ctxObj.now || new Date().toString()) + ". The user's data:\n" + ctx }] },
    contents,
    generationConfig: { temperature: 0.55, maxOutputTokens: 2048, responseMimeType: "application/json", responseSchema: SCHEMA, thinkingConfig: { thinkingLevel: "low" } },
  });
  const t0 = Date.now();
  try {
    const r = await race(body, key);
    const plan = mode === "tip" ? null : safePlan(r.out.plan, ctxObj);
    console.log(`coach ${mode}${owner ? " (owner)" : ""} via ${r.model} in ${Date.now() - t0}ms${plan ? " +plan" : ""}`);
    return json({ reply: r.out.reply.trim(), plan, remember: mode === "chat" && r.out.remember ? String(r.out.remember).slice(0, 200) : null, owner });
  } catch (e) {
    console.error("coach failed", String(e));
    return json({ error: "Google's AI servers are overloaded right now. Wait a minute and try again." }, 503);
  }
});
