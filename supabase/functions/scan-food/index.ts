import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const MAX_B64_CHARS = 5_000_000;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const BUSY = new Set([429, 500, 502, 503, 504]);
// Speed plan (measured Dec 2026 on this key): Pro models are always "quota exceeded" on the free tier, so they are skipped.
// The two smartest fast models start at the same moment; backups join if they haven't answered yet. First good answer wins.
const BASE_CHAIN = ["gemini-3.8-flash", "gemini-4-hydrogen", "gemini-3.6-flash", "gemini-3.7-flash", "gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-3-flash-preview", "gemini-3.1-flash-lite", "gemini-flash-lite-latest"];
const START_AT: Record<string, number> = { "gemini-3.8-flash": 0, "gemini-4-hydrogen": 0, "gemini-3.6-flash": 3500, "gemini-3.7-flash": 6000, "gemini-3.5-flash-lite": 9000, "gemini-flash-latest": 12000, "gemini-3-flash-preview": 14000, "gemini-3.1-flash-lite": 16000, "gemini-flash-lite-latest": 18000 };
const TOTAL_MS = 40_000;
// Models that recently said "quota exceeded" or "overloaded" are skipped for a while instead of wasting time.
const cool = new Map<string, number>();
const coolFor = (m: string, status: number, detail: string) => cool.set(m, Date.now() + (status === 429 && /quota/i.test(detail) ? 2 * 60_000 : status === 404 ? 60 * 60_000 : 0));
const usable = (m: string) => (cool.get(m) || 0) < Date.now();

const RULES = `
Method:
1. Identify every distinct food and drink. Be specific (e.g. "grilled chicken breast", "white rice, cooked", "ranch dressing"), not generic. If something is a branded or packaged product, name the product and brand.
2. Work out a realistic portion for each item. For photos, estimate grams from visual references: plate size (a dinner plate is ~26-28 cm, a side plate ~20 cm), bowls, utensils (a fork is ~19 cm), cups, cans (355 ml), hands, packaging. Think about depth and density, not just area: a heaped cup of cooked rice is ~200 g, a palm-sized chicken breast ~120-150 g, a deck-of-cards piece of meat ~85 g. If a nutrition label, menu item, logo or package text is visible, use it.
   For named restaurant chains and packaged brands, use that brand's official published nutrition (e.g. a regular Snickers bar = 250 kcal, 3 Oreo cookies = 160 kcal, a Taco Bell crunchy taco = 170 kcal), not a generic average.
   Weights the user gives for meat, fish, rice, pasta and grains are COOKED weights unless they say raw or dry (e.g. 4 oz cooked salmon = ~235 kcal; 1 cup cooked spaghetti = ~220 kcal; 4 oz cooked 93% lean ground turkey = ~200 kcal). "Plain nonfat" or "light" products are low in calories, so don't swap in a full-fat version.
3. Count hidden calories: cooking oil, butter, sauces, dressings, cheese, sugar in drinks, fried or breaded coatings, icing.
4. For each item give calories, protein, fat and carbs from standard nutrition data, then add them up for the totals.
5. Sanity check: each item's calories should be close to 4*protein + 4*carbs + 9*fat (within about 10%). Fix mismatches before answering.
6. If there is no food at all, set is_food to false and use zeros.

Rules: name = short friendly meal name (max 40 chars). For each item: qty + unit is a natural serving ("1 cookie", "2 slices", "1 cup", "150 g") and grams is its weight. emoji = one food emoji that fits the item. Totals are the sum of the items. Macros may have one decimal; calories are whole numbers. confidence = "high" only if portions are clear. notes = one short sentence about the biggest uncertainty, or empty. Also estimate total fiber_g, sugar_g and sodium_mg. Max 8 items. Return only the JSON object.`;

const PHOTO_PROMPT = `You are an expert dietitian and food-photo analyst inside a fitness app. Estimate the nutrition of the meal in this photo as accurately as possible.` + RULES;
const NOTE = (t: string) => `\n\nThe user added this note about the photo. Trust it over what you see when they conflict (amounts, cooking method, brand, what is hidden): """${t.slice(0, 400)}"""`;
const TEXT_PROMPT = (t: string) => `You are an expert dietitian inside a fitness app. The user described what they ate. Estimate its nutrition as accurately as possible. If they give amounts, use them exactly; otherwise assume one normal adult serving.\n\nWhat they ate: """${t.slice(0, 600)}"""` + RULES;

const ITEM = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" }, emoji: { type: "STRING" },
    qty: { type: "NUMBER" }, unit: { type: "STRING" }, grams: { type: "INTEGER" },
    calories: { type: "INTEGER" }, protein_g: { type: "NUMBER" }, fat_g: { type: "NUMBER" }, carbs_g: { type: "NUMBER" },
  },
  required: ["name", "qty", "unit", "grams", "calories", "protein_g", "fat_g", "carbs_g"],
};
const SCHEMA = {
  type: "OBJECT",
  properties: {
    is_food: { type: "BOOLEAN" }, name: { type: "STRING" }, emoji: { type: "STRING" },
    calories: { type: "INTEGER" }, protein_g: { type: "NUMBER" }, carbs_g: { type: "NUMBER" }, fat_g: { type: "NUMBER" },
    fiber_g: { type: "NUMBER" }, sugar_g: { type: "NUMBER" }, sodium_mg: { type: "INTEGER" },
    serving_estimate: { type: "STRING" }, confidence: { type: "STRING", enum: ["low", "medium", "high"] }, notes: { type: "STRING" },
    items: { type: "ARRAY", items: ITEM },
  },
  required: ["is_food", "name", "calories", "protein_g", "carbs_g", "fat_g", "confidence", "items"],
};

function parseModelJson(text: string) {
  const cleaned = text.replace(/```json|```/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const a = cleaned.indexOf("{"), b = cleaned.lastIndexOf("}");
    if (a !== -1 && b > a) return JSON.parse(cleaned.slice(a, b + 1));
    throw new Error("No JSON object in model output");
  }
}

class CallError extends Error {
  constructor(msg: string, public busy: boolean, public status = 0) {
    super(msg);
  }
}

type Parts = Array<Record<string, unknown>>;

async function callOne(model: string, key: string, parts: Parts, outer: AbortSignal, photo: boolean) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const level = "low";
  const build = (think: boolean) =>
    JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 3072,
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
        ...(think ? { thinkingConfig: { thinkingLevel: level } } : {}),
      },
    });
  const limit = 26_000;
  const send = (think: boolean) =>
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: build(think),
      signal: AbortSignal.any([outer, AbortSignal.timeout(limit)]),
    });

  let res: Response;
  try {
    res = await send(true);
    if (res.status === 400) res = await send(false);
  } catch (e) {
    if (!outer.aborted) console.error(`${model} no response in time`, String(e).slice(0, 80));
    throw new CallError(`${model} fetch`, true, 504);
  }
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 200);
    console.error(`Gemini ${res.status} (${model})`, detail);
    if (BUSY.has(res.status) || res.status === 404) coolFor(model, res.status, detail);
    if (res.status === 401 || res.status === 403) throw new CallError("key", false, res.status);
    throw new CallError(`${model} ${res.status}`, BUSY.has(res.status) || res.status === 404, res.status);
  }
  const data = await res.json();
  const cand = data?.candidates?.[0];
  const text = (cand?.content?.parts || [])
    .filter((p: { text?: string; thought?: boolean }) => typeof p.text === "string" && !p.thought)
    .map((p: { text: string }) => p.text)
    .join("");
  if (!text) {
    console.error(`${model} empty`, cand?.finishReason);
    throw new CallError(`${model} empty`, false);
  }
  try {
    return { model, result: parseModelJson(text) };
  } catch {
    console.error(`Parse failure (${model})`, text.slice(0, 300));
    throw new CallError(`${model} unparsable`, false);
  }
}

// Start each model at its START_AT time (or right away when every running model has failed). First good answer wins.
function race(chain: string[], key: string, parts: Parts, photo: boolean) {
  return new Promise<{ model: string; result: unknown }>((resolve, reject) => {
    const ctrl = new AbortController();
    let started = 0, failed = 0, done = false, sawBusy = false, round = 0;
    const t0 = Date.now();
    const timers: number[] = [];
    const finish = (fn: () => void) => { if (!done) { done = true; timers.forEach(clearTimeout); clearTimeout(cap); ctrl.abort(); fn(); } };
    const cap = setTimeout(() => finish(() => reject(new CallError("timeout", true))), TOTAL_MS);
    const launched = new Set<string>();
    const launch = (m: string) => {
      if (done || launched.has(m)) return;
      launched.add(m); started++;
      callOne(m, key, parts, ctrl.signal, photo)
        .then((r) => finish(() => resolve(r)))
        .catch((e: CallError) => {
          failed++;
          if (e.busy) sawBusy = true;
          if (done) return;
          if (e.message === "key") return finish(() => reject(new CallError("key", false)));
          // Everything running has failed: start the next waiting model now instead of waiting for its timer.
          if (failed === started) {
            const n = chain.find((x) => !launched.has(x));
            if (n) launch(n);
            // Google said "overloaded" everywhere: wait a moment and try the whole list again, until the time limit.
            else if (sawBusy && Date.now() - t0 < TOTAL_MS - 8000) { round++; timers.push(setTimeout(() => { launched.clear(); chain.slice(0, 3).forEach(launch); }, 1500 * round)); }
            else finish(() => reject(new CallError(sawBusy ? "busy" : "failed", sawBusy)));
          }
        });
    };
    const s0 = START_AT[chain[0]] ?? 0;
    chain.forEach((m) => { const at = Math.max(0, (START_AT[m] ?? 9000) - s0); at ? timers.push(setTimeout(() => launch(m), at)) : launch(m); });
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY secret is not set on this project" }, 500);
  const all = [Deno.env.get("GEMINI_MODEL"), ...BASE_CHAIN].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);
  const ok = all.filter(usable), chain = ok.length ? ok : all;

  let body: { image?: string; mimeType?: string; text?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }

  let parts: Parts;
  const text = (body.text || "").trim();
  if (text && !body.image) {
    parts = [{ text: TEXT_PROMPT(text) }];
  } else {
    const image = (body.image || "").replace(/^data:[^;]+;base64,/, "");
    const mimeType = body.mimeType || "image/jpeg";
    if (!image) return json({ error: "Send a photo or a description" }, 400);
    if (!ALLOWED.includes(mimeType)) return json({ error: "Use a JPEG, PNG or WebP image" }, 400);
    if (image.length > MAX_B64_CHARS) return json({ error: "Image too large" }, 413);
    parts = [{ text: PHOTO_PROMPT + (text ? NOTE(text) : "") }, { inline_data: { mime_type: mimeType, data: image } }];
  }

  const t0 = Date.now();
  try {
    const photo = !!body.image;
    const { model, result } = await race(chain, key, parts, photo);
    console.log(`Scan OK via ${model} in ${Date.now() - t0}ms (${photo ? (text ? "photo+note" : "photo") : "text"})`);
    return json({ ...(result as Record<string, unknown>), model });
  } catch (e) {
    const ce = e as CallError;
    console.error("Scan failed", ce.message, `${Date.now() - t0}ms`);
    if (ce.message === "key") return json({ error: "The AI key was rejected" }, 502);
    return json(
      { error: ce.busy ? "Google's AI servers are overloaded right now. Wait a minute and try again." : "ENDURA AI could not read that. Try again." },
      ce.busy ? 503 : 502,
    );
  }
});
