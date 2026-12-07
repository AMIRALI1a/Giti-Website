/* Giti checkout — questions → invoice → Zibal. Used by index, donate, money (and later skin/vehicle).
   GitiCheckout.open({ kind: "package"|"donate"|"money"|"skin"|"car", ref: "<id>", qty: <number>, title: "<name shown on top>" }) */
(function () {
  var API = "https://api.gitirp.ir";
  var ORDERS_KEY = "giti_orders_v1"; // invoice tokens on this phone, newest first (read by the "سفارشات" menu and pay-result.html)
  var BUYER_KEY = "giti_buyer_v1";   // last typed game name + telegram, to save typing next time
  var el = null, st = null;

  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fa = function (n) { return Number(n || 0).toLocaleString("fa-IR"); };
  var $ = function (s) { return el.querySelector(s); };

  var CSS = '' +
    '.gc-ov{position:fixed;inset:0;z-index:9999;background:rgba(8,8,20,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center;opacity:0;visibility:hidden;transition:opacity .25s,visibility 0s linear .25s;direction:rtl;font-family:"Vazirmatn",Tahoma,sans-serif}' +
    '.gc-ov.on{opacity:1;visibility:visible;transition:opacity .25s}' +
    '.gc-sheet{position:relative;width:100%;max-width:480px;max-height:92vh;overflow-y:auto;background:linear-gradient(180deg,#25254a,#171730);color:#fff;border-radius:28px 28px 0 0;box-shadow:0 -12px 40px rgba(0,0,0,.45);padding:22px 20px calc(22px + env(safe-area-inset-bottom,0px));transform:translateY(40px);transition:transform .3s cubic-bezier(.2,.8,.25,1)}' +
    '.gc-ov.on .gc-sheet{transform:none}' +
    '.gc-grab{position:absolute;top:8px;left:50%;transform:translateX(-50%);width:38px;height:4px;border-radius:99px;background:rgba(255,255,255,.28)}' +
    '.gc-x{position:absolute;top:14px;left:14px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(255,255,255,.1);color:#fff;font-size:20px;line-height:1;cursor:pointer}' +
    '.gc-h{font-size:18px;font-weight:800;margin:6px 44px 4px 0}' +
    '.gc-item{font-size:13.5px;color:#FFD4A9;font-weight:700;margin:0 0 4px}' +
    '.gc-sub{font-size:12.5px;color:#a9a9cc;line-height:1.9;margin-bottom:14px}' +
    '.gc-lb{display:block;font-size:12.5px;color:#a9a9cc;margin:12px 2px 6px}' +
    '.gc-in{width:100%;background:#17172c;border:1px solid #38386099;border-radius:14px;color:#fff;font-family:inherit;font-size:16px;padding:13px 14px;outline:none}' +
    '.gc-in:focus{border-color:#FFD4A9}' +
    '.gc-in.ltr{direction:ltr;text-align:left}' +
    '.gc-err{min-height:20px;color:#ff9d8a;font-size:12.5px;margin:10px 2px 0;line-height:1.8}' +
    '.gc-btn{display:block;width:100%;margin-top:12px;padding:14px;border-radius:14px;border:1px solid #38386099;background:#262646;color:#fff;font-family:inherit;font-size:15px;font-weight:700;cursor:pointer}' +
    '.gc-btn.go{background:#FFD4A9;color:#1E1E36;border-color:#FFD4A9}' +
    '.gc-btn:disabled{opacity:.55;cursor:default}' +
    '.gc-card{background:#17172c;border:1px solid #38386099;border-radius:18px;padding:4px 16px;margin-top:6px}' +
    '.gc-row{display:flex;justify-content:space-between;gap:14px;padding:11px 0;font-size:13.5px;border-bottom:1px solid #38386099}' +
    '.gc-row:last-child{border:0}' +
    '.gc-row span:first-child{color:#a9a9cc;flex-shrink:0}' +
    '.gc-row span:last-child{font-weight:600;text-align:left;word-break:break-word}' +
    '.gc-row .gold{color:#FFD4A9;font-weight:800;font-size:15px}' +
    '.gc-pic{margin:20px 0 14px;border-radius:18px;overflow:hidden;background:#17172c;border:1px solid #38386099;min-height:150px;max-height:300px;display:flex;align-items:center;justify-content:center}' +
    '.gc-pic.tap{cursor:zoom-in}' +
    '.gc-pic img{display:block;width:100%;max-height:300px;object-fit:contain}' +
    '.gc-idn{font-size:34px;font-weight:800;color:#FFD4A9;padding:44px 0}' +
    '.gc-price{display:flex;align-items:center;gap:6px;margin:8px 0 4px;color:#FFD4A9;font-weight:800;font-size:18px}' +
    '.gc-price small{font-size:12px;color:#a9a9cc;font-weight:600}' +
    '.gc-zoom{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.94);display:flex;align-items:center;justify-content:center;padding:14px;cursor:zoom-out}' +
    '.gc-zoom img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px}' +
    '.gc-zoom b{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));left:16px;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.14);color:#fff;font-size:22px;display:flex;align-items:center;justify-content:center}';

  function ensure() {
    if (el) return;
    var s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s);
    el = document.createElement("div");
    el.className = "gc-ov";
    el.innerHTML = '<div class="gc-sheet" role="dialog" aria-modal="true"><div class="gc-grab"></div><button class="gc-x" type="button" aria-label="بستن">×</button><div class="gc-body"></div></div>';
    document.body.appendChild(el);
    el.querySelector(".gc-x").addEventListener("click", close);
    el.addEventListener("click", function (e) { if (e.target === el) close(); });
  }

  function body(html) { $(".gc-body").innerHTML = html; $(".gc-sheet").scrollTop = 0; }

  function close() { if (el) el.classList.remove("on"); }

  function loadBuyer() { try { return JSON.parse(localStorage.getItem(BUYER_KEY) || "{}"); } catch (e) { return {}; } }

  function remember(token) {
    try {
      var list = JSON.parse(localStorage.getItem(ORDERS_KEY) || "[]");
      list = [token].concat(list.filter(function (x) { return x !== token; })).slice(0, 50);
      localStorage.setItem(ORDERS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  // ----- step 1: questions -----
  function form(prefill) {
    var b = prefill || loadBuyer();
    body(
      '<div class="gc-h">اطلاعات خریدار</div>' +
      (st.opts.title ? '<div class="gc-item">' + esc(st.opts.title) + '</div>' : '') +
      '<div class="gc-sub">برای تحویل آیتم داخل بازی، این دو مورد لازم است.</div>' +
      '<label class="gc-lb" for="gcGame">نام یا آی‌دی داخل بازی</label>' +
      '<input class="gc-in" id="gcGame" maxlength="40" autocomplete="off" value="' + esc(b.game || "") + '" placeholder="مثلاً Ali_Rezaei">' +
      '<label class="gc-lb" for="gcTg">آی‌دی تلگرام</label>' +
      '<input class="gc-in ltr" id="gcTg" maxlength="33" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(b.tg || "") + '" placeholder="@username">' +
      '<div class="gc-err" id="gcErr"></div>' +
      '<button class="gc-btn go" id="gcNext" type="button">ادامه</button>'
    );
    $("#gcNext").addEventListener("click", makeInvoice);
  }

  async function makeInvoice() {
    var game = $("#gcGame").value.trim(), tg = $("#gcTg").value.trim(), err = $("#gcErr"), btn = $("#gcNext");
    err.textContent = "";
    if (game.length < 2) { err.textContent = "نام یا آی‌دی داخل بازی را بنویس."; return; }
    if (!/^@?[A-Za-z0-9_]{5,32}$/.test(tg.replace(/^https?:\/\/t\.me\//i, ""))) { err.textContent = "آی‌دی تلگرام درست نیست. مثال: @giti_user"; return; }
    btn.disabled = true; btn.textContent = "در حال ساخت فاکتور...";
    try {
      var r = await fetch(API + "/api/pay/invoice", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: st.opts.kind, ref: st.opts.ref || "", qty: st.opts.qty, game: game, tg: tg })
      });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok || !d.invoice) throw new Error(d.error || "ساخت فاکتور ناموفق بود.");
      try { localStorage.setItem(BUYER_KEY, JSON.stringify({ game: game, tg: tg })); } catch (e) {}
      remember(d.invoice.token);
      st.invoice = d.invoice;
      invoiceView(d.invoice);
    } catch (e) {
      err.textContent = e.message || "ارتباط برقرار نشد. اینترنت را بررسی کن.";
      btn.disabled = false; btn.textContent = "ادامه";
    }
  }

  // ----- step 2: invoice -----
  function invoiceView(inv) {
    body(
      '<div class="gc-h">فاکتور</div>' +
      '<div class="gc-sub">اطلاعات را بررسی کن و بعد پرداخت را بزن.</div>' +
      '<div class="gc-card">' +
        '<div class="gc-row"><span>شماره فاکتور</span><span>' + fa(inv.no) + '</span></div>' +
        '<div class="gc-row"><span>مورد خرید</span><span>' + esc(inv.title) + '</span></div>' +
        '<div class="gc-row"><span>نام داخل بازی</span><span>' + esc(inv.game) + '</span></div>' +
        '<div class="gc-row"><span>تلگرام</span><span dir="ltr">' + esc(inv.tg) + '</span></div>' +
        '<div class="gc-row"><span>مبلغ قابل پرداخت</span><span class="gold">' + fa(inv.amount) + ' تومان</span></div>' +
      '</div>' +
      '<div class="gc-err" id="gcErr"></div>' +
      '<button class="gc-btn go" id="gcPay" type="button">پرداخت</button>' +
      '<button class="gc-btn" id="gcEdit" type="button">ویرایش اطلاعات</button>'
    );
    $("#gcPay").addEventListener("click", pay);
    $("#gcEdit").addEventListener("click", function () { form({ game: inv.game, tg: inv.tg }); });
  }

  async function pay() {
    var btn = $("#gcPay"), err = $("#gcErr");
    err.textContent = ""; btn.disabled = true; btn.textContent = "در حال انتقال به درگاه...";
    try {
      var r = await fetch(API + "/api/pay/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: st.invoice.token })
      });
      var d = await r.json().catch(function () { return {}; });
      if (!r.ok || !d.url) throw new Error((d.error || "اتصال به درگاه ناموفق بود.") + (d.detail ? " [" + d.detail + "]" : ""));
      window.location.href = d.url;
    } catch (e) {
      err.textContent = e.message || "ارتباط برقرار نشد. اینترنت را بررسی کن.";
      btn.disabled = false; btn.textContent = "پرداخت";
    }
  }

  function open(opts) {
    ensure();
    st = { opts: opts || {}, invoice: null };
    form();
    requestAnimationFrame(function () { el.classList.add("on"); });
  }

  function safeImg(v) {
    v = String(v || "");
    if (/^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+\/=]+$/i.test(v)) return v;
    if (/^https:\/\//i.test(v)) return v;
    return "";
  }

  function zoom(src) {
    var z = document.createElement("div");
    z.className = "gc-zoom";
    z.innerHTML = '<b>×</b><img alt="">';
    z.querySelector("img").src = src;
    z.addEventListener("click", function () { z.remove(); });
    document.body.appendChild(z);
  }

  // Sheet for one skin / car: picture (tap = full screen), name, price, buy button → same questions + invoice flow
  function item(o) {
    ensure();
    o = o || {};
    st = { opts: o, invoice: null };
    var img = safeImg(o.image);
    body(
      '<div class="gc-pic' + (img ? " tap" : "") + '" id="gcPic">' + (img ? '<img src="' + esc(img) + '" alt="">' : '<span class="gc-idn">#' + esc(o.idLabel || "") + '</span>') + '</div>' +
      '<div class="gc-h" style="margin:6px 0 4px">' + esc(o.title || "") + '</div>' +
      '<div class="gc-price"><img src="toman.png" alt="تومان" width="16" height="16"><span>' + fa(o.price) + '</span><small>تومان</small></div>' +
      '<button class="gc-btn go" id="gcBuy" type="button">خرید</button>'
    );
    if (img) $("#gcPic").addEventListener("click", function () { zoom(img); });
    $("#gcBuy").addEventListener("click", function () { form(); });
    requestAnimationFrame(function () { el.classList.add("on"); });
  }

  // coming back with the browser's back button from the bank page: start clean
  window.addEventListener("pageshow", function (e) { if (e.persisted && el) close(); });

  window.GitiCheckout = { open: open, item: item, close: close };
})();
