/* Global Aerospace Maintenance – Hangar UI. FOR TRAINING PURPOSES ONLY / САМО С ОБУЧИТЕЛНА ЦЕЛ. */
"use strict";
(function () {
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
    if (nz) { h += '<div class="grp">Zones with tender panels (' + nz + ' panels) – tap a zone</div><div class="list">'; Object.keys(zcount).sort().forEach(function (z) { h += '<button data-go="' + z + '"><b>' + z + '</b><span>' + zcount[z] + ' approximate + listed panels · ' + esc(D.ZONES[z.charAt(0)] || "") + '</span><em>›</em></button>'; }); h += '</div>'; }
    its.forEach(function (it) { if (it.kind === "zone") return; var g = it.kind === "fast" ? "Missing-fastener panels (AviationHunt)" : it.kind === "door" ? "Doors (zone numbers)" : it.kind === "schem" ? "Public FIN · schematic position" : (it.pn.sys || "Other"); (groups[g] = groups[g] || []).push(it); });
    Object.keys(groups).forEach(function (g) {
      h += '<div class="grp">' + esc(g) + '</div><div class="list">';
      groups[g].forEach(function (it) { h += '<button data-go="' + esc(it.fin) + '"><b>' + esc(it.fin) + '</b><span>' + esc(it.pn.name || (it.fast && it.fast.name) || "") + '</span><em>›</em></button>'; });
      h += '</div>';
    });
    var np = D.NOPOS; h += '<div class="grp">Named in the AC, position TBD</div><div class="list">'; np.forEach(function (n) { h += '<button data-go="' + n.fin + '"><b>' + n.fin + '</b><span>' + esc(n.name) + '</span><em>›</em></button>'; }); h += '</div>';
    openSheet(h + DISC);
  }
  function library() {
    var h = '<h2>All families &amp; public sources</h2><p style="color:var(--mut)">Passenger families with a free official airport-planning / aircraft-characteristics document. Tap a family to open it.</p>';
    D.MFRS.forEach(function (m) {
      h += '<div class="mfrsec" style="--c:' + m.color + '"><i></i>' + esc(m.name) + '</div>';
      m.families.forEach(function (f) {
        h += '<div class="frow"><b data-of="' + f.id + '" style="cursor:pointer">' + esc(f.name) + '</b><span class="tag ' + (f.status === "3d" ? "" : "w") + '">' + (f.status === "3d" ? "3D" : "data card") + '</span><small>' + esc(f.sub) + '</small>';
        f.docs.forEach(function (d) { d = doc(d); h += '<a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.t.replace(/^Airbus |^Boeing /, "")) + ' · ' + esc(d.ed) + '</a>'; });
        h += '</div>';
      });
    });
    h += '<p style="color:var(--mut);font-size:12px">Not yet covered: other manufacturers (e.g. De Havilland Canada, COMAC, Sukhoi, MHI RJ) and Embraer E170/E195/ERJ – their public planning manuals were not verified in this build.</p>';
    openSheet(h + DISC);
  }
  function about() {
    var h = '<h2>About this app</h2><p><b>Global Aerospace Maintenance – Hangar</b> is a private test build for training. Open the hangar, pick a family, tap or search a FIN and the panel lights up on the 3D model with its stencilled reference.</p>';
    h += '<h3>Rules for the data</h3><p>Only free public sources are used, and every item cites its document, revision and link. The app does <b>not</b> contain IPC part numbers, AMM/IPC/SRM pages, airnavX content, OSD/MMEL text or training-manual data. If no public source gives a value, it is left out.</p>';
    h += '<h3>Main sources</h3>'; ["AC320", "AC318", "AC319", "AC321", "ACIDX", "FAA28", "EASA64", "EASAE003", "ARFFCAT", "AH06", "AHFAST", "SAO", "SKAMP", "FAA080420", "BOEIDX", "EMBE2", "ATR600"].forEach(function (k) { h += srcBox(k); });
    h += '<p style="color:var(--mut);font-size:12px">Model: schematic three.js geometry scaled to AC dimensions – not an OEM drawing. three.js © MIT licence.</p>';
    openSheet(h + DISC);
  }
  $("#btnInfo").addEventListener("click", about);

  /* ---------- search ---------- */
  var qi = $("#q");
  function allFins() {
    var out = []; if (api) api.items().forEach(function (it) { out.push({fin: it.fin, name: it.pn.name || (it.fast && it.fast.name) || ""}); });
    D.NOPOS.forEach(function (n) { out.push({fin: n.fin, name: n.name + " (position TBD)"}); }); return out;
  }
  qi.addEventListener("input", function () {
    $("#qx").classList.toggle("hidden", !qi.value);
    var toks = qi.value.toUpperCase().split(/[\s,;+]+/), last = toks[toks.length - 1];
    if (!last || last.length < 2) { $("#sugg").classList.add("hidden"); return; }
    var zsug = []; if (/^\d{2,3}$/.test(last) && api) { var zn2 = zoneItems(last).length; if (zn2) zsug.push({fin: last, name: "ZONE " + last + " · " + zn2 + " panels"}); }
    var seen = {}, m = zsug.concat(allFins().filter(function (x) { if (seen[x.fin] || x.fin.indexOf(last) !== 0) return false; seen[x.fin] = 1; return true; }).slice(0, 8));
    if (!m.length) { $("#sugg").classList.add("hidden"); return; }
    $("#sugg").innerHTML = m.map(function (x) { return '<button data-s="' + esc(x.fin) + '"><b>' + esc(x.fin) + '</b><span>' + esc(x.name) + '</span></button>'; }).join("");
    $("#sugg").classList.remove("hidden");
  });
  $("#sugg").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var toks = qi.value.toUpperCase().split(/[\s,;+]+/); toks[toks.length - 1] = b.dataset.s;
    qi.value = toks.join(" "); $("#sugg").classList.add("hidden"); runSearch(qi.value); qi.blur();
  });
  qi.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); $("#sugg").classList.add("hidden"); runSearch(qi.value); qi.blur(); } });
  $("#qx").addEventListener("click", function () { clearSearch(); qi.focus(); });
  function clearSearch(keepText) { if (!keepText) { qi.value = ""; $("#qx").classList.add("hidden"); } $("#sugg").classList.add("hidden"); $("#chips").innerHTML = ""; S.search = []; if (api) api.clear(); }
  function zoneTok(t) { return /^\d{2,3}$/.test(t) || /^\d{3}[A-Z]$/.test(t); }
  function zonePrefix(t) { return /^\d{3}$/.test(t) ? t.replace(/0+$/, "") : t; }
  function zoneItems(t) { var p = zonePrefix(t); if (!p) return []; return api.items().filter(function (x) { return x.fin.indexOf(p) === 0; }); }
  function runSearch(q) {
    var toks = q.toUpperCase().split(/[\s,;+]+/).filter(Boolean); if (!toks.length || !api) return;
    if (S.fam !== "a320") { S.fam = "a320"; S.mfr = "airbus"; renderDock(); crumb(); }
    var items = api.items(), found = [], unknown = [], tbd = [], seen = {}, zones = [], inFound = {}, ci = 0;
    S.zoneSets = {};
    toks.forEach(function (t) {
      if (seen[t]) return; seen[t] = 1;
      var zi = zoneTok(t) ? zoneItems(t) : [];
      if (zi.length) { var col = PAL[ci++ % PAL.length]; zones.push({tok: t, items: zi, color: col}); S.zoneSets[t] = {items: zi, color: col}; zi.forEach(function (it) { if (!inFound[it.fin]) { inFound[it.fin] = 1; found.push({item: it, color: col}); } }); return; }
      var it = items.filter(function (x) { return x.fin === t; })[0];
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
      if (/^\d{3}/.test(u)) { api.zone(u, u + " → zone " + u.slice(0, 3) + " · " + (D.ZONES[u.charAt(0)] || "") + " (approx.)"); unknownCard(u); }
      else toast("<b>" + esc(u) + "</b> – not a FIN or zone (e.g. 192MB or 520).", 3000);
    }
  }
  function zoneCard(tok, its) {
    var z3 = /^\d{3}$/.test(tok) ? tok : (tok + "000").slice(0, 3), ex = its.filter(function (x) { return x.kind !== "zone"; }).length, ap = its.length - ex;
    var h = '<div class="stencil" style="' + (S.zoneSets[tok] ? "color:" + S.zoneSets[tok].color : "") + '">ZONE ' + esc(tok) + '</div><h2>' + its.length + ' panels · ' + esc(window.GAMH.zoneCategory(tok.charAt(0))) + '</h2>';
    h += '<div class="tags"><span class="tag">' + esc(window.GAMH.zoneCategory(tok.charAt(0))) + '</span><span class="tag">' + ex + ' exact / listed</span><span class="tag w">' + ap + ' approximate</span></div>';
    h += '<p style="color:var(--mut)">Tap a panel to fly to it. “Approximate” = the panel ID and zone are public (tender), the position on the model is zone-level only.</p>';
    h += '<div class="list">' + its.slice().sort(function (p, q) { return p.fin < q.fin ? -1 : 1; }).map(function (x) { return '<button data-go="' + esc(x.fin) + '"><b>' + esc(x.fin) + '</b><span>' + esc(x.kind === "zone" ? "approximate position" : (x.pn.name || (x.fast && x.fast.name) || "")) + '</span><em>›</em></button>'; }).join("") + '</div>';
    h += '<h3>Source</h3>' + srcBox("SAO", "panel IDs + zones only · for training purposes") + srcBox("AH06", "major zones");
    openSheet(h + DISC, true);
  }
  function unknownMsg(unknown, tbd) {
    var a = []; if (unknown.length) a.push("<b>" + unknown.map(esc).join(", ") + "</b>: not in the free public sources used – no position shown.");
    if (tbd.length) a.push("<b>" + tbd.map(function (t) { return t.fin; }).join(", ") + "</b>: named in the AC, position TBD.");
    return a.join("<br>");
  }
  function unknownCard(fin) {
    var near = api.items().filter(function (x) { return x.fin.slice(0, 3) === fin.slice(0, 3); });
    var h = '<div class="stencil" style="color:#f472b6">' + esc(fin) + '</div><h2>Not in the free public sources</h2>';
    h += '<p>This FIN is not listed in the free public documents used (Airbus AC, FAA/EASA TCDS, AviationHunt), so its exact outline is not drawn. The camera shows its <b>zone</b> instead.</p>';
    h += '<h3>FIN decoded</h3><p>' + decode(fin).map(esc).join("<br>") + '</p>';
    if (near.length) h += '<h3>Public panels in the same zone</h3><div class="list">' + near.map(function (x) { return '<button data-go="' + esc(x.fin) + '"><b>' + esc(x.fin) + '</b><span>' + esc(x.pn.name || "") + '</span><em>›</em></button>'; }).join("") + '</div>';
    h += '<h3>Where to look</h3><div class="look"><div><b>AMM</b><span>Chapter <b>06</b> – access doors &amp; panels, zone <b>' + esc(fin.slice(0, 3)) + '</b>' + (/^[56]/.test(fin) ? '; wing structure/access covers: chapter <b>57</b>' : '') + '.</span></div><div><b>IPC</b><span>Access-panel figures of that zone in your current IPC (pointer only).</span></div></div>';
    h += '<h3>Source</h3>' + srcBox("AH06", "major zones") + srcBox("ATA", "letter convention");
    openSheet(h + DISC, true);
  }
  function tbdCard(n) {
    var h = '<div class="stencil" style="color:#f472b6">' + esc(n.fin) + '</div><h2>' + esc(n.name) + '</h2><div class="tags"><span class="tag">ATA ' + n.ata + '</span><span class="tag w">position TBD</span></div>';
    h += '<p>The Airbus AC names this access door but gives its position as “TBD”, so the camera shows the engine ' + n.eng + ' nacelle.</p><h3>Where to look</h3><div class="look"><div><b>AMM</b><span>Chapter <b>06</b> – ' + esc(n.fin) + '; servicing chapter <b>12</b>; system chapter <b>' + n.ata + '</b>.</span></div></div><h3>Source</h3>' + srcBox(D.VAR[S.variant].ac, "5-4-8 Oil System");
    openSheet(h + DISC, true);
  }
  $("#chips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b || !api) return;
    if (b.dataset.zc) { var zs = S.zoneSets && S.zoneSets[b.dataset.zc]; if (zs) { api.focus(zs.items.map(function (it) { return {item: it, color: zs.color}; })); zoneCard(b.dataset.zc, zs.items); } }
    else if (b.dataset.c) { var f = S.search.filter(function (x) { return x.item.fin === b.dataset.c; })[0]; if (f) { api.focusOne(S.search, f.item); panelCard(f.item, true); } }
    else if (b.dataset.z) { var u = b.dataset.z, n = D.NOPOS.filter(function (x) { return x.fin === u; })[0]; if (n) { api.engine(n.eng, n.fin + " (position TBD)"); tbdCard(n); } else { api.zone(u, u + " → zone " + u.slice(0, 3) + " (approx.)", S.search); unknownCard(u); } }
  });

  /* ---------- boot ---------- */
  renderDock(); crumb();
  function boot3d() {
    var s = document.createElement("script"); s.src = "vendor/hangar3d.bundle.js"; s.async = true;
    s.onload = function () {
      (document.fonts && document.fonts.load ? Promise.all([document.fonts.load("800 64px Inter"), document.fonts.load("700 32px Inter")]) : Promise.resolve()).catch(function () {}).then(function () {
        api = window.GAMH.mount($("#stage"), {
          data: D, variant: S.variant,
          onPick: function (it) { api.focus([{item: it, color: "#22d3ee"}]); $("#chips").innerHTML = '<button class="chip" style="--c:#22d3ee" data-c="' + esc(it.fin) + '"><i></i>' + esc(it.fin) + '</button>'; S.search = [{item: it, color: "#22d3ee"}]; if (S.fam !== "a320") { S.fam = "a320"; renderDock(); crumb(); } panelCard(it, true); },
          onFamily: function (id) { openFamily(id); }
        });
        var sf = api.setFasteners; api.setFasteners = function (on) { api._fast = on; sf(on); };
        window.GAMAPI = api; window.GAMUI = {runSearch: runSearch, openFamily: openFamily, setVariant: setVariant, closeSheet: closeSheet, openSheet: openSheet, toast: toast, clearSearch: clearSearch, crumb: crumb, getVariant: function () { return S.variant; }};
        setTimeout(function () { $("#loader").classList.add("done"); }, 250);
      });
    };
    s.onerror = function () { $("#loader").innerHTML = "<p>3D could not load. Check the connection and reload.</p>"; };
    document.body.appendChild(s);
  }
  if (document.readyState === "complete") setTimeout(boot3d, 30); else window.addEventListener("load", function () { setTimeout(boot3d, 30); });
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(function () {});
})();
