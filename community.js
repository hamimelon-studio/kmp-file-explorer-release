// "What's coming" and feedback, from the same Firestore project the app uses (public read of the
// roadmap, create-only votes and feedback; the Firestore rules are the protection, not this key).
(function () {
  var BASE = "https://firestore.googleapis.com/v1/projects/melon-explorer/databases/(default)/documents";
  var KEY = "AIzaSyDmzkx9IXFtjoeSF6YULSS_VLPvAnOU0xk";
  var APP_STORE_REVIEW = "https://apps.apple.com/app/id6838166989?action=write-review";
  var PLAY_REVIEW = "https://play.google.com/store/apps/details?id=com.melonapp.fileexplorer&showAllReviews=true";

  function store(get, k, v) {
    try { if (get) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
    return null;
  }
  function voterId() {
    var id = store(true, "melon-voter");
    if (!id) {
      var r = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now();
      id = "web-" + r.replace(/-/g, "").slice(0, 32);
      store(false, "melon-voter", id);
    }
    return id;
  }
  function votedSet() {
    try { return JSON.parse(store(true, "melon-voted") || "[]"); } catch (e) { return []; }
  }
  function remember(itemId) {
    var v = votedSet(); if (v.indexOf(itemId) < 0) v.push(itemId);
    store(false, "melon-voted", JSON.stringify(v));
  }
  function val(f) {
    if (!f) return null;
    if ("stringValue" in f) return f.stringValue;
    if ("integerValue" in f) return Number(f.integerValue);
    if ("doubleValue" in f) return f.doubleValue;
    if ("booleanValue" in f) return f.booleanValue;
    return null;
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "class") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  function countVotes(itemId) {
    var body = { structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: "votes" }],
        where: { fieldFilter: { field: { fieldPath: "itemId" }, op: "EQUAL", value: { stringValue: itemId } } } },
      aggregations: [{ alias: "n", count: {} }] } };
    return fetch(BASE + ":runAggregationQuery?key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (a) { try { return Number(a[0].result.aggregateFields.n.integerValue) || 0; } catch (e) { return 0; } })
      .catch(function () { return 0; });
  }

  function loadRoadmap() {
    return fetch(BASE + "/roadmap?pageSize=100&key=" + KEY)
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) {
        var items = (j.documents || []).map(function (d) {
          var f = d.fields || {};
          return { id: d.name.split("/").pop(), title: val(f.title), note: val(f.note), details: val(f.desc) || val(f.details),
            status: (val(f.status) || "planned").toLowerCase(), hasStatus: !!val(f.status), link: val(f.link), hidden: val(f.hidden) === true,
            order: Number(val(f.order)), votes: 0 };
        }).filter(function (i) { return i.title && !i.hidden; });
        items.sort(function (a, b) {
          var ao = isFinite(a.order) ? a.order : 1e9, bo = isFinite(b.order) ? b.order : 1e9;
          return ao - bo || a.title.localeCompare(b.title);
        });
        return Promise.all(items.map(function (i) { return countVotes(i.id).then(function (n) { i.votes = n; }); })).then(function () { return items; });
      });
  }

  function vote(itemId) {
    var installId = voterId();
    var body = { fields: { itemId: { stringValue: itemId }, installId: { stringValue: installId } } };
    return fetch(BASE + "/votes?documentId=" + encodeURIComponent(itemId + "__" + installId) + "&key=" + KEY,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) {
        if (r.ok) return "counted";
        if (r.status === 409) return "already";
        throw new Error(r.status);
      });
  }

  // Paragraphs split on blank lines; "- " lines become a list; "## " starts a small heading.
  function renderDetails(text, into) {
    text.split(/\n\s*\n/).forEach(function (block) {
      var lines = block.split("\n").filter(function (l) { return l.trim(); });
      if (!lines.length) return;
      if (lines.every(function (l) { return /^\s*[-•]\s+/.test(l); })) {
        into.appendChild(el("ul", {}, lines.map(function (l) { return el("li", { text: l.replace(/^\s*[-•]\s+/, "") }); })));
      } else if (/^##\s+/.test(lines[0])) {
        into.appendChild(el("h4", { text: lines[0].replace(/^##\s+/, "") }));
        if (lines.length > 1) into.appendChild(el("p", { text: lines.slice(1).join(" ") }));
      } else into.appendChild(el("p", { text: lines.join(" ") }));
    });
  }

  var STATUS = { planned: "Planned", building: "Building now", beta: "In beta", shipped: "Shipped" };

  function initRoadmap(root) {
    var list = root.querySelector(".rm-list"), msg = root.querySelector(".rm-msg"), filters = root.querySelector(".chips");
    var current = "all", items = [];
    list.innerHTML = '<li class="skeleton"></li><li class="skeleton"></li><li class="skeleton"></li>';
    function draw() {
      var voted = votedSet(), most = Math.max.apply(null, items.map(function (i) { return i.votes; }).concat([1]));
      list.innerHTML = "";
      items.filter(function (i) { return current === "all" || i.status === current; }).forEach(function (i) {
        var has = voted.indexOf(i.id) >= 0;
        var btn = el("button", { class: "vote", type: "button", "aria-pressed": String(has),
          "aria-label": (has ? "Voted for " : "Vote for ") + i.title + ", " + i.votes + " votes" },
          [el("span", { text: String(i.votes) }), el("small", { text: has ? "Voted" : "Vote" })]);
        if (i.status === "shipped") btn.disabled = true;
        btn.addEventListener("click", function () {
          if (has) return;
          btn.disabled = true;
          vote(i.id).then(function (r) {
            remember(i.id);
            if (r === "counted") i.votes++;
            draw();
          }).catch(function () {
            btn.disabled = false;
            msg.className = "rm-msg msg err"; msg.textContent = "Your vote didn't reach us. Check your connection and try again.";
          });
        });
        var title = el("h3", {}, [i.title, el("span", { class: "status " + i.status, text: STATUS[i.status] || i.status })]);
        var t = el("div", { class: "t" }, [title, i.note ? el("p", { text: i.note }) : null,
          el("div", { class: "rm-bar", "aria-hidden": "true" }, [el("i", { style: "width:" + Math.round(100 * i.votes / most) + "%" })])]);
        var li = el("li", { class: "rm-item", id: i.id }, [el("div", { class: "rm-head" }, [t, btn])]);
        if (i.details || i.link) {
          var detail = el("div", { class: "rm-detail", hidden: "" });
          if (i.details) renderDetails(i.details, detail);
          if (i.link && /^https:\/\//.test(i.link) && i.link.indexOf("coming.html") < 0)
            detail.appendChild(el("p", {}, [el("a", { href: i.link, rel: "noopener", text: "Read more →" })]));
          detail.appendChild(el("p", { class: "note" }, ["Something you'd want from this? ",
            el("a", { href: "feedback.html?topic=" + encodeURIComponent(i.title) + "#form", text: "Tell us" }), "."]));
          var toggle = el("button", { type: "button", "aria-expanded": "false", text: "What to expect ▾" });
          toggle.addEventListener("click", function () {
            var open = detail.hidden; detail.hidden = !open; li.classList.toggle("open", open);
            toggle.setAttribute("aria-expanded", String(open)); toggle.textContent = open ? "Hide details ▴" : "What to expect ▾";
            if (open && history.replaceState) history.replaceState(null, "", "#" + i.id);
          });
          t.appendChild(el("div", { class: "rm-more" }, [toggle]));
          li.querySelector(".t").appendChild(detail);
          li._open = function () { if (detail.hidden) toggle.click(); };
        }
        list.appendChild(li);
      });
      if (!list.children.length) list.appendChild(el("li", { class: "note", text: "Nothing here yet." }));
    }
    function openHash() {
      var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
      var li = document.getElementById(id);
      if (!li) return;
      if (li._open) li._open();
      li.scrollIntoView({ block: "start" });
    }
    if (filters) filters.addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      current = b.dataset.status;
      filters.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c === b)); });
      draw();
    });
    loadRoadmap().then(function (r) {
      items = r;
      if (filters && items.some(function (i) { return i.hasStatus; })) filters.hidden = false;
      draw(); openHash();
    })
      .catch(function () {
        list.innerHTML = "";
        msg.className = "rm-msg msg err"; msg.textContent = "The list couldn't load. Check your connection and reload the page.";
      });
    window.addEventListener("hashchange", openHash);
  }

  function browserName() {
    var ua = navigator.userAgent, b = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
    var os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Linux/.test(ua) ? "Linux" : "";
    return { browser: b, os: os };
  }

  function initFeedback(form) {
    var rating = 0, stars = form.querySelectorAll(".stars button"), msgBox = form.querySelector("textarea"),
      count = form.querySelector(".count"), status = document.querySelector(".fb-status"), done = document.querySelector(".fb-done");
    var topic = new URLSearchParams(location.search).get("topic");
    if (topic && !msgBox.value) msgBox.value = "About “" + topic.slice(0, 120) + "”: ";
    var cat = new URLSearchParams(location.search).get("category");
    if (cat) { var r = form.querySelector('input[name="category"][value="' + cat.replace(/[^a-z_]/g, "") + '"]'); if (r) r.checked = true; }
    function paint() { stars.forEach(function (s, i) { s.classList.toggle("on", i < rating); s.setAttribute("aria-pressed", String(i < rating)); }); }
    stars.forEach(function (s, i) { s.addEventListener("click", function () { rating = rating === i + 1 ? 0 : i + 1; paint(); }); });
    function upd() { count.textContent = msgBox.value.length + " / 5000"; }
    msgBox.addEventListener("input", upd); upd();
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var message = msgBox.value.trim(), contact = form.querySelector('[name="contact"]').value.trim();
      if (form.querySelector('[name="website"]').value) return; // bots fill the hidden field
      if (message.length < 3) { status.className = "fb-status msg err"; status.textContent = "Please write a few words first."; msgBox.focus(); return; }
      var send = form.querySelector('button[type="submit"]'); send.disabled = true; send.textContent = "Sending…";
      var env = browserName(), category = (form.querySelector('input[name="category"]:checked') || {}).value || "idea";
      var platformNote = form.querySelector('[name="device"]').value;
      var fields = {
        rating: { integerValue: String(rating) }, app_version: { stringValue: "web" }, contact_info: { stringValue: contact.slice(0, 200) },
        device_model: { stringValue: (env.browser + (env.os ? " on " + env.os : "") + (platformNote ? " · uses Melon on " + platformNote : "")).slice(0, 120) },
        message: { stringValue: message.slice(0, 5000) }, os_version: { stringValue: env.os }, platform: { stringValue: "web" },
        timestamp: { stringValue: new Date().toISOString() }, category: { stringValue: category } };
      fetch(BASE + "/feedbacks?key=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields: fields }) })
        .then(function (r) {
          if (!r.ok) throw new Error(r.status);
          form.hidden = true; status.className = "fb-status"; status.textContent = "";
          done.hidden = false;
          var review = done.querySelector(".review");
          if (rating >= 4) review.classList.add("happy");
          var primary = rating >= 4;
          done.querySelectorAll(".review .btn").forEach(function (b) { b.classList.toggle("ghost", !primary); });
          done.focus();
        })
        .catch(function () {
          send.disabled = false; send.textContent = "Send feedback";
          status.className = "fb-status msg err";
          status.innerHTML = "";
          status.append("It didn't send. Check your connection and try again, or email ",
            el("a", { href: "mailto:support.hamimelon.studio@gmail.com", text: "support.hamimelon.studio@gmail.com" }), ".");
        });
    });
    var a = document.querySelector('a[data-review="apple"]'), g = document.querySelector('a[data-review="google"]');
    if (a) a.href = APP_STORE_REVIEW; if (g) g.href = PLAY_REVIEW;
  }

  document.addEventListener("DOMContentLoaded", function () {
    var rm = document.querySelector("[data-roadmap]"); if (rm) initRoadmap(rm);
    var fb = document.querySelector("form[data-feedback]"); if (fb) initFeedback(fb);
  });
})();
