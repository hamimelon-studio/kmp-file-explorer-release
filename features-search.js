// "Does Melon do it?": one search over every feature (features.html), the help sections (help.html)
// and what's coming (the live roadmap, with each item's text from coming.html). Each answer says which it is.
(function () {
  var VERSION = "2026-12-06d";
  var ROADMAP = "https://firestore.googleapis.com/v1/projects/melon-explorer/databases/(default)/documents/roadmap?pageSize=100&key=AIzaSyDmzkx9IXFtjoeSF6YULSS_VLPvAnOU0xk";
  var root = document.currentScript.src.replace(/features-search\.js.*$/, "");
  var KIND = { yes: ["✓ In Melon", "k-yes"], help: ["Help", "k-help"], coming: ["🗳 Coming · vote", "k-coming"] };
  var index = null, loading = null;

  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  function words(q) { return norm(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
  function text(n) {
    var c = n.cloneNode(true);
    c.querySelectorAll("p,li,h3,summary,td,th,div,img").forEach(function (e) { e.after(" "); });
    return c.textContent.replace(/\s+/g, " ").trim();
  }
  function page(name) {
    if (location.pathname.split("/").pop() === name) return Promise.resolve(document);
    return fetch(root + name).then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (h) { return new DOMParser().parseFromString(h, "text/html"); })
      .catch(function () { return new DOMParser().parseFromString("", "text/html"); });
  }

  function fromFeatures(doc) {
    return Array.prototype.map.call(doc.querySelectorAll("[data-feature]"), function (n) {
      var h = n.querySelector("h3");
      var body = n.cloneNode(true); var hh = body.querySelector("h3"); if (hh) hh.remove();
      body.querySelectorAll(".fx-yes, .icon").forEach(function (e) { e.remove(); });
      return { kind: "yes", url: "features.html#" + n.id, title: h ? h.textContent.trim() : n.id, k: n.dataset.k || "", text: text(body) };
    });
  }
  function fromHelp(doc) {
    var out = [], cur = null, art = doc.querySelector("article");
    if (!art) return out;
    Array.prototype.forEach.call(art.children, function (n) {
      if (/^H[23]$/.test(n.tagName) && n.id) out.push(cur = { kind: "help", url: "help.html#" + n.id, title: n.textContent.replace(/#$/, "").trim(), k: "", text: "" });
      else if (cur && !n.classList.contains("gsearch")) cur.text += " " + text(n);
    });
    return out.filter(function (s) { return s.text.trim(); });
  }
  function fromRoadmap(doc) {
    return fetch(ROADMAP).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      return (j.documents || []).map(function (d) {
        var f = d.fields || {}, id = d.name.split("/").pop();
        if (f.hidden && f.hidden.booleanValue) return null;
        var title = f.title && f.title.stringValue; if (!title) return null;
        var more = doc.querySelector('#rm-details [data-item="' + id + '"]');
        return { kind: "coming", url: "coming.html#" + id, title: title, k: "", text: more ? text(more) : "" };
      }).filter(Boolean);
    }).catch(function () { return []; });
  }

  function load() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    try { var c = sessionStorage.getItem("melon-search-" + VERSION); if (c) { index = JSON.parse(c); return Promise.resolve(index); } } catch (e) {}
    loading = Promise.all([page("features.html").then(fromFeatures), page("help.html").then(fromHelp), page("coming.html").then(fromRoadmap)])
      .then(function (parts) {
        index = [].concat.apply([], parts);
        try { sessionStorage.setItem("melon-search-" + VERSION, JSON.stringify(index)); } catch (e) {}
        return index;
      });
    return loading;
  }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function re(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function search(q) {
    var ws = words(q); if (!ws.length) return [];
    return index.map(function (s) {
      var h = norm(s.title), k = norm(s.k), t = norm(s.text), score = 0;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], hit = 0;
        if (h.indexOf(w) >= 0) hit += new RegExp("(^|[^a-z0-9])" + re(w)).test(h) ? 12 : 8;
        if (new RegExp("(^|\\s)" + re(w)).test(k)) hit += 9; else if (k.indexOf(w) >= 0) hit += 5;
        var c = t.split(w).length - 1; if (c) hit += Math.min(c, 4);
        if (!hit) return null;
        score += hit;
      }
      if (s.kind === "yes") score += 3;
      return { s: s, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 10).map(function (r) { return r.s; });
  }
  function mark(t, ws) {
    var out = esc(t);
    ws.forEach(function (w) { if (w.length > 1) out = out.replace(new RegExp("(" + re(esc(w)) + ")", "ig"), "<mark>$1</mark>"); });
    return out;
  }
  function snippet(s, ws) {
    var t = s.text, nt = norm(t), at = -1;
    for (var i = 0; i < ws.length && at < 0; i++) at = nt.indexOf(ws[i]);
    if (at < 0) return t.slice(0, 130) + (t.length > 130 ? "…" : "");
    var from = Math.max(0, at - 45), to = Math.min(t.length, at + 105);
    return (from ? "…" : "") + t.slice(from, to) + (to < t.length ? "…" : "");
  }

  function attach(box) {
    var input = box.querySelector("input"), list = box.querySelector(".gresults"), sel = -1, timer;
    function close() { list.classList.remove("open"); input.setAttribute("aria-expanded", "false"); sel = -1; }
    function render() {
      var q = input.value.trim(); if (!q) { close(); return; }
      load().then(function () {
        var ws = words(q), res = search(q);
        sel = res.length ? 0 : -1;
        if (res.length) {
          list.innerHTML = res.map(function (s, i) {
            return '<a role="option" id="' + list.id + "-" + i + '" href="' + root + s.url + '"' + (i === 0 ? ' aria-selected="true"' : "") + ">" +
              '<span class="r-kind ' + KIND[s.kind][1] + '">' + KIND[s.kind][0] + '</span><span class="r-title">' + mark(s.title, ws) + "</span>" +
              '<span class="r-snip">' + mark(snippet(s, ws), ws) + "</span></a>";
          }).join("");
        } else {
          var ask = encodeURIComponent("I'd like Melon to: " + q);
          list.innerHTML = '<div class="r-none"><b>Melon doesn’t do “' + esc(q) + '” yet.</b> ' +
            '<a href="' + root + "feedback.html?category=idea&topic=" + ask + '#form">Suggest it</a> or <a href="' + root + 'coming.html">see what’s coming</a>.</div>';
        }
        list.classList.add("open"); input.setAttribute("aria-expanded", "true");
      });
    }
    function move(d) {
      var items = list.querySelectorAll("a[role=option]"); if (!items.length) return;
      sel = (sel + d + items.length) % items.length;
      items.forEach(function (a, i) { a.setAttribute("aria-selected", String(i === sel)); });
      items[sel].scrollIntoView({ block: "nearest" }); input.setAttribute("aria-activedescendant", items[sel].id);
    }
    input.addEventListener("focus", function () { load(); if (input.value.trim()) render(); });
    input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(render, 80); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { var a = list.querySelectorAll("a[role=option]")[sel]; if (a) { e.preventDefault(); close(); location.href = a.href; } }
      else if (e.key === "Escape") { close(); input.blur(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
    list.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    var q = new URLSearchParams(location.search).get("q");
    if (q && box.classList.contains("hero-search")) { input.value = q; render(); }
  }

  function flash() {
    var id = decodeURIComponent(location.hash.slice(1)), n = id && document.getElementById(id);
    if (n) { n.classList.remove("flash"); void n.offsetWidth; n.classList.add("flash"); }
  }
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".gsearch").forEach(attach);
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        var i = document.querySelector(".gsearch input"); if (i) { e.preventDefault(); i.focus(); }
      }
    });
    flash(); window.addEventListener("hashchange", flash);
  });
})();
