/* GAM Hangar – "New aircraft" flow (Нов самолет): registration -> exact aircraft in the 3D hangar.
   Data: data/registrations.json (per-aircraft records, liveries) + data/applicability.json (panel/FIN applicability).
   FOR TRAINING PURPOSES ONLY / САМО С ОБУЧИТЕЛНА ЦЕЛ. Livery = approximation for identification, training purposes. */
"use strict";
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  var REG = null, APP = null, cur = null, loading = null;
  var TYPES = {a318: "A318", a319: "A319", a320: "A320", a321: "A321"};

  function load() {
    if (loading) return loading;
    loading = Promise.all([fetch("data/registrations.json").then(function (r) { return r.json(); }), fetch("data/applicability.json").then(function (r) { return r.json(); })])
      .then(function (a) { REG = a[0]; APP = a[1]; return true; }).catch(function () { loading = null; return false; });
    return loading;
  }
  function norm(s) { return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, ""); }
  function find(s) {
    var n = norm(s); if (!REG) return null; var hit = null;
    Object.keys(REG.aircraft).forEach(function (k) { var a = REG.aircraft[k]; if (norm(a.reg) === n || norm(a.msn) === n && n.length > 2) hit = a; });
    return hit;
  }
  function prettyReg(s) { /* D-AGWC, LZ-AOB, N123AB … keep user form if no dash rule */
    var u = String(s || "").toUpperCase().replace(/\s+/g, "");
    if (u.indexOf("-") < 0) { var m = /^([A-Z]{1,2})([A-Z0-9]{3,5})$/.exec(u); if (m && /^(D|F|G|I|9H|EC|LZ|OE|OO|PH|HB|SE|OY|LN|OH|SP|TC|YR|HA|LY|LX|CS|EI|TF|SX|9A|S5|4O|ER|UR|ZS|VP|VT|JA|HL|B|A6|A7|9K|RA)$/.test(m[1])) return m[1] + "-" + m[2]; }
    return u;
  }
  function ddmmyyyy(d) { var m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(d || ""); return m ? (m[3] ? m[3] + "/" : "") + m[2] + "/" + m[1] : (d || "–"); }

  /* ---------- dialog ---------- */
  function ensureDialog() {
    if ($("#acDlg")) return;
    var d = document.createElement("div"); d.id = "acDlg"; d.className = "acdlg hidden"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = '<div class="acbox"><button class="acx" id="acClose" aria-label="Close">×</button>' +
      '<h2>New aircraft <small lang="bg">Нов самолет</small></h2><p class="acp">Enter the registration – the hangar shows that exact aircraft: type, engines, livery and its own panel set.</p>' +
      '<form id="acForm" autocomplete="off"><input id="acReg" type="text" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="10" placeholder="e.g. D-AGWC"><button class="acgo" type="submit">Show in hangar</button></form>' +
      '<div id="acNote"></div><div id="acKnown" class="acknown"></div>' +
      '<small class="acfoot">Livery approximation for identification, training purposes. For training purposes only · Само с обучителна цел.</small></div>';
    document.body.appendChild(d);
    $("#acClose").addEventListener("click", closeDlg);
    d.addEventListener("click", function (e) { if (e.target === d) closeDlg(); var b = e.target.closest("[data-reg]"); if (b) { $("#acReg").value = b.dataset.reg; submit(b.dataset.reg); } });
    $("#acForm").addEventListener("submit", function (e) { e.preventDefault(); submit($("#acReg").value); });
    $("#acNote").addEventListener("click", function (e) { var b = e.target.closest("#acGeneric"); if (b) generic(); });
  }
  function openDlg() {
    ensureDialog(); var d = $("#acDlg"); d.classList.remove("hidden"); $("#acNote").innerHTML = ""; $("#acReg").value = "";
    load().then(function () {
      if (!REG) { $("#acNote").innerHTML = '<p class="acerr">Could not load the aircraft database. Check the connection.</p>'; return; }
      $("#acKnown").innerHTML = '<div class="acl">In the database</div>' + Object.keys(REG.aircraft).map(function (k) { var a = REG.aircraft[k]; return '<button data-reg="' + esc(a.reg) + '"><b>' + esc(a.reg) + '</b><span>' + esc(a.typeName) + ' · MSN ' + esc(a.msn) + '</span></button>'; }).join("");
    });
    setTimeout(function () { $("#acReg").focus(); }, 60);
  }
  function closeDlg() { var d = $("#acDlg"); if (d) d.classList.add("hidden"); }

  function submit(v) {
    var s = prettyReg(v); if (!norm(s)) { $("#acNote").innerHTML = '<p class="acerr">Type a registration first.</p>'; return; }
    load().then(function () {
      var rec = find(s);
      if (rec) { closeDlg(); show(rec); return; }
      $("#acReg").value = s;
      $("#acNote").innerHTML = '<div class="acunk"><b>' + esc(s) + '</b> – not in database yet.<p>Showing a generic white A320-family aircraft. Pick the type and engine:</p>' +
        '<div class="acsel"><label>Type<select id="acType"><option value="a318">A318</option><option value="a319">A319</option><option value="a320" selected>A320</option><option value="a321">A321</option></select></label>' +
        '<label>Engine<select id="acEng"><option value="CFM56">CFM56</option><option value="V2500">IAE V2500</option></select></label>' +
        '<label>Wingtip<select id="acTip"><option value="sharklet">Sharklets</option><option value="fence">Fences</option></select></label></div>' +
        '<button class="acgo" id="acGeneric">Show generic aircraft</button></div>';
    });
  }
  function generic() {
    var reg = prettyReg($("#acReg").value), t = $("#acType").value, e = $("#acEng").value, tip = $("#acTip").value;
    if (t === "a318") { e = "CFM56"; tip = "fence"; }
    closeDlg(); show(null, {reg: reg, type: t, engine: e, tips: tip});
  }

  /* ---------- show ---------- */
  function ready() { return window.GAMAPI && window.GAMUI && window.GAMH; }
  function show(rec, entered) {
    if (!ready()) { setTimeout(function () { show(rec, entered); }, 300); return; }
    load().then(function () {
      var api = window.GAMAPI, UI = window.GAMUI;
      var ctx = window.GAMH.resolve(rec, APP, entered);
      if (APP.engines[ctx.engine] && APP.engines[ctx.engine].types.indexOf(ctx.variant) < 0 && ctx.engine === "V2500") ctx.engine = "CFM56";
      var lv = rec ? REG.liveries[rec.livery] || REG.liveries["plain-white"] : REG.liveries["plain-white"];
      var reg = rec ? rec.reg : entered.reg;
      cur = {rec: rec, ctx: ctx, lv: lv, reg: reg, entered: entered};
      UI.clearSearch(); UI.closeSheet();
      api.setAircraft({ac: ctx, livery: lv, reg: reg});
      UI.openFamily("a320");
      if (UI.getVariant() !== ctx.variant) UI.setVariant(ctx.variant); else api.rebuild();
      UI.crumb();
      var P = {a318: 31.45, a319: 33.84, a320: 37.57, a321: 44.51}[ctx.variant] || 37.57;
      api.view([P * 1.0, 8.5, -P * 0.95], [0, 3, -P * 0.04], 1600);
      setTimeout(function () { card(); }, 900);
    });
  }

  function counts() { var c = window.GAMAPI.panelCounts(), tot = 0; Object.keys(c).forEach(function (k) { tot += c[k]; }); c.total = tot; return c; }
  function categories() {
    var m = {}; window.GAMAPI.items().forEach(function (it) { var z = /^\d/.test(it.fin) ? it.fin.charAt(0) : ""; if (z) m[z] = (m[z] || 0) + 1; });
    return Object.keys(m).sort().map(function (z) { return {z: z, n: m[z], t: window.GAMH.zoneCategory(z)}; });
  }
  function diffs(c) {
    return (APP.differences || []).filter(function (d) { return Object.keys(d.when).every(function (k) { return k === "engine" ? d.when[k] === c.ctx.engine : k === "tips" ? d.when[k] === c.ctx.tips : true; }); });
  }
  function card() {
    if (!cur || !ready()) return;
    var c = cur, r = c.rec, x = c.ctx, UI = window.GAMUI, h = "", cn = counts(), tn = TYPES[x.variant];
    h += '<div class="stencil acreg">' + esc(c.reg) + '</div><h2>' + esc(r ? r.typeName : "Generic " + tn + " (" + esc(c.reg) + ")") + '</h2>';
    h += '<div class="tags"><span class="tag">' + tn + '</span><span class="tag">' + esc(x.engine === "V2500" ? "IAE V2500" : "CFM56") + '</span><span class="tag">' + (x.tips === "fence" ? "Wingtip fences" : "Sharklets") + '</span>' + (r ? '' : '<span class="tag w">not in database yet</span>') + '</div>';
    if (r) {
      h += '<table class="kv">' + [["Registration", r.reg], ["Type", r.typeName], ["MSN", r.msn], ["Engines", r.engines.count + " × " + r.engines.model], ["Wingtip", x.tips === "fence" ? "Wingtip fences (34.10 m span)" : "Sharklets (35.80 m span)"], ["Operator", r.operator + (r.operatorNote ? "<small>" + esc(r.operatorNote) + "</small>" : "")], ["Lessor", r.lessor || "–"], ["First flight", ddmmyyyy(r.firstFlight)], ["Test registration", r.testReg || "–"], ["Status", r.status]].map(function (p) { return '<tr><td>' + p[0] + '</td><td><b>' + (p[0] === "Operator" ? p[1] : esc(p[1])) + '</b></td></tr>'; }).join("") + '</table>';
      if (r.history && r.history.length) h += '<h3>History</h3><div class="hist">' + r.history.map(function (e) { return '<div><b>' + esc(ddmmyyyy(e.d)) + '</b><span>' + esc(e.t) + '</span></div>'; }).join("") + '</div>';
    } else h += '<p><b>' + esc(c.reg) + '</b> is not in the database yet. Showing a generic white ' + tn + ' with the type and engine you picked. Add the aircraft to <code>data/registrations.json</code> to give it its own record.</p>';
    /* per-aircraft panel set */
    h += '<h3>Panel set for ' + esc(c.reg) + '</h3><p>' + cn.total + ' panels apply to this aircraft: ' + (cn.ac || 0) + ' from the Airbus AC · ' + (cn.schem || 0) + ' schematic' + (cn.zone ? ' · ' + cn.zone + ' tender zone panels' : '') + (cn.door ? ' · ' + cn.door + ' door zones' : '') + (cn.fast ? ' · ' + cn.fast + ' missing-fastener' : '') + '.</p>';
    if (r && r.panelSet && r.panelSet.note) h += '<p class="mut">' + esc(r.panelSet.note) + '</p>';
    h += '<div class="list cats">' + categories().map(function (k) { return '<button data-zq="' + k.z + '00"><b>' + esc(k.t) + '</b><span>' + k.n + ' panels</span><em>›</em></button>'; }).join("") + '</div>';
    h += '<p class="mut">The aircraft is shown clean. Search a FIN or a zone (e.g. <b>520</b>) to fly to its panels and show their stencils and references.</p>';
    var ds = diffs(c); if (ds.length) h += '<h3>Differences vs the A320 family</h3>' + ds.map(function (d) { return '<div class="diff">' + esc(d.text) + '<small>' + esc(d.src) + '</small></div>'; }).join("");
    /* livery */
    h += '<h3>Livery</h3><p class="mut">' + esc(c.lv.note || "") + '</p>' + (c.lv.label ? '<div class="tags"><span class="tag">' + esc(c.lv.label) + '</span></div>' : '');
    if (c.lv.refs && c.lv.refs.length) h += '<div class="refs">' + c.lv.refs.map(function (s) { return '<div class="src"><b>' + esc(s.t) + '</b><small>' + esc(s.lic) + '</small><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + '</a></div>'; }).join("") + '</div>';
    if (r) h += '<h3>Sources</h3>' + r.sources.map(function (s) { return '<div class="src"><b>' + esc(s.t) + '</b><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + '</a></div>'; }).join("");
    h += '<div class="disc"><b>For training purposes only · Само с обучителна цел.</b> Livery approximation for identification, training purposes – third-party photos are references only and are not embedded; operator logos are not reproduced. Not approved maintenance data.</div>';
    UI.openSheet(h, false);
  }

  /* ---------- wiring ---------- */
  function boot() {
    var top = document.querySelector(".top");
    var b = $("#btnNew");
    if (!b && top) {
      b = document.createElement("button");
      b.id = "btnNew";
      b.className = "newbtn";
      b.type = "button";
      b.setAttribute("aria-label", "New aircraft");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>New aircraft</span>';
      var info = $("#btnInfo");
      if (info) top.insertBefore(b, info); else top.appendChild(b);
    }
    if (b && !b._wired) {
      b._wired = true;
      b.addEventListener("click", openDlg);
    }
    var sheet = $("#sheet");
    if (sheet && !sheet._wiredZone) {
      sheet._wiredZone = true;
      sheet.addEventListener("click", function (e) {
        var z = e.target.closest("[data-zq]");
        if (z) {
          var q = z.dataset.zq;
          var qInput = $("#q");
          if (qInput) qInput.value = q;
          if (window.GAMUI && window.GAMUI.runSearch) window.GAMUI.runSearch(q);
        }
      });
    }
    load();
  }
  window.GAMNEW = {
    open: openDlg, show: function (reg) { return load().then(function () { var rec = find(reg); if (rec) show(rec); else show(null, {reg: prettyReg(reg), type: "a320", engine: "CFM56", tips: "sharklet"}); }); },
    suffix: function () { return cur ? " · " + cur.reg : ""; },
    onManualVariant: function () { if (cur) { cur = null; if (window.GAMAPI) window.GAMAPI.setAircraft(null); } },
    current: function () { return cur; }, card: card
  };
  if (document.readyState !== "loading") boot(); else document.addEventListener("DOMContentLoaded", boot);
})();
