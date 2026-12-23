/* ==========================================================================
   tobuyfashion.com — site JS (vanilla, no framework, no jQuery)
   1. Mobile navigation
   2. CMS page content: fetch content/<page>.json (Decap CMS data) and
      fill every [data-cms="key"] element; hero image binds home.json
   3. Products: fetch products.json, render 40 cards (5 categories x 8),
      category filter tabs + per-category banner slot
   4. Contact: prefill from ?subject=, FormSubmit AJAX + fallback
   Data shapes:
     content/<page>.json  -> { "key": "text", ... }          (flat, CMS-edited)
     products.json        -> { "products": [{name,description,image}, ...] }
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 1. mobile navigation ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var mainNav = document.getElementById("main-nav");
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var open = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    mainNav.addEventListener("click", function (e) {
      if (e.target.closest("a") && mainNav.classList.contains("open")) {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- 2. CMS page content loader ---------- */
  var pageName = document.body.getAttribute("data-page");
  if (pageName) {
    fetch("content/" + pageName + ".json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        /* text blocks: every element carrying data-cms gets its copy
           from the JSON file of the same key (edited in Decap CMS) */
        document.querySelectorAll("[data-cms]").forEach(function (el) {
          var key = el.getAttribute("data-cms");
          var value = data[key];
          if (typeof value === "string" && value) el.textContent = value;
        });
        /* image slots: an element with data-cms-image="hero_image" etc.
           swaps its placeholder for the uploaded image, which fills
           the whole container (no frame, no padding) */
        document.querySelectorAll("[data-cms-image]").forEach(function (el) {
          var src = data[el.getAttribute("data-cms-image")];
          if (src) {
            var alt = data[el.getAttribute("data-cms-image") + "_alt"] || "Product image";
            el.innerHTML = '<img src="' + esc(src) + '" alt="' + esc(alt) + '">';
          }
        });
      })
      .catch(function () { /* offline / file:// — leave placeholders empty */ });
  }

  /* ---------- 3. products: load, render, filter ---------- */
  var grid = document.getElementById("product-grid");
  var bannerSlot = document.getElementById("category-banner");
  var tabsWrap = document.getElementById("filter-tabs");
  var statusEl = document.getElementById("grid-status");

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Card = image (or warm-gray placeholder) + one centered category name.
     "description" stays in the CMS data (editable) but is not displayed,
     keeping the fixed card structure. */
  /* 【一.3】卡片整体可点击，跳转到对应产品详情页（index 从 0 开始） */
  function cardHTML(p, index) {
    var media = p.image
      ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '" loading="lazy">'
      : '<div class="img-placeholder" role="img" aria-label="' + esc(p.name) + '"></div>';
    return '' +
      '<a class="product-card" data-category="' + esc(p.name) + '" href="product.html?index=' + index + '" aria-label="' + esc(p.name) + ' product detail">' +
        media +
        '<p class="product-name">' + esc(p.name) + "</p>" +
      "</a>";
  }

  function renderBanner() {
    if (!bannerSlot) return;
    bannerSlot.innerHTML = '<div class="category-banner-placeholder" role="img" aria-label="Category banner image placeholder"></div>';
  }

  function renderGrid(products, category) {
    var list = [];
    products.forEach(function (p, i) {
      if (!category || category === "all" || p.name === category) list.push({ p: p, i: i });
    });
    /* 【一.1】不再显示 "Showing 36 items" 状态文字 */
    grid.innerHTML = list.map(function (item) { return cardHTML(item.p, item.i); }).join("");
    renderBanner();
  }

  function setActiveTab(category) {
    if (!tabsWrap) return;
    tabsWrap.querySelectorAll(".filter-tab").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-category") === category ? "true" : "false");
    });
  }

  if (grid) {
    var initial = "all";
    try {
      var q = new URLSearchParams(window.location.search).get("category");
      if (q) initial = q;
    } catch (err) { /* no URLSearchParams support — keep default */ }

    if (statusEl) statusEl.remove();   /* 【一.1】删除 "Showing 36 items" 状态文字 */

    fetch("products.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        var products = Array.isArray(data) ? data : (data.products || []);
        if (!products.length) throw new Error("empty");
        if (tabsWrap) {
          tabsWrap.addEventListener("click", function (e) {
            var btn = e.target.closest(".filter-tab");
            if (!btn) return;
            var category = btn.getAttribute("data-category");
            setActiveTab(category);
            renderGrid(products, category);
            var url = category === "all" ? "products.html" : "products.html?category=" + encodeURIComponent(category);
            if (history.replaceState) history.replaceState(null, "", url);
          });
        }
        setActiveTab(initial);
        renderGrid(products, initial);
      })
      .catch(function () {
        if (statusEl) {
          statusEl.textContent = "Product data could not be loaded. This page must be served over HTTP (it will not load from a local file:// path).";
        }
      });
  }

  /* ---------- 4. product detail page (product.html?index=N) ---------- */
  var pdImage = document.getElementById("pd-image");
  if (pdImage) {
    var pdName = document.getElementById("pd-name");
    var pdPrev = document.getElementById("pd-prev");
    var pdNext = document.getElementById("pd-next");
    var pdInquiry = document.getElementById("pd-inquiry");
    var pdMail = document.getElementById("pd-mail");

    fetch("products.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (data) {
        var products = Array.isArray(data) ? data : (data.products || []);
        var total = products.length;
        var idx = 0;
        try {
          var v = parseInt(new URLSearchParams(window.location.search).get("index"), 10);
          if (!isNaN(v) && v >= 0 && v < total) idx = v;
        } catch (err) { /* keep 0 */ }

        function show(i) {
          var p = products[i];
          pdImage.innerHTML = p.image
            ? '<img src="' + esc(p.image) + '" alt="' + esc(p.name) + '">'
            : '<div class="img-placeholder" role="img" aria-label="' + esc(p.name) + '"></div>';
          pdName.textContent = p.name;
          document.title = p.name + " — TobuyFashion";
          var prev = (i - 1 + total) % total;
          var next = (i + 1) % total;
          pdPrev.href = "product.html?index=" + prev;
          pdPrev.textContent = "Previous Product";
          pdNext.href = "product.html?index=" + next;
          pdNext.textContent = "Next Product";
          /* Online Inquiry → Contact Us 询盘表单；Email Us → mailto */
          pdInquiry.href = "contact.html?subject=" + encodeURIComponent(p.name);
          if (pdMail) pdMail.href = "mailto:inquiry@tobuyfashion.com?subject=" + encodeURIComponent("Inquiry: " + p.name);
        }
        show(idx);
      })
      .catch(function () {
        pdImage.innerHTML = '<div class="img-placeholder" role="img" aria-label="Product image placeholder"></div>';
        if (pdName) pdName.textContent = "Product";
      });
  }

  /* ---------- 5. contact form ---------- */
  var form = document.getElementById("inquiry-form");
  if (!form) return;

  /* 产品详情页 Online Inquiry 带 ?subject= 进入时，预填 Content 框 */
  try {
    var params = new URLSearchParams(window.location.search);
    var subject = params.get("subject");
    if (subject) {
      var msg = form.querySelector("#f-products");
      if (msg && !msg.value) msg.value = "Hello, I would like a quotation for: " + subject + ".";
    }
  } catch (err) { /* ignore */ }

  var statusBox = document.getElementById("form-status");

  function setStatus(cls, text) {
    if (!statusBox) return;
    statusBox.className = "form-status " + cls;
    statusBox.textContent = text;
  }

  form.addEventListener("submit", function (e) {
    /* Honeypot filled => silent accept */
    var hp = form.querySelector('input[name="_gotcha"]');
    if (hp && hp.value) { e.preventDefault(); return; }

    if (!form.checkValidity()) return; /* native validation */

    e.preventDefault();
    var btn = form.querySelector('button[type="submit"]');
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }

    fetch(form.action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" }
    })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        form.reset();
        setStatus("ok", "Thank you — your inquiry has been sent. We will reply by email or WhatsApp. (First-time senders: please check your inbox to confirm the FormSubmit activation email.)");
      })
      .catch(function () {
        setStatus("err", "Something went wrong sending your inquiry. Please email us directly at inquiry@tobuyfashion.com.");
      })
      .finally(function () {
        if (btn) { btn.disabled = false; btn.textContent = "Send Inquiry"; }
      });
  });
})();
