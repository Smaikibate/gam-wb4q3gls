/* Global Aerospace Maintenance – Hangar UI. FOR TRAINING PURPOSES ONLY / САМО С ОБУЧИТЕЛНА ЦЕЛ. */
"use strict";
(function () {
  // Force stage to full viewport height
  function forceStage() {
    var stage = document.getElementById("stage");
    var app = document.getElementById("app");
    if (stage) {
      stage.style.position = "fixed";
      stage.style.top = "0";
      stage.style.left = "0";
      stage.style.width = "100vw";
      stage.style.height = "100vh";
      stage.style.zIndex = "1";
    }
    if (app) app.style.height = "100vh";
  }
  forceStage();
  setTimeout(forceStage, 200);
  setTimeout(forceStage, 800);
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); };
  var D = GAMD, api = null;
  D.SAOSET = {}; if (D.SAOZ) Object.keys(D.SAOZ).forEach(function (z) { D.SAOZ[z].split(".").forEach(function (l) { D.SAOSET[z + l] = 1; }); });
  function pnlMeta(fin) {
    var e = (D.PNLSRC && D.PNLSRC[fin]) || {}, src = e.src && e.src.length ? e.src.slice() : (D.SAOSET[fin] ? ["SAO"] : []);
    return {src: src, ac: e.ac && e.ac.length ? e.ac.slice() : (src.length ? ["a319"] : []), name: e.name || ""};
  }
  function acLabel(ac) { return (ac || []).map(function (k) { return (D.VAR[k] && D.VAR[k].name) || k; }).join(" · "); }
  function srcList(fin, extra) {
    var m = pnlMeta(fin), h = "", seen = {};
    m.src.forEach(function (k) { if (D.SRC[k] && !seen[k]) { seen[k] = 1; h += srcBox(k); } });
    (extra || []).forEach(function (k) { if (D.SRC[k] && !seen[k]) { seen[k] = 1; h += srcBox(k); } });
    return h;
  }
  function acTag(fin) {
    var m = pnlMeta(fin); if (!m.ac.length) return "";
    var here = m.ac.indexOf(S.variant) >= 0;
    return '<span class="tag' + (here ? "" : " w") + '">' + (here ? "Listed for " : "Source aircraft: ") + esc(acLabel(m.ac)) + "</span>";
  }

  var S = {mfr: "airbus", fam: null, variant: "a320", search: []};
  var PAL = ["#22d3ee", "#f472b6", "#a3e635", "#fbbf24", "#a78bfa", "#fb7185", "#34d399", "#60a5fa", "#f97316", "#e879f9"];

  function famById(id) { var f = null; D.MFRS.forEach(function (m) { m.families.forEach(function (x) { if (x.id === id) f = Object.assign({mfr: m}, x); }); }); return f; }
  function doc(d) { return typeof d === "string" ? D.SRC[d] : d; }
  function srcBox(d, extra) { d = doc(d); if (!d) return ""; return '<div class="src"><b>' + esc(d.t) + '</b><small>' + esc(d.by) + ' · ' + esc(d.ed) + (extra ? ' · ' + esc(extra) : '') + '</small><a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.url) + '</a></div>'; }
  var DISC = '<div class="disc"><b>For training purposes only · Само с обучителна цел.</b> Not approved maintenance data. Always work from the current AMM, IPC, SRM and your operator’s approved data. Panel shapes are schematic; positions from the cited public documents.</div>';

  /* ---------- dock ---------- */
  function renderDock() {
    var h = "";
    if (S.fam === "a320") {
      h += '<div class="vars"><button class="back" data-back="1">‹ Families</button>';
      D.MFRS[0].families[0].variants.forEach(function (k) { h += '<button class="var' + (S.variant === k ? " on" : "") + '" data-var="' + k + '">' + D.VAR[k].name + '</button>'; });
      h += '</div><div class="vars" style="margin-top:7px"><button class="act" data-card="a320">Data card &amp; sources</button><button class="act" data-panels="1">All panels (FIN list)</button></div>';
      h += '<div class="hint">Tap a panel · zoom in to read the stencilled reference · search FINs above</div>';
    } else {
      h += '<div class="mfrs">';
      D.MFRS.forEach(function (m) { h += '<button class="mfr' + (S.mfr === m.id ? " on" : "") + '" style="--c:' + m.color + '" data-mfr="' + m.id + '"><i></i>' + esc(m.name) + '</button>'; });
      h += '<button class="mfr lib" data-lib="1">All families · sources</button></div><div class="fams">';
      var m = D.MFRS.filter(function (x) { return x.id === S.mfr; })[0];
      m.families.forEach(function (f) { h += '<button class="fam' + (S.fam === f.id ? " on" : "") + '" data-fam="' + f.id + '"><em class="' + (f.status === "3d" ? "d3" : "") + '">' + (f.status === "3d" ? "3D" : "DATA") + '</em><b>' + esc(f.name) + '</b><span>' + esc(f.sub) + '</span></button>'; });
      h += '</div>';
    }
    $("#dock").innerHTML = h;
  }
  $("#dock").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.mfr) { S.mfr = b.dataset.mfr; renderDock(); if (api) api.familyView(S.mfr === "airbus" ? "a320" : S.mfr === "boeing" ? "b737" : S.mfr === "embraer" ? "ejet" : "atr600"); }
    else if (b.dataset.fam) openFamily(b.dataset.fam);
    else if (b.dataset.back) { S.fam = null; renderDock(); crumb(); closeSheet(); clearSearch(); if (api) api.overview(); }
    else if (b.dataset["var"]) setVariant(b.dataset["var"]);
    else if (b.dataset.card) familyCard("a320");
    else if (b.dataset.panels) panelList();
    else if (b.dataset.lib) library();
  });
  function crumb() {
    var t = "Hangar";
    if (S.fam) { var f = famById(S.fam); t += " › " + f.mfr.name + " › " + f.name; if (S.fam === "a320") t += " › " + D.VAR[S.variant].name; }
    if (window.GAMNEW && S.fam === "a320") t += window.GAMNEW.suffix();
    $("#crumb").textContent = t;
  }
  function openFamily(id, mfr) {
    var f = famById(id); if (!f) return;
    S.mfr = f.mfr.id;
    if (f.status === "3d") { S.fam = id; renderDock(); crumb(); if (api) api.familyView("a320"); toast("A320 family · choose a variant: A318 · A319 · A320 · A321", 2600); }
    else { S.fam = null; renderDock(); crumb(); familyCard(id); if (api) api.familyView(f.mfr.id === "boeing" ? "b737" : f.mfr.id === "embraer" ? "ejet" : f.mfr.id === "atr" ? "atr600" : "a320"); }
  }
  function setVariant(k) {
    if (window.GAMNEW && window.GAMNEW.current() && window.GAMNEW.current().ctx.variant !== k) window.GAMNEW.onManualVariant();
    if (k === S.variant && api) { api.familyView("a320"); return; }
    S.variant = k; renderDock(); crumb(); clearSearch(true);
    if (api) { api.setVariant(k); api.familyView("a320"); }
  }

  /* ---------- sheet ---------- */
  function openSheet(html, peek) { $("#sheetBody").innerHTML = html; var s = $("#sheet"); s.classList.add("open"); s.classList.toggle("peek", !!peek); s.setAttribute("aria-hidden", "false"); $("#sheetBody").scrollTop = 0; }
  function closeSheet() { var s = $("#sheet"); s.classList.remove("open", "peek"); s.setAttribute("aria-hidden", "true"); }
  $("#sx").addEventListener("click", closeSheet);
  $(".grab").addEventListener("click", function () { $("#sheet").classList.toggle("peek"); });
  $("#sheet").addEventListener("click", function (e) {
    var b = e.target.closest("[data-go]"); if (b) { var fin = b.dataset.go; $("#q").value = fin; runSearch(fin); return; }
    var v = e.target.closest("[data-v]"); if (v) { setVariant(v.dataset.v); familyCard("a320"); return; }
    var fm = e.target.closest("[data-of]"); if (fm) { openFamily(fm.dataset.of); return; }
    var fz = e.target.closest("[data-fast]"); if (fz) { if (api) api.setFasteners(fz.checked); return; }
    if (e.target.closest(".sbody h2") && $("#sheet").classList.contains("peek")) $("#sheet").classList.remove("peek");
  });
  var toastT = 0;
  function toast(msg, ms) { var t = $("#toast"); t.innerHTML = msg; t.classList.remove("hidden"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.add("hidden"); }, ms || 4200); }

  function zoneText(fin) {
    var z = fin.match(/^(\d)(\d)(\d)/); if (!z) return "";
    var maj = D.ZONES[z[1]] || "";
    return "Zone " + z[0] + (maj ? " – major zone " + z[1] + "00 · " + maj : "");
  }
  function decode(fin) {
    var m = fin.match(/^(\d{3})([A-Z])([A-Z])$/), out = [];
    out.push(zoneText(fin) + (/^\d{3}/.test(fin) ? (parseInt(fin.charAt(2), 10) % 2 ? " · odd zone digit = LH" : " · even zone digit = RH") : ""));
    if (m) { out.push("“" + m[2] + "” = " + (m[2].charCodeAt(0) - 64 - (m[2] > "I" ? 1 : 0) - (m[2] > "O" ? 1 : 0)) + "ᵗʰ door/panel in the zone sequence"); out.push("“" + m[3] + "” = " + (D.LOC[m[3]] || "location letter")); }
    return out;
  }

  /* panel card */
  function panelCard(it, peek) {
    var pn = it.pn, v = D.VAR[S.variant], h = "";
    h += '<div class="stencil" style="' + (it.hlCol ? "color:" + it.hlCol : "") + '">' + esc(it.fin) + '</div><h2>' + esc(pn.name || (it.fast ? it.fast.name : "")) + '</h2>';
    if (it.kind === "ac") {
      var q = it.ac, lr = q[1] < 0 ? "LH" : q[1] > 0 ? "RH" : "CL";
      h += '<div class="tags"><span class="tag">ATA ' + pn.ata + ' · ' + esc(D.ATA[pn.ata] || pn.sys) + '</span><span class="tag">' + lr + '</span><span class="tag">' + esc(zoneText(it.fin).split(" – ")[0]) + '</span><span class="tag w">' + v.name + '</span></div>';
      h += '<h3>Where to look</h3><div class="look">';
      h += '<div><b>AMM</b><span>Chapter <b>06</b> – access doors &amp; panels: locate <b>' + esc(it.fin) + '</b>. System tasks: chapter <b>' + pn.ata + '</b> (' + esc(D.ATA[pn.ata] || pn.sys) + ').</span></div>';
      h += '<div><b>IPC</b><span>Access-door/panel figure for ' + esc(it.fin) + ' in your current IPC (airnavX). <i>Pointer only – no part numbers in this app.</i></span></div>';
      h += '<div><b>Public</b><span>Airbus ' + v.name + ' AC <b>' + esc(pn.src) + '</b> – ground-service connection table.</span></div></div>';
      h += '<h3>Position (Airbus AC, approximate)</h3><table class="kv">';
      h += '<tr><td>Aft of nose</td><td><b>' + q[0].toFixed(2) + ' m</b></td></tr>';
      h += '<tr><td>From aircraft centreline</td><td><b>' + Math.abs(q[1]).toFixed(2) + ' m ' + (q[1] < 0 ? "LH" : q[1] > 0 ? "RH" : "") + '</b>' + (pn.note && /centerline/.test(pn.note) ? '<small>' + esc(pn.note) + '</small>' : '') + '</td></tr>';
      h += '<tr><td>Mean height from ground</td><td><b>' + q[2].toFixed(2) + ' m</b><small>“Distances are approximate” (AC note)</small></td></tr></table>';
      if (pn.note && !/centerline/.test(pn.note)) h += '<p>' + esc(pn.note) + '</p>';
      h += '<h3>FIN decoded</h3><p>' + decode(it.fin).map(esc).join("<br>") + '</p>';
      h += '<h3>Source</h3>' + srcBox(v.ac, pn.src) + (pn.extra ? srcBox(pn.extra) : "") + srcBox("ATA", "FIN letter convention");
    } else if (it.kind === "schem") {
      h += '<div class="tags"><span class="tag">ATA ' + pn.ata + ' · ' + esc(pn.sys) + '</span><span class="tag">' + esc(zoneText(it.fin).split(" – ")[0]) + '</span><span class="tag w">position schematic</span></div>';
      h += '<h3>Where to look</h3><div class="look"><div><b>AMM</b><span>Chapter <b>06</b> – access doors &amp; panels: <b>' + esc(it.fin) + '</b>; system chapter <b>' + pn.ata + '</b>.</span></div><div><b>IPC</b><span>Door/panel figure in your current IPC (pointer only, no P/N here).</span></div></div>';
      h += '<p>The FIN and its purpose are public (' + esc(pn.src) + '). The exact position is not tabulated in a free public source, so the marking on the model is <b>schematic</b>.</p>';
      h += '<h3>FIN decoded</h3><p>' + decode(it.fin).map(esc).join("<br>") + '</p>';
      h += '<h3>Source</h3>' + srcBox(pn.srcId) + (/AC/.test(pn.src) ? srcBox(D.VAR[S.variant].ac, "APU access-door figure") : "");
    } else if (it.kind === "fast") {
      var r = it.fast, cls = {red: "r", amber: "a", green: "g"}[r.sev];
      h += '<div class="tags"><span class="tag ' + cls + '">' + (r.sev === "red" ? "Not permitted / immediately" : r.sev === "amber" ? "Limited missing fasteners" : "More tolerant") + '</span><span class="tag">' + esc(r.side.toUpperCase()) + '</span><span class="tag w">A320neo reference</span></div>';
      h += '<h3>Missing-fastener rule</h3><p>' + esc(r.rule) + '</p><h3>Interval</h3><p>' + esc(r.interval) + '</p>';
      h += '<h3>Where to look</h3><div class="look"><div><b>AMM</b><span>Chapter <b>06</b> – panel ' + esc(r.fin) + (r.refs && r.refs.length ? '; references named in the article: <b>' + r.refs.map(esc).join(", ") + '</b>' : '') + '</span></div><div><b>SRM</b><span>Allowable damage / high-speed tape per your current SRM.</span></div></div>';
      h += '<p>Position on the model is <b>schematic</b> (from the article diagram).</p><h3>Source</h3>' + srcBox("AHFAST");
    } else if (it.kind === "zone") {
      var zn = it.fin.slice(0, 3), sib = api.items().filter(function (x) { return x.fin !== it.fin && x.fin.slice(0, 3) === zn; });
      var meta = pnlMeta(it.fin);
      if (meta.name) h = h.replace(esc(pn.name || (it.fast ? it.fast.name : "")), esc(meta.name));
      h += '<div class="tags"><span class="tag">' + esc(zoneText(it.fin).split(" – ")[0]) + '</span><span class="tag">' + esc(D.ZONES[zn.charAt(0)] || "") + '</span><span class="tag w">approximate position</span>' + acTag(it.fin) + (meta.src.length > 1 ? '<span class="tag">' + meta.src.length + ' public sources</span>' : '') + '</div>';
      h += '<h3>Where to look</h3><div class="look"><div><b>Zone</b><span>Zone <b>' + esc(zn) + '</b> · ' + esc(D.ZONES[zn.charAt(0)] || "") + '. Search <b>' + esc(zn) + '</b> to light up every panel of this zone.</span></div><div><b>AMM</b><span>Chapter <b>06</b> – access doors &amp; panels: locate <b>' + esc(it.fin) + '</b>.</span></div></div>';
      h += '<p>The panel ID and zone come from public official documents (government tender and/or airworthiness directive). Those documents give no drawing, so the marking sits inside the <b>zone area</b> – <b>position approximate</b>. Check the real position on the aircraft. Source aircraft: <b>' + esc(acLabel(meta.ac) || "A319") + '</b>' + (meta.ac.indexOf(S.variant) < 0 ? " – confirm this panel exists on the " + esc(D.VAR[S.variant].name) + "." : ".") + '</p>';
      h += '<h3>FIN decoded</h3><p>' + decode(it.fin).map(esc).join("<br>") + '</p>';
      if (sib.length) h += '<h3>Other panels in zone ' + esc(zn) + ' (' + sib.length + ')</h3><div class="chipsrow">' + sib.slice(0, 40).map(function (x) { return '<button data-go="' + esc(x.fin) + '">' + esc(x.fin) + '</button>'; }).join("") + (sib.length > 40 ? '<span class="more">+' + (sib.length - 40) + ' more – search the zone</span>' : '') + '</div>';
      h += '<h3>Source</h3>' + srcList(it.fin) + srcBox("ATA", "FIN letter convention");
    } else if (it.kind === "door") {
      var d = it.door;
      h += '<div class="tags"><span class="tag">ATA 52 · Doors</span><span class="tag">Zone ' + esc(it.fin) + '</span></div>';
      h += '<table class="kv"><tr><td>Door location aft of nose (AC 2-7-0)</td><td><b>' + d[1].toFixed(2) + ' m</b></td></tr></table>';
      h += '<p>Doors are a zone in themselves – only the zone number is used (AviationHunt ATA 06).</p><h3>Source</h3>' + srcBox(D.VAR[S.variant].ac, "2-7-0 door location") + srcBox("AH06") + srcBox("SAO") + srcBox("SKAMP") + srcBox("FAA080420");
    }
    if (it.kind !== "zone") { var mx = pnlMeta(it.fin); if (mx.src.length) h += srcList(it.fin); if (mx.ac.length) h += "<p style=\"color:var(--mut);font-size:12px\">Source aircraft: " + esc(acLabel(mx.ac)) + ".</p>"; }
    openSheet(h + DISC, peek);
  }

  /* family card */
  function familyCard(id) {
    var f = famById(id), h = "";
    if (id === "a320") {
      var v = D.VAR[S.variant];
      h += '<h2>Airbus A320 family</h2><p style="color:var(--mut)">' + esc(f.sub) + '</p><div class="seg">';
      f.variants.forEach(function (k) { h += '<button data-v="' + k + '" class="' + (k === S.variant ? "on" : "") + '">' + D.VAR[k].name + '</button>'; });
      h += '</div><h3>' + v.name + ' · key data</h3><table class="kv">';
      h += '<tr><td>Overall length</td><td><b>' + v.L.toFixed(2) + ' m</b><small>AC 2-2-0</small></td></tr>';
      h += '<tr><td>Wing span</td><td><b>' + (v.sharklet ? "35.80 m (sharklets) / 34.10 m (tip fence)" : "34.10 m (wing-tip fence)") + '</b><small>AC 2-2-0</small></td></tr>';
      h += '<tr><td>Wheelbase</td><td><b>' + v.wb.toFixed(2) + ' m</b><small>AC 2-2-0</small></td></tr>';
      h += '<tr><td>Max take-off weight (certified)</td><td><b>' + esc(v.mtow) + '</b><small>FAA TCDS A28NM Rev 55 – aircraft use an AFM weight variant</small></td></tr>';
      h += '<tr><td>Seats</td><td><b>' + esc(v.seats) + '</b><small>max. passengers: ' + esc(v.maxPax) + '</small></td></tr>';
      h += '<tr><td>Engines</td><td><b>' + esc(v.engines) + '</b><small>FAA TCDS A28NM</small></td></tr>';
      h += '<tr><td>Jacking</td><td><b>at not more than ' + esc(v.jackKg) + '</b><small>AC 2-14-0 · points FR8 + RIB9 (×2)</small></td></tr>';
      h += '<tr><td>ARFF category</td><td><b>' + esc(v.arff) + '</b><small>Airbus ARFF categories, Iss. 3.0 (2023)</small></td></tr></table>';
      h += '<h3>Common to the family</h3><table class="kv">';
      D.COMMON.forEach(function (r) { h += '<tr><td>' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b><small>' + esc(r[2]) + '</small></td></tr>'; });
      h += '</table><label class="tog"><span>Show missing-fastener panels (AviationHunt, A320 only)</span><input type="checkbox" data-fast="1"' + (api && api._fast ? " checked" : "") + '></label>';
      h += '<h3>Sources</h3>' + srcBox(v.ac) + srcBox("FAA28") + srcBox("EASA64", "EU counterpart, cross-check") + srcBox("ARFFCAT") + srcBox("AHFAST") + srcBox("AH06");
    } else {
      h += '<h2>' + esc(f.mfr.name) + ' ' + esc(f.name) + '</h2><p style="color:var(--mut)">' + esc(f.sub) + '</p>';
      h += '<div class="tags"><span class="tag w">Data card · 3D model planned</span></div>';
      h += '<p>The manufacturer publishes a free airport-planning / aircraft-characteristics document for this family. It typically covers dimensions, ground clearances, doors, servicing-point locations (with access-panel FINs where the manufacturer gives them), jacking, towing, ground manoeuvring and pavement data. Values will be added here only after they are transcribed from the document below – nothing is estimated.</p>';
      if (f.note) h += '<p><b>Note:</b> ' + esc(f.note) + '</p>';
      h += '<h3>Public documents</h3>'; f.docs.forEach(function (d) { h += srcBox(d); });
    }
    openSheet(h + DISC);
  }
  function panelList() {
    if (!api) return; var its = api.items(), groups = {}, h = '<h2>' + D.VAR[S.variant].name + ' · panels in 3D</h2><p style="color:var(--mut)">' + its.length + ' marked items. Tap one to fly to it.</p>';
    var zcount = {}, nz = 0; its.forEach(function (it) { if (it.kind === "zone") { var z = it.fin.slice(0, 3); zcount[z] = (zcount[z] || 0) + 1; nz++; } });
    if (nz) { h += '<div class="grp">Zones with tender panels (' + nz + ' panels) – tap a zone</div><div class="list">'; Object.keys(zcount).sort().forEach(function (z) { h += '<button data-go="' + z + '"><b>' + z + '</b><span>' + zcount[z] + ' panels</span></button>'; }); h += '</div>'; }
    its.forEach(function (it) { var k = it.kind === "zone" ? "Zone panels" : it.kind === "door" ? "Doors" : it.kind === "fast" ? "Missing fasteners" : "Ground service"; (groups[k] = groups[k] || []).push(it); });
    Object.keys(groups).forEach(function (k) {
      h += '<div class="grp">' + esc(k) + '</div><div class="list">';
      groups[k].forEach(function (it) { h += '<button data-go="' + esc(it.fin) + '"><b>' + esc(it.fin) + '</b><span>' + esc(it.pn.name || (it.fast ? it.fast.name : "")) + '</span></button>'; });
      h += '</div>';
    });
    openSheet(h + DISC);
  }
  function library() {
    var h = '<h2>All families · sources</h2><p style="color:var(--mut)">Only free public airport-planning / characteristics documents are listed. Tap a family to open its card.</p>';
    D.MFRS.forEach(function (m) {
      h += '<div class="mfrsec" style="--c:' + m.color + '"><i></i>' + esc(m.name) + '</div>';
      m.families.forEach(function (f) {
        h += '<div class="frow"><b>' + esc(f.name) + '</b> <span class="tag">' + (f.status === "3d" ? "3D" : "DATA") + '</span><small>' + esc(f.sub) + '</small>';
        f.docs.forEach(function (d) { var dd = doc(d); if (dd) h += '<a href="' + esc(dd.url) + '" target="_blank" rel="noopener">' + esc(dd.t) + '</a>'; });
        h += '</div>';
      });
    });
    openSheet(h + DISC);
  }
  function tbdCard(n) {
    var h = '<div class="stencil">' + esc(n.fin) + '</div><h2>' + esc(n.name) + '</h2>';
    h += '<div class="tags"><span class="tag">ATA ' + n.ata + '</span><span class="tag w">position TBD in AC</span></div>';
    h += '<p>This FIN appears in public sources but the exact position is not tabulated in the free AC document. Marked schematically on the engine.</p>';
    h += '<h3>Source</h3>' + srcBox("AH06");
    openSheet(h + DISC);
  }
  function unknownCard(u) {
    var h = '<div class="stencil">' + esc(u) + '</div><h2>Unknown FIN</h2>';
    h += '<p>No public source in this app lists this FIN. Showing the zone area only.</p>';
    h += '<h3>Source</h3>' + srcBox("SAO", "panel IDs + zones only · for training purposes") + srcBox("AH06", "major zones");
    openSheet(h + DISC);
  }
  function zoneCard(tok, items) {
    var h = '<h2>Zone ' + esc(tok) + '</h2><p style="color:var(--mut)">' + items.length + ' panels highlighted. Tap one to fly to it.</p><div class="chipsrow">';
    items.forEach(function (it) { h += '<button data-go="' + esc(it.fin) + '">' + esc(it.fin) + '</button>'; });
    h += '</div>';
    openSheet(h + DISC, true);
  }
  function unknownMsg(unknown, tbd) {
    var m = "";
    if (unknown.length) m += "<b>" + unknown.length + " unknown FIN" + (unknown.length > 1 ? "s" : "") + "</b> (no public source)";
    if (tbd.length) m += (m ? " · " : "") + "<b>" + tbd.length + " position TBD</b>";
    return m;
  }
  function clearSearch(keep) {
    if (!keep) { $("#q").value = ""; $("#sugg").classList.add("hidden"); $("#chips").innerHTML = ""; S.search = []; if (api) api.clear(); }
  }
  function runSearch(q) {
    q = (q || "").trim().toUpperCase();
    if (!q) { clearSearch(); return; }
    var toks = q.split(/[\s,]+/).filter(Boolean);
    var found = [], zones = [], tbd = [], unknown = [], inFound = {}, ci = 0;
    toks.forEach(function (t) {
      var it = api && api.items().filter(function (x) { return x.fin === t; })[0];
      if (it) { if (!inFound[t]) { inFound[t] = 1; found.push({item: it, color: PAL[ci++ % PAL.length]}); } }
      else { var n = D.NOPOS.filter(function (x) { return x.fin === t; })[0]; if (n) tbd.push(n); else unknown.push(t); }
    });
    S.search = found;
    var zset = {}; zones.forEach(function (z) { z.items.forEach(function (it) { zset[it.fin] = 1; }); });
    var ch = zones.map(function (z) { return '<button class="chip" style="--c:' + z.color + '" data-zc="' + esc(z.tok) + '"><i></i>Zone ' + esc(z.tok) + ' · ' + z.items.length + '</button>'; }).join("");
    ch += found.filter(function (f) { return !zset[f.item.fin]; }).map(function (f) { return '<button class="chip" style="--c:' + f.color + '" data-c="' + esc(f.item.fin) + '"><i></i>' + esc(f.item.fin) + '</button>'; }).join("");
    ch += tbd.concat(unknown.map(function (u) { return {fin: u}; })).map(function (u) { return '<button class="chip zone" style="--c:#f472b6" data-z="' + esc(u.fin) + '"><i></i>' + esc(u.fin) + ' ?</button>'; }).join("");
    $("#chips").innerHTML = ch;
    if (found.length) {
      api.focus(found);
      if (zones.length === 1 && toks.length === 1 && zones[0].items.length > 1) zoneCard(zones[0].tok, zones[0].items);
      else if (found.length === 1) panelCard(found[0].item, true);
      else { closeSheet(); toast("<b>" + found.length + " panels</b> highlighted" + (zones.length ? " (" + zones.length + " zone" + (zones.length > 1 ? "s" : "") + ", one colour each)" : " in different colours") + ". Tap a chip to fly to it.", 3200); }
      if (unknown.length || tbd.length) toast(unknownMsg(unknown, tbd), 6000);
    } else if (tbd.length) { api.engine(tbd[0].eng, tbd[0].fin + " · engine " + tbd[0].eng + " (position TBD in AC)"); tbdCard(tbd[0]); }
    else if (unknown.length) {
      var u = unknown[0];
      if (/^\d{3}/.test(u)) { api.zone(u, u + " → zone " + u.slice(0, 3) + " (approx.)", S.search); unknownCard(u); }
      else toast("No public source for " + esc(u), 3000);
    }
  }
  $("#q").addEventListener("input", function () {
    var v = this.value.trim().toUpperCase();
    $("#qx").classList.toggle("hidden", !v);
    if (!v) { $("#sugg").classList.add("hidden"); return; }
    var list = api ? api.items().filter(function (it) { return it.fin.indexOf(v) === 0; }).slice(0, 8) : [];
    if (!list.length) { $("#sugg").classList.add("hidden"); return; }
    $("#sugg").innerHTML = list.map(function (it) { return '<button data-s="' + esc(it.fin) + '"><b>' + esc(it.fin) + '</b><span>' + esc(it.pn.name || "") + '</span></button>'; }).join("");
    $("#sugg").classList.remove("hidden");
  });
  $("#sugg").addEventListener("click", function (e) { var b = e.target.closest("[data-s]"); if (b) { $("#q").value = b.dataset.s; $("#sugg").classList.add("hidden"); runSearch(b.dataset.s); } });
  $("#qx").addEventListener("click", function () { clearSearch(); $("#q").focus(); });
  $("#q").addEventListener("keydown", function (e) { if (e.key === "Enter") { $("#sugg").classList.add("hidden"); runSearch(this.value); } });
  $("#chips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !api) return;
    if (b.dataset.zc) { var zs = S.zoneSets && S.zoneSets[b.dataset.zc]; if (zs) { api.focus(zs.items.map(function (it) { return {item: it, color: zs.color}; })); zoneCard(b.dataset.zc, zs.items); } }
    else if (b.dataset.c) { var f = S.search.filter(function (x) { return x.item.fin === b.dataset.c; })[0]; if (f) { api.focusOne(S.search, f.item); panelCard(f.item, true); } }
    else if (b.dataset.z) { var u = b.dataset.z, n = D.NOPOS.filter(function (x) { return x.fin === u; })[0]; if (n) { api.engine(n.eng, n.fin + " (position TBD)"); tbdCard(n); } else { api.zone(u, u + " → zone " + u.slice(0, 3) + " (approx.)", S.search); unknownCard(u); } }
  });

  /* ---------- Major Zones (from Figure 1) ---------- */
  var MAJOR_ZONES = [
    {z: "100", name: "Lower fuselage / belly", color: "#facc15"},
    {z: "200", name: "Cabin / upper fuselage", color: "#f472b6"},
    {z: "300", name: "Empennage / tail", color: "#4ade80"},
    {z: "400", name: "Nacelles / engines", color: "#9ca3af"},
    {z: "500", name: "Right wing", color: "#38bdf8"},
    {z: "600", name: "Left wing", color: "#86efac"},
    {z: "700", name: "Landing gear", color: "#a78bfa"},
    {z: "800", name: "Doors / exits", color: "#f87171"},
    {z: "510", name: "RH wing – leading edge / slat area", color: "#38bdf8"},
    {z: "520", name: "RH wing – mid spar / fuel tank access", color: "#38bdf8"},
    {z: "530", name: "RH wing – trailing edge / flap", color: "#38bdf8"},
    {z: "540", name: "RH wing – lower surface", color: "#38bdf8"},
    {z: "550", name: "RH wing – aileron / outboard", color: "#38bdf8"},
    {z: "560", name: "RH wing – wing tip", color: "#38bdf8"},
    {z: "610", name: "LH wing – leading edge / slat area", color: "#86efac"},
    {z: "620", name: "LH wing – mid spar / fuel tank access", color: "#86efac"},
    {z: "630", name: "LH wing – trailing edge / flap", color: "#86efac"},
    {z: "640", name: "LH wing – lower surface", color: "#86efac"},
    {z: "650", name: "LH wing – aileron / outboard", color: "#86efac"},
    {z: "660", name: "LH wing – wing tip", color: "#86efac"},
    {z: "110", name: "Nose / radome area", color: "#facc15"},
    {z: "121", name: "FWD avionics / lateral", color: "#f472b6"},
    {z: "122", name: "FWD avionics / lateral", color: "#f472b6"},
    {z: "125", name: "NLG well area", color: "#f472b6"},
    {z: "126", name: "NLG well area", color: "#f472b6"},
    {z: "127", name: "AFT avionics", color: "#f472b6"},
    {z: "128", name: "AFT avionics", color: "#f472b6"},
    {z: "131", name: "Lower fuselage mid", color: "#facc15"},
    {z: "132", name: "Lower fuselage mid", color: "#facc15"},
    {z: "147", name: "MLG well LH", color: "#a78bfa"},
    {z: "148", name: "MLG well RH", color: "#a78bfa"},
    {z: "191", name: "Wing root / fairing LH", color: "#facc15"},
    {z: "192", name: "Wing root / fairing RH", color: "#facc15"},
    {z: "193", name: "Wing-to-fuselage fairing", color: "#facc15"},
    {z: "194", name: "Wing-to-fuselage fairing", color: "#facc15"},
    {z: "197", name: "Aft wing fairing", color: "#facc15"},
    {z: "198", name: "Aft wing fairing", color: "#facc15"},
    {z: "211", name: "Nose upper / cockpit area", color: "#f472b6"},
    {z: "212", name: "Nose upper / cockpit area", color: "#f472b6"},
    {z: "311", name: "Aft fuselage", color: "#4ade80"},
    {z: "312", name: "Aft fuselage", color: "#4ade80"},
    {z: "321", name: "Vertical stabilizer lower", color: "#4ade80"},
    {z: "322", name: "Vertical stabilizer", color: "#4ade80"},
    {z: "323", name: "Vertical stabilizer", color: "#4ade80"},
    {z: "324", name: "Vertical stabilizer", color: "#4ade80"},
    {z: "325", name: "Rudder area", color: "#4ade80"},
    {z: "326", name: "Rudder area", color: "#4ade80"},
    {z: "711", name: "NLG – forward", color: "#a78bfa"},
    {z: "712", name: "NLG – mid", color: "#a78bfa"},
    {z: "713", name: "NLG – LH", color: "#a78bfa"},
    {z: "714", name: "NLG – RH", color: "#a78bfa"},
    {z: "715", name: "NLG – aft", color: "#a78bfa"},
    {z: "716", name: "NLG – upper", color: "#a78bfa"},
    {z: "731", name: "MLG LH – outer", color: "#a78bfa"},
    {z: "732", name: "MLG LH – mid", color: "#a78bfa"},
    {z: "733", name: "MLG LH – upper", color: "#a78bfa"},
    {z: "734", name: "MLG LH – well", color: "#a78bfa"},
    {z: "741", name: "MLG RH – outer", color: "#a78bfa"},
    {z: "742", name: "MLG RH – mid", color: "#a78bfa"},
    {z: "743", name: "MLG RH – upper", color: "#a78bfa"},
    {z: "744", name: "MLG RH – well", color: "#a78bfa"},
    {z: "411", name: "Engine LH – inlet", color: "#9ca3af"},
    {z: "413", name: "Engine LH – fan case", color: "#9ca3af"},
    {z: "414", name: "Engine LH – fan case", color: "#9ca3af"},
    {z: "415", name: "Engine LH – mid", color: "#9ca3af"},
    {z: "421", name: "Engine RH – inlet", color: "#9ca3af"},
    {z: "423", name: "Engine RH – fan case", color: "#9ca3af"},
    {z: "424", name: "Engine RH – fan case", color: "#9ca3af"},
    {z: "425", name: "Engine RH – mid", color: "#9ca3af"},
    {z: "431", name: "Engine LH – lower", color: "#9ca3af"},
    {z: "433", name: "Engine LH – lower", color: "#9ca3af"},
    {z: "435", name: "Engine LH – lower", color: "#9ca3af"},
    {z: "437", name: "Engine LH – lower", color: "#9ca3af"},
    {z: "441", name: "Engine RH – lower", color: "#9ca3af"},
    {z: "443", name: "Engine RH – lower", color: "#9ca3af"},
    {z: "445", name: "Engine RH – lower", color: "#9ca3af"},
    {z: "447", name: "Engine RH – lower", color: "#9ca3af"},
    {z: "451", name: "Engine LH – core", color: "#9ca3af"},
    {z: "453", name: "Engine LH – core", color: "#9ca3af"},
    {z: "455", name: "Engine LH – core", color: "#9ca3af"},
    {z: "461", name: "Engine RH – core", color: "#9ca3af"},
    {z: "463", name: "Engine RH – core", color: "#9ca3af"},
    {z: "465", name: "Engine RH – core", color: "#9ca3af"},
    {z: "471", name: "Engine LH – aft", color: "#9ca3af"},
    {z: "473", name: "Engine LH – aft", color: "#9ca3af"},
    {z: "475", name: "Engine LH – aft", color: "#9ca3af"},
    {z: "477", name: "Engine LH – exhaust", color: "#9ca3af"},
    {z: "481", name: "Engine RH – aft", color: "#9ca3af"},
    {z: "483", name: "Engine RH – aft", color: "#9ca3af"},
    {z: "485", name: "Engine RH – aft", color: "#9ca3af"},
    {z: "487", name: "Engine RH – exhaust", color: "#9ca3af"},
    {z: "810", name: "Lower LH fuselage doors", color: "#f87171"},
    {z: "811", name: "Lower LH door", color: "#f87171"},
    {z: "812", name: "Lower LH door", color: "#f87171"},
    {z: "820", name: "Lower RH fuselage doors", color: "#f87171"},
    {z: "822", name: "Lower RH door", color: "#f87171"},
    {z: "824", name: "Lower RH door", color: "#f87171"},
    {z: "825", name: "Lower RH door", color: "#f87171"},
    {z: "826", name: "Lower RH door", color: "#f87171"},
    {z: "827", name: "Lower RH door (A320)", color: "#f87171"},
    {z: "830", name: "Upper LH fuselage doors", color: "#f87171"},
    {z: "831", name: "Upper LH door", color: "#f87171"},
    {z: "832", name: "Upper LH door", color: "#f87171"},
    {z: "833", name: "Upper LH door (A320)", color: "#f87171"},
    {z: "834", name: "Upper LH door", color: "#f87171"},
    {z: "840", name: "Upper RH fuselage doors", color: "#f87171"},
    {z: "841", name: "Upper RH door", color: "#f87171"},
    {z: "842", name: "Upper RH door", color: "#f87171"},
    {z: "843", name: "Upper RH door (A320)", color: "#f87171"},
    {z: "844", name: "Upper RH door", color: "#f87171"}
  ];
  function showMajorZones() {
    if (!api) return;
    var h = '<h2>Major Zones · Figure 1</h2><p style="color:var(--mut)">Tap a zone to highlight its area on the model.</p><div class="chipsrow">';
    MAJOR_ZONES.forEach(function (mz) {
      h += '<button data-go="' + mz.z + '" style="border-color:' + mz.color + ';background:' + mz.color + '22"><b style="color:' + mz.color + '">' + mz.z + '</b> <span>' + esc(mz.name) + '</span></button>';
    });
    h += '</div>';
    openSheet(h + DISC);
    var items = api.items().filter(function (it) { return MAJOR_ZONES.some(function (mz) { return it.fin.indexOf(mz.z) === 0; }); });
    if (items.length) api.focus(items.map(function (it, i) { return {item: it, color: MAJOR_ZONES[i % MAJOR_ZONES.length].color}; }));
  }
  var trainBtn = document.getElementById("btnTrain");
  if (trainBtn) {
    var zBtn = document.createElement("button");
    zBtn.className = "ibtn";
    zBtn.id = "btnZones";
    zBtn.setAttribute("aria-label", "Major Zones");
    zBtn.textContent = "Z";
    zBtn.style.marginRight = "8px";
    trainBtn.parentNode.insertBefore(zBtn, trainBtn);
    zBtn.addEventListener("click", showMajorZones);
  }

  /* ---------- Consumables Cabinet ---------- */
  var CONSUMABLES = [
    {name: "AeroShell Grease 33", pn: "MIL-PRF-23827C Type I / BMS 3-33 / AMS 3052", desc: "Universal airframe grease. Lithium complex, synthetic. -73°C to +121°C. For nearly all airframe points.", img: ""},
    {name: "AeroShell Grease 64", pn: "MIL-G-21164D / DEF STAN 91-57", desc: "Extreme pressure airframe grease with 5% MoS2. Based on Grease 33. For high-load points.", img: ""},
    {name: "AeroShell Grease 22", pn: "MIL-PRF-81322G / DOD-G-24508A", desc: "Versatile multipurpose grease. Clay-thickened synthetic. High load and temperature.", img: ""},
    {name: "AeroShell Grease 7", pn: "MIL-PRF-23827C Type II", desc: "Advanced multipurpose airframe grease. Synthetic diester. -73°C to +149°C.", img: ""},
    {name: "AeroShell Grease 5", pn: "MIL-G-3545C", desc: "Wheel bearing and engine accessory grease. High load, water resistant. -23°C to +177°C.", img: ""},
    {name: "AeroShell Grease 6", pn: "MIL-PRF-24139A", desc: "General purpose airframe grease. Mineral Microgel.", img: ""},
    {name: "AeroShell Grease 14", pn: "MIL-G-25537C", desc: "Leading multipurpose helicopter grease.", img: ""},
    {name: "AeroShell Grease 58", pn: "SAE AMS3058 / AIMS 09-06-003", desc: "Advanced wheel bearing grease. Excellent against salt water and de-icing fluids.", img: ""},
    {name: "AeroShell Fluid 41", pn: "MIL-PRF-5606J / DEF STAN 91-48 Superclean", desc: "Mineral hydraulic fluid, dyed red. Super-clean. For landing gear and hydraulic systems.", img: ""},
    {name: "AeroShell Fluid 31", pn: "MIL-PRF-83282D / NATO H-537", desc: "Synthetic hydrocarbon hydraulic fluid. Fire-resistant, high flash point.", img: ""},
    {name: "AeroShell Fluid 61", pn: "MIL-PRF-46170E Type I / NATO H-544", desc: "Fire-resistant preservative grade synthetic hydraulic fluid.", img: ""},
    {name: "AeroShell Landing Gear Fluid (LGF)", pn: "BMS 3-32C Type II", desc: "Yellow mineral landing gear fluid with extreme pressure additives.", img: ""},
    {name: "AeroShell Fluid 3", pn: "MIL-PRF-7870E / NATO O-142", desc: "General purpose mineral lubricating oil. Low temperature, corrosion inhibited.", img: ""},
    {name: "AeroShell Fluid 12", pn: "MIL-PRF-6085E / NATO O-147", desc: "Synthetic ester oil for aircraft instruments. Low volatility.", img: ""},
    {name: "AeroShell Turbine Oil 500", pn: "MIL-PRF-23699G Grade STD", desc: "Synthetic turbine oil for CFM56 and IAE engines.", img: ""},
    {name: "AeroShell Turbine Oil 560", pn: "MIL-PRF-23699G Grade HTS / SAE AS5780", desc: "High thermal stability turbine oil. Third generation.", img: ""},
    {name: "AeroShell Turbine Oil 390", pn: "DEF STAN 91-94", desc: "3 mm²/s synthetic diester turbine oil.", img: ""},
    {name: "AeroShell Ascender", pn: "SAE AS5780D Grade HPC / MIL-PRF-23699G HTS", desc: "High performance turbine oil.", img: ""},
    {name: "Skydrol LD-4", pn: "AS1241 Type IV", desc: "Phosphate ester hydraulic fluid. Fire-resistant. Common on commercial aircraft.", img: ""},
    {name: "Skydrol 500B-4", pn: "AS1241", desc: "Phosphate ester hydraulic fluid.", img: ""},
    {name: "Mobil HyJet IV-A Plus", pn: "AS1241D Type IV Class 1", desc: "Phosphate ester hydraulic fluid.", img: ""},
    {name: "Ardrox 1900D", pn: "Ardrox 1900D", desc: "Multi-purpose heavy-duty alkaline aircraft cleaner. Thixotropic.", img: ""},
    {name: "Ardrox 5503", pn: "Ardrox 5503", desc: "General purpose non-chlorinated degreaser. Fast evaporating.", img: ""},
    {name: "Ardrox 3965", pn: "Ardrox 3965", desc: "Aircraft exterior cleaner / degreaser.", img: ""},
    {name: "Ardrox AV30", pn: "Ardrox AV30", desc: "Corrosion inhibiting compound (CIC).", img: ""},
    {name: "LPS 1", pn: "LPS 1", desc: "Premium dry film lubricant / penetrant. Grease-free. Safe on paint.", img: ""},
    {name: "LPS 3", pn: "LPS 3", desc: "Premier rust inhibitor. Protects up to 2 years indoors.", img: ""},
    {name: "3M Scotch-Weld EC-2216", pn: "EC-2216", desc: "Two-part epoxy adhesive for structural repairs. Room temperature cure.", img: ""},
    {name: "3M Scotch-Weld DP420", pn: "DP420", desc: "High performance structural epoxy adhesive.", img: ""},
    {name: "Naftoseal MC-236", pn: "Naftoseal MC-236", desc: "Fuel tank / fuselage sealant.", img: ""},
    {name: "Bonderite M-CR 1200S (Alodine 1200S)", pn: "Alodine 1200S", desc: "Chromate conversion coating for aluminum. Corrosion resistant.", img: ""},
    {name: "Molykote 33", pn: "Molykote 33", desc: "Extreme low temperature grease. Silicone based.", img: ""},
    {name: "ACF-50", pn: "ACF-50", desc: "Anti-corrosion formula. Lubricant and protectant.", img: ""},
    {name: "Cor-Ban 23", pn: "Cor-Ban 23", desc: "Corrosion inhibiting compound.", img: ""},
    {name: "WD-40", pn: "WD-40", desc: "Multi-use lubricant and penetrant. Common in line maintenance.", img: ""}
  ];
  function openConsumables() {
    var h = '<h2>Consumables Cabinet</h2>';
    h += '<input id="consSearch" type="search" placeholder="Search by name or P/N…" style="width:100%;padding:10px;margin:8px 0;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:inherit">';
    h += '<div id="consList" class="list">';
    CONSUMABLES.forEach(function (c) {
      h += '<div class="cons-item" data-name="' + esc(c.name.toLowerCase()) + '" data-pn="' + esc(c.pn.toLowerCase()) + '" style="padding:12px 4px;border-bottom:1px solid var(--line)">';
      h += '<b>' + esc(c.name) + '</b><br><small style="color:var(--cy)">' + esc(c.pn) + '</small><br><span style="font-size:13px;color:var(--mut)">' + esc(c.desc) + '</span>';
      h += '</div>';
    });
    h += '</div>';
    openSheet(h + DISC);
    setTimeout(function () {
      var inp = document.getElementById("consSearch");
      if (inp) inp.addEventListener("input", function () {
        var q = this.value.toLowerCase();
        document.querySelectorAll(".cons-item").forEach(function (el) {
          var show = !q || el.dataset.name.indexOf(q) >= 0 || el.dataset.pn.indexOf(q) >= 0;
          el.style.display = show ? "" : "none";
        });
      });
    }, 100);
  }
  var cab = document.getElementById("consCab");
  if (cab) {
    cab.style.cursor = "pointer";
    cab.addEventListener("click", openConsumables);
  }

  /* ---------- Training Room (ATA 20 public clips) ---------- */
  var TRAIN = [
    {cat: "Safety Wire / Lockwire", items: [
      {t: "Aircraft Safety Wiring Basics (Northeast Aviation Pro)", url: "https://www.youtube.com/watch?v=1xQB_PMw0K8"},
      {t: "Safety Wire in 57 Seconds (FAA)", url: "https://www.youtube.com/watch?v=0LPRZPm_OzY"},
      {t: "Jet Tech: Lockwire (AgentJayZ)", url: "https://www.youtube.com/watch?v=OwFjUX6SaY8"},
      {t: "Lockwire Safety Wire shorts (Northeast Aviation Pro)", url: "https://www.youtube.com/watch?v=cLFlrFkogSY"},
      {t: "Try This When Doing Aircraft Safety Wire", url: "https://www.youtube.com/watch?v=rynJmCgfQs8"}
    ]},
    {cat: "Torque Wrench", items: [
      {t: "How to Use a Torque Wrench (AviationHunt article + video refs)", url: "https://www.aviationhunt.com/torque-wrench-standard-practices/"},
      {t: "Select, Use, and Store a Torque Wrench (#CGHowTo)", url: "https://www.youtube.com/watch?v=w-3iJtp-t4o"}
    ]},
    {cat: "Cotter Pins / Split Pins", items: [
      {t: "Cotter Pins On Aircraft Components", url: "https://www.youtube.com/watch?v=pDAVkm_XaRE"},
      {t: "Very basic removal and fitting of split pins (Newcastle Aviation Academy)", url: "https://www.youtube.com/watch?v=zbG7JoPb1-A"}
    ]},
    {cat: "General ATA 20 / Standard Practices", items: [
      {t: "FAA AC 43.13-1B Chapter 7 (Safetying)", url: "https://www.faa.gov/sites/faa.gov/files/2023-08/AC_43.13-1B_Ch7.pdf"},
      {t: "FAA Safety Wire fact sheet", url: "https://www.faa.gov/sites/faa.gov/files/2022-01/Safety%20Wire.pdf"}
    ]}
  ];
  function openTrain() {
    var h = '<h2>Training Room · ATA 20 Standard Practices</h2>';
    h += '<p style="color:var(--mut)">Public free clips and documents only. Always verify against the current AMM.</p>';
    TRAIN.forEach(function (c) {
      h += '<div class="grp">' + esc(c.cat) + '</div><div class="list">';
      c.items.forEach(function (it) {
        h += '<a href="' + esc(it.url) + '" target="_blank" rel="noopener" style="display:flex;width:100%;align-items:center;gap:10px;text-align:left;border:0;border-bottom:1px solid var(--line);background:transparent;padding:12px 2px;cursor:pointer;text-decoration:none;color:inherit"><b style="flex:1">' + esc(it.t) + '</b><span style="color:var(--cy)">↗</span></a>';
      });
      h += '</div>';
    });
    openSheet(h + DISC);
  }
  var btnTrain = document.getElementById("btnTrain");
  if (btnTrain) btnTrain.addEventListener("click", openTrain);
  else console.warn("btnTrain not found");

  /* ---------- boot ---------- */
  renderDock(); crumb();
  function boot3d() {
    var s = document.createElement("script"); s.src = "vendor/hangar3d.bundle.js"; s.async = true;
    s.onload = function () {
      (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("800 64px Inter"), document.fonts.load("700 32px Inter")]) : Promise.resolve()).catch(function () {}).then(function () {
        api = window.GAMH.mount($("#stage"), {
          // Smooth controls
          onReady: function() {
            setTimeout(function() {
              if (window.GAMH && window.GAMH.controls) {
                var c = window.GAMH.controls;
                c.enableDamping = true;
                c.dampingFactor = 0.08;
                c.rotateSpeed = 0.4;
                c.zoomSpeed = 0.6;
                c.panSpeed = 0.5;
              }
            }, 300);
          },
          data: D, variant: S.variant,
          onPick: function (it) { api.focus([{item: it, color: "#22d3ee"}]); $("#chips").innerHTML = '<button class="chip" style="--c:#22d3ee" data-c="' + esc(it.fin) + '"><i></i>' + esc(it.fin) + '</button>'; S.search = [{item: it, color: "#22d3ee"}]; if (S.fam !== "a320") { S.fam = "a320"; renderDock(); crumb(); } panelCard(it, true); },
          onFamily: function (id) { openFamily(id); }
        });
        var sf = api.setFasteners; api.setFasteners = function (on) { api._fast = on; sf(on); };
        window.GAMAPI = api; window.GAMUI = {runSearch: runSearch, openFamily: openFamily, setVariant: setVariant, closeSheet: closeSheet, openSheet: openSheet, toast: toast, clearSearch: clearSearch, crumb: crumb, getVariant: function () { return S.variant; }};
        function fitCanvas() {
          var canvas = document.querySelector("canvas");
          var stage = $("#stage");
          if (canvas && stage) {
            var w = stage.clientWidth || window.innerWidth;
            var h = stage.clientHeight || window.innerHeight;
            canvas.style.width = w + "px";
            canvas.style.height = h + "px";
            canvas.width = w;
            canvas.height = h;
            if (api && api.resize) api.resize();
            window.dispatchEvent(new Event("resize"));
          }
        }
        setTimeout(fitCanvas, 100);
        setTimeout(fitCanvas, 500);
        window.addEventListener("resize", fitCanvas);
        setTimeout(function () { $("#loader").classList.add("done"); }, 250);
      });
    };
    s.onerror = function () { $("#loader").innerHTML = "<p>3D could not load. Check the connection and reload.</p>"; };
    document.body.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(boot3d, 30); else window.addEventListener("load", function () { setTimeout(boot3d, 30); });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
