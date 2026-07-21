// Webview script for AI Profiles (loaded as external file via asUri)
// No inline template literals / quotes that would break document.write.

function showErr(msg: string): void {
  var el = document.getElementById("list");
  if (el) el.innerHTML = '<div style="padding:12px;color:#f14c4c;font-size:12px">Error: ' + msg + "</div>";
}
function setFoot(s: string): void {
  var f = document.getElementById("footer");
  if (f) f.textContent = s;
}

interface ProvInfo { color: string; label: string; }
var PROV_MAP: { [k: string]: ProvInfo } = {};

declare function acquireVsCodeApi(): any;
var vsc: any;
var all: any[] = [];
var sel: string | null = null;
var akVis = false;
var mdVis = false;
var gotMsg = false;

function pm(t: string, d?: any): void { vsc.postMessage(Object.assign({ type: t }, d || {})); }

function getProvColor(p: string): string { return (PROV_MAP[p] && PROV_MAP[p].color) || "#6b7280"; }
function getProvLabel(p: string): string { return (PROV_MAP[p] && PROV_MAP[p].label) || p; }
function getMeta(p: any): string {
  var ms = p.models || [];
  if (ms.length > 0) return esc(ms[0].split("/").pop() || ms[0]) + (ms.length > 1 ? " +" + (ms.length - 1) : "");
  if (p.modelName) return esc(p.modelName);
  return getProvLabel(p.provider);
}
function ta(ts: number): string {
  if (!ts) return "";
  var d = Date.now() / 1000 - ts;
  if (d < 60) return "baru";
  if (d < 3600) return Math.floor(d / 60) + "m";
  if (d < 86400) return Math.floor(d / 3600) + "j";
  return Math.floor(d / 86400) + "h";
}
function esc(s: any): string {
  if (!s) return "";
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function render(): void {
  var q = (document.getElementById("q") as HTMLInputElement).value || "";
  q = q.toLowerCase();
  var f = q
    ? all.filter(function (p) {
        return p.name.toLowerCase().includes(q) || p.provider.toLowerCase().includes(q) || (p.models || []).some(function (m: string) { return m.toLowerCase().includes(q); });
      })
    : all;
  var list = document.getElementById("list");
  var ec = document.getElementById("empty");
  if (f.length === 0) {
    if (ec) { ec.style.display = "flex"; ec.innerHTML = "<div><p>" + (all.length === 0 ? "Belum ada profile." : "Tidak ada hasil pencarian.") + "</p>" + (all.length === 0 ? '<p style="font-size:11px;margin-top:8px;color:var(--ts)">Klik tombol di atas.</p>' : "") + "</div>"; }
    if (list) list.innerHTML = "";
  } else {
    if (ec) ec.style.display = "none";
    if (list) {
      list.innerHTML = f.map(function (p) {
        var c = getProvColor(p.provider);
        var meta = getMeta(p);
        var t = ta((p.last_used || p.lastUsed));
        return '<div class="item' + (p.id === sel ? " sel" : "") + '" data-id="' + p.id + '"><span class="dot" style="background:' + c + '"></span><div class="info"><div class="nm">' + esc(p.name) + '</div><div class="mt">' + meta + '</div></div><span class="tm">' + t + "</span></div>";
      }).join("");
      Array.prototype.forEach.call(list.querySelectorAll(".item"), function (it: any) {
        it.addEventListener("click", function () { selProf(it.getAttribute("data-id")); });
      });
    }
  }
  document.getElementById("footer")!.textContent = f.length + " profile";
  if (sel && !f.find(function (p) { return p.id === sel; })) clearDet();
}

function selProf(id: string): void {
  sel = id;
  var p = all.find(function (x) { return x.id === id; });
  if (p) showDet(p);
  render();
}
function clearDet(): void {
  sel = null;
  mdVis = false;
  var det = document.getElementById("detail"); if (det) det.style.display = "none";
  var ec = document.getElementById("empty"); if (ec) ec.style.display = "flex";
}
function showDet(p: any): void {
  if (!p) return;
  var ec = document.getElementById("empty"); if (ec) ec.style.display = "none";
  var det = document.getElementById("detail"); if (det) det.style.display = "block";
  (document.getElementById("dd") as HTMLElement).style.background = getProvColor(p.provider);
  (document.getElementById("dn") as HTMLElement).textContent = esc(p.name);
  (document.getElementById("dp") as HTMLElement).textContent = getProvLabel(p.provider);
  var ak = (p.api_key || p.apiKey || ""); var mk = ak.slice(0, 8) + "...." + ak.slice(-4);
  (document.getElementById("dk") as HTMLElement).innerHTML = akVis
    ? esc(ak) + ' <button id="kb">hide</button>'
    : '<span class="mk">' + esc(mk) + '</span> <button id="kb">show</button>';
  var kb = document.getElementById("kb"); if (kb) kb.addEventListener("click", toggleKey);
  var ms = p.models || (p.modelId ? [p.modelId] : []);
  var mp = p._modelPricing || {};
  // Summary tags
  (document.getElementById("dm") as HTMLElement).innerHTML = ms.length
    ? ms.map(function (m: string) { return '<span class="mtag">' + esc(m) + "</span>"; }).join("")
    : '<span style="color:var(--ts)">none</span>';
  // Expanded model detail
  if (ms.length > 0) {
    var mh = ms.map(function (m: string) {
      var pr = mp[m];
      var detail = "";
      if (pr) { detail = ' <span style="color:var(--ts);font-size:10px">' + esc(pr.ctx) + " ctx | " + esc(pr.input) + "/" + esc(pr.output) + "</span>"; }
      return '<div style="padding:4px 8px;font-size:11px;border-bottom:1px solid var(--border)"><span class="mtag">' + esc(m) + "</span>" + detail + "</div>";
    }).join("");
    (document.getElementById("md") as HTMLElement).innerHTML = mh;
  } else {
    (document.getElementById("md") as HTMLElement).innerHTML = "";
  }
  // Toggle expand/collapse
  var mt = document.getElementById("mt");
  if (mt) { mt.textContent = mdVis ? "▾" : "▶"; mt.onclick = toggleModels; }
  (document.getElementById("md") as HTMLElement).style.display = mdVis ? "block" : "none";
  var dpp = document.getElementById("dpp"); if (dpp) dpp.style.display = (p.project_path || p.projectPath) ? "block" : "none";
  if (p.project_path || p.projectPath) (document.getElementById("dpv") as HTMLElement).textContent = esc(p.project_path || p.projectPath);
  var dnt = document.getElementById("dnt"); if (dnt) dnt.style.display = p.notes ? "block" : "none";
  if (p.notes) (document.getElementById("dnv") as HTMLElement).textContent = esc(p.notes);
  var t: string[] = [];
  if (p.created_at || p.createdAt) t.push("Dibuat " + ta(p.created_at || p.createdAt));
  if (p.last_used || p.lastUsed) t.push("Terakhir " + ta(p.last_used || p.lastUsed));
  (document.getElementById("dtime") as HTMLElement).textContent = t.join(" - ");
}
function toggleKey(): void {
  akVis = !akVis;
  var p = all.find(function (x) { return x.id === sel; });
  if (p) showDet(p);
}
function toggleModels(): void {
  mdVis = !mdVis;
  var p = all.find(function (x) { return x.id === sel; });
  if (p) showDet(p);
}

try {
  vsc = acquireVsCodeApi();
  setFoot("SCRIPT OK - menunggu data...");
  window.addEventListener("message", function (e: any) {
    var m = e.data;
    gotMsg = true;
    if (m.type === "profiles") {
      try {
        all = m.profiles || [];
        if (m.providerOptions) {
          var pm: any = {};
          (m.providerOptions || []).forEach(function (o: any) { pm[o.value] = { color: o.color, label: o.label }; });
          PROV_MAP = pm;
        }
        setFoot("DATA OK: " + all.length + " profile");
        render();
      } catch (er: any) { showErr("render: " + String(er)); }
    }
  });
  var dlb = document.getElementById("dlb"); if (dlb) dlb.addEventListener("click", function () { if (sel) pm("launchProfile", { id: sel }); });
  var eb = document.getElementById("eb"); if (eb) eb.addEventListener("click", function () { if (sel) pm("editProfile", { id: sel }); });
  var xb = document.getElementById("xb"); if (xb) xb.addEventListener("click", function () { if (sel) pm("deleteProfile", { id: sel }); });
  var qs = document.getElementById("q"); if (qs) qs.addEventListener("input", render);
  setTimeout(function () { if (!gotMsg) setFoot("ERROR: TIDAK ADA PESAN dari extension dalam 4dtk"); }, 4000);
  pm("ready");
} catch (e: any) { showErr(String(e && e.stack ? e.stack : e)); }
