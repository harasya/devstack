// Webview script for AI Profiles (loaded as external file via asUri)
// No module imports — this runs as a plain script in the webview.
// Type reference: see ../types.ts for the Profile interface.

interface Profile {
  id: string; name: string; provider: string;
  models?: string[]; modelId?: string; modelName?: string;
  api_key?: string; apiKey?: string;
  project_path?: string; projectPath?: string;
  notes?: string;
  last_used?: number; lastUsed?: number;
  created_at?: number; createdAt?: number;
  caveman_level?: number; cavemanLevel?: number;
  fallbackProfiles?: string[]; fallback_profiles?: string[];
  monthly_limit?: number; monthlyLimit?: number;
  monthly_used?: number; monthlyUsed?: number;
  rtk_enabled?: boolean; rtkEnabled?: boolean;
  _modelPricing?: Record<string, { input: string; output: string; ctx: string } | null>;
  _fbNames?: string[];
}

function showErr(msg: string): void {
  const el = document.getElementById("list");
  if (el) el.innerHTML = '<div style="padding:12px;color:#f14c4c;font-size:12px">Error: ' + msg + "</div>";
}
function setFoot(s: string): void {
  const f = document.getElementById("footer");
  if (f) f.textContent = s;
}

interface ProvInfo { color: string; label: string; }
let PROV_MAP: Record<string, ProvInfo> = {};

declare function acquireVsCodeApi(): { postMessage(msg: unknown): void };
const vsc = acquireVsCodeApi();
let all: Profile[] = [];
let sel: string | null = null;
let akVis = false;
let mdVis = false;
let gotMsg = false;

function pm(t: string, d?: Record<string, unknown>): void { vsc.postMessage(Object.assign({ type: t }, d || {})); }

function getProvColor(p: string): string { return PROV_MAP[p]?.color || "#6b7280"; }
function getProvLabel(p: string): string { return PROV_MAP[p]?.label || p; }
function getMeta(p: Profile): string {
  const ms = p.models || [];
  if (ms.length > 0) return esc(ms[0].split("/").pop() || ms[0]) + (ms.length > 1 ? " +" + (ms.length - 1) : "");
  if (p.modelName) return esc(p.modelName);
  return getProvLabel(p.provider);
}
function ta(ts?: number): string {
  if (!ts) return "";
  const d = Date.now() / 1000 - ts;
  if (d < 60) return "now";
  if (d < 3600) return Math.floor(d / 60) + "m";
  if (d < 86400) return Math.floor(d / 3600) + "h";
  return Math.floor(d / 86400) + "d";
}
function esc(s: unknown): string {
  if (!s) return "";
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function render(): void {
  const q = (document.getElementById("q") as HTMLInputElement).value || "";
  const ql = q.toLowerCase();
  const f = ql
    ? all.filter(function (p) {
        return p.name.toLowerCase().includes(ql) || p.provider.toLowerCase().includes(ql) || (p.models || []).some(function (m) { return m.toLowerCase().includes(ql); });
      })
    : all;
  const list = document.getElementById("list");
  const ec = document.getElementById("empty");
  if (f.length === 0) {
    if (ec) { ec.style.display = "flex"; ec.innerHTML = "<div><p>" + (all.length === 0 ? "No profiles yet." : "No search results.") + "</p>" + (all.length === 0 ? '<p style="font-size:11px;margin-top:8px;color:var(--ts)">Click the + button to create one.</p>' : "") + "</div>"; }
    if (list) list.innerHTML = "";
  } else {
    if (ec) ec.style.display = "none";
    if (list) {
      list.innerHTML = f.map(function (p) {
        const c = getProvColor(p.provider);
        const meta = getMeta(p);
        const t = ta((p as unknown as Record<string, unknown>).last_used as number || p.lastUsed);
        return '<div class="item' + (p.id === sel ? " sel" : "") + '" data-id="' + p.id + '"><span class="dot" style="background:' + c + '"></span><div class="info"><div class="nm">' + esc(p.name) + '</div><div class="mt">' + meta + '</div></div><span class="tm">' + t + "</span></div>";
      }).join("");
      Array.prototype.forEach.call(list.querySelectorAll(".item"), function (it: Element) {
        it.addEventListener("click", function () { selProf(it.getAttribute("data-id") || ""); });
      });
    }
  }
  const footer = document.getElementById("footer");
  if (footer) footer.textContent = f.length + " profile";
  if (sel && !f.find(function (p) { return p.id === sel; })) clearDet();
}

function selProf(id: string): void {
  sel = id;
  const p = all.find(function (x) { return x.id === id; });
  if (p) showDet(p);
  render();
}
function clearDet(): void {
  sel = null;
  mdVis = false;
  const det = document.getElementById("detail"); if (det) det.style.display = "none";
  const ec = document.getElementById("empty"); if (ec) ec.style.display = "flex";
}
function showDet(p: Profile): void {
  if (!p) return;
  const ec = document.getElementById("empty"); if (ec) ec.style.display = "none";
  const det = document.getElementById("detail"); if (det) det.style.display = "block";
  (document.getElementById("dd") as HTMLElement).style.background = getProvColor(p.provider);
  (document.getElementById("dn") as HTMLElement).textContent = esc(p.name);
  (document.getElementById("dp") as HTMLElement).textContent = getProvLabel(p.provider);
  const ak = (p.api_key || p.apiKey || "");
  const mk = ak.slice(0, 8) + "...." + ak.slice(-4);
  (document.getElementById("dk") as HTMLElement).innerHTML = akVis
    ? esc(ak) + ' <button id="kb">hide</button>'
    : '<span class="mk">' + esc(mk) + '</span> <button id="kb">show</button>';
  const kb = document.getElementById("kb"); if (kb) kb.addEventListener("click", toggleKey);
  const ms = p.models || (p.modelId ? [p.modelId] : []);
  const mp = (p as unknown as Record<string, unknown>)._modelPricing as Record<string, { ctx: string; input: string; output: string }> || {};
  // Summary tags
  (document.getElementById("dm") as HTMLElement).innerHTML = ms.length
    ? ms.map(function (m) { return '<span class="mtag">' + esc(m) + "</span>"; }).join("")
    : '<span style="color:var(--ts)">none</span>';
  // Expanded model detail
  if (ms.length > 0) {
    const mh = ms.map(function (m) {
      const pr = mp[m];
      const detail = pr ? ' <span style="color:var(--ts);font-size:10px">' + esc(pr.ctx) + " ctx | " + esc(pr.input) + "/" + esc(pr.output) + "</span>" : "";
      return '<div style="padding:4px 8px;font-size:11px;border-bottom:1px solid var(--border)"><span class="mtag">' + esc(m) + "</span>" + detail + "</div>";
    }).join("");
    (document.getElementById("md") as HTMLElement).innerHTML = mh;
  } else {
    (document.getElementById("md") as HTMLElement).innerHTML = "";
  }
  // Toggle expand/collapse
  const mt = document.getElementById("mt");
  if (mt) { mt.textContent = mdVis ? "▾" : "▶"; mt.onclick = toggleModels; }
  (document.getElementById("md") as HTMLElement).style.display = mdVis ? "block" : "none";
  const dpp = document.getElementById("dpp"); if (dpp) dpp.style.display = (p.project_path || p.projectPath) ? "block" : "none";
  if (p.project_path || p.projectPath) (document.getElementById("dpv") as HTMLElement).textContent = esc(p.project_path || p.projectPath || "");
  // Caveman level (always shown)
  const CAVEMAN_LABELS: Record<number, string> = {
    0: "Off — 0% saved",
    1: "Level 1 — ~15% saved (no greetings)",
    2: "Level 2 — ~30% saved (bullet points)",
    3: "Level 3 — ~50% saved (shorthand)",
    4: "Level 4 — ~65% saved (minimal)",
    5: "Level 5 — ~80% saved (telegraphic)",
  };
  const dc = document.getElementById("dcv"); if (dc) dc.style.display = "block";
  const cl = (p as unknown as Record<string, unknown>).caveman_level as number || p.cavemanLevel || 0;
  if (dc) {
    const el = document.getElementById("dcvv");
    if (el) el.textContent = CAVEMAN_LABELS[cl] || "Off — 0% saved";
  }
  // Fallback chain (always shown)
  const dfb = document.getElementById("dfb"); if (dfb) dfb.style.display = "block";
  const fbNames = (p as unknown as Record<string, unknown>)._fbNames as string[] || [];
  if (dfb) {
    const el = document.getElementById("dfbv");
    if (el) {
      el.innerHTML = fbNames.length > 0
        ? fbNames.map(function (n) {
            return '<span class="mtag" style="background:var(--vscode-inputValidation-warningBackground);color:var(--vscode-inputValidation-warningForeground)">\u21B3 ' + esc(n) + "</span>";
          }).join(" ")
        : '<span style="color:var(--ts);font-size:11px">None</span>';
    }
  }
  // Quota (always shown)
  const dq = document.getElementById("dq"); if (dq) dq.style.display = "block";
  const lim = (p as unknown as Record<string, unknown>).monthly_limit as number || p.monthlyLimit || 0;
  const used = (p as unknown as Record<string, unknown>).monthly_used as number || p.monthlyUsed || 0;
  if (dq) {
    const el = document.getElementById("dqv");
    if (el) {
      if (lim > 0) {
        const pct = Math.min(100, Math.round((used / lim) * 100));
        const barColor = pct > 90 ? "#f14c4c" : pct > 70 ? "#e5a700" : "#0e639c";
        el.innerHTML =
          '<div style="display:flex;align-items:center;gap:8px">' +
          '<div style="flex:1;height:6px;background:var(--input-bg);border-radius:3px;overflow:hidden">' +
          '<div style="height:100%;width:' + pct + '%;background:' + barColor + ';border-radius:3px"></div>' +
          "</div>" +
          '<span style="font-size:11px">$' + used.toFixed(1) + " / $" + lim.toFixed(0) + "</span>" +
          "</div>";
      } else {
        el.innerHTML = '<span style="color:var(--ts);font-size:11px">-</span>';
      }
    }
  }
  // RTK Token Saver — always-on (auto compress + prune tool_result)
  const drtk = document.getElementById("drtk"); if (drtk) drtk.style.display = "block";
  if (drtk) {
    const el = document.getElementById("drtkv");
    if (el) el.innerHTML = '<span style="color:#4ec9b0">\u2713 ON</span> <span style="color:var(--ts);font-size:10px">(auto compress + prune — saves ~40-60% context tokens)</span>';
  }
  const dnt = document.getElementById("dnt"); if (dnt) dnt.style.display = p.notes ? "block" : "none";
  if (p.notes) { const el = document.getElementById("dnv"); if (el) el.textContent = esc(p.notes); }
  const t: string[] = [];
  if (p.created_at || p.createdAt) t.push("Created " + ta(p.created_at || p.createdAt));
  if (p.last_used || p.lastUsed) t.push("Used " + ta(p.last_used || p.lastUsed));
  const dtimeEl = document.getElementById("dtime"); if (dtimeEl) dtimeEl.textContent = t.join(" - ");
}
function toggleKey(): void {
  akVis = !akVis;
  const p = all.find(function (x) { return x.id === sel; });
  if (p) showDet(p);
}
function toggleModels(): void {
  mdVis = !mdVis;
  const p = all.find(function (x) { return x.id === sel; });
  if (p) showDet(p);
}

try {
  setFoot("Script OK - waiting for data...");
  window.addEventListener("message", function (e: MessageEvent) {
    const m = e.data as { type: string; profiles?: Profile[]; providerOptions?: Array<{ value: string; color: string; label: string }> };
    gotMsg = true;
    if (m.type === "profiles") {
      try {
        all = m.profiles || [];
        if (m.providerOptions) {
          const pm: Record<string, ProvInfo> = {};
          m.providerOptions.forEach(function (o) { pm[o.value] = { color: o.color, label: o.label }; });
          PROV_MAP = pm;
        }
        setFoot("Loaded: " + all.length + " profile(s)");
        render();
      } catch (er) { showErr("render: " + String(er)); }
    }
  });
  const dlb = document.getElementById("dlb"); if (dlb) dlb.addEventListener("click", function () { if (sel) pm("launchProfile", { id: sel }); });
  const eb = document.getElementById("eb"); if (eb) eb.addEventListener("click", function () { if (sel) pm("editProfile", { id: sel }); });
  const xb = document.getElementById("xb"); if (xb) xb.addEventListener("click", function () { if (sel) pm("deleteProfile", { id: sel }); });
  const qs = document.getElementById("q"); if (qs) qs.addEventListener("input", render);
  setTimeout(function () { if (!gotMsg) setFoot("ERROR: No message from extension in 4s"); }, 4000);
  pm("ready");
} catch (e) { showErr(String((e as Error)?.stack || e)); }
