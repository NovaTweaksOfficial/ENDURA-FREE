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
// Smartest first. If it hasn't answered after DELAY[i] ms, the next model starts racing it.
const BASE_CHAIN = ["gemini-3.1-pro-preview", "gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
const DELAY = [14000, 6000, 4000, 3000, 3000];
const TOTAL_MS = 50_000;

const RULES = `
Method:
1. Identify every distinct food and drink. Be specific (e.g. "grilled chicken breast", "white rice, cooked", "ranch dressing"), not generic. If something is a branded or packaged product, name the product and brand.
2. Work out a realistic portion for each item. For photos, estimate grams from visual references: plate size (a dinner plate is ~26-28 cm), utensils, cups, hands, packaging. If a nutrition label or package text is visible, use it.
3. Count hidden calories: cooking oil, butter, sauces, dressings, cheese, sugar in drinks, fried or breaded coatings, icing.
4. For each item give calories, protein, fat and carbs from standard nutrition data, then add them up for the totals.
5. Sanity check: each item's calories should be close to 4*protein + 4*carbs + 9*fat (within about 10%). Fix mismatches before answering.
6. If there is no food at all, set is_food to false and use zeros.

Rules: name = short friendly meal name (max 40 chars). For each item: qty + unit is a natural serving ("1 cookie", "2 slices", "1 cup", "150 g") and grams is its weight. emoji = one food emoji that fits the item. Totals are the sum of the items. Macros may have one decimal; calories are whole numbers. confidence = "high" only if portions are clear. notes = one short sentence about the biggest uncertainty, or empty. Also estimate total fiber_g, sugar_g and sodium_mg. Max 8 items. Return only the JSON object.`;

const PHOTO_PROMPT = `You are an expert dietitian and food-photo analyst inside a fitness app. Estimate the nutrition of the meal in this photo as accurately as possible.` + RULES;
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

async function callOne(model: string, key: string, parts: Parts, outer: AbortSignal) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const level = model.includes("lite") ? "minimal" : "low";
  const build = (think: boolean) =>
    JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 6144,
        responseMimeType: "application/json",
        responseSchema: SCHEMA,
        ...(think ? { thinkingConfig: { thinkingLevel: level } } : {}),
      },
    });
  const limit = model.includes("pro") ? 35_000 : 22_000;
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

// Start the smartest model now; start the next one if it fails or is slow. First good answer wins.
function race(chain: string[], key: string, parts: Parts) {
  return new Promise<{ model: string; result: unknown }>((resolve, reject) => {
    const ctrl = new AbortController();
    let next = 0, pending = 0, done = false, sawBusy = false, keyBad = false;
    let timer: number | undefined;
    const finish = (fn: () => void) => { if (!done) { done = true; clearTimeout(timer); clearTimeout(cap); ctrl.abort(); fn(); } };
    const cap = setTimeout(() => finish(() => reject(new CallError("timeout", true))), TOTAL_MS);
    const launch = () => {
      if (done || next >= chain.length) return;
      const idx = next++;
      const m = chain[idx];
      pending++;
      clearTimeout(timer);
      if (next < chain.length) timer = setTimeout(launch, DELAY[idx] ?? 3000);
      callOne(m, key, parts, ctrl.signal)
        .then((r) => finish(() => resolve(r)))
        .catch((e: CallError) => {
          pending--;
          if (e.busy) sawBusy = true;
          if (e.message === "key") keyBad = true;
          if (done) return;
          if (keyBad) return finish(() => reject(new CallError("key", false)));
          if (next < chain.length) launch();
          else if (pending === 0) finish(() => reject(new CallError(sawBusy ? "busy" : "failed", sawBusy)));
        });
    };
    launch();
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return json({ error: "GEMINI_API_KEY secret is not set on this project" }, 500);
  const chain = [Deno.env.get("GEMINI_MODEL"), ...BASE_CHAIN].filter((m, i, a): m is string => !!m && a.indexOf(m) === i);

  let body: { image?: string; mimeType?: string; text?: string };
  try { body = await req.json(); } catch { return json({ error: "Invalid JSON body" }, 400); }

  let parts: Parts;
  const text = (body.text || "").trim();
  if (text) {
    parts = [{ text: TEXT_PROMPT(text) }];
  } else {
    const image = (body.image || "").replace(/^data:[^;]+;base64,/, "");
    const mimeType = body.mimeType || "image/jpeg";
    if (!image) return json({ error: "Send a photo or a description" }, 400);
    if (!ALLOWED.includes(mimeType)) return json({ error: "Use a JPEG, PNG or WebP image" }, 400);
    if (image.length > MAX_B64_CHARS) return json({ error: "Image too large" }, 413);
    parts = [{ text: PHOTO_PROMPT }, { inline_data: { mime_type: mimeType, data: image } }];
  }

  const t0 = Date.now();
  try {
    const { model, result } = await race(chain, key, parts);
    console.log(`Scan OK via ${model} in ${Date.now() - t0}ms (${text ? "text" : "photo"})`);
    return json(result);
  } catch (e) {
    const ce = e as CallError;
    console.error("Scan failed", ce.message, `${Date.now() - t0}ms`);
    if (ce.message === "key") return json({ error: "Gemini rejected the API key" }, 502);
    return json(
      { error: ce.busy ? "Gemini is busy right now. Give it a few seconds and try again." : "Gemini request failed" },
      ce.busy ? 503 : 502,
    );
  }
});
