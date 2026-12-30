// Modtager punkter fra Overland. Adgang styres af nøglen, som databasen tjekker; funktionen har ingen særlige rettigheder.
const URL_ = Deno.env.get("SUPABASE_URL") ?? "", KEY = "sb_publishable_ZvKNmL-ddqzzbEEaCm7jZw_q0JtrIjL";
const svar = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
// Overland indstilles herfra: nøjagtigt, når en tur er startet i træningsappen, og groft imellem.
// "both" gør, at iPhonen starter Overland igen, hvis den er blevet lukket i baggrunden.
// Brug ikke tracking_mode "off": så smider Overland 1.3 også turenes punkter væk.
const SET = (aktiv: boolean) => ({
  send_interval: aktiv ? "10s" : "30s",
  main: { tracking_mode: "both", desired_accuracy: aktiv ? "best" : "100m", activity_type: aktiv ? "fitness" : "other", pause_automatically: false, background_indicator: aktiv, logging_mode: "all" },
  trip: { desired_accuracy: "best", activity_type: "fitness", pause_automatically: false, background_indicator: true, logging_mode: "all", batch_size: 500, ask_to_end_when_stopped: true },
});
Deno.serve(async (req) => {
  if (req.method !== "POST") return svar({ error: "Brug POST" }, 405);
  const k = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!/^[0-9a-f]{48}$/.test(k)) return svar({ error: "Nøglen passer ikke. Forbind Overland igen fra træningsappen." }, 401);
  const t = await req.text();
  if (t.length > 3_000_000) return svar({ error: "For mange data" }, 413);
  let b;
  try { b = JSON.parse(t); } catch { return svar({ error: "Ugyldige data" }, 400); }
  const r = await fetch(URL_ + "/rest/v1/rpc/overland_ind", { method: "POST", headers: { "content-type": "application/json", apikey: KEY }, body: JSON.stringify({ k, b }) });
  if (!r.ok) { console.error("rpc", r.status, await r.text()); return svar({ error: "Databasen svarer ikke. Prøver igen." }, 502); }
  const d = await r.json();
  if (d.fejl === "noegle") return svar({ error: "Nøglen passer ikke. Forbind Overland igen fra træningsappen." }, 401);
  if (d.fejl) return svar({ error: "Data blev afvist: " + d.fejl }, 400);
  return svar({ result: "ok", set: SET(!!d.aktiv) });
});
