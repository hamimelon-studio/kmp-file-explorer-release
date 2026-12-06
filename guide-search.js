// "Does Melon do it?": one search over the guide pages (each h2/h3 section, with its data-k keywords) and what's
// coming (the live roadmap, with each item's text from coming.html). Each answer says which it is.
(function () {
  var PAGES = ["getting-started", "backup", "backup-computer", "nas", "files", "photos-videos", "media-library", "viewers",
    "sharing", "security", "settings", "plans", "tablet", "tv", "troubleshooting"];
  var HELP = { troubleshooting: 1 };
  var VERSION = "2026-12-06j";
  var ROADMAP = "https://firestore.googleapis.com/v1/projects/melon-explorer/databases/(default)/documents/roadmap?pageSize=100&key=AIzaSyDmzkx9IXFtjoeSF6YULSS_VLPvAnOU0xk";
  var KIND = { yes: ["✓ In Melon", "k-yes"], help: ["Help", "k-help"], coming: ["🗳 Coming · vote", "k-coming"] };
  var root = document.currentScript.src.replace(/guide-search\.js.*$/, "");
  var index = null, loading = null;

  function norm(s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  // Filler words carry no meaning in "does Melon back up to my pc?"; dropped unless they are all there is.
  var STOP = { a: 1, an: 1, the: 1, to: 1, of: 1, for: 1, in: 1, on: 1, at: 1, my: 1, me: 1, i: 1, it: 1, is: 1, and: 1, or: 1,
    with: 1, from: 1, can: 1, does: 1, do: 1, how: 1, will: 1, melon: 1, realm: 1, app: 1 };
  function words(q) {
    var all = norm(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean), keep = all.filter(function (w) { return !STOP[w]; });
    return keep.length ? keep : all;
  }
  function text(n) {
    var c = n.cloneNode(true);
    c.querySelectorAll(".shot, .shots").forEach(function (e) { e.remove(); });
    c.querySelectorAll("p,li,summary,td,th,div,strong,h3,h4,br").forEach(function (e) { e.after(" "); });
    return c.textContent.replace(/\s+/g, " ").trim();
  }
  function parse(h) { return new DOMParser().parseFromString(h, "text/html"); }

  function fromPage(p) {
    return fetch(root + "guide/" + p + ".html").then(function (r) { return r.ok ? r.text() : ""; }).then(function (h) {
      var art = parse(h).querySelector("article"); if (!art) return [];
      var h1 = art.querySelector("h1"), lead = art.querySelector(".lead"), kind = HELP[p] ? "help" : "yes";
      var title = h1 ? h1.textContent.trim() : p, out = [], cur;
      out.push(cur = { kind: kind, page: title, url: "guide/" + p + ".html", title: title, k: h1 ? h1.dataset.k || "" : "", text: lead ? lead.textContent : "" });
      Array.prototype.forEach.call(art.children, function (n) {
        if (/^H[23]$/.test(n.tagName) && n.id) out.push(cur = { kind: kind, page: title, url: "guide/" + p + ".html#" + n.id, title: n.textContent.trim(), k: n.dataset.k || "", text: "" });
        else if (cur && !/pagefoot|pager|topic-head/.test(n.className)) cur.text += " " + text(n);
      });
      out.forEach(function (s) { s.text = s.text.replace(/\s+/g, " ").trim(); });
      return out;
    }).catch(function () { return []; });
  }
  function fromRoadmap() {
    var details = fetch(root + "coming.html").then(function (r) { return r.ok ? r.text() : ""; }).then(parse).catch(function () { return parse(""); });
    var items = fetch(ROADMAP).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; });
    return Promise.all([details, items]).then(function (x) {
      var doc = x[0];
      return (x[1].documents || []).map(function (d) {
        var f = d.fields || {}, id = d.name.split("/").pop();
        if ((f.hidden && f.hidden.booleanValue) || !f.title) return null;
        var more = doc.querySelector('#rm-details [data-item="' + id + '"]');
        return { kind: "coming", page: "What's coming", url: "coming.html#" + id, title: f.title.stringValue, k: more ? more.dataset.k || "" : "", text: more ? text(more) : "" };
      }).filter(Boolean);
    });
  }
  function load() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    try { var c = sessionStorage.getItem("melon-guide-" + VERSION); if (c) { index = JSON.parse(c); return Promise.resolve(index); } } catch (e) {}
    loading = Promise.all(PAGES.map(fromPage).concat([fromRoadmap()])).then(function (all) {
      index = [].concat.apply([], all);
      try { sessionStorage.setItem("melon-guide-" + VERSION, JSON.stringify(index)); } catch (e) {}
      return index;
    });
    return loading;
  }

  function re(w) { return w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function search(q) {
    var ws = words(q); if (!ws.length) return [];
    var hits = index.map(function (s) {
      var h = norm(s.title), k = norm(s.k), t = norm(s.text), score = 0;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], hit = 0, start = new RegExp("(^|[^a-z0-9])" + re(w), "g");
        // A short word ("ai", "tv", "pc") counts only at the start of a word, never inside one ("details").
        var short = w.length <= 3;
        if (start.test(h)) hit += 12; else if (!short && h.indexOf(w) >= 0) hit += 8;
        if (new RegExp("(^|\\s)" + re(w)).test(k)) hit += 7; else if (!short && k.indexOf(w) >= 0) hit += 4;
        var c = short ? (t.match(start) || []).length : t.split(w).length - 1; if (c) hit += Math.min(c, s.kind === "coming" ? 2 : 5);
        if (!hit) return null;
        score += hit;
      }
      var strong = score >= 7 * ws.length;
      if (s.url.indexOf("#") < 0) score -= 2;
      if (s.kind === "coming") score -= 4; // on a tie, what Melon already does comes first; the top-three rule keeps it in view
      return { s: s, score: score, strong: strong };
    }).filter(Boolean).sort(function (a, b) { return b.score - a.score; });
    // What's coming answers "will Melon do it?": a roadmap item that matches by name or keyword is always in the
    // top three, so a search for a future feature is never a miss or buried under passing mentions; a feature
    // Melon already has keeps first place when it scores higher.
    var coming = hits.filter(function (r) { return r.s.kind === "coming" && r.strong; }).slice(0, 3);
    var rest = hits.filter(function (r) { return coming.indexOf(r) < 0; });
    var head = rest.slice(0, Math.max(0, 3 - coming.length)).concat(coming).sort(function (a, b) { return b.score - a.score; });
    return head.concat(rest.slice(head.length - coming.length)).slice(0, 12).map(function (r) { return r.s; });
  }
  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function mark(t, ws) {
    var out = esc(t);
    ws.forEach(function (w) {
      if (w.length < 2) return;
      var pat = w.length <= 3 ? "(^|[^\\p{L}\\p{N}])(" + re(esc(w)) + ")" : "()(" + re(esc(w)) + ")";
      out = out.replace(new RegExp(pat, "igu"), "$1<mark>$2</mark>");
    });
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
            var where = s.kind === "coming" ? "" : '<span class="r-page">' + esc(s.page) + "</span>";
            return '<a role="option" id="' + list.id + "-" + i + '" href="' + root + s.url + '"' + (i === 0 ? ' aria-selected="true"' : "") + ">" +
              '<span class="r-kind ' + KIND[s.kind][1] + '">' + KIND[s.kind][0] + "</span>" + where +
              '<span class="r-title">' + mark(s.title, ws) + '</span><span class="r-snip">' + mark(snippet(s, ws), ws) + "</span></a>";
          }).join("");
        } else {
          list.innerHTML = '<div class="r-none"><b>Melon doesn’t do “' + esc(q) + '” yet.</b> <a href="' + root +
            "feedback.html?category=idea&topic=" + encodeURIComponent("I'd like Melon to: " + q) + '#form">Suggest it</a> or <a href="' + root +
            'coming.html">see what’s coming</a>.</div>';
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
    var node = document.querySelector(".toc .node");
    if (node) {
      var tgl = node.querySelector(".tgl"), here = node.querySelector("a[aria-current]");
      var setOpen = function (open) {
        node.classList.toggle("folded", !open); tgl.setAttribute("aria-expanded", String(open));
        tgl.setAttribute("aria-label", (open ? "Fold " : "Unfold ") + here.textContent);
      };
      tgl.addEventListener("click", function () { setOpen(node.classList.contains("folded")); });
      here.addEventListener("click", function (e) { e.preventDefault(); setOpen(node.classList.contains("folded")); });
    }
    var list = document.querySelector(".toc-list");
    if (list && window.matchMedia("(max-width: 860px)").matches) list.open = false;
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
        var i = document.querySelector(".gsearch input"); if (i) { e.preventDefault(); i.focus(); }
      }
    });
    flash(); window.addEventListener("hashchange", flash);
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var seen = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -8% 0px" });
      var fold = window.innerHeight;
      document.querySelectorAll("figure.shots, .topic-tile, .grid .tile, .videos").forEach(function (n) {
        if (n.getBoundingClientRect().top < fold) return; // already on screen: never hide it
        n.classList.add("reveal"); seen.observe(n);
      });
      // Never leave content hidden if the observer doesn't report (some in-app browsers, print, capture).
      setTimeout(function () { document.querySelectorAll(".reveal").forEach(function (n) { n.classList.add("in"); }); }, 2500);
    }
  });
})();
