// Modtager dagens kalorier og protein fra en genvej på iPhonen. Adgang styres af nøglen i adressen, som databasen tjekker.
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", KEY = "sb_publishable_ZvKNmL-ddqzzbEEaCm7jZw_q0JtrIjL";
const svar = (t: string, status = 200) => new Response(t, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
// Genvejen kan sende ét tal eller en linje pr. måltid, med dansk eller engelsk komma og med eller uden enhed
const tal = (s: string) => {
  const m = /\d[\d.,\s\u00a0\u202f]*/.exec(s);
  if (!m) return 0;
  let t = m[0].replace(/\s/g, "");
  const p = t.lastIndexOf("."), c = t.lastIndexOf(","), dec = p >= 0 && c >= 0 ? (p > c ? "." : ",") : p >= 0 ? "." : ",";
  if (p >= 0 && c >= 0) t = t.replaceAll(dec === "." ? "," : ".", "");
  if (t.split(dec).length > 2) t = t.replaceAll(dec, "");
  const n = parseFloat(t.replace(",", "."));
  return isFinite(n) ? (/kj/i.test(s) ? n / 4.184 : n) : 0;
};
const sum = (v: unknown): number => typeof v === "number" ? v : Array.isArray(v) ? v.reduce((s: number, x) => s + sum(x), 0) : typeof v === "string" ? v.split(/[\n;]+/).reduce((s, x) => s + tal(x), 0) : 0;
Deno.serve(async (req) => {
  if (req.method !== "POST") return svar("Adressen virker. Sæt metoden til POST i genvejen.", 405);
  const k = new URL(req.url).searchParams.get("k") ?? "";
  if (!/^[0-9a-f]{48}$/.test(k)) return svar("Adressen passer ikke. Lav en ny i træningsappen.", 401);
  const t = await req.text();
  if (t.length > 200_000) return svar("For mange data", 413);
  let b: Record<string, unknown>;
  try { b = JSON.parse(t); } catch { return svar("Vælg JSON i genvejen.", 400); }
  const f = (r: RegExp) => sum(Object.entries(b ?? {}).find(([n]) => r.test(n.trim()))?.[1]);
  const r = await fetch(URL_ + "/rest/v1/rpc/kost_ind", { method: "POST", headers: { "content-type": "application/json", apikey: KEY }, body: JSON.stringify({ k, b: { kcal: f(/^(kcal|kalorier|energi)$/i), protein: f(/^protein(er)?$/i) } }) });
  if (!r.ok) { console.error("rpc", r.status, await r.text()); return svar("Databasen svarer ikke. Prøv igen.", 502); }
  const d = await r.json();
  if (d.fejl === "noegle") return svar("Adressen passer ikke. Lav en ny i træningsappen.", 401);
  if (d.fejl === "tom") return svar("Der var ingen tal for i dag. Er der skrevet mad ind i dag, og må Genveje læse Sundhed?");
  if (d.fejl) return svar("Tallene blev afvist. De skal være for én dag.", 400);
  return svar(`Gemt: ${d.k ?? "ingen"} kcal og ${d.p ?? "ingen"} g protein`);
});
