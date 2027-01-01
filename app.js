/* جريدة نبض الشعب العربي — client app: routing, carousel, search, poll, copy link */
(function () {
  'use strict';

  var COLORS = {
    'عاجل': '#c1121f', 'مصر': '#10233f', 'سياسة': '#5b2a86', 'اقتصاد': '#0b6e4f',
    'تكنولوجيا واتصالات': '#0369a1', 'رياضة': '#137333', 'فن وثقافة': '#be185d',
    'صحة': '#0e7c86', 'هي والجمال': '#b03060', 'تعليم': '#8a5a00', 'حوادث': '#7a1f1f',
    'محليات': '#1e40af', 'الدقهلية': '#a97b0a', 'كاريكاتير': '#b3540e',
    'تحقيقات': '#243b6b', 'حوارات': '#6b2440', 'نبض الرأي': '#9a3412'
  };
  var SITE = 'جريدة نبض الشعب العربي';
  var state = { stories: [], byId: {}, byTitle: {}, bySection: {} };
  var homeMain = null, routeView = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function color(section) { return COLORS[section] || '#10233f'; }
  function caption(st) { return st.credit ? st.credit : 'صورة توضيحية'; }
  function sourcesLine(st) { return (st.sources && st.sources.length) ? '• المصادر: ' + st.sources.join('، ') : ''; }

  function chipsHTML(st) {
    var c = color(st.section);
    var out = '<p class="flex flex-wrap items-center gap-2 text-sm font-bold">' +
      '<span class="rounded px-2 py-0.5 text-white" style="background-color:' + c + '">' + esc(st.section) + '</span>';
    if (st.type) out += '<span style="color:' + c + '">' + esc(st.type) + '</span>';
    if (st.date) out += '<span class="font-medium text-[var(--dim)]">' + esc(st.date) + '</span>';
    return out + '</p>';
  }
  function cleanByline(st) {
    var b = (st.byline || '').trim();
    if (st.date && b) {
      if (b.slice(-('• ' + st.date).length) === '• ' + st.date) b = b.slice(0, -('• ' + st.date).length).trim();
      else if (b.slice(-st.date.length) === st.date) b = b.slice(0, -st.date.length).replace(/[•\s]+$/, '').trim();
    }
    return b;
  }
  function bylineHTML(st) {
    var parts = [];
    var bl = cleanByline(st);
    if (bl) parts.push('<span>' + esc(bl) + '</span>');
    if (st.date) parts.push('<span>• ' + esc(st.date) + '</span>');
    if (sourcesLine(st)) parts.push('<span>' + esc(sourcesLine(st)) + '</span>');
    return parts.join('');
  }

  function cardHTML(st) {
    var c = color(st.section);
    return '<article class="flex flex-col overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">' +
      '<button type="button" aria-label="فتح خبر: ' + esc(st.title) + '" data-open="' + esc(st.id) + '" class="relative block text-start">' +
        (st.image ? '<img alt="' + esc(st.title) + '" class="aspect-[16/9] w-full object-cover" loading="lazy" src="' + esc(st.image) + '">' : '<div class="aspect-[16/9] w-full bg-[var(--border)]"></div>') +
        '<span class="absolute bottom-2 start-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white/90">' + esc(caption(st)) + '</span>' +
      '</button>' +
      '<div class="flex flex-1 flex-col p-4">' +
        chipsHTML(st) +
        '<button type="button" aria-label="فتح خبر: ' + esc(st.title) + '" data-open="' + esc(st.id) + '" class="mt-2 text-start">' +
          '<span class="font-headline block text-2xl font-bold leading-snug hover:underline">' + esc(st.title) + '</span>' +
          (st.dek ? '<span class="mt-1 line-clamp-3 block leading-relaxed text-[var(--dim)]">' + esc(st.dek) + '</span>' : '') +
        '</button>' +
        '<div class="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">' +
          '<p class="mt-2 flex flex-wrap gap-x-3 text-sm text-[var(--dim)]">' + bylineHTML(st) + '</p>' +
          '<button type="button" aria-label="نسخ رابط خبر: ' + esc(st.title) + '" data-copy="' + esc(st.id) + '" class="rounded-full border border-[var(--border)] px-3 py-1 text-sm font-semibold text-[var(--dim)] hover:bg-[var(--surface-alt)]">🔗 نسخ الرابط</button>' +
        '</div>' +
      '</div></article>';
  }

  function sectionHeaderHTML(name, count) {
    var c = color(name);
    return '<div class="flex items-center gap-3 border-b-2 pb-2" style="border-color:' + c + '">' +
      '<h2 class="font-headline text-3xl font-bold" style="color:' + c + '">' + esc(name) + '</h2>' +
      '<span class="text-sm text-[var(--dim)]">' + count + ' خبر</span>' +
      '<a href="#/" class="ms-auto text-sm font-semibold text-[var(--dim)] hover:underline">الرئيسية ←</a>' +
      '</div>';
  }

  function emptyHTML(msg) {
    return '<p class="mt-6 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[var(--dim)]">' + esc(msg) + '</p>';
  }

  function renderSection(name) {
    var list = state.bySection[name] || [];
    var html = '<section class="mt-8">' + sectionHeaderHTML(name, list.length);
    html += list.length
      ? '<div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + list.map(cardHTML).join('') + '</div>'
      : emptyHTML('لا توجد أخبار في قسم ' + name + ' بعد.');
    return html + '</section>';
  }

  function renderArticle(st) {
    var body = (st.body && st.body.length) ? st.body.slice() : (st.dek ? [st.dek] : []);
    if (st.dek && body.length === 1 && body[0].trim() === st.dek.trim()) body = [];
    var inlineImgs = st.inline || [];
    var paras = '';
    body.forEach(function (p, i) {
      paras += '<p class="mt-4 text-lg leading-relaxed">' + esc(p) + '</p>';
      inlineImgs.forEach(function (im) {
        if (Number(im.after) === i + 1) {
          paras += '<figure class="mt-6 overflow-hidden rounded-[var(--radius)] border" style="border-color:var(--border)">' +
            '<img alt="' + esc(im.caption || '') + '" class="w-full" src="' + esc(im.src) + '">' +
            (im.caption || im.credit ? '<figcaption class="bg-[var(--surface-alt)] px-4 py-1.5 text-[10px] leading-tight text-[var(--dim)] opacity-80">' + esc(im.caption || '') +
              (im.credit ? '<span class="block pt-1">' + esc(im.credit) + '</span>' : '') + '</figcaption>' : '') +
            '</figure>';
        }
      });
    });
    return '<article class="mt-8 overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)]">' +
      (st.image ? '<img alt="' + esc(st.title) + '" class="aspect-[16/9] w-full object-cover" src="' + esc(st.image) + '">' +
        '<p class="bg-[var(--surface-alt)] px-5 py-1.5 text-[10px] leading-tight text-[var(--dim)] opacity-80">' + esc(caption(st)) + '</p>' : '') +
      '<div class="p-5 sm:p-8">' +
        chipsHTML(st) +
        '<h1 id="article-title" class="font-headline mt-3 text-3xl font-bold leading-snug sm:text-4xl">' + esc(st.title) + '</h1>' +
        (st.dek ? '<p class="mt-3 text-lg leading-relaxed text-[var(--dim)]">' + esc(st.dek) + '</p>' : '') +
        '<div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-3" style="border-color:var(--border)">' +
          '<p class="flex flex-wrap gap-x-3 text-sm text-[var(--dim)]">' + bylineHTML(st) + '</p>' +
          '<button type="button" data-copy="' + esc(st.id) + '" aria-label="نسخ رابط الخبر" class="rounded-full border border-[var(--border)] px-3 py-1 text-sm font-semibold text-[var(--dim)] hover:bg-[var(--surface-alt)]">🔗 نسخ الرابط</button>' +
        '</div>' +
        '<div class="mt-4 max-w-none">' + paras + '</div>' +
        '<div class="mt-8 flex flex-wrap items-center gap-3 border-t pt-4" style="border-color:var(--border)">' +
          '<a href="#/" class="rounded-full border border-[var(--border)] px-4 py-1.5 text-sm font-semibold hover:bg-[var(--surface-alt)]">← الرئيسية</a>' +
          '<a href="#/section/' + encodeURIComponent(st.section) + '" class="rounded-full px-4 py-1.5 text-sm font-bold text-white" style="background-color:' + color(st.section) + '">المزيد من ' + esc(st.section) + '</a>' +
        '</div>' +
      '</div></article>';
  }

  function norm(s) {
    return String(s || '').replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').toLowerCase();
  }

  function renderSearch(q) {
    var nq = norm(q).trim();
    var hits = nq ? state.stories.filter(function (s) {
      return norm(s.title + ' ' + s.dek + ' ' + (s.body || []).join(' ') + ' ' + s.section + ' ' + s.type).indexOf(nq) > -1;
    }) : [];
    var html = '<section class="mt-8"><div class="flex items-center gap-3 border-b-2 pb-2" style="border-color:#10233f">' +
      '<h2 class="font-headline text-3xl font-bold" style="color:#10233f">نتائج البحث</h2>' +
      '<span class="text-sm text-[var(--dim)]">' + esc(q) + ' — ' + hits.length + ' نتيجة</span>' +
      '<a href="#/" class="ms-auto text-sm font-semibold text-[var(--dim)] hover:underline">الرئيسية ←</a></div>';
    html += hits.length
      ? '<div class="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">' + hits.map(cardHTML).join('') + '</div>'
      : emptyHTML('لا نتائج مطابقة لـ «' + q + '». جرّب كلمة أخرى.');
    return html + '</section>';
  }

  /* ---------- routing ---------- */
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '');
    if (!h) return { view: 'home' };
    var parts = h.split('/');
    if (parts[0] === 'section' && parts[1]) return { view: 'section', name: decodeURIComponent(parts[1]) };
    if (parts[0] === 'article' && parts[1]) return { view: 'article', id: decodeURIComponent(parts[1]) };
    if (parts[0] === 'video') return { view: 'video' };
    if (parts[0] === 'search') return { view: 'search', q: decodeURIComponent(parts.slice(1).join('/') || '') };
    return { view: 'home' };
  }

  function showRoute() {
    var r = parseHash();
    var html = '', title = SITE;
    if (r.view === 'section') {
      html = renderSection(r.name); title = r.name + ' — ' + SITE;
    } else if (r.view === 'article') {
      var st = state.byId[r.id];
      if (st) { html = renderArticle(st); title = st.title + ' — ' + SITE; }
      else { html = emptyHTML('الخبر غير موجود.'); }
    } else if (r.view === 'search') {
      html = renderSearch(r.q); title = 'بحث: ' + r.q + ' — ' + SITE;
    } else if (r.view === 'video') {
      html = renderVideoPage(); title = 'نبض الشعب TV — ' + SITE;
    }
    var isHome = (r.view === 'home');
    homeMain.hidden = !isHome;
    routeView.hidden = isHome;
    routeView.innerHTML = isHome ? '' : html;
    document.title = title;
    if (!isHome) {
      window.scrollTo(0, 0);
      // screen readers hear the route change through the aria-live container;
      // we do not steal focus, so no focus ring is painted on a heading
      var live = routeView.querySelector('h1, h2');
    }
  }

  /* ---------- interactions ---------- */
  function openStory(id) { location.hash = '#/article/' + encodeURIComponent(id); }

  function storyFor(el) {
    var label = el.getAttribute('aria-label') || '';
    var m = label.split(':').slice(1).join(':').trim();
    if (!m) {
      var t = el.querySelector('.font-headline');
      m = t ? t.textContent.trim() : el.textContent.trim();
    }
    return state.byTitle[m] || null;
  }

  function copyLink(id) {
    var st = state.byId[id];
    var url = location.origin + location.pathname + '#/article/' + encodeURIComponent(id);
    var done = function () { toast('تم نسخ الرابط'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, function () { fallbackCopy(url, done); });
    } else { fallbackCopy(url, done); }
    function fallbackCopy(u, cb) {
      var ta = document.createElement('textarea');
      ta.value = u; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); cb(); } catch (e) { window.prompt('انسخ الرابط:', u); }
      document.body.removeChild(ta);
    }
  }
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('app-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'app-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;bottom:1.25rem;left:50%;transform:translateX(-50%);background:#10233f;color:#fff;padding:.5rem 1rem;border-radius:9999px;font-size:.875rem;z-index:60;box-shadow:0 6px 20px rgba(0,0,0,.2)';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2000);
  }

  function bindGlobalClicks() {
    document.addEventListener('click', function (e) {
      var copy = e.target.closest('[data-copy]');
      if (copy) { e.preventDefault(); copyLink(copy.getAttribute('data-copy')); return; }
      var open = e.target.closest('[data-open]');
      if (open) { e.preventDefault(); openStory(open.getAttribute('data-open')); return; }

      var vid = e.target.closest('[aria-label^="تشغيل فيديو"]');
      if (vid && playVideo(vid)) { e.preventDefault(); return; }

      var btn = e.target.closest('button, a');
      if (!btn) return;
      var label = btn.getAttribute('aria-label') || '';
      if (btn.tagName === 'BUTTON') {
        if (label === 'الصفحة الرئيسية') { e.preventDefault(); location.hash = '#/'; return; }
        if (label.indexOf('نبض الشعب TV') > -1) { e.preventDefault(); location.hash = '#/video'; return; }
        var sec = label.match(/^قسم (.+)$/);
        if (sec) { e.preventDefault(); location.hash = '#/section/' + encodeURIComponent(sec[1]); return; }
        if (/^(فتح خبر|فتح خبر شاشة آخر الأخبار|فتح خبر الدقهلية)/.test(label) || /فتح خبر/.test(label)) {
          var st = storyFor(btn);
          if (st) { e.preventDefault(); openStory(st.id); return; }
        }
        if (/^كل مواد قسم /.test(label)) {
          e.preventDefault();
          location.hash = '#/section/' + encodeURIComponent(label.replace('كل مواد قسم ', '').trim());
          return;
        }
      }
    });
  }

  /* ---------- ticker ---------- */
  function rebuildTicker() {
    var track = document.querySelector('.ticker-track');
    if (!track) return;
    var list = state.stories.slice(0, 10);
    if (!list.length) return;
    track.innerHTML = list.map(function (s) {
      var c = color(s.section);
      return '<span class="flex items-center"><button type="button" tabindex="0" data-open="' + esc(s.id) + '" aria-label="فتح خبر الشريط: ' + esc(s.title) + '" class="whitespace-nowrap px-3 py-2 text-base font-semibold leading-snug hover:underline"><span class="me-2 rounded px-1.5 py-0.5 text-xs font-bold text-white" style="background-color:' + c + '">' + esc(s.section) + '</span>' + esc(s.title) + '</button><span aria-hidden="true" class="text-[var(--gold)]">◆</span></span>';
    }).join('');
  }

  /* ---------- carousel ---------- */
  function setupCarousel() {
    var section = document.querySelector('main section[aria-label="شاشة آخر الأخبار المتحركة"]');
    if (!section) return;
    var article = section.querySelector('article');
    var img = article.querySelector('img');
    var cap = article.querySelector('img + span, span.absolute');
    var chip = article.querySelector('span.inline-block');
    var titleEl = article.querySelector('.font-headline');
    var dekEl = article.querySelector('span.line-clamp-2:not(.font-headline)') || article.querySelectorAll('span.line-clamp-2')[1];
    var bylineP = article.querySelector('p');
    var counter = section.querySelector('span.ms-auto');
    var dotsWrap = section.querySelector('[role="group"]');
    var prev = section.querySelector('[aria-label="الخبر السابق في شاشة آخر الأخبار"]');
    var next = section.querySelector('[aria-label="الخبر التالي في شاشة آخر الأخبار"]');
    var slideBtn = article.querySelector('button');

    /* الشرائح تُبنى من المحتوى نفسه: أحدث ٨ أخبار بحسب published_at */
    var slides = state.stories.slice(0, 8);
    if (!slides.length) return;
    var dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      slides.forEach(function (s) {
        var d = document.createElement('button');
        d.type = 'button';
        d.className = 'h-2.5 min-h-0 rounded-full transition-all w-2.5 bg-[var(--border)] hover:bg-[var(--dim)]';
        d.setAttribute('aria-label', 'عرض خبر الشاشة: ' + s.title);
        dotsWrap.appendChild(d);
        dots.push(d);
      });
    }
    var i = 0;

    function paint(idx, animate) {
      var st = slides[idx];
      if (!st) return;
      img.src = st.image; img.alt = st.title;
      if (cap) cap.textContent = caption(st);
      if (chip) {
        chip.textContent = st.section + (st.type ? ' | ' + st.type : '');
        chip.style.backgroundColor = color(st.section);
      }
      titleEl.textContent = st.title;
      if (dekEl) dekEl.textContent = st.dek || '';
      if (bylineP) bylineP.innerHTML = bylineHTML(st);
      if (slideBtn) {
        slideBtn.setAttribute('aria-label', 'فتح خبر شاشة آخر الأخبار: ' + st.title);
        slideBtn.setAttribute('data-open', st.id);
      }
      if (counter) counter.textContent = (idx + 1) + ' / ' + slides.length;
      dots.forEach(function (d, k) {
        var on = k === idx;
        d.className = 'h-2.5 min-h-0 rounded-full transition-all ' + (on ? 'w-7 bg-[var(--red)]' : 'w-2.5 bg-[var(--border)] hover:bg-[var(--dim)]');
        d.setAttribute('aria-current', on ? 'true' : 'false');
      });
      if (animate) {
        article.classList.remove('screen-slide');
        void article.offsetWidth;
        article.classList.add('screen-slide');
      }
    }
    function go(n, animate) {
      i = (n + slides.length) % slides.length;
      paint(i, animate);
    }
    dots.forEach(function (d, k) { d.addEventListener('click', function () { stop(); go(k, true); }); });
    if (prev) prev.addEventListener('click', function () { stop(); go(i - 1, true); });
    if (next) next.addEventListener('click', function () { stop(); go(i + 1, true); });

    var timer = null;
    function start() { if (!timer) timer = setInterval(function () { go(i + 1, true); }, 6000); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    section.addEventListener('mouseenter', stop);
    section.addEventListener('mouseleave', start);
    section.addEventListener('focusin', stop);
    section.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { stop(); go(i - 1, true); }
      if (e.key === 'ArrowLeft') { stop(); go(i + 1, true); }
    });
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // render the first slide from content.json so a newly published story shows immediately
    paint(i, false);
    if (!reduce) start();
  }

  /* ---------- poll ---------- */
  var POLL_KEY = 'nabd-poll-2027';
  function setupPoll() {
    var wrap = Array.prototype.slice.call(document.querySelectorAll('h2'))
      .filter(function (h) { return h.textContent.trim() === 'استطلاع رأي القراء'; })[0];
    if (!wrap) return;
    var card = wrap.parentElement;
    var options = card.querySelectorAll('button[aria-label^="التصويت لاختيار"]');
    if (!options.length) return;
    var stored = null;
    try { stored = JSON.parse(localStorage.getItem(POLL_KEY) || 'null'); } catch (e) { stored = null; }
    if (stored) { renderResults(stored); return; }

    Array.prototype.forEach.call(options, function (b) {
      b.addEventListener('click', function () {
        var choice = b.textContent.trim();
        var data = { choice: choice, counts: {} };
        Array.prototype.forEach.call(options, function (o) { data.counts[o.textContent.trim()] = 0; });
        data.counts[choice] = 1;
        try { localStorage.setItem(POLL_KEY, JSON.stringify(data)); } catch (e) {}
        renderResults(data);
        toast('تم تسجيل صوتك');
      });
    });

    function renderResults(data) {
      var box = options[0].parentElement;
      var total = Object.keys(data.counts).reduce(function (a, k) { return a + data.counts[k]; }, 0) || 1;
      box.innerHTML = Object.keys(data.counts).map(function (k) {
        var pct = Math.round((data.counts[k] / total) * 100);
        var mine = (k === data.choice);
        var bar = 'height:6px;width:100%;background:var(--border);border-radius:999px;overflow:hidden;margin-top:6px;display:block';
        var fill = 'height:6px;border-radius:999px;width:' + pct + '%;background:' + (mine ? 'var(--red)' : 'var(--accent)') + ';display:block';
        return '<div style="display:block;width:100%;box-sizing:border-box;border:1px solid var(--border);background:var(--surface-alt);border-radius:var(--radius);padding:8px 12px;margin-bottom:8px">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:600;line-height:1.6">' +
          '<span>' + esc(k) + (mine ? ' <span style="color:var(--gold)">&#10003;</span>' : '') + '</span><span>' + pct + '%</span></div>' +
          '<span style="' + bar + '"><span style="' + fill + '"></span></span>' +
          '</div>';
      }).join('');
      var note = card.querySelector('p.mt-3.text-sm');
      if (note) note.textContent = 'شاركنا رأيك — شكرًا لتصويتك (' + total + ' صوت)';
    }
  }



    var VIDEO_ITEMS = [
    { title: 'الغاز المصري.. هل تكفي 4 مليارات في 2027؟',
      dek: 'ريل تقريري عن إنتاج مصر من الغاز الطبيعي: 3.82 مليار قدم مكعب يوميًا حاليًا بحسب وزير البترول كريم بدوي، ومتوسط متوقع بين 3.5 و4 مليارات في 2027، مقابل استهلاك نحو 6.5 مليار قدم مكعب يوميًا في 2026.',
      date: '٣٠ ديسمبر ٢٠٢٦', tag: 'تقارير' },
    { title: 'المنصورة في مهمة صعبة النهاردة.. وليفربول وأرسنال بالليل',
      dek: 'قراءة في مباريات اليوم: مهمة صعبة للمنصورة، ومواجهات ليفربول وأرسنال في الدوري الإنجليزي.',
      date: '٣٠ ديسمبر ٢٠٢٦', tag: 'رياضة' }
  ];
  function renderVideoPage() {
    var cards = VIDEO_ITEMS.map(function (v) {
      return '<article class="overflow-hidden rounded-[var(--radius)] border border-[#e8c766] bg-[#0f1e38] text-white">' +
        '<button type="button" aria-label="تشغيل فيديو: ' + esc(v.title) + '" class="group relative block w-full text-start" style="max-width:340px;margin-inline:auto">' +
          '<img alt="" class="w-full bg-white object-contain px-6" style="aspect-ratio:9/16;height:auto" src="tv-logo-sgsgynma.webp">' +
          '<span class="absolute inset-0 flex items-center justify-center"><span class="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--red)] text-2xl text-white shadow-lg transition-transform group-hover:scale-110">▶</span></span>' +
        '</button>' +
        '<div class="p-4"><p class="text-sm font-bold text-[#e8c766]">' + esc(v.tag) + '</p>' +
        '<h3 class="font-headline mt-1 text-xl font-bold leading-snug">' + esc(v.title) + '</h3>' +
        '<p class="mt-2 leading-relaxed text-white/75">' + esc(v.dek) + '</p>' +
        '<p class="mt-2 text-sm text-white/60">' + esc(v.date) + '</p></div></article>';
    }).join('');
    return '<section class="mt-8 overflow-hidden rounded-[var(--radius)] bg-[#10233f] p-5 text-white">' +
      '<div class="flex flex-wrap items-center gap-4">' +
        '<img alt="شعار نبض الشعب TV" class="h-20 w-auto rounded-[var(--radius)] bg-white object-contain px-3 py-1" src="tv-logo-sgsgynma.webp">' +
        '<div class="min-w-0"><h2 class="font-headline text-3xl font-bold text-[#e8c766]">نبض الشعب TV</h2>' +
        '<p class="text-white/75">الخبر بالصوت والصورة — نشرات وريلز وتقارير من قلب الحدث</p></div></div>' +
      '<div class="mt-5 grid gap-5 lg:grid-cols-2">' + cards + '</div></section>';
  }

  /* ---------- video section (Facebook reel embeds, same as the reference) ---------- */
  var FB_VIDEOS = {
    'الغاز المصري.. هل تكفي 4 مليارات في 2027؟': 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffacebook.com%2Freel%2F1840023433888633%2F&show_text=false&autoplay=false&width=340',
    'المنصورة في مهمة صعبة النهاردة.. وليفربول وأرسنال بالليل': 'https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Ffacebook.com%2Freel%2F1495794685365146%2F&show_text=false&autoplay=false&width=340'
  };
  function playVideo(btn) {
    var label = btn.getAttribute('aria-label') || '';
    var title = label.replace(/^تشغيل فيديو:\s*/, '').trim();
    var url = FB_VIDEOS[title];
    if (!url) return false;
    var box = document.createElement('div');
    box.className = btn.className.replace(/\bgroup\b/, '').trim() + ' bg-[#0a1830]';
    box.style.maxWidth = '340px';
    box.style.marginInline = 'auto';
    box.style.position = 'relative';
    box.innerHTML = '<iframe src="' + url + '" title="' + esc(title) + '" class="w-full" style="border:0;overflow:hidden;display:block;width:100%;aspect-ratio:9/16;height:auto" scrolling="no" frameborder="0" allowfullscreen="true" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"></iframe>';
    btn.replaceWith(box);
    return true;
  }

  /* ---------- search box ---------- */
  function setupSearch() {
    var input = document.querySelector('input[type="search"]');
    if (!input) return;
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var q = input.value.trim();
        if (q) location.hash = '#/search/' + encodeURIComponent(q);
        input.blur();
      }
    });
  }

  /* ---------- boot ---------- */

  function syncHomeImages() {
    var cards = document.querySelectorAll('main article');
    Array.prototype.forEach.call(cards, function (art) {
      var t = art.querySelector('.font-headline');
      if (!t) return;
      var st = state.byTitle[t.textContent.trim()];
      if (!st || !st.image) return;
      var img = art.querySelector('img');
      if (img) { img.src = st.image; img.alt = st.title; }
      var cap = art.querySelector('span.absolute');
      if (cap) cap.textContent = caption(st);
    });
  }

  function boot(data) {
    state.stories = (data.stories || []).slice().sort(function (a, b) {
      var x = a.published_at || '', y = b.published_at || '';
      if (x === y) return 0;
      return x < y ? 1 : -1;
    });
    state.stories.forEach(function (s) {
      state.byId[s.id] = s;
      state.byTitle[s.title.trim()] = s;
      (state.bySection[s.section] = state.bySection[s.section] || []).push(s);
    });

    homeMain = document.querySelector('main');
    routeView = document.createElement('main');
    routeView.className = homeMain.className;
    routeView.id = 'route-view';
    routeView.hidden = true;
    routeView.setAttribute('aria-live', 'polite');
    homeMain.after(routeView);

    bindGlobalClicks();
    syncHomeImages();
    rebuildTicker();
    setupCarousel();
    setupPoll();
    setupSearch();
    window.addEventListener('hashchange', showRoute);
    showRoute();
  }

  /* ---------- admin entry: rendered only for a verified session ---------- */
  function renderAdminEntry() {
    var slot = document.getElementById('adminEntry');
    if (!slot) return;
    var ok = false;
    try { ok = localStorage.getItem('nabd_admin_ok') === '1' || !!localStorage.getItem('nabd_admin_token'); } catch (e) {}
    if (!ok) { slot.textContent = ''; slot.className = 'col-span-full'; return; }
    slot.className = 'col-span-full mt-2 border-t border-white/10 pt-4 text-center';
    slot.innerHTML = '<a href="./admin.html" rel="nofollow" class="inline-block rounded-full border border-white/30 px-4 py-1.5 text-sm text-white/80 hover:bg-white/10">لوحة التحكم</a>';
  }

  function start(){
    renderAdminEntry();
    fetch('content.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('content.json ' + r.status); return r.json(); })
      .then(boot)
      .catch(function (err) {
        console.error('تعذر تحميل المحتوى:', err);
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
