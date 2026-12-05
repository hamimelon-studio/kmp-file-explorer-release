// Guide search: reads every guide page once (same site, cached for the visit), splits each into
// its h2/h3 sections and matches every word typed against heading, keywords and text.
(function () {
  var PAGES = ["getting-started", "backup", "nas", "files", "photos-videos", "media-library", "viewers",
    "sharing", "security", "settings", "plans", "troubleshooting"];
  var VERSION = "2026-12-06b";
  var script = document.currentScript;
  var root = script.src.replace(/guide-search\.js.*$/, "");
  var index = null, loading = null;

  function norm(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  function load() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    try {
      var cached = sessionStorage.getItem("guide-index-" + VERSION);
      if (cached) { index = JSON.parse(cached); return Promise.resolve(index); }
    } catch (e) {}
    loading = Promise.all(PAGES.map(function (p) {
      var url = root + "guide/" + p + ".html";
      return fetch(url).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html"), art = doc.querySelector("article");
        if (!art) return [];
        art.querySelectorAll("p,li,summary,td,th,figcaption,div,strong,h3,h4,br").forEach(function (e) { e.after(" "); });
        var pageTitle = (art.querySelector("h1") || {}).textContent || p, out = [], cur = null;
        var lead = art.querySelector(".lead");
        out.push(cur = { page: pageTitle, url: "guide/" + p + ".html", title: pageTitle, k: (art.querySelector("h1").dataset.k || ""), text: lead ? lead.textContent : "" });
        Array.prototype.forEach.call(art.children, function (n) {
          if (/^H[23]$/.test(n.tagName) && n.id) {
            out.push(cur = { page: pageTitle, url: "guide/" + p + ".html#" + n.id, title: n.textContent.replace(/#$/, "").trim(), k: n.dataset.k || "", text: "" });
          } else if (cur && !n.classList.contains("pagefoot") && !n.classList.contains("pager")) {
            cur.text += " " + n.textContent;
          }
        });
        out.forEach(function (s) { s.text = s.text.replace(/\s+/g, " ").trim(); });
        return out;
      }).catch(function () { return []; });
    })).then(function (all) {
      index = [].concat.apply([], all);
      try { sessionStorage.setItem("guide-index-" + VERSION, JSON.stringify(index)); } catch (e) {}
      return index;
    });
    return loading;
  }

  function search(q) {
    var words = norm(q).split(/[^\p{L}\p{N}]+/u).filter(function (w) { return w.length > 0; });
    if (!words.length) return [];
    return index.map(function (s) {
      var h = norm(s.title), k = norm(s.k), t = norm(s.text), score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], hit = 0;
        if (h.indexOf(w) >= 0) hit += (new RegExp("(^|[^a-z0-9])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).test(h) ? 12 : 8);
        if (k.indexOf(w) >= 0) hit += 6;
        var c = t.split(w).length - 1;
        if (c) hit += Math.min(c, 5);
        if (!hit) return null;
        score += hit;
      }
      if (s.url.indexOf("#") < 0) score -= 2;
      return { s: s, score: score };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; }).slice(0, 12).map(function (r) { return r.s; });
  }

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mark(text, words) {
    var out = esc(text);
    words.forEach(function (w) {
      if (w.length < 2) return;
      out = out.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>");
    });
    return out;
  }
  function snippet(s, words) {
    var t = s.text, nt = norm(t), at = -1;
    for (var i = 0; i < words.length && at < 0; i++) at = nt.indexOf(words[i]);
    if (at < 0) return t.slice(0, 140) + (t.length > 140 ? "…" : "");
    var from = Math.max(0, at - 50), to = Math.min(t.length, at + 110);
    return (from ? "…" : "") + t.slice(from, to) + (to < t.length ? "…" : "");
  }

  function attach(box) {
    var input = box.querySelector("input"), list = box.querySelector(".gresults"), sel = -1, timer;
    function close() { list.classList.remove("open"); input.setAttribute("aria-expanded", "false"); sel = -1; }
    function render() {
      var q = input.value.trim();
      if (!q) { close(); return; }
      load().then(function () {
        var words = norm(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean), res = search(q);
        sel = res.length ? 0 : -1;
        list.innerHTML = res.length ? res.map(function (s, i) {
          return '<a role="option" id="gr-' + i + '" href="' + root + s.url + '"' + (i === 0 ? ' aria-selected="true"' : "") + '>' +
            '<span class="r-page">' + esc(s.page) + '</span><span class="r-title">' + mark(s.title, words) + '</span>' +
            '<span class="r-snip">' + mark(snippet(s, words), words) + "</span></a>";
        }).join("") : '<div class="r-none">Nothing found for “' + esc(q) + '”. Try another word, or <a href="' + root +
          'feedback.html?topic=' + encodeURIComponent("Guide search: " + q) + '#form">tell us what you were looking for</a>.</div>';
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
      else if (e.key === "Enter") { var a = list.querySelectorAll("a[role=option]")[sel]; if (a) { e.preventDefault(); location.href = a.href; close(); } }
      else if (e.key === "Escape") { close(); input.blur(); }
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) close(); });
    list.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    var q = new URLSearchParams(location.search).get("q");
    if (q && box.classList.contains("hero-search")) { input.value = q; input.focus(); render(); }
  }

  function flash() {
    var id = decodeURIComponent(location.hash.slice(1)), n = id && document.getElementById(id);
    if (n) { n.classList.remove("flash"); void n.offsetWidth; n.classList.add("flash"); }
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".gsearch").forEach(attach);
    var list = document.querySelector(".toc-list");
    if (list && window.matchMedia("(max-width: 860px)").matches) list.open = false;
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        var i = document.querySelector(".gsearch input"); if (i) { e.preventDefault(); i.focus(); }
      }
    });
    document.querySelectorAll("article h2[id], article h3[id]").forEach(function (h) {
      var a = document.createElement("a"); a.className = "anchor"; a.href = "#" + h.id; a.textContent = "#"; a.setAttribute("aria-label", "Link to this section");
      h.appendChild(a);
    });
    flash(); window.addEventListener("hashchange", flash);
  });
})();
