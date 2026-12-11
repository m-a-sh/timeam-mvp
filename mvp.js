(function () {
  'use strict';

  // --- Shared Toast Notification ---
  var toastContainer = null;
  function ensureToastContainer() {
    if (toastContainer) return toastContainer;
    toastContainer = document.createElement('div');
    toastContainer.id = 'mvp-toast-container';
    toastContainer.setAttribute('aria-live', 'polite');
    toastContainer.className = 'fixed bottom-6 left-6 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-[calc(100%-3rem)] sm:w-auto';
    document.body.appendChild(toastContainer);
    return toastContainer;
  }

  function showToast(message, type) {
    var container = ensureToastContainer();
    var isError = type === 'error';
    var toast = document.createElement('div');
    toast.className = [
      'pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border transition-all duration-200 translate-y-2 opacity-0',
      isError
        ? 'bg-surface border-primary text-on-primary-soft'
        : 'bg-burgundy text-on-burgundy border-burgundy-soft/30'
    ].join(' ');

    var icon = document.createElement('span');
    icon.className = 'material-symbols-outlined text-title-md shrink-0 ' + (isError ? 'text-primary' : 'text-burgundy-soft');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = isError ? 'info' : 'check_circle';

    var text = document.createElement('span');
    text.className = 'font-label text-label-md leading-snug';
    text.textContent = message;

    toast.appendChild(icon);
    toast.appendChild(text);
    container.appendChild(toast);

    requestAnimationFrame(function () {
      toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(function () {
      toast.classList.add('translate-y-2', 'opacity-0');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 220);
    }, 3400);
  }

  // --- Smooth Scroll with Sticky Offset (150px on salon.html, 96px on index.html) ---
  function getScrollOffset() {
    return document.querySelector('nav[aria-label="بخش‌های پروفایل سالن"]') ? 150 : 96;
  }

  function smoothScrollToTarget(el) {
    if (!el) return;
    var rect = el.getBoundingClientRect();
    var targetY = window.pageYOffset + rect.top - getScrollOffset();
    window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
  }

  function initSmoothAnchors() {
    var links = document.querySelectorAll('a[href*="#"]');
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener('click', function (e) {
        var href = this.getAttribute('href');
        if (!href || href === '#') return;
        var hashIndex = href.indexOf('#');
        if (hashIndex === -1) return;
        var pathPart = href.slice(0, hashIndex);
        var hashId = href.slice(hashIndex + 1);
        if (!hashId || pathPart.indexOf('?') !== -1) return;

        var currentFile = window.location.pathname.split('/').pop() || 'index.html';
        var isSamePage = !pathPart || pathPart === ('./' + currentFile) || pathPart === currentFile ||
          (currentFile === '' && (pathPart === './index.html' || pathPart === 'index.html'));
        if (!isSamePage) return;

        var target = document.getElementById(hashId);
        if (target) {
          e.preventDefault();
          smoothScrollToTarget(target);
          if (hashId === 'hero-search') {
            var qInput = target.querySelector('input[name="q"]');
            if (qInput) setTimeout(function () { qInput.focus(); }, 300);
          }
        }
      });
    }
  }

  // --- Sticky Section Tabs Active Highlight on Scroll (salon.html) ---
  function initStickySectionTabs() {
    var tabNav = document.querySelector('nav[aria-label="بخش‌های پروفایل سالن"]');
    if (!tabNav) return;

    var tabLinks = Array.prototype.slice.call(tabNav.querySelectorAll('a[href^="#"]'));
    var sections = tabLinks.map(function (link) {
      var id = link.getAttribute('href').slice(1);
      return { link: link, el: document.getElementById(id) };
    }).filter(function (item) {
      return Boolean(item.el);
    });

    var activeClasses = ['bg-primary', 'text-on-primary', 'shadow-sm'];
    var inactiveClasses = ['text-on-surface', 'hover:bg-primary-soft', 'transition-colors'];

    function setActiveTab(activeLink) {
      for (var i = 0; i < tabLinks.length; i++) {
        var link = tabLinks[i];
        var isTarget = link === activeLink;
        activeClasses.forEach(function (cls) { link.classList.toggle(cls, isTarget); });
        inactiveClasses.forEach(function (cls) { link.classList.toggle(cls, !isTarget); });
      }
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var current = sections[0];
        var threshold = 185;
        for (var i = 0; i < sections.length; i++) {
          var rect = sections[i].el.getBoundingClientRect();
          if (rect.top <= threshold) {
            current = sections[i];
          }
        }
        if (current) setActiveTab(current.link);
      });
    }

    tabLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setActiveTab(link);
      });
    });

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --- Expandable Service Accordions + Category Filter + Live Search (salon.html) ---
  function initServicesSection() {
    var groups = Array.prototype.slice.call(document.querySelectorAll('.accordion-group'));
    if (!groups.length) return;

    function setGroupExpanded(group, expand) {
      var toggle = group.querySelector('.accordion-toggle');
      var panel = group.querySelector('.accordion-panel');
      var arrow = toggle ? toggle.querySelector('.accordion-arrow') : null;
      if (!toggle || !panel) return;

      toggle.setAttribute('aria-expanded', expand ? 'true' : 'false');
      if (expand) {
        toggle.classList.remove('bg-surface');
        toggle.classList.add('bg-blush-surface');
        panel.style.gridTemplateRows = '1fr';
        panel.style.opacity = '1';
        panel.setAttribute('aria-hidden', 'false');
        if (arrow) arrow.textContent = 'keyboard_arrow_up';
      } else {
        toggle.classList.remove('bg-blush-surface');
        toggle.classList.add('bg-surface');
        panel.style.gridTemplateRows = '0fr';
        panel.style.opacity = '0';
        panel.setAttribute('aria-hidden', 'true');
        if (arrow) arrow.textContent = 'keyboard_arrow_down';
      }
    }

    groups.forEach(function (group) {
      var toggle = group.querySelector('.accordion-toggle');
      var panel = group.querySelector('.accordion-panel');
      if (!toggle || !panel) return;
      var initiallyOpen = toggle.getAttribute('aria-expanded') === 'true';
      setGroupExpanded(group, initiallyOpen);

      toggle.addEventListener('click', function () {
        var isOpen = toggle.getAttribute('aria-expanded') === 'true';
        setGroupExpanded(group, !isOpen);
      });
    });

    var activeCategory = 'all';
    var searchQuery = '';
    var pills = Array.prototype.slice.call(document.querySelectorAll('.category-pill'));
    var searchInput = document.getElementById('service-search');
    var emptyState = document.getElementById('services-empty-state');

    function updatePillStyles(selectedBtn) {
      pills.forEach(function (btn) {
        var isActive = btn === selectedBtn;
        btn.classList.toggle('bg-primary', isActive);
        btn.classList.toggle('text-on-primary', isActive);
        btn.classList.toggle('shadow-sm', isActive);
        btn.classList.toggle('bg-blush-surface', !isActive);
        btn.classList.toggle('text-text-secondary', !isActive);
        btn.classList.toggle('border', !isActive);
        btn.classList.toggle('border-border-soft', !isActive);
      });
    }

    function applyServiceFilters() {
      var q = searchQuery.trim();
      var totalVisibleRows = 0;

      groups.forEach(function (group) {
        var cat = group.getAttribute('data-category') || '';
        var catMatches = activeCategory === 'all' || cat === activeCategory;
        var rows = Array.prototype.slice.call(group.querySelectorAll('.service-row'));
        var groupVisibleRows = 0;

        rows.forEach(function (row) {
          var titleEl = row.querySelector('h3');
          var titleText = titleEl ? titleEl.textContent : '';
          var fullText = row.textContent || '';
          var searchMatches = !q || titleText.indexOf(q) !== -1 || fullText.indexOf(q) !== -1;

          if (catMatches && searchMatches) {
            row.classList.remove('hidden');
            groupVisibleRows++;
          } else {
            row.classList.add('hidden');
          }
        });

        if (catMatches && groupVisibleRows > 0) {
          group.classList.remove('hidden');
          if (q || activeCategory !== 'all') {
            setGroupExpanded(group, true);
          }
        } else {
          group.classList.add('hidden');
        }

        totalVisibleRows += (catMatches ? groupVisibleRows : 0);
      });

      if (emptyState) {
        emptyState.classList.toggle('hidden', totalVisibleRows > 0);
      }
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeCategory = pill.getAttribute('data-filter') || 'all';
        updatePillStyles(pill);
        applyServiceFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', function () {
        searchQuery = this.value;
        applyServiceFilters();
      });

      try {
        var params = new URLSearchParams(window.location.search);
        var initialCat = (params.get('cat') || '').trim();
        if (initialCat) {
          var targetPill = pills.filter(function (p) {
            return p.getAttribute('data-filter') === initialCat;
          })[0];
          if (targetPill) {
            activeCategory = initialCat;
            updatePillStyles(targetPill);
            applyServiceFilters();
          }
        }
        var initialQ = (params.get('q') || '').trim();
        if (initialQ) {
          searchInput.value = initialQ;
          searchQuery = initialQ;
          applyServiceFilters();
        }
      } catch (err) {}
    }
  }

  // --- Reveal Phone Numbers ---
  function initRevealPhones() {
    var buttons = document.querySelectorAll('.reveal-phone');
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].addEventListener('click', function () {
        var fullPhone = this.getAttribute('data-phone');
        var label = this.parentElement ? this.parentElement.querySelector('.phone-label') : null;
        if (label && fullPhone) {
          label.textContent = fullPhone;
          this.classList.add('hidden');
          showToast('شماره تماس سالن نمایش داده شد.');
        }
      });
    }
  }

  // --- Modal Helpers ---
  function createModalShell(id, maxWidthClass) {
    var existing = document.getElementById(id);
    if (existing) existing.remove();

    var backdrop = document.createElement('div');
    backdrop.id = id;
    backdrop.className = 'fixed inset-0 z-50 bg-burgundy/45 backdrop-blur-sm flex items-center justify-center p-4 opacity-0 transition-opacity duration-200';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');

    var panel = document.createElement('div');
    panel.className = 'bg-surface border border-border-soft rounded-xl shadow-2xl w-full ' + (maxWidthClass || 'max-w-lg') + ' overflow-hidden transform scale-95 transition-transform duration-200';
    backdrop.appendChild(panel);

    function close() {
      backdrop.classList.add('opacity-0');
      panel.classList.add('scale-95');
      setTimeout(function () {
        if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      }, 180);
      document.removeEventListener('keydown', onKeyDown);
    }

    function onKeyDown(e) {
      if (e.key === 'Escape') close();
    }

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) close();
    });
    document.addEventListener('keydown', onKeyDown);
    document.body.appendChild(backdrop);

    requestAnimationFrame(function () {
      backdrop.classList.remove('opacity-0');
      panel.classList.remove('scale-95');
    });

    return { backdrop: backdrop, panel: panel, close: close };
  }

  // --- Booking Confirmation Modal ---
  function openBookingModal(serviceInfo) {
    var modal = createModalShell('mvp-booking-modal', 'max-w-lg');
    var slots = ['۱۰:۳۰', '۱۱:۳۰', '۱۳:۰۰', '۱۵:۳۰', '۱۷:۰۰', '۱۸:۳۰'];
    var days = ['امروز (دوشنبه)', 'فردا (سه‌شنبه)', 'پس‌فردا (چهارشنبه)'];
    var selectedDay = days[1];
    var selectedSlot = slots[1];

    modal.panel.innerHTML = [
      '<div class="bg-blush-surface border-b border-border-soft px-6 py-4 flex items-center justify-between gap-3">',
      '  <div class="flex items-center gap-2.5">',
      '    <span class="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center shrink-0">',
      '      <span class="material-symbols-outlined text-title-md" aria-hidden="true">calendar_month</span>',
      '    </span>',
      '    <div>',
      '      <h3 class="font-title text-title-md text-on-surface">رزرو آنلاین نوبت</h3>',
      '      <p class="font-label text-label-sm text-text-muted">سالن زیبایی سمیه بانو</p>',
      '    </div>',
      '  </div>',
      '  <button type="button" data-close-modal aria-label="بستن" class="w-9 h-9 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary flex items-center justify-center transition-colors">',
      '    <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>',
      '  </button>',
      '</div>',
      '<form id="mvp-booking-form" class="p-6 flex flex-col gap-5">',
      '  <div class="bg-primary-soft/65 border border-primary-tint rounded-lg p-3.5 flex items-center justify-between gap-3">',
      '    <div class="min-w-0">',
      '      <div class="font-title text-title-md text-on-surface truncate" id="modal-service-name"></div>',
      '      <div class="font-label text-label-sm text-text-secondary mt-0.5" id="modal-service-meta"></div>',
      '    </div>',
      '    <span class="font-title text-title-md text-primary tabular-nums shrink-0" id="modal-service-price"></span>',
      '  </div>',
      '  <div class="flex flex-col gap-2">',
      '    <label class="font-label text-label-md text-on-surface">انتخاب روز مراجعه</label>',
      '    <div class="grid grid-cols-3 gap-2" id="booking-day-picker"></div>',
      '  </div>',
      '  <div class="flex flex-col gap-2">',
      '    <label class="font-label text-label-md text-on-surface">انتخاب ساعت آزاد</label>',
      '    <div class="grid grid-cols-3 sm:grid-cols-6 gap-2" id="booking-slot-picker"></div>',
      '  </div>',
      '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
      '    <div class="flex flex-col gap-1">',
      '      <label for="booking-name" class="font-label text-label-sm text-text-secondary">نام و نام خانوادگی</label>',
      '      <input id="booking-name" type="text" required placeholder="مثلاً: سارا احمدی" class="w-full rounded-md border border-border-subtle bg-blush-surface/50 px-3.5 py-2 text-body-md text-on-surface placeholder:text-text-muted focus:border-primary focus:ring-primary">',
      '    </div>',
      '    <div class="flex flex-col gap-1">',
      '      <label for="booking-phone" class="font-label text-label-sm text-text-secondary">شماره موبایل</label>',
      '      <input id="booking-phone" type="tel" dir="ltr" required placeholder="09123456789" class="w-full rounded-md border border-border-subtle bg-blush-surface/50 px-3.5 py-2 text-body-md text-on-surface placeholder:text-text-muted focus:border-primary focus:ring-primary text-left tabular-nums">',
      '    </div>',
      '  </div>',
      '  <div class="flex items-center justify-end gap-2 pt-2 border-t border-border-soft">',
      '    <button type="button" data-close-modal class="px-5 py-2.5 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary font-label text-label-md transition-colors">انصراف</button>',
      '    <button type="submit" class="px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shadow-sm transition-colors">تأیید و ثبت نوبت</button>',
      '  </div>',
      '</form>'
    ].join('');

    modal.panel.querySelector('#modal-service-name').textContent = serviceInfo.name;
    modal.panel.querySelector('#modal-service-meta').textContent = serviceInfo.meta;
    modal.panel.querySelector('#modal-service-price').textContent = serviceInfo.price;

    var closeBtns = modal.panel.querySelectorAll('[data-close-modal]');
    for (var i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener('click', modal.close);
    }

    var dayPicker = modal.panel.querySelector('#booking-day-picker');
    days.forEach(function (day) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = day;
      btn.className = 'py-2 px-2 rounded-lg font-label text-label-sm border transition-colors text-center ' +
        (day === selectedDay ? 'bg-primary text-on-primary border-primary shadow-sm' : 'bg-blush-surface text-on-surface border-border-soft hover:border-primary');
      btn.addEventListener('click', function () {
        selectedDay = day;
        Array.prototype.forEach.call(dayPicker.children, function (c) {
          c.className = 'py-2 px-2 rounded-lg font-label text-label-sm border transition-colors text-center ' +
            (c === btn ? 'bg-primary text-on-primary border-primary shadow-sm' : 'bg-blush-surface text-on-surface border-border-soft hover:border-primary');
        });
      });
      dayPicker.appendChild(btn);
    });

    var slotPicker = modal.panel.querySelector('#booking-slot-picker');
    slots.forEach(function (slot) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = slot;
      btn.className = 'py-2 px-2 rounded-lg font-label text-label-sm border tabular-nums transition-colors text-center ' +
        (slot === selectedSlot ? 'bg-primary text-on-primary border-primary shadow-sm' : 'bg-blush-surface text-on-surface border-border-soft hover:border-primary');
      btn.addEventListener('click', function () {
        selectedSlot = slot;
        Array.prototype.forEach.call(slotPicker.children, function (c) {
          c.className = 'py-2 px-2 rounded-lg font-label text-label-sm border tabular-nums transition-colors text-center ' +
            (c === btn ? 'bg-primary text-on-primary border-primary shadow-sm' : 'bg-blush-surface text-on-surface border-border-soft hover:border-primary');
        });
      });
      slotPicker.appendChild(btn);
    });

    var form = modal.panel.querySelector('#mvp-booking-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameVal = modal.panel.querySelector('#booking-name').value.trim();
      var phoneVal = modal.panel.querySelector('#booking-phone').value.trim();
      if (!nameVal || phoneVal.length < 10) {
        showToast('لطفاً نام و شماره موبایل معتبر وارد کنید.', 'error');
        return;
      }

      var trackingCode = 'TM-' + Math.floor(10000 + Math.random() * 89999);
      modal.panel.innerHTML = [
        '<div class="p-8 flex flex-col items-center text-center gap-4">',
        '  <span class="w-16 h-16 rounded-full bg-primary-soft text-primary flex items-center justify-center">',
        '    <span class="material-symbols-outlined text-display-lg-mobile" aria-hidden="true">check_circle</span>',
        '  </span>',
        '  <h3 class="font-headline text-title-lg text-on-surface">نوبت شما با موفقیت ثبت شد!</h3>',
        '  <p class="font-body text-body-md text-text-secondary max-w-sm">پیامک تأیید و یادآوری پیش از زمان مراجعه به شماره <span class="font-label text-on-surface tabular-nums" dir="ltr"></span> ارسال خواهد شد.</p>',
        '  <div class="w-full bg-blush-surface border border-border-soft rounded-xl p-4 flex flex-col gap-2 text-right">',
        '    <div class="flex items-center justify-between text-body-md"><span class="text-text-muted">خدمت:</span><span class="font-title text-on-surface" id="confirm-service"></span></div>',
        '    <div class="flex items-center justify-between text-body-md"><span class="text-text-muted">زمان مراجعه:</span><span class="font-label text-on-surface tabular-nums" id="confirm-time"></span></div>',
        '    <div class="flex items-center justify-between text-body-md"><span class="text-text-muted">کد پیگیری:</span><span class="font-label text-primary tabular-nums" dir="ltr" id="confirm-code"></span></div>',
        '  </div>',
        '  <button type="button" data-close-modal class="mt-2 px-8 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shadow-sm transition-colors">متوجه شدم</button>',
        '</div>'
      ].join('');

      modal.panel.querySelector('[dir="ltr"]').textContent = phoneVal;
      modal.panel.querySelector('#confirm-service').textContent = serviceInfo.name;
      modal.panel.querySelector('#confirm-time').textContent = selectedDay + ' • ساعت ' + selectedSlot;
      modal.panel.querySelector('#confirm-code').textContent = trackingCode;
      modal.panel.querySelector('[data-close-modal]').addEventListener('click', modal.close);

      showToast('نوبت شما در سالن زیبایی سمیه بانو ثبت شد.');
    });
  }

  function initBookingButtons() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('button');
      if (!btn) return;
      var text = (btn.textContent || '').trim();
      if (text !== 'رزرو نوبت') return;

      var row = btn.closest('.service-row');
      var serviceName = 'خدمت زیبایی';
      var servicePrice = 'توافقی';
      var serviceMeta = 'سالن زیبایی سمیه بانو';

      if (row) {
        var h3 = row.querySelector('h3');
        if (h3) serviceName = h3.textContent.trim();
        var priceEl = btn.parentElement ? btn.parentElement.querySelector('span') : null;
        if (priceEl) servicePrice = priceEl.textContent.trim();
        var metaSpans = row.querySelectorAll('.flex.flex-wrap > span');
        var parts = [];
        for (var i = 0; i < Math.min(2, metaSpans.length); i++) {
          parts.push(metaSpans[i].textContent.trim());
        }
        if (parts.length) serviceMeta = parts.join(' • ');
      }

      openBookingModal({
        name: serviceName,
        price: servicePrice,
        meta: serviceMeta
      });
    });
  }

  // --- SVG QR Code Generator & Modal ---
  function generateSalonQrSvg() {
    var size = 21;
    var cells = [];
    for (var r = 0; r < size; r++) {
      cells[r] = [];
      for (var c = 0; c < size; c++) {
        cells[r][c] = 0;
      }
    }

    function drawFinder(sr, sc) {
      for (var r = 0; r < 7; r++) {
        for (var c = 0; c < 7; c++) {
          var border = r === 0 || r === 6 || c === 0 || c === 6;
          var center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          cells[sr + r][sc + c] = (border || center) ? 1 : 0;
        }
      }
    }

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Deterministic pattern for data modules
    var seed = 13807;
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        var inTopLeft = r < 8 && c < 8;
        var inTopRight = r < 8 && c >= size - 8;
        var inBottomLeft = r >= size - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;
        if (r === 6 || c === 6) {
          cells[r][c] = (r + c) % 2 === 0 ? 1 : 0;
          continue;
        }
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        cells[r][c] = (seed % 100) < 48 ? 1 : 0;
      }
    }

    var rects = '';
    for (var r = 0; r < size; r++) {
      for (var c = 0; c < size; c++) {
        if (cells[r][c]) {
          var isFinder = (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
          var fill = isFinder ? '#C2185B' : '#58092E';
          rects += '<rect x="' + (c + 1) + '" y="' + (r + 1) + '" width="0.88" height="0.88" rx="0.2" fill="' + fill + '"/>';
        }
      }
    }

    return '<svg viewBox="0 0 ' + (size + 2) + ' ' + (size + 2) + '" class="w-48 h-48 mx-auto" role="img" aria-label="QR کد پروفایل سالن زیبایی سمیه بانو">' +
      '<rect width="' + (size + 2) + '" height="' + (size + 2) + '" rx="1.5" fill="#FFFFFF"/>' +
      rects +
      '</svg>';
  }

  function initQrModalButton() {
    var buttons = document.querySelectorAll('button');
    for (var i = 0; i < buttons.length; i++) {
      if ((buttons[i].textContent || '').indexOf('دریافت QR کد سالن') !== -1) {
        buttons[i].addEventListener('click', function () {
          var modal = createModalShell('mvp-qr-modal', 'max-w-sm');
          modal.panel.innerHTML = [
            '<div class="bg-blush-surface border-b border-border-soft px-6 py-4 flex items-center justify-between">',
            '  <h3 class="font-title text-title-md text-on-surface">QR کد اختصاصی سالن</h3>',
            '  <button type="button" data-close-modal aria-label="بستن" class="w-9 h-9 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary flex items-center justify-center transition-colors">',
            '    <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>',
            '  </button>',
            '</div>',
            '<div class="p-6 flex flex-col items-center text-center gap-4">',
            '  <div class="p-4 rounded-xl bg-surface border border-border-soft shadow-sm">' + generateSalonQrSvg() + '</div>',
            '  <div class="flex flex-col gap-1">',
            '    <span class="font-title text-title-md text-on-surface">سالن زیبایی سمیه بانو</span>',
            '    <span class="font-label text-label-sm text-text-muted">اسکن کنید تا مستقیم وارد صفحه رزرو شوید</span>',
            '  </div>',
            '  <button type="button" id="copy-salon-link-btn" class="w-full py-2.5 px-4 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md flex items-center justify-center gap-1.5 transition-colors">',
            '    <span class="material-symbols-outlined text-body-lg" aria-hidden="true">content_copy</span>',
            '    <span>کپی لینک پروفایل سالن</span>',
            '  </button>',
            '</div>'
          ].join('');

          modal.panel.querySelector('[data-close-modal]').addEventListener('click', modal.close);
          modal.panel.querySelector('#copy-salon-link-btn').addEventListener('click', function () {
            var url = window.location.href;
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(url).catch(function () {});
            }
            showToast('لینک پروفایل سالن کپی شد.');
            modal.close();
          });
        });
      }
    }
  }

  // --- Live Review Submission (#review-form) ---
  function initReviewForm() {
    var form = document.getElementById('review-form');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var inputs = form.querySelectorAll('input');
      var textarea = form.querySelector('textarea');
      var name = inputs[0] ? inputs[0].value.trim() : '';
      var service = inputs[1] ? inputs[1].value.trim() : '';
      var comment = textarea ? textarea.value.trim() : '';

      if (!name || !comment) {
        showToast('لطفاً نام و متن دیدگاه خود را وارد کنید.', 'error');
        return;
      }

      var list = document.getElementById('reviews-list') || form.previousElementSibling;
      if (list) {
        var card = document.createElement('div');
        card.className = 'rounded-lg border border-primary-tint bg-blush-surface/40 p-gutter-lg flex flex-col gap-gutter-sm';

        var header = document.createElement('div');
        header.className = 'flex flex-wrap items-center justify-between gap-2';

        var left = document.createElement('div');
        left.className = 'flex items-center gap-gutter-sm';

        var avatar = document.createElement('span');
        avatar.className = 'w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center font-title text-title-md';
        avatar.textContent = name.charAt(0);

        var meta = document.createElement('div');
        var nameRow = document.createElement('div');
        nameRow.className = 'flex items-center gap-2';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'font-title text-title-md text-on-surface';
        nameSpan.textContent = name;

        var badge = document.createElement('span');
        badge.className = 'px-2.5 py-0.5 rounded-full bg-primary-soft text-on-primary-soft font-label text-label-sm';
        badge.textContent = 'مراجع تأییدشده';

        nameRow.appendChild(nameSpan);
        nameRow.appendChild(badge);

        var sub = document.createElement('span');
        sub.className = 'font-label text-label-sm text-text-muted';
        sub.textContent = 'خدمت دریافت‌شده: ' + (service || 'خدمات زیبایی') + ' • همین الان';

        meta.appendChild(nameRow);
        meta.appendChild(sub);
        left.appendChild(avatar);
        left.appendChild(meta);

        var stars = document.createElement('div');
        stars.className = 'flex items-center gap-0.5 text-primary';
        for (var s = 0; s < 5; s++) {
          var star = document.createElement('span');
          star.className = 'material-symbols-outlined text-body-lg';
          star.style.fontVariationSettings = "'FILL' 1";
          star.setAttribute('aria-hidden', 'true');
          star.textContent = 'star';
          stars.appendChild(star);
        }

        header.appendChild(left);
        header.appendChild(stars);

        var p = document.createElement('p');
        p.className = 'font-body text-body-md text-text-secondary text-pretty';
        p.textContent = comment;

        card.appendChild(header);
        card.appendChild(p);
        list.appendChild(card);
      }

      form.reset();
      showToast('دیدگاه شما با موفقیت ثبت و نمایش داده شد.');
    });
  }

  // --- Header Navigation: Mega Menu, City Selector, Mobile Drawer, Quick Auth ---
  function initHeaderNavigation() {
    // 1. Desktop Mega Menu (hover with intent delay + click toggle)
    var megaTrigger = document.getElementById('mega-menu-trigger');
    var megaPanel = document.getElementById('mega-menu-panel');
    var megaArrow = document.getElementById('mega-menu-arrow');
    var closeTimer = null;

    function setMegaOpen(open) {
      if (!megaTrigger || !megaPanel) return;
      megaTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      megaTrigger.classList.toggle('bg-primary-soft', open);
      megaTrigger.classList.toggle('text-primary', open);
      if (megaArrow) megaArrow.classList.toggle('rotate-180', open);

      if (open) {
        megaPanel.classList.remove('opacity-0', 'pointer-events-none', '-translate-y-1');
        megaPanel.classList.add('opacity-100', 'pointer-events-auto', 'translate-y-0');
      } else {
        megaPanel.classList.add('opacity-0', 'pointer-events-none', '-translate-y-1');
        megaPanel.classList.remove('opacity-100', 'pointer-events-auto', 'translate-y-0');
      }
    }

    function openMega() {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }
      setMegaOpen(true);
    }

    function scheduleCloseMega() {
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        setMegaOpen(false);
      }, 150);
    }

    if (megaTrigger && megaPanel) {
      megaTrigger.addEventListener('mouseenter', openMega);
      megaTrigger.addEventListener('mouseleave', scheduleCloseMega);
      megaPanel.addEventListener('mouseenter', openMega);
      megaPanel.addEventListener('mouseleave', scheduleCloseMega);

      megaTrigger.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = megaTrigger.getAttribute('aria-expanded') === 'true';
        setMegaOpen(!isOpen);
      });

      var megaLinks = megaPanel.querySelectorAll('a');
      for (var i = 0; i < megaLinks.length; i++) {
        megaLinks[i].addEventListener('click', function () {
          setMegaOpen(false);
        });
      }
    }

    // 2. Interactive City Selector Pill (کرج / تهران)
    var cityWrap = document.getElementById('city-selector-wrap');
    var cityBtn = document.getElementById('city-selector-btn');
    var cityMenu = document.getElementById('city-selector-menu');
    var cityLabel = document.getElementById('city-selector-label');
    var cityArrow = document.getElementById('city-selector-arrow');
    var cityOptions = document.querySelectorAll('[data-city-option]');

    function applyCity(cityName, notify) {
      if (cityLabel) cityLabel.textContent = cityName;
      for (var i = 0; i < cityOptions.length; i++) {
        var opt = cityOptions[i];
        var val = opt.getAttribute('data-city-option');
        var isSelected = val === cityName;
        opt.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        opt.classList.toggle('bg-primary-soft', isSelected);
        opt.classList.toggle('text-primary', isSelected);
        opt.classList.toggle('text-on-surface', !isSelected);
        var check = opt.querySelector('.city-check');
        if (check) check.classList.toggle('hidden', !isSelected);
      }

      var heroCitySelect = document.querySelector('#hero-search select[name="city"]');
      if (heroCitySelect) {
        heroCitySelect.value = cityName === 'تهران' ? 'tehran' : 'karaj';
      }

      try {
        sessionStorage.setItem('timeam_city', cityName);
      } catch (err) {}

      if (notify) {
        showToast('شهر فعال به «' + cityName + '» تغییر یافت.');
      }
    }

    function setCityMenuOpen(open) {
      if (!cityBtn || !cityMenu) return;
      cityBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      cityMenu.classList.toggle('hidden', !open);
      if (cityArrow) cityArrow.classList.toggle('rotate-180', open);
    }

    if (cityBtn && cityMenu) {
      try {
        var savedCity = sessionStorage.getItem('timeam_city');
        if (savedCity === 'تهران' || savedCity === 'کرج') {
          applyCity(savedCity, false);
        }
      } catch (err) {}

      cityBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = cityBtn.getAttribute('aria-expanded') === 'true';
        setCityMenuOpen(!isOpen);
        setMegaOpen(false);
      });

      for (var c = 0; c < cityOptions.length; c++) {
        cityOptions[c].addEventListener('click', function () {
          var chosen = this.getAttribute('data-city-option') || 'کرج';
          applyCity(chosen, true);
          setCityMenuOpen(false);
        });
      }
    }

    // 3. Mobile Hamburger Drawer
    var mobileToggle = document.getElementById('mobile-menu-toggle');
    var mobileDrawer = document.getElementById('mobile-nav-drawer');
    var mobileIcon = document.getElementById('mobile-menu-icon');
    var mobileCatsToggle = document.getElementById('mobile-cats-toggle');
    var mobileCatsList = document.getElementById('mobile-cats-list');
    var mobileCatsArrow = document.getElementById('mobile-cats-arrow');

    function setMobileDrawerOpen(open) {
      if (!mobileToggle || !mobileDrawer) return;
      mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileDrawer.classList.toggle('hidden', !open);
      if (mobileIcon) mobileIcon.textContent = open ? 'close' : 'menu';
    }

    if (mobileToggle && mobileDrawer) {
      mobileToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        var isOpen = mobileToggle.getAttribute('aria-expanded') === 'true';
        setMobileDrawerOpen(!isOpen);
      });

      var drawerLinks = mobileDrawer.querySelectorAll('a, [data-auth-trigger]');
      for (var d = 0; d < drawerLinks.length; d++) {
        drawerLinks[d].addEventListener('click', function () {
          setMobileDrawerOpen(false);
        });
      }
    }

    if (mobileCatsToggle && mobileCatsList) {
      mobileCatsToggle.addEventListener('click', function () {
        var isOpen = mobileCatsToggle.getAttribute('aria-expanded') === 'true';
        mobileCatsToggle.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
        mobileCatsList.classList.toggle('hidden', isOpen);
        if (mobileCatsArrow) mobileCatsArrow.classList.toggle('rotate-180', !isOpen);
      });
    }

    // Close header popovers on outside click or Escape
    document.addEventListener('click', function (e) {
      if (megaPanel && megaTrigger && !megaPanel.contains(e.target) && !megaTrigger.contains(e.target)) {
        setMegaOpen(false);
      }
      if (cityWrap && !cityWrap.contains(e.target)) {
        setCityMenuOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setCityMenuOpen(false);
        setMobileDrawerOpen(false);
      }
    });

    // 4. Quick Auth Modal (ورود / ثبت‌نام)
    var authTriggers = document.querySelectorAll('[data-auth-trigger]');
    for (var a = 0; a < authTriggers.length; a++) {
      authTriggers[a].addEventListener('click', function () {
        var modal = createModalShell('mvp-auth-modal', 'max-w-md');
        modal.panel.innerHTML = [
          '<div class="bg-blush-surface border-b border-border-soft px-6 py-4 flex items-center justify-between">',
          '  <div class="flex items-center gap-2.5">',
          '    <span class="w-10 h-10 rounded-full bg-primary-soft text-primary flex items-center justify-center">',
          '      <span class="material-symbols-outlined text-title-md" aria-hidden="true">person</span>',
          '    </span>',
          '    <div>',
          '      <h3 class="font-title text-title-md text-on-surface">ورود یا ثبت‌نام در تایمام</h3>',
          '      <p class="font-label text-label-sm text-text-muted">با شماره موبایل خود وارد شوید</p>',
          '    </div>',
          '  </div>',
          '  <button type="button" data-close-modal aria-label="بستن" class="w-9 h-9 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary flex items-center justify-center transition-colors">',
          '    <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>',
          '  </button>',
          '</div>',
          '<form id="mvp-auth-form" class="p-6 flex flex-col gap-4">',
          '  <div class="flex flex-col gap-1.5">',
          '    <label for="auth-phone" class="font-label text-label-md text-on-surface">شماره موبایل</label>',
          '    <input id="auth-phone" type="tel" dir="ltr" required placeholder="09123456789" class="w-full rounded-xl border border-border-subtle bg-blush-surface/50 px-4 py-2.5 text-body-md text-on-surface placeholder:text-text-muted focus:border-primary focus:ring-primary text-left tabular-nums">',
          '  </div>',
          '  <button type="submit" class="w-full py-2.5 px-5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg shadow-sm transition-colors">دریافت کد تأیید</button>',
          '  <p class="font-label text-label-sm text-text-muted text-center">ورود شما به معنای پذیرش قوانین و حریم خصوصی تایمام است.</p>',
          '</form>'
        ].join('');

        modal.panel.querySelector('[data-close-modal]').addEventListener('click', modal.close);
        modal.panel.querySelector('#mvp-auth-form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var phone = modal.panel.querySelector('#auth-phone').value.trim();
          if (phone.length < 10) {
            showToast('لطفاً شماره موبایل معتبر وارد کنید.', 'error');
            return;
          }
          showToast('کد تأیید پیامکی به شماره ' + phone + ' ارسال شد.');
          modal.close();
        });
      });
    }
  }

  // --- Subtle Interactive Polish (Bookmark, Share) ---
  function initSecondaryInteractions() {
    var shareBtn = document.querySelector('button[aria-label="اشتراک‌گذاری"]');
    if (shareBtn) {
      shareBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).catch(function () {});
        }
        showToast('لینک صفحه سالن کپی شد.');
      });
    }

    var bookmarkBtn = document.querySelector('button[aria-label="نشان کردن سالن"]');
    if (bookmarkBtn) {
      var bookmarked = false;
      bookmarkBtn.addEventListener('click', function () {
        bookmarked = !bookmarked;
        var icon = bookmarkBtn.querySelector('.material-symbols-outlined');
        if (icon) {
          icon.textContent = bookmarked ? 'bookmark' : 'bookmark_border';
          icon.style.fontVariationSettings = bookmarked ? "'FILL' 1" : "'FILL' 0";
        }
        bookmarkBtn.classList.toggle('border-primary', bookmarked);
        bookmarkBtn.classList.toggle('text-primary', bookmarked);
        showToast(bookmarked ? 'سالن به لیست علاقه‌مندی‌ها اضافه شد.' : 'سالن از لیست علاقه‌مندی‌ها حذف شد.');
      });
    }
  }

  // --- Live Instagram DM Simulation (Home #for-salons Phone Frame) ---
  function initInstagramDmSimulation() {
    var chatEl = document.getElementById('ig-dm-messages');
    if (!chatEl) return;

    var timerIds = [];
    function clearTimers() {
      for (var i = 0; i < timerIds.length; i++) {
        clearTimeout(timerIds[i]);
      }
      timerIds = [];
    }

    function scrollBottom() {
      chatEl.scrollTop = chatEl.scrollHeight;
    }

    function makeTypingBubble() {
      var el = document.createElement('div');
      el.className = 'dm-bubble dm-bot dm-typing';
      el.setAttribute('aria-label', 'در حال نوشتن');
      el.innerHTML = '<span></span><span></span><span></span>';
      return el;
    }

    function appendCustomer1() {
      var msg = document.createElement('div');
      msg.className = 'dm-bubble dm-user dm-enter';
      msg.textContent = 'سلام، برای فردا وقت بالیاژ دارید؟';
      chatEl.appendChild(msg);
      scrollBottom();
    }

    function appendBot1() {
      var msg = document.createElement('div');
      msg.className = 'dm-bubble dm-bot dm-enter';
      msg.innerHTML =
        '<img class="dm-thumb" src="./images/hair-balayage.webp" alt="نمونه‌کار بالیاژ روسی"/>' +
        '<p class="dm-text">سلام! بله، بالیاژ روسی (۱۲۰ دقیقه) فردا ساعت ۱۱:۰۰ و ۱۶:۳۰ آزاد است.</p>' +
        '<div class="dm-slots">' +
        '<span class="dm-slot active">۱۱:۰۰</span>' +
        '<span class="dm-slot">۱۶:۳۰</span>' +
        '</div>';
      chatEl.appendChild(msg);
      scrollBottom();
    }

    function appendCustomer2() {
      var msg = document.createElement('div');
      msg.className = 'dm-bubble dm-user dm-enter';
      msg.textContent = 'ساعت ۱۱:۰۰ رو برام ثبت کنید';
      chatEl.appendChild(msg);
      scrollBottom();
    }

    function appendBot2() {
      var msg = document.createElement('div');
      msg.className = 'dm-bubble dm-bot dm-confirm dm-enter';
      msg.innerHTML =
        '<p class="dm-text">نوبت شما برای فردا ساعت ۱۱:۰۰ رزرو شد ✓ — کد تأیید پیامکی و اطلاعات بیعانه ارسال شد.</p>';
      chatEl.appendChild(msg);
      scrollBottom();
    }

    function runCycle() {
      clearTimers();
      chatEl.innerHTML = '';
      appendCustomer1();

      var typing1 = null;
      var typing2 = null;

      timerIds.push(setTimeout(function () {
        typing1 = makeTypingBubble();
        chatEl.appendChild(typing1);
        scrollBottom();
      }, 650));

      timerIds.push(setTimeout(function () {
        if (typing1 && typing1.parentNode) typing1.parentNode.removeChild(typing1);
        appendBot1();
      }, 1750));

      timerIds.push(setTimeout(function () {
        appendCustomer2();
      }, 3300));

      timerIds.push(setTimeout(function () {
        typing2 = makeTypingBubble();
        chatEl.appendChild(typing2);
        scrollBottom();
      }, 4000));

      timerIds.push(setTimeout(function () {
        if (typing2 && typing2.parentNode) typing2.parentNode.removeChild(typing2);
        appendBot2();
      }, 5100));

      timerIds.push(setTimeout(function () {
        runCycle();
      }, 9100));
    }

    runCycle();
  }

  // --- Interactive Explore Lightbox / Slider Modal (Home #explore) ---
  function initExploreLightbox() {
    var modal = document.getElementById('explore-lightbox');
    var grid = document.getElementById('exploreGrid');
    if (!modal || !grid) return;

    var salonPillEl = modal.querySelector('.lb-salon-pill');
    var counterEl = modal.querySelector('.lb-counter');
    var closeBtn = modal.querySelector('.lb-close');
    var stageImg = modal.querySelector('.lb-stage img');
    var prevBtn = modal.querySelector('.lb-nav.prev');
    var nextBtn = modal.querySelector('.lb-nav.next');
    var bottomTitle = modal.querySelector('.lb-bottom-title');
    var bottomCity = modal.querySelector('.lb-bottom-city');
    var profileBtn = modal.querySelector('.lb-profile-btn');

    var activeItems = [];
    var currentIndex = 0;

    function toFaDigits(n) {
      var map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
      return String(n).replace(/\d/g, function (d) {
        return map[Number(d)];
      });
    }

    function getVisibleTiles() {
      var all = grid.querySelectorAll('.work-tile');
      var list = [];
      for (var i = 0; i < all.length; i++) {
        if (all[i].style.display !== 'none') list.push(all[i]);
      }
      return list;
    }

    function renderSlide() {
      if (!activeItems.length) return;
      var tile = activeItems[currentIndex];
      var img = tile.querySelector('img');
      var nameEl = tile.querySelector('.work-pill strong');
      var linkEl = tile.querySelector('.work-pill a');
      var salonName = nameEl ? nameEl.textContent.trim() : 'سالن زیبایی تایمام';
      var cityName = tile.getAttribute('data-city') || 'کرج';
      var href = linkEl ? linkEl.getAttribute('href') : './salon.html';

      if (salonPillEl) salonPillEl.textContent = salonName;
      if (counterEl) counterEl.textContent = toFaDigits(currentIndex + 1) + ' از ' + toFaDigits(activeItems.length);
      if (stageImg && img) {
        stageImg.src = img.getAttribute('src');
        stageImg.alt = img.getAttribute('alt') || salonName;
      }
      if (bottomTitle) bottomTitle.textContent = salonName;
      if (bottomCity) bottomCity.textContent = cityName;
      if (profileBtn) profileBtn.setAttribute('href', href);
    }

    function openLightbox(tile) {
      activeItems = getVisibleTiles();
      if (!activeItems.length) return;
      currentIndex = activeItems.indexOf(tile);
      if (currentIndex < 0) currentIndex = 0;
      renderSlide();
      modal.hidden = false;
      modal.setAttribute('aria-hidden', 'false');
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      modal.hidden = true;
      document.body.style.overflow = '';
    }

    function stepSlide(delta) {
      if (!activeItems.length) return;
      currentIndex = (currentIndex + delta + activeItems.length) % activeItems.length;
      renderSlide();
    }

    grid.addEventListener('click', function (e) {
      if (e.target.closest('.work-pill a')) return;
      var tile = e.target.closest('.work-tile');
      if (!tile) return;
      e.preventDefault();
      openLightbox(tile);
    });

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    if (prevBtn) prevBtn.addEventListener('click', function () { stepSlide(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepSlide(1); });

    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeLightbox();
    });

    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') {
        closeLightbox();
      } else if (e.key === 'ArrowRight') {
        stepSlide(-1);
      } else if (e.key === 'ArrowLeft') {
        stepSlide(1);
      }
    });
  }

  // --- RTL Product Benefits Swiper / Carousel (Home #for-salons) ---
  function initBenefitsSwiper() {
    var track = document.getElementById('benefitsTrack');
    var dotsWrap = document.getElementById('benefitsDots');
    var prevBtn = document.getElementById('benefitsPrev');
    var nextBtn = document.getElementById('benefitsNext');
    if (!track) return;

    var cards = track.querySelectorAll('.benefit-card');
    if (!cards.length) return;

    var activeIndex = 0;
    var dots = [];
    var isPaused = false;
    var isDragging = false;
    var startX = 0;
    var startScroll = 0;
    var scrollTick = null;

    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      for (var i = 0; i < cards.length; i++) {
        (function (idx) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'benefits-dot' + (idx === 0 ? ' active' : '');
          dot.setAttribute('aria-label', 'امکان شماره ' + (idx + 1));
          dot.addEventListener('click', function () {
            scrollToIndex(idx);
          });
          dotsWrap.appendChild(dot);
          dots.push(dot);
        })(i);
      }
    }

    function setActiveDot(idx) {
      activeIndex = idx;
      for (var i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('active', i === idx);
        dots[i].setAttribute('aria-pressed', i === idx ? 'true' : 'false');
      }
    }

    function scrollToIndex(idx) {
      var targetIdx = ((idx % cards.length) + cards.length) % cards.length;
      var card = cards[targetIdx];
      var trackRect = track.getBoundingClientRect();
      var cardRect = card.getBoundingClientRect();
      var delta = cardRect.right - (trackRect.right - 14);
      track.scrollTo({ left: track.scrollLeft + delta, behavior: 'smooth' });
      setActiveDot(targetIdx);
    }

    function detectActiveIndex() {
      var trackRight = track.getBoundingClientRect().right - 14;
      var bestIdx = 0;
      var bestDist = Infinity;
      for (var i = 0; i < cards.length; i++) {
        var dist = Math.abs(cards[i].getBoundingClientRect().right - trackRight);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }
      setActiveDot(bestIdx);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        scrollToIndex(activeIndex - 1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        scrollToIndex(activeIndex + 1);
      });
    }

    track.addEventListener('scroll', function () {
      if (scrollTick) clearTimeout(scrollTick);
      scrollTick = setTimeout(detectActiveIndex, 60);
    }, { passive: true });

    // Mouse click-and-drag support on desktop
    track.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      isDragging = true;
      isPaused = true;
      startX = e.pageX;
      startScroll = track.scrollLeft;
      track.classList.add('dragging');
    });

    window.addEventListener('mousemove', function (e) {
      if (!isDragging) return;
      e.preventDefault();
      var dx = e.pageX - startX;
      track.scrollLeft = startScroll - dx;
    });

    function endDrag() {
      if (!isDragging) return;
      isDragging = false;
      isPaused = false;
      track.classList.remove('dragging');
      detectActiveIndex();
    }

    window.addEventListener('mouseup', endDrag);
    track.addEventListener('mouseleave', function () {
      if (!isDragging) isPaused = false;
    });
    track.addEventListener('mouseenter', function () { isPaused = true; });
    track.addEventListener('touchstart', function () { isPaused = true; }, { passive: true });
    track.addEventListener('touchend', function () {
      setTimeout(function () { isPaused = false; }, 1200);
    }, { passive: true });

    var wrap = track.closest('.benefits-swiper-wrap');
    if (wrap) {
      wrap.addEventListener('mouseenter', function () { isPaused = true; });
      wrap.addEventListener('mouseleave', function () { isPaused = false; });
      wrap.addEventListener('focusin', function () { isPaused = true; });
      wrap.addEventListener('focusout', function () { isPaused = false; });
    }

    setInterval(function () {
      if (isPaused || isDragging || document.hidden) return;
      scrollToIndex((activeIndex + 1) % cards.length);
    }, 4500);
  }

  // --- Portfolio Lightbox / Slider Modal (Salon Profile salon.html) ---
  function initSalonPortfolioLightbox() {
    var grid = document.getElementById('salon-portfolio-grid');
    var heroBox = document.getElementById('hero-media-box');
    var heroAlbumBtn = document.getElementById('hero-album-btn');
    if (!grid && !heroBox) return;

    var slides = [
      {
        src: './images/hair-balayage.webp',
        alt: 'نمونه‌کار بالیاژ و آمبره روسی',
        category: 'رنگ و لایت مو',
        title: 'بالیاژ و آمبره روسی مو',
        meta: '۱۲۰ دقیقه • الهام پورمند',
        price: '۳,۵۰۰,۰۰۰ تومان'
      },
      {
        src: './images/bridal-makeup.webp',
        alt: 'نمونه‌کار میکاپ تخصصی عروس',
        category: 'میکاپ عروس',
        title: 'میکاپ تخصصی VIP عروس',
        meta: '۱۸۰ دقیقه • سارا محمدی',
        price: '۱۲,۵۰۰,۰۰۰ تومان'
      },
      {
        src: './images/nail-art.webp',
        alt: 'نمونه‌کار کاشت و طراحی ناخن',
        category: 'خدمات ناخن',
        title: 'کاشت ژل و طراحی ناخن',
        meta: '۹۰ دقیقه • نگین راد',
        price: '۶۲۰,۰۰۰ تومان'
      },
      {
        src: './images/facial-skincare.webp',
        alt: 'نمونه‌کار فیشیال و پاکسازی پوست',
        category: 'پاکسازی پوست',
        title: 'فیشیال تخصصی و پاکسازی عمقی پوست',
        meta: '۷۵ دقیقه • مهسا کریمی',
        price: '۱,۲۰۰,۰۰۰ تومان'
      },
      {
        src: './images/lash-brow.webp',
        alt: 'نمونه‌کار لیفت مژه و ابرو',
        category: 'مژه و ابرو',
        title: 'لیفت و لمینت مژه و ابرو',
        meta: '۶۰ دقیقه • پرنیان راد',
        price: '۶۸۰,۰۰۰ تومان'
      },
      {
        src: './images/salon-hero.webp',
        alt: 'فضای داخلی سالن زیبایی سمیه بانو',
        category: 'فضای داخلی سالن',
        title: 'فضای مدرن و اختصاصی سالن زیبایی سمیه بانو',
        meta: 'کرج، جهانشهر • مشاوره تخصصی حضوری',
        price: 'هماهنگی آنلاین'
      }
    ];

    function toFaDigits(n) {
      var map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
      return String(n).replace(/\d/g, function (d) {
        return map[Number(d)];
      });
    }

    function openPortfolioModal(startIndex) {
      var idx = Math.max(0, Math.min(slides.length - 1, startIndex || 0));
      var shell = createModalShell('salon-portfolio-lightbox', 'max-w-4xl');
      shell.panel.className = 'bg-blush-surface border border-border-soft rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden transform scale-95 transition-transform duration-200 flex flex-col';

      shell.panel.innerHTML = [
        '<div class="bg-surface border-b border-border-soft px-5 py-3.5 flex items-center justify-between gap-3">',
        '  <span id="slb-category" class="px-4 py-1.5 rounded-full bg-primary text-on-primary font-label text-label-md whitespace-nowrap"></span>',
        '  <span id="slb-counter" class="font-label text-label-md text-text-muted tabular-nums whitespace-nowrap"></span>',
        '  <button type="button" id="slb-close" aria-label="بستن پیش‌نمایش" class="w-9 h-9 rounded-full border border-border-soft bg-surface text-burgundy hover:bg-primary-soft hover:text-primary flex items-center justify-center transition-colors shrink-0">',
        '    <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>',
        '  </button>',
        '</div>',
        '<div class="relative bg-blush-surface px-12 sm:px-16 py-4 flex items-center justify-center min-h-[260px] sm:min-h-[360px]">',
        '  <button type="button" id="slb-prev" aria-label="تصویر قبلی" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border border-border-soft bg-surface text-burgundy shadow-md hover:bg-primary hover:text-on-primary hover:border-primary flex items-center justify-center transition-colors">',
        '    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
        '  </button>',
        '  <img id="slb-img" src="" alt="" class="max-h-[58vh] w-auto max-w-full rounded-md object-contain shadow-md">',
        '  <button type="button" id="slb-next" aria-label="تصویر بعدی" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border border-border-soft bg-surface text-burgundy shadow-md hover:bg-primary hover:text-on-primary hover:border-primary flex items-center justify-center transition-colors">',
        '    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
        '  </button>',
        '</div>',
        '<div class="bg-surface border-t border-border-soft px-5 py-3.5 flex items-center justify-between gap-4">',
        '  <div class="min-w-0">',
        '    <div id="slb-title" class="font-title text-title-md text-on-surface truncate"></div>',
        '    <div id="slb-meta" class="font-label text-label-sm text-text-muted mt-0.5 truncate"></div>',
        '  </div>',
        '  <button type="button" id="slb-book-btn" class="px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shadow-sm transition-colors shrink-0 whitespace-nowrap">رزرو نوبت</button>',
        '</div>'
      ].join('');

      var catEl = shell.panel.querySelector('#slb-category');
      var counterEl = shell.panel.querySelector('#slb-counter');
      var imgEl = shell.panel.querySelector('#slb-img');
      var titleEl = shell.panel.querySelector('#slb-title');
      var metaEl = shell.panel.querySelector('#slb-meta');
      var closeBtn = shell.panel.querySelector('#slb-close');
      var prevBtn = shell.panel.querySelector('#slb-prev');
      var nextBtn = shell.panel.querySelector('#slb-next');
      var bookBtn = shell.panel.querySelector('#slb-book-btn');

      function renderCurrent() {
        var item = slides[idx];
        catEl.textContent = item.category;
        counterEl.textContent = toFaDigits(idx + 1) + ' از ' + toFaDigits(slides.length);
        imgEl.src = item.src;
        imgEl.alt = item.alt;
        titleEl.textContent = item.title;
        metaEl.textContent = item.meta;
      }

      function step(delta) {
        idx = (idx + delta + slides.length) % slides.length;
        renderCurrent();
      }

      function onKey(e) {
        if (!document.getElementById('salon-portfolio-lightbox')) {
          document.removeEventListener('keydown', onKey);
          return;
        }
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(1);
        }
      }

      function cleanupAndClose() {
        document.removeEventListener('keydown', onKey);
        shell.close();
      }

      renderCurrent();
      closeBtn.addEventListener('click', cleanupAndClose);
      prevBtn.addEventListener('click', function () { step(-1); });
      nextBtn.addEventListener('click', function () { step(1); });
      bookBtn.addEventListener('click', function () {
        var currentItem = slides[idx];
        cleanupAndClose();
        setTimeout(function () {
          openBookingModal({
            name: currentItem.title,
            meta: currentItem.meta,
            price: currentItem.price
          });
        }, 160);
      });
      document.addEventListener('keydown', onKey);
      closeBtn.focus();
    }

    if (grid) {
      grid.addEventListener('click', function (e) {
        var card = e.target.closest('[data-portfolio-idx]');
        if (!card) return;
        openPortfolioModal(Number(card.getAttribute('data-portfolio-idx')) || 0);
      });
      grid.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var card = e.target.closest('[data-portfolio-idx]');
        if (!card) return;
        e.preventDefault();
        openPortfolioModal(Number(card.getAttribute('data-portfolio-idx')) || 0);
      });
    }

    if (heroAlbumBtn) {
      heroAlbumBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openPortfolioModal(0);
      });
    }

    if (heroBox) {
      heroBox.addEventListener('click', function (e) {
        if (e.target.closest('#hero-album-btn')) return;
        openPortfolioModal(5);
      });
    }
  }

  // --- B2B Product Page Interactions (for-salons.html) ---
  function initForSalonsPage() {
    // 1. Interactive 3D Timeam Salon AI Hub (Mouse-Move Parallax + Hotspots)
    var hubStage = document.getElementById('fs-ai-hub-stage');
    var parallaxLayers = document.querySelectorAll('#fs-hub-scene [data-parallax-depth]');
    var hubHotspots = document.querySelectorAll('[data-hub-hotspot]');
    var hubChipBtns = document.querySelectorAll('[data-hub-trigger]');
    var hubTooltipText = document.getElementById('fs-hub-tooltip-text');

    if (hubStage && parallaxLayers.length) {
      var prefersReducedMotion = false;
      try {
        prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      } catch (err) {}

      if (!prefersReducedMotion) {
        hubStage.addEventListener('mousemove', function (e) {
          var rect = hubStage.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var nx = ((e.clientX - rect.left) / rect.width) - 0.5;
          var ny = ((e.clientY - rect.top) / rect.height) - 0.5;
          for (var i = 0; i < parallaxLayers.length; i++) {
            var depth = parseFloat(parallaxLayers[i].getAttribute('data-parallax-depth')) || 12;
            var tx = Math.round(nx * depth * 10) / 10;
            var ty = Math.round(ny * depth * 10) / 10;
            parallaxLayers[i].style.transform = 'translate3d(' + tx + 'px, ' + ty + 'px, 0)';
          }
        });

        hubStage.addEventListener('mouseleave', function () {
          for (var i = 0; i < parallaxLayers.length; i++) {
            parallaxLayers[i].style.transform = 'translate3d(0px, 0px, 0)';
          }
        });
      }
    }

    function activateHubHotspot(key) {
      var targetTooltip = '';
      for (var i = 0; i < hubHotspots.length; i++) {
        var hKey = hubHotspots[i].getAttribute('data-hub-hotspot');
        var isMatch = hKey === key;
        hubHotspots[i].classList.toggle('is-active', isMatch);
        if (isMatch) {
          targetTooltip = hubHotspots[i].getAttribute('data-hub-tooltip') || '';
        }
      }
      for (var c = 0; c < hubChipBtns.length; c++) {
        hubChipBtns[c].classList.toggle('is-active', hubChipBtns[c].getAttribute('data-hub-trigger') === key);
      }
      if (hubTooltipText && targetTooltip) {
        hubTooltipText.textContent = targetTooltip;
      }
    }

    for (var h = 0; h < hubHotspots.length; h++) {
      (function (btn) {
        var key = btn.getAttribute('data-hub-hotspot') || 'core';
        btn.addEventListener('mouseenter', function () { activateHubHotspot(key); });
        btn.addEventListener('focus', function () { activateHubHotspot(key); });
        btn.addEventListener('click', function () { activateHubHotspot(key); });
      })(hubHotspots[h]);
    }

    for (var hc = 0; hc < hubChipBtns.length; hc++) {
      hubChipBtns[hc].addEventListener('click', function () {
        activateHubHotspot(this.getAttribute('data-hub-trigger') || 'core');
      });
    }

    // 2. Interactive Instagram DM Phone Simulator (#ig-assistant)
    var igChatBody = document.getElementById('fs-ig-chat-body');
    var igTabs = document.querySelectorAll('[data-ig-scenario]');
    var igReplayBtn = document.getElementById('fs-ig-replay');
    var igModeLabel = document.getElementById('fs-ig-mode-label');

    if (igChatBody && igTabs.length) {
      var igTimers = [];
      var currentScenario = 'booking';

      var igScenarios = {
        booking: {
          modeLabel: 'دستیار هوشمند تایمام فعال',
          steps: [
            {
              delay: 0,
              type: 'customer',
              text: 'سلام، برای فردا وقت بالیاژ و قیمتش رو می‌خواستم.'
            },
            { delay: 500, type: 'typing' },
            {
              delay: 1250,
              type: 'ai',
              img: './images/hair-balayage.webp',
              imgAlt: 'نمونه‌کار بالیاژ روسی',
              text: 'سلام! بالیاژ و آمبره روسی (۱۲۰ دقیقه) — ۳٬۵۰۰٬۰۰۰ تومان. فردا با الهام پورمند این ساعت‌ها آزاد است:',
              chips: [{ label: '۱۱:۰۰', picked: true }, { label: '۱۶:۳۰', picked: false }]
            },
            {
              delay: 2250,
              type: 'customer',
              text: 'ساعت ۱۱:۰۰ عالیه، شماره‌ام ۰۹۱۲۳۴۵۶۷۸۹'
            },
            { delay: 2700, type: 'typing' },
            {
              delay: 3450,
              type: 'ai',
              text: 'کد تأیید پیامکی به ۰۹۱۲۳۴۵۶۷۸۹ ارسال شد؛ لطفاً کد ۴ رقمی را بفرستید تا نوبت ثبت شود.'
            },
            {
              delay: 4300,
              type: 'customer',
              text: '۴۸۲۹'
            },
            { delay: 4700, type: 'typing' },
            {
              delay: 5400,
              type: 'success',
              text: 'احراز هویت انجام شد. نوبت شما برای فردا ساعت ۱۱:۰۰ ثبت گردید (وضعیت: در انتظار بیعانه).'
            }
          ]
        },
        deposit: {
          modeLabel: 'دریافت خودکار بیعانه و رسید',
          steps: [
            {
              delay: 0,
              type: 'ai',
              text: 'برای قطعی شدن نوبت بالیاژ فردا ساعت ۱۱:۰۰، مبلغ ۵۰۰٬۰۰۰ تومان بیعانه به کارت ۶۰۳۷-۹۹۷۵-****-۱۲۳۴ (به نام سمیه بانو) واریز و تصویر رسید را ارسال کنید.'
            },
            {
              delay: 950,
              type: 'customer-receipt',
              receiptTitle: 'تصویر رسید واریز بانکی',
              receiptMeta: 'مبلغ ۵۰۰٬۰۰۰ تومان • پیگیری ۸۴۹۲۱۰',
              text: 'رسید رو براتون فرستادم.'
            },
            { delay: 1450, type: 'typing' },
            {
              delay: 2250,
              type: 'ai',
              text: 'تصویر رسید دریافت شد و در پنل سالن ثبت گردید (وضعیت: در انتظار تایید مدیر).'
            },
            { delay: 3100, type: 'typing' },
            {
              delay: 3900,
              type: 'success',
              text: 'تایید سالن: بیعانه شما تایید شد و نوبت فردا ساعت ۱۱:۰۰ قطعی است. یادآوری پیامکی پیش از مراجعه ارسال می‌شود.'
            }
          ]
        },
        admin: {
          modeLabel: 'دستیار هوشمند تایمام فعال',
          steps: [
            {
              delay: 0,
              type: 'customer',
              text: 'میشه درباره ترکیب رنگ مناسب موهام با مشاور سالن صحبت کنم؟ ادمین'
            },
            { delay: 500, type: 'typing' },
            {
              delay: 1250,
              type: 'ai',
              modeUpdate: 'ادمین سالن متصل شد (پاسخ‌گویی دستی)',
              text: 'درخواست شما به ادمین سالن ارجاع داده شد و اعلان فوری برای مدیر ارسال گردید. هوش مصنوعی این گفتگو موقتاً متوقف است.'
            },
            {
              delay: 2450,
              type: 'admin',
              text: 'سلام، من سمیه هستم. لطفاً یک عکس از موهاتون در نور روز بفرستید تا دقیق راهنمایی‌تون کنم.'
            },
            {
              delay: 3350,
              type: 'system',
              text: 'در صورت ۱۲ ساعت عدم فعالیت ادمین، دستیار هوشمند خودکار فعال می‌شود.'
            }
          ]
        }
      };

      function clearIgTimers() {
        for (var i = 0; i < igTimers.length; i++) clearTimeout(igTimers[i]);
        igTimers = [];
      }

      function appendIgStep(step) {
        var existingTyping = igChatBody.querySelector('.fs-typing-bubble');
        if (existingTyping && existingTyping.parentNode) {
          existingTyping.parentNode.removeChild(existingTyping);
        }

        if (step.modeUpdate && igModeLabel) {
          igModeLabel.textContent = step.modeUpdate;
        }

        if (step.type === 'typing') {
          var typingEl = document.createElement('div');
          typingEl.className = 'fs-dm-bubble fs-dm-ai fs-typing-dots fs-typing-bubble';
          typingEl.setAttribute('aria-label', 'در حال نوشتن');
          typingEl.innerHTML = '<span></span><span></span><span></span>';
          igChatBody.appendChild(typingEl);
          igChatBody.scrollTop = igChatBody.scrollHeight;
          return;
        }

        var bubble = document.createElement('div');
        if (step.type === 'customer') {
          bubble.className = 'fs-dm-bubble fs-dm-customer';
          bubble.textContent = step.text;
        } else if (step.type === 'customer-receipt') {
          bubble.className = 'fs-dm-bubble fs-dm-customer';
          bubble.innerHTML =
            '<div class="fs-dm-receipt">' +
            '  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C2185B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>' +
            '  <div><div style="font-weight:700;font-size:11.5px;color:#2A161A">' + step.receiptTitle + '</div>' +
            '  <div style="font-size:10.5px;color:#73575C">' + step.receiptMeta + '</div></div>' +
            '</div>' +
            '<div>' + step.text + '</div>';
        } else if (step.type === 'admin') {
          bubble.className = 'fs-dm-bubble fs-dm-admin';
          bubble.innerHTML = '<div style="font-size:10.5px;color:#FFD9E2;font-weight:700;margin-bottom:2px">پاسخ ادمین سالن</div><div>' + step.text + '</div>';
        } else if (step.type === 'success') {
          bubble.className = 'fs-dm-bubble fs-dm-success';
          bubble.textContent = step.text;
        } else if (step.type === 'system') {
          bubble.className = 'fs-dm-system';
          bubble.textContent = step.text;
        } else {
          bubble.className = 'fs-dm-bubble fs-dm-ai';
          var html = '';
          if (step.img) {
            html += '<img class="fs-dm-img" src="' + step.img + '" alt="' + (step.imgAlt || '') + '">';
          }
          html += '<div>' + step.text + '</div>';
          if (step.chips && step.chips.length) {
            html += '<div class="fs-dm-chips">';
            for (var c = 0; c < step.chips.length; c++) {
              html += '<span class="fs-dm-chip' + (step.chips[c].picked ? ' is-picked' : '') + '">' + step.chips[c].label + '</span>';
            }
            html += '</div>';
          }
          bubble.innerHTML = html;
        }

        igChatBody.appendChild(bubble);
        igChatBody.scrollTop = igChatBody.scrollHeight;
      }

      function playIgScenario(key) {
        var scenario = igScenarios[key] || igScenarios.booking;
        currentScenario = key;
        clearIgTimers();
        igChatBody.innerHTML = '';
        if (igModeLabel) igModeLabel.textContent = scenario.modeLabel;

        for (var i = 0; i < igTabs.length; i++) {
          var isTarget = igTabs[i].getAttribute('data-ig-scenario') === key;
          igTabs[i].classList.toggle('is-active', isTarget);
          igTabs[i].setAttribute('aria-selected', isTarget ? 'true' : 'false');
        }

        for (var s = 0; s < scenario.steps.length; s++) {
          (function (stepItem) {
            igTimers.push(setTimeout(function () {
              appendIgStep(stepItem);
            }, stepItem.delay));
          })(scenario.steps[s]);
        }
      }

      for (var k = 0; k < igTabs.length; k++) {
        igTabs[k].addEventListener('click', function () {
          playIgScenario(this.getAttribute('data-ig-scenario') || 'booking');
        });
      }
      if (igReplayBtn) {
        igReplayBtn.addEventListener('click', function () {
          playIgScenario(currentScenario);
        });
      }

      playIgScenario('booking');
    }

    // 3. Interactive AI Manager Chatbot (#ai-manager)
    var mgrChat = document.getElementById('fs-mgr-chat');
    var mgrChips = document.querySelectorAll('[data-mgr-prompt]');
    if (mgrChat && mgrChips.length) {
      var mgrTimer = null;
      var demoDb = {
        weekly: {
          question: 'این هفته چند مشتری داشتم؟',
          summary: 'بر اساس داده‌های ثبت‌شده این هفته در پنل سالن، در مجموع ۶۴ نوبت ثبت شده است:',
          metrics: [
            { label: 'تایید و انجام‌شده', value: '۴۸ نوبت' },
            { label: 'در انتظار تایید', value: '۱۱ نوبت' },
            { label: 'لغو / عدم حضور', value: '۵ نوبت' }
          ],
          rows: [
            { label: 'ورودی از دایرکت اینستاگرام', value: '۲۶ مشتری' },
            { label: 'ورودی از صفحه وب‌سایت و QR', value: '۳۸ مشتری' }
          ]
        },
        revenue: {
          question: 'درآمد این ماه چقدر بوده؟',
          summary: 'مجموع درآمد خدمات انجام‌شده و تاییدشده این ماه تا این لحظه ۳۴۸٬۵۰۰٬۰۰۰ تومان است:',
          metrics: [
            { label: 'کل درآمد ماه', value: '۳۴۸٬۵۰۰٬۰۰۰ ت' },
            { label: 'بیعانه تاییدشده', value: '۷۴٬۲۰۰٬۰۰۰ ت' },
            { label: 'نوبت‌های تسویه‌شده', value: '۱۴۲ نوبت' }
          ],
          rows: [
            { label: 'رنگ، بالیاژ و احیای مو', value: '۱۴۲٬۰۰۰٬۰۰۰ تومان' },
            { label: 'میکاپ تخصصی و عروس', value: '۹۸٬۵۰۰٬۰۰۰ تومان' },
            { label: 'خدمات ناخن و پاکسازی پوست', value: '۱۰۸٬۰۰۰٬۰۰۰ تومان' }
          ]
        },
        pending: {
          question: 'چند نوبت در انتظار تایید دارم؟',
          summary: 'در حال حاضر ۳ نوبت دارای تصویر رسید بیعانه در صف بررسی شما قرار دارند:',
          metrics: [
            { label: 'در انتظار تایید', value: '۳ نوبت' },
            { label: 'مجموع بیعانه‌های معلق', value: '۱٬۷۰۰٬۰۰۰ ت' },
            { label: 'منبع اینستاگرام', value: '۲ مورد' }
          ],
          rows: [
            { label: 'مریم رضایی • بالیاژ روسی (۱۱:۰۰)', value: '۵۰۰٬۰۰۰ ت • اینستاگرام' },
            { label: 'هانیه موسوی • فیشیال عمقی (۱۴:۳۰)', value: '۳۰۰٬۰۰۰ ت • وب‌سایت' },
            { label: 'غزل شریفی • میکاپ مهمانی (۱۷:۰۰)', value: '۹۰۰٬۰۰۰ ت • اینستاگرام' }
          ]
        }
      };

      function renderMgrResponse(key, immediate) {
        var data = demoDb[key] || demoDb.weekly;
        if (mgrTimer) {
          clearTimeout(mgrTimer);
          mgrTimer = null;
        }

        for (var i = 0; i < mgrChips.length; i++) {
          mgrChips[i].classList.toggle('is-active', mgrChips[i].getAttribute('data-mgr-prompt') === key);
        }

        mgrChat.innerHTML = '';
        var qEl = document.createElement('div');
        qEl.className = 'fs-mgr-q';
        qEl.textContent = data.question;
        mgrChat.appendChild(qEl);

        function appendAnswerCard() {
          var typing = mgrChat.querySelector('.fs-typing-dots');
          if (typing && typing.parentNode) typing.parentNode.removeChild(typing);

          var card = document.createElement('div');
          card.className = 'fs-mgr-a';

          var html = '<div style="font-size:12px;font-weight:800;color:#C2185B;margin-bottom:4px">پاسخ دستیار مدیریتی (از دیتابیس سالن)</div>' +
            '<p style="margin:0;font-size:13px;line-height:1.75;color:#2A161A">' + data.summary + '</p>' +
            '<div class="fs-mgr-metrics">';
          for (var m = 0; m < data.metrics.length; m++) {
            html += '<div class="fs-mgr-metric"><small>' + data.metrics[m].label + '</small><strong>' + data.metrics[m].value + '</strong></div>';
          }
          html += '</div><div class="fs-mgr-rows">';
          for (var r = 0; r < data.rows.length; r++) {
            html += '<div class="fs-mgr-row"><span style="color:#594045">' + data.rows[r].label + '</span><strong style="color:#58092E;font-variant-numeric:tabular-nums">' + data.rows[r].value + '</strong></div>';
          }
          html += '</div>';
          card.innerHTML = html;
          mgrChat.appendChild(card);
        }

        if (immediate) {
          appendAnswerCard();
        } else {
          var dots = document.createElement('div');
          dots.className = 'fs-dm-bubble fs-dm-ai fs-typing-dots';
          dots.setAttribute('aria-label', 'در حال محاسبه از دیتابیس');
          dots.innerHTML = '<span></span><span></span><span></span>';
          mgrChat.appendChild(dots);
          mgrTimer = setTimeout(appendAnswerCard, 480);
        }
      }

      for (var c = 0; c < mgrChips.length; c++) {
        mgrChips[c].addEventListener('click', function () {
          renderMgrResponse(this.getAttribute('data-mgr-prompt') || 'weekly', false);
        });
      }
      renderMgrResponse('weekly', true);
    }

    // 4. Pricing Comparison Table Toggle
    var toggleTableBtn = document.getElementById('fs-toggle-table');
    var tableWrap = document.getElementById('fs-table-wrap');
    if (toggleTableBtn && tableWrap) {
      toggleTableBtn.addEventListener('click', function () {
        var isExpanded = toggleTableBtn.getAttribute('aria-expanded') === 'true';
        toggleTableBtn.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
        tableWrap.classList.toggle('hidden', isExpanded);
        toggleTableBtn.textContent = isExpanded ? 'مشاهده جدول مقایسه' : 'بستن جدول';
      });
    }

    // 5. FAQ Accordion
    var faqItems = document.querySelectorAll('#fs-faq-list .fs-faq-item');
    for (var f = 0; f < faqItems.length; f++) {
      (function (item) {
        var btn = item.querySelector('.fs-faq-btn');
        if (!btn) return;
        btn.addEventListener('click', function () {
          var isOpen = item.classList.contains('is-open');
          for (var x = 0; x < faqItems.length; x++) {
            faqItems[x].classList.remove('is-open');
            var otherBtn = faqItems[x].querySelector('.fs-faq-btn');
            if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
          }
          if (!isOpen) {
            item.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
      })(faqItems[f]);
    }

    // 6. Salon Onboarding Modal ([data-salon-signup])
    var signupBtns = document.querySelectorAll('[data-salon-signup]');
    for (var b = 0; b < signupBtns.length; b++) {
      signupBtns[b].addEventListener('click', function () {
        var chosenPlan = this.getAttribute('data-salon-signup') || 'حرفه‌ای';
        var modal = createModalShell('mvp-salon-signup-modal', 'max-w-lg');
        modal.panel.innerHTML = [
          '<div class="bg-blush-surface border-b border-border-soft px-6 py-4 flex items-center justify-between gap-3">',
          '  <div>',
          '    <h3 class="font-title text-title-md text-on-surface">ثبت رایگان سالن در تایمام</h3>',
          '    <p class="font-label text-label-sm text-text-muted">شروع راه‌اندازی پنل مدیریت هوشمند سالن</p>',
          '  </div>',
          '  <button type="button" data-close-modal aria-label="بستن" class="w-9 h-9 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary flex items-center justify-center transition-colors">',
          '    <span class="material-symbols-outlined text-title-md" aria-hidden="true">close</span>',
          '  </button>',
          '</div>',
          '<form id="mvp-salon-signup-form" class="p-6 flex flex-col gap-4">',
          '  <div class="flex flex-col gap-1.5">',
          '    <label for="signup-salon-name" class="font-label text-label-md text-on-surface">نام سالن زیبایی</label>',
          '    <input id="signup-salon-name" type="text" required placeholder="مثلاً: سالن زیبایی سمیه بانو" class="w-full rounded-xl border border-border-subtle bg-blush-surface/50 px-4 py-2.5 text-body-md text-on-surface placeholder:text-text-muted focus:border-primary focus:ring-primary">',
          '  </div>',
          '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
          '    <div class="flex flex-col gap-1.5">',
          '      <label for="signup-owner-phone" class="font-label text-label-md text-on-surface">شماره موبایل مدیر</label>',
          '      <input id="signup-owner-phone" type="tel" dir="ltr" required placeholder="09123456789" class="w-full rounded-xl border border-border-subtle bg-blush-surface/50 px-4 py-2.5 text-body-md text-on-surface placeholder:text-text-muted focus:border-primary focus:ring-primary text-left tabular-nums">',
          '    </div>',
          '    <div class="flex flex-col gap-1.5">',
          '      <label for="signup-plan" class="font-label text-label-md text-on-surface">پلن انتخابی</label>',
          '      <select id="signup-plan" class="w-full rounded-xl border border-border-subtle bg-blush-surface/50 px-4 py-2.5 text-body-md text-on-surface focus:border-primary focus:ring-primary">',
          '        <option value="پایه">پلن پایه (۵٬۰۰۰٬۰۰۰ تومان/ماه)</option>',
          '        <option value="حرفه‌ای">پلن حرفه‌ای (۸٬۰۰۰٬۰۰۰ تومان/ماه)</option>',
          '      </select>',
          '    </div>',
          '  </div>',
          '  <div class="flex items-center justify-end gap-2 pt-3 border-t border-border-soft">',
          '    <button type="button" data-close-modal class="px-5 py-2.5 rounded-full border border-border-subtle text-text-secondary hover:border-primary hover:text-primary font-label text-label-md transition-colors">انصراف</button>',
          '    <button type="submit" class="px-6 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shadow-sm transition-colors">ثبت درخواست راه‌اندازی</button>',
          '  </div>',
          '</form>'
        ].join('');

        var planSelect = modal.panel.querySelector('#signup-plan');
        if (planSelect) planSelect.value = chosenPlan;
        var closeEls = modal.panel.querySelectorAll('[data-close-modal]');
        for (var i = 0; i < closeEls.length; i++) closeEls[i].addEventListener('click', modal.close);

        modal.panel.querySelector('#mvp-salon-signup-form').addEventListener('submit', function (ev) {
          ev.preventDefault();
          var salonName = modal.panel.querySelector('#signup-salon-name').value.trim();
          var ownerPhone = modal.panel.querySelector('#signup-owner-phone').value.trim();
          var selectedPlan = planSelect ? planSelect.value : chosenPlan;
          if (!salonName || ownerPhone.length < 10) {
            showToast('لطفاً نام سالن و شماره موبایل معتبر وارد کنید.', 'error');
            return;
          }
          modal.panel.innerHTML = [
            '<div class="p-8 flex flex-col items-center text-center gap-4">',
            '  <span class="w-16 h-16 rounded-full bg-primary-soft text-primary flex items-center justify-center">',
            '    <span class="material-symbols-outlined text-display-lg-mobile" aria-hidden="true">check_circle</span>',
            '  </span>',
            '  <h3 class="font-headline text-title-lg text-on-surface">درخواست ثبت سالن دریافت شد!</h3>',
            '  <p class="font-body text-body-md text-text-secondary max-w-sm">اطلاعات ورود به پنل و راهنمای راه‌اندازی برای <strong id="confirm-salon-name" class="text-on-surface"></strong> (پلن <span id="confirm-plan-name"></span>) به شماره <span id="confirm-owner-phone" dir="ltr" class="tabular-nums text-on-surface"></span> ارسال می‌شود.</p>',
            '  <button type="button" data-close-modal class="mt-2 px-8 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shadow-sm transition-colors">متوجه شدم</button>',
            '</div>'
          ].join('');
          modal.panel.querySelector('#confirm-salon-name').textContent = salonName;
          modal.panel.querySelector('#confirm-plan-name').textContent = selectedPlan;
          modal.panel.querySelector('#confirm-owner-phone').textContent = ownerPhone;
          modal.panel.querySelector('[data-close-modal]').addEventListener('click', modal.close);
          showToast('درخواست ثبت سالن «' + salonName + '» ثبت شد.');
        });
      });
    }
  }

  // --- Comprehensive Salons Directory & Split Map Page (salons.html) ---
  function initSalonsDirectoryPage() {
    var gridEl = document.getElementById('dirGrid');
    if (!gridEl) return;

    var SALONS = [
      {
        id: 's1',
        name: 'سالن زیبایی سمیه بانو',
        city: 'کرج',
        area: 'جهانشهر',
        address: 'کرج، جهانشهر، بلوار مولانا، نبش کسری شمالی، ساختمان آفتاب',
        categories: ['hair', 'makeup', 'pmu'],
        chips: ['balayage', 'bridal', 'pmu'],
        tags: ['رنگ و بالیاژ', 'احیا و کراتین', 'میکاپ'],
        maskedPhone: '۰۹۱۲ *** ۹۱۲۰',
        fullPhone: '۰۹۱۲ ۶۶۴ ۹۱۲۰',
        img: './images/salon-hero.webp',
        badge: 'س',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 1,
        lat: 35.826,
        lng: 50.976
      },
      {
        id: 's2',
        name: 'آتلیه مو رخ‌نگار',
        city: 'کرج',
        area: 'گوهردشت',
        address: 'کرج، گوهردشت، بلوار آزادی، بین خیابان هفتم و هشتم غربی',
        categories: ['hair'],
        chips: ['balayage'],
        tags: ['بالیاژ روسی', 'آمبره', 'هیرتراپی'],
        maskedPhone: '۰۹۱۲ *** ۴۰۷۲',
        fullPhone: '۰۹۱۲ ۳۶۴ ۴۰۷۲',
        img: './images/hair-balayage.webp',
        badge: 'ر',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 2,
        lat: 35.852,
        lng: 50.967
      },
      {
        id: 's3',
        name: 'استودیو ناخن ماهور',
        city: 'کرج',
        area: 'عظیمیه',
        address: 'کرج، عظیمیه، بلوار طالقانی شمالی، نبش خیابان نسترن، پلاک ۱۸',
        categories: ['nails', 'lashes'],
        chips: ['nails', 'lash'],
        tags: ['کاشت ژل', 'طراحی فرنچ', 'لمینت ناخن'],
        maskedPhone: '۰۹۱۹ *** ۸۴۷۴',
        fullPhone: '۰۹۱۹ ۲۶۵ ۸۴۷۴',
        img: './images/nail-art.webp',
        badge: 'م',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 3,
        lat: 35.845,
        lng: 51.002
      },
      {
        id: 's4',
        name: 'سالن عروس پرنسا',
        city: 'کرج',
        area: 'جهانشهر',
        address: 'کرج، جهانشهر، میدان مدنی، خیابان ارکیده، پلاک ۴۲، طبقه ۲',
        categories: ['makeup', 'hair'],
        chips: ['bridal'],
        tags: ['میکاپ VIP عروس', 'شینیون اروپایی'],
        maskedPhone: '۰۹۱۲ *** ۵۱۱۸',
        fullPhone: '۰۹۱۲ ۴۰۸ ۵۱۱۸',
        img: './images/bridal-makeup.webp',
        badge: 'پ',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 4,
        lat: 35.829,
        lng: 50.981
      },
      {
        id: 's5',
        name: 'کلینیک زیبایی رز سفید',
        city: 'کرج',
        area: 'مهرشهر',
        address: 'کرج، مهرشهر، بلوار شهرداری، فاز ۲، نبش خیابان ۲۱۲ غربی',
        categories: ['skin'],
        chips: ['facial'],
        tags: ['فیشیال تخصصی', 'پاکسازی پوست', 'آبرسانی'],
        maskedPhone: '۰۹۳۵ *** ۲۱۹۰',
        fullPhone: '۰۹۳۵ ۷۴۱ ۲۱۹۰',
        img: './images/facial-skincare.webp',
        badge: 'ر',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 5,
        lat: 35.805,
        lng: 50.905
      },
      {
        id: 's6',
        name: 'استودیو مژه و ابرو پرنیان',
        city: 'کرج',
        area: 'عظیمیه',
        address: 'کرج، عظیمیه، میدان مهران، برج میلاد، طبقه چهارم، واحد ۱۱',
        categories: ['lashes', 'pmu'],
        chips: ['lash', 'pmu'],
        tags: ['لیفت مژه', 'اکستنشن والیوم', 'لمینت ابرو'],
        maskedPhone: '۰۹۱۰ *** ۳۳۸۱',
        fullPhone: '۰۹۱۰ ۹۴۲ ۳۳۸۱',
        img: './images/lash-brow.webp',
        badge: 'پ',
        rating: '۴.۸',
        ratingNum: 4.8,
        featuredRank: 6,
        lat: 35.849,
        lng: 51.007
      },
      {
        id: 's7',
        name: 'آکادمی زیبایی تارا',
        city: 'کرج',
        area: 'مهرشهر',
        address: 'کرج، مهرشهر، بلوار ارم، روبه‌روی باغ سیب، مجتمع یاس',
        categories: ['hair', 'nails'],
        chips: ['balayage', 'nails'],
        tags: ['کراتینه سرد', 'بوتاکس مو', 'کاشت ناخن'],
        maskedPhone: '۰۹۱۲ *** ۷۷۴۵',
        fullPhone: '۰۹۱۲ ۲۶۳ ۷۷۴۵',
        img: './images/hair-keratin.webp',
        badge: 'ت',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 7,
        lat: 35.810,
        lng: 50.917
      },
      {
        id: 's8',
        name: 'آتلیه زیبایی رز آبی',
        city: 'تهران',
        area: 'سعادت‌آباد',
        address: 'تهران، سعادت‌آباد، بلوار دریا، نبش خیابان مطهری، پلاک ۶۴',
        categories: ['hair', 'makeup'],
        chips: ['balayage', 'bridal'],
        tags: ['آمبره روسی', 'بالیاژ', 'احیای مو'],
        maskedPhone: '۰۹۱۲ *** ۸۸۳۰',
        fullPhone: '۰۹۱۲ ۳۱۴ ۸۸۳۰',
        img: './images/hair-balayage.webp',
        badge: 'ر',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 8,
        lat: 35.782,
        lng: 51.375
      },
      {
        id: 's9',
        name: 'استودیو ماهور جردن',
        city: 'تهران',
        area: 'جردن',
        address: 'تهران، بلوار ناهید شرقی، خیابان جردن، برج صبا، طبقه ۳',
        categories: ['nails', 'lashes'],
        chips: ['nails', 'lash'],
        tags: ['کاشت ناخن', 'لیفت مژه', 'ژلیش روسی'],
        maskedPhone: '۰۹۱۲ *** ۶۵۰۴',
        fullPhone: '۰۹۱۲ ۷۹۰ ۶۵۰۴',
        img: './images/nail-art.webp',
        badge: 'م',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 9,
        lat: 35.768,
        lng: 51.418
      },
      {
        id: 's10',
        name: 'خانه زیبایی و آرایش دائم ونک',
        city: 'تهران',
        area: 'ونک',
        address: 'تهران، میدان ونک، خیابان ملاصدرا، نبش شیراز شمالی، پلاک ۵۲',
        categories: ['pmu', 'lashes', 'skin'],
        chips: ['pmu', 'lash', 'facial'],
        tags: ['میکروبلیدینگ', 'شیدینگ لب', 'فیشیال'],
        maskedPhone: '۰۹۱۹ *** ۴۲۱۰',
        fullPhone: '۰۹۱۹ ۶۵۳ ۴۲۱۰',
        img: './images/specialist-elham.webp',
        badge: 'و',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 10,
        lat: 35.757,
        lng: 51.410
      },
      {
        id: 's11',
        name: 'عمارت عروس زعفرانیه',
        city: 'تهران',
        area: 'زعفرانیه',
        address: 'تهران، زعفرانیه، خیابان مقدس اردبیلی، نبش پسیان، پلاک ۱۹',
        categories: ['makeup', 'hair'],
        chips: ['bridal', 'balayage'],
        tags: ['پکیج VIP عروس', 'گریم تخصصی', 'شینیون'],
        maskedPhone: '۰۹۱۰ *** ۹۹۱۷',
        fullPhone: '۰۹۱۰ ۴۳۸ ۹۹۱۷',
        img: './images/bridal-makeup.webp',
        badge: 'ز',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 11,
        lat: 35.808,
        lng: 51.415
      },
      {
        id: 's12',
        name: 'مرکز زیبایی آوا',
        city: 'مشهد',
        area: 'وکیل‌آباد',
        address: 'مشهد، بلوار وکیل‌آباد، بین هاشمیه و هنرستان، پلاک ۲۴',
        categories: ['skin', 'makeup'],
        chips: ['facial', 'bridal'],
        tags: ['فیشیال تخصصی', 'لیزر و جوانسازی', 'میکاپ'],
        maskedPhone: '۰۹۱۵ *** ۲۸۴۰',
        fullPhone: '۰۹۱۵ ۳۱۲ ۲۸۴۰',
        img: './images/laser-clinic.webp',
        badge: 'آ',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 12,
        lat: 36.322,
        lng: 59.505
      },
      {
        id: 's13',
        name: 'استودیو تخصصی مو و ناخن الینا',
        city: 'مشهد',
        area: 'احمدآباد',
        address: 'مشهد، بلوار احمدآباد، خیابان عارف، نبش عارف ۴، طبقه ۲',
        categories: ['hair', 'nails'],
        chips: ['balayage', 'nails'],
        tags: ['رنگ و بالیاژ', 'کاشت ناخن', 'پدیکور'],
        maskedPhone: '۰۹۱۵ *** ۷۳۹۱',
        fullPhone: '۰۹۱۵ ۵۰۴ ۷۳۹۱',
        img: './images/hair-keratin.webp',
        badge: 'ا',
        rating: '۴.۸',
        ratingNum: 4.8,
        featuredRank: 13,
        lat: 36.288,
        lng: 59.568
      },
      {
        id: 's14',
        name: 'استودیو زیبایی ترمه',
        city: 'اصفهان',
        area: 'مرداویج',
        address: 'اصفهان، خیابان مرداویج، شیخ صدوق جنوبی، کوچه ۱۲',
        categories: ['hair', 'makeup'],
        chips: ['balayage', 'bridal'],
        tags: ['میکاپ عروس', 'رنگ و لایت', 'شینیون'],
        maskedPhone: '۰۹۱۳ *** ۵۷۲۰',
        fullPhone: '۰۹۱۳ ۴۱۱ ۵۷۲۰',
        img: './images/salon-interior-2.webp',
        badge: 'ت',
        rating: '۵.۰',
        ratingNum: 5.0,
        featuredRank: 14,
        lat: 32.618,
        lng: 51.668
      },
      {
        id: 's15',
        name: 'کلینیک پوست و زیبایی جلفا',
        city: 'اصفهان',
        area: 'جلفا',
        address: 'اصفهان، محله جلفا، خیابان نظر میانی، مجتمع رز، واحد ۸',
        categories: ['skin', 'pmu', 'lashes'],
        chips: ['facial', 'pmu', 'lash'],
        tags: ['فیشیال پوست', 'آرایش دائم', 'لیفت مژه'],
        maskedPhone: '۰۹۱۳ *** ۶۱۲۸',
        fullPhone: '۰۹۱۳ ۸۴۹ ۶۱۲۸',
        img: './images/facial-skincare.webp',
        badge: 'ج',
        rating: '۴.۹',
        ratingNum: 4.9,
        featuredRank: 15,
        lat: 32.635,
        lng: 51.656
      }
    ];

    var CITY_AREAS = {
      'کرج': ['گوهردشت', 'عظیمیه', 'جهانشهر', 'مهرشهر'],
      'تهران': ['سعادت‌آباد', 'جردن', 'ونک', 'زعفرانیه'],
      'مشهد': ['وکیل‌آباد', 'احمدآباد'],
      'اصفهان': ['مرداویج', 'جلفا']
    };

    var CATEGORY_LABELS = {
      all: 'همه خدمات',
      hair: 'خدمات مو',
      nails: 'خدمات ناخن',
      makeup: 'میکاپ و عروس',
      skin: 'پوست و فیشیال',
      lashes: 'ابرو و مژه',
      pmu: 'آرایش دائم'
    };

    var CHIP_LABELS = {
      all: 'همه',
      balayage: 'رنگ و بالیاژ',
      nails: 'کاشت ناخن',
      bridal: 'میکاپ عروس',
      facial: 'فیشیال پوست',
      lash: 'لیفت و لمینت مژه',
      pmu: 'آرایش دائم'
    };

    var DEMO_CENTER = { lat: 35.845, lng: 51.002 };

    var state = {
      query: '',
      city: 'همه شهرها',
      area: 'همه محله‌ها',
      category: 'all',
      chip: 'all',
      sort: 'recommended',
      nearMe: false,
      radius: 'all',
      userLatLng: { lat: DEMO_CENTER.lat, lng: DEMO_CENTER.lng },
      nearMeLabel: 'موقعیت شما: کرج، عظیمیه (نمایشی) — سالن‌ها بر اساس کمترین فاصله مرتب شدند',
      view: 'list',
      page: 1,
      pageSize: 9,
      selectedId: 's1',
      moveSearch: true,
      compareIds: []
    };

    var leafletMap = null;
    var markersLayer = null;
    var markersById = {};
    var userMarker = null;
    var suppressMoveEndFilter = false;
    var lastMapFilteredIds = '';

    // DOM Elements
    var searchForm = document.getElementById('dirSearchForm');
    var searchInput = document.getElementById('dirSearchInput');
    var citySelect = document.getElementById('dirCitySelect');
    var areaSelect = document.getElementById('dirAreaSelect');
    var categorySelect = document.getElementById('dirCategorySelect');
    var sortSelect = document.getElementById('dirSortSelect');
    var nearMeBtn = document.getElementById('nearMeBtn');
    var nearMeBar = document.getElementById('nearMeBar');
    var nearMeStatusText = document.getElementById('nearMeStatusText');
    var radiusBtns = Array.prototype.slice.call(document.querySelectorAll('.near-radius-btn'));
    var exitNearMeBtn = document.getElementById('exitNearMeBtn');
    var quickChips = Array.prototype.slice.call(document.querySelectorAll('.quick-chip'));
    var clearFiltersBtn = document.getElementById('clearFiltersBtn');
    var emptyResetBtn = document.getElementById('emptyResetBtn');
    var mapEmptyResetBtn = document.getElementById('mapEmptyResetBtn');

    var heroActiveCounter = document.getElementById('heroActiveCounter');
    var resultsToolbar = document.getElementById('resultsToolbar');
    var resultsSummary = document.getElementById('resultsSummary');
    var activeContextBadge = document.getElementById('activeContextBadge');

    var viewListBtn = document.getElementById('viewListBtn');
    var viewMapBtn = document.getElementById('viewMapBtn');
    var gridView = document.getElementById('gridView');
    var mapView = document.getElementById('mapView');
    var emptyStateEl = document.getElementById('dirEmptyState');
    var paginationEl = document.getElementById('dirPagination');

    var mapSideList = document.getElementById('mapSideList');
    var mapSideEmpty = document.getElementById('mapSideEmpty');
    var mapListCount = document.getElementById('mapListCount');
    var leafletMapEl = document.getElementById('leafletMap');
    var mapFallbackNotice = document.getElementById('mapFallbackNotice');
    var moveSearchToggle = document.getElementById('moveSearchToggle');
    var mapLocateFloatBtn = document.getElementById('mapLocateFloatBtn');
    var mapZoomInBtn = document.getElementById('mapZoomIn');
    var mapZoomOutBtn = document.getElementById('mapZoomOut');
    var mapZoomResetBtn = document.getElementById('mapZoomReset');

    var previewCard = document.getElementById('mapPreviewCard');
    var previewImg = document.getElementById('mapPreviewImg');
    var previewBadge = document.getElementById('mapPreviewBadge');
    var previewDist = document.getElementById('mapPreviewDist');
    var previewRating = document.getElementById('mapPreviewRating');
    var previewTitle = document.getElementById('mapPreviewTitle');
    var previewAddress = document.getElementById('mapPreviewAddress');
    var previewTags = document.getElementById('mapPreviewTags');
    var previewPhoneText = document.getElementById('mapPreviewPhoneText');
    var previewRevealBtn = document.getElementById('mapPreviewRevealBtn');
    var previewCloseBtn = document.getElementById('mapPreviewClose');
    var previewRouteBtn = document.getElementById('mapPreviewRouteBtn');

    var compareDock = document.getElementById('compareDock');
    var compareCountText = document.getElementById('compareCountText');
    var compareThumbs = document.getElementById('compareThumbs');
    var compareClearBtn = document.getElementById('compareClearBtn');
    var compareOpenBtn = document.getElementById('compareOpenBtn');
    var compareModal = document.getElementById('compareModal');
    var compareModalGrid = document.getElementById('compareModalGrid');
    var compareModalClose = document.getElementById('compareModalClose');

    function toFaDigits(value) {
      var map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
      return String(value).replace(/\d/g, function (d) { return map[Number(d)]; });
    }

    function haversineKm(lat1, lng1, lat2, lng2) {
      var R = 6371;
      var dLat = (lat2 - lat1) * Math.PI / 180;
      var dLng = (lng2 - lng1) * Math.PI / 180;
      var a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function formatDistanceKm(km) {
      var rounded = km < 10 ? Math.round(km * 10) / 10 : Math.round(km);
      return toFaDigits(rounded) + ' کیلومتر تا شما';
    }

    function syncAreasForCity() {
      var areas = state.city === 'همه شهرها'
        ? Object.keys(CITY_AREAS).reduce(function (acc, c) { return acc.concat(CITY_AREAS[c]); }, [])
        : (CITY_AREAS[state.city] || []);
      areaSelect.innerHTML = '<option value="همه محله‌ها">همه محله‌ها</option>' +
        areas.map(function (a) { return '<option value="' + a + '">' + a + '</option>'; }).join('');
      if (areas.indexOf(state.area) !== -1) {
        areaSelect.value = state.area;
      } else {
        state.area = 'همه محله‌ها';
        areaSelect.value = 'همه محله‌ها';
      }
    }

    function getFilteredSalons() {
      var q = state.query.trim().toLowerCase();
      var list = SALONS.map(function (s) {
        var dist = haversineKm(state.userLatLng.lat, state.userLatLng.lng, s.lat, s.lng);
        return Object.assign({}, s, { distanceKm: dist });
      }).filter(function (s) {
        if (state.city !== 'همه شهرها' && s.city !== state.city) return false;
        if (state.area !== 'همه محله‌ها' && s.area !== state.area) return false;
        if (state.category !== 'all' && s.categories.indexOf(state.category) === -1) return false;
        if (state.chip !== 'all' && s.chips.indexOf(state.chip) === -1) return false;
        if (state.nearMe && state.radius !== 'all') {
          var maxKm = Number(state.radius);
          if (s.distanceKm > maxKm) return false;
        }
        if (q) {
          var haystack = (s.name + ' ' + s.city + ' ' + s.area + ' ' + s.address + ' ' + s.tags.join(' ')).toLowerCase();
          var tokens = q.split(/\s+/).filter(Boolean);
          var matched = tokens.every(function (t) { return haystack.indexOf(t) !== -1; });
          if (!matched) return false;
        }
        return true;
      });

      if (state.sort === 'nearest' || state.nearMe && state.sort === 'recommended') {
        list.sort(function (a, b) { return a.distanceKm - b.distanceKm; });
      } else if (state.sort === 'rating') {
        list.sort(function (a, b) {
          if (b.ratingNum !== a.ratingNum) return b.ratingNum - a.ratingNum;
          return a.featuredRank - b.featuredRank;
        });
      } else {
        list.sort(function (a, b) { return a.featuredRank - b.featuredRank; });
      }

      return list;
    }

    function updateSummaryUI(filtered) {
      var total = filtered.length;
      if (heroActiveCounter) {
        heroActiveCounter.textContent = toFaDigits(total) + ' سالن فعال';
      }

      var contextParts = [];
      contextParts.push(state.city === 'همه شهرها' ? 'همه شهرها' : state.city + (state.area !== 'همه محله‌ها' ? '، ' + state.area : ''));
      if (state.chip !== 'all') {
        contextParts.push(CHIP_LABELS[state.chip] || 'خدمت انتخابی');
      } else {
        contextParts.push(CATEGORY_LABELS[state.category] || 'همه خدمات');
      }
      if (state.nearMe) {
        contextParts.push(state.radius === 'all' ? 'اطراف من' : 'تا ' + toFaDigits(state.radius) + ' کیلومتر');
      }
      if (activeContextBadge) {
        activeContextBadge.textContent = contextParts.join(' · ');
      }

      if (state.view === 'list') {
        if (!total) {
          resultsSummary.textContent = '۰ سالن یافت شد';
        } else {
          var start = (state.page - 1) * state.pageSize + 1;
          var end = Math.min(total, state.page * state.pageSize);
          resultsSummary.textContent = 'نمایش ' + toFaDigits(start) + ' تا ' + toFaDigits(end) + ' از ' + toFaDigits(total) + ' سالن';
        }
      } else {
        resultsSummary.textContent = toFaDigits(total) + ' سالن روی نقشه';
      }
    }

    function updateCompareUI() {
      var pills = gridEl.querySelectorAll('.directory-compare-pill');
      for (var i = 0; i < pills.length; i++) {
        var cid = pills[i].getAttribute('data-compare-id');
        var active = state.compareIds.indexOf(cid) !== -1;
        pills[i].classList.toggle('active', active);
        pills[i].setAttribute('aria-pressed', active ? 'true' : 'false');
        pills[i].innerHTML = active
          ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>در مقایسه</span>'
          : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>مقایسه</span>';
      }

      if (!compareDock) return;
      var count = state.compareIds.length;
      compareDock.hidden = count === 0;
      if (compareCountText) {
        compareCountText.textContent = toFaDigits(count) + ' از ۳ سالن';
      }
      if (compareThumbs) {
        compareThumbs.innerHTML = state.compareIds.map(function (id) {
          var s = SALONS.find(function (item) { return item.id === id; });
          if (!s) return '';
          return [
            '<div class="compare-thumb-item">',
            '  <img src="' + s.img + '" alt="' + s.name + '">',
            '  <span class="compare-thumb-name">' + s.name + '</span>',
            '  <button type="button" class="compare-thumb-remove" data-compare-remove="' + s.id + '" aria-label="حذف ' + s.name + '">',
            '    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
            '  </button>',
            '</div>'
          ].join('');
        }).join('');
      }
    }

    function toggleCompareSalon(id) {
      var idx = state.compareIds.indexOf(id);
      if (idx !== -1) {
        state.compareIds.splice(idx, 1);
      } else {
        if (state.compareIds.length >= 3) {
          showToast('حداکثر ۳ سالن را می‌توانید هم‌زمان مقایسه کنید.', 'error');
          return;
        }
        state.compareIds.push(id);
      }
      updateCompareUI();
      if (compareModal && !compareModal.hidden) {
        if (state.compareIds.length === 0) {
          closeCompareModal();
        } else {
          renderCompareModal();
        }
      }
    }

    function renderCompareModal() {
      if (!compareModalGrid) return;
      var salonsToCompare = state.compareIds.map(function (id) {
        var found = SALONS.find(function (item) { return item.id === id; });
        if (!found) return null;
        var dist = haversineKm(state.userLatLng.lat, state.userLatLng.lng, found.lat, found.lng);
        return Object.assign({}, found, { distanceKm: dist });
      }).filter(Boolean);

      compareModalGrid.style.setProperty('--compare-cols', String(Math.max(1, salonsToCompare.length)));
      var showDist = state.nearMe || state.sort === 'nearest';

      compareModalGrid.innerHTML = salonsToCompare.map(function (s) {
        var distBlock = showDist
          ? '<div class="compare-spec-block"><span class="compare-spec-label">فاصله تا شما</span><span class="compare-spec-val" style="color:var(--tm-magenta)">' + formatDistanceKm(s.distanceKm) + '</span></div>'
          : '';
        var tagsHtml = s.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
        return [
          '<div class="compare-col-card">',
          '  <div class="compare-col-media">',
          '    <img src="' + s.img + '" alt="' + s.name + '">',
          '    <button type="button" class="compare-col-remove" data-compare-remove="' + s.id + '" aria-label="حذف از مقایسه">',
          '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
          '    </button>',
          '  </div>',
          '  <div class="compare-col-body">',
          '    <div class="compare-col-head">',
          '      <h3>' + s.name + '</h3>',
          '      <span class="directory-rating-pill"><span class="star" aria-hidden="true">★</span><span>' + s.rating + '</span></span>',
          '    </div>',
          '    <div class="compare-spec-block">',
          '      <span class="compare-spec-label">شهر و محله</span>',
          '      <span class="compare-spec-val">' + s.city + '، ' + s.area + '</span>',
          '    </div>',
          distBlock,
          '    <div class="compare-spec-block">',
          '      <span class="compare-spec-label">تخصص‌ها و خدمات</span>',
          '      <div class="directory-service-tags">' + tagsHtml + '</div>',
          '    </div>',
          '    <div class="compare-col-footer">',
          '      <div class="directory-phone-row">',
          '        <span class="directory-phone-num" dir="ltr">',
          '          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
          '          <span class="dir-phone-text">' + s.maskedPhone + '</span>',
          '        </span>',
          '        <button type="button" class="directory-reveal-btn" data-full-phone="' + s.fullPhone + '">نمایش شماره</button>',
          '      </div>',
          '      <a class="directory-profile-btn" href="./salon.html">مشاهده پروفایل</a>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('');
      }).join('');
    }

    function openCompareModal() {
      if (!compareModal || state.compareIds.length === 0) return;
      renderCompareModal();
      compareModal.hidden = false;
      document.body.style.overflow = 'hidden';
    }

    function closeCompareModal() {
      if (!compareModal) return;
      compareModal.hidden = true;
      document.body.style.overflow = '';
    }

    function buildDirectoryCardHtml(s) {
      var showDist = state.nearMe || state.sort === 'nearest';
      var distHtml = showDist
        ? '<span class="directory-distance-pill"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></svg><span>' + formatDistanceKm(s.distanceKm) + '</span></span>'
        : '';
      var tagsHtml = s.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
      var isCompared = state.compareIds.indexOf(s.id) !== -1;
      var compareLabel = isCompared
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>در مقایسه</span>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg><span>مقایسه</span>';
      return [
        '<article class="directory-card" data-id="' + s.id + '">',
        '  <div class="directory-media">',
        '    <img src="' + s.img + '" alt="تصویر نمونه سالن ' + s.name + '" decoding="async">',
        '    <span class="directory-gender-pill">زنانه</span>',
        '    <button type="button" class="directory-compare-pill' + (isCompared ? ' active' : '') + '" data-compare-id="' + s.id + '" aria-pressed="' + (isCompared ? 'true' : 'false') + '">' + compareLabel + '</button>',
        '    <span class="directory-avatar-badge" aria-hidden="true">' + s.badge + '</span>',
        '  </div>',
        '  <div class="directory-card-body">',
        '    <div class="directory-top-row">',
        distHtml,
        '      <span class="directory-rating-pill"><span class="star" aria-hidden="true">★</span><span>' + s.rating + '</span></span>',
        '    </div>',
        '    <h3 class="directory-salon-name">' + s.name + '</h3>',
        '    <p class="directory-address">',
        '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
        '      <span>' + s.address + '</span>',
        '    </p>',
        '    <div class="directory-service-tags">' + tagsHtml + '</div>',
        '    <div class="directory-phone-row">',
        '      <span class="directory-phone-num" dir="ltr">',
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
        '        <span class="dir-phone-text">' + s.maskedPhone + '</span>',
        '      </span>',
        '      <button type="button" class="directory-reveal-btn" data-full-phone="' + s.fullPhone + '">نمایش شماره</button>',
        '    </div>',
        '    <div class="directory-actions">',
        '      <a class="directory-profile-btn" href="./salon.html">مشاهده پروفایل</a>',
        '      <a class="directory-ig-btn" href="./salon.html" aria-label="اینستاگرام ' + s.name + '">',
        '        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>',
        '      </a>',
        '    </div>',
        '  </div>',
        '</article>'
      ].join('');
    }

    function renderGridView(filtered) {
      var pages = Math.max(1, Math.ceil(filtered.length / state.pageSize));
      state.page = Math.min(state.page, pages);
      var startIdx = (state.page - 1) * state.pageSize;
      var visible = filtered.slice(startIdx, startIdx + state.pageSize);

      gridEl.innerHTML = visible.map(buildDirectoryCardHtml).join('');
      emptyStateEl.hidden = filtered.length > 0;
      paginationEl.innerHTML = '';

      if (filtered.length > 0) {
        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'directory-page';
        prevBtn.setAttribute('aria-label', 'صفحه قبلی');
        prevBtn.disabled = state.page === 1;
        prevBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
        prevBtn.addEventListener('click', function () {
          state.page = Math.max(1, state.page - 1);
          renderAll();
          smoothScrollToTarget(resultsToolbar);
        });
        paginationEl.appendChild(prevBtn);

        for (var p = 1; p <= pages; p++) {
          (function (pageNum) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'directory-page' + (pageNum === state.page ? ' active' : '');
            btn.textContent = toFaDigits(pageNum);
            btn.setAttribute('aria-label', 'صفحه ' + toFaDigits(pageNum));
            btn.addEventListener('click', function () {
              state.page = pageNum;
              renderAll();
              smoothScrollToTarget(resultsToolbar);
            });
            paginationEl.appendChild(btn);
          })(p);
        }

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'directory-page';
        nextBtn.setAttribute('aria-label', 'صفحه بعدی');
        nextBtn.disabled = state.page === pages;
        nextBtn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
        nextBtn.addEventListener('click', function () {
          state.page = Math.min(pages, state.page + 1);
          renderAll();
          smoothScrollToTarget(resultsToolbar);
        });
        paginationEl.appendChild(nextBtn);
      }
    }

    function createPinIcon(isActive) {
      return L.divIcon({
        className: 'tm-leaflet-pin-wrap',
        html: '<div class="tm-leaflet-pin' + (isActive ? ' active' : '') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg></div>',
        iconSize: [32, 38],
        iconAnchor: [16, 36]
      });
    }

    function updateActiveMarkerIcons(activeId) {
      Object.keys(markersById).forEach(function (id) {
        var marker = markersById[id];
        if (!marker) return;
        marker.setIcon(createPinIcon(id === activeId));
        marker.setZIndexOffset(id === activeId ? 600 : 0);
      });
    }

    function updateUserMarkerOnMap() {
      if (!leafletMap || typeof L === 'undefined') return;
      if (state.nearMe) {
        var icon = L.divIcon({
          className: 'tm-leaflet-pin-wrap',
          html: '<div class="tm-user-pulse-marker" title="موقعیت شما"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });
        if (!userMarker) {
          userMarker = L.marker([state.userLatLng.lat, state.userLatLng.lng], { icon: icon, interactive: false, zIndexOffset: 500 }).addTo(leafletMap);
        } else {
          userMarker.setLatLng([state.userLatLng.lat, state.userLatLng.lng]);
          userMarker.setIcon(icon);
        }
      } else if (userMarker) {
        leafletMap.removeLayer(userMarker);
        userMarker = null;
      }
    }

    function ensureLeafletMap() {
      if (leafletMap) return true;
      if (!leafletMapEl || typeof L === 'undefined') {
        if (mapFallbackNotice) mapFallbackNotice.hidden = false;
        return false;
      }
      if (mapFallbackNotice) mapFallbackNotice.hidden = true;

      leafletMap = L.map(leafletMapEl, {
        center: [35.826, 51.12],
        zoom: 10,
        zoomControl: false,
        attributionControl: true
      });

      L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        maxZoom: 19,
        subdomains: 'abc',
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(leafletMap);

      markersLayer = L.layerGroup().addTo(leafletMap);

      leafletMap.on('moveend', function () {
        if (suppressMoveEndFilter) {
          suppressMoveEndFilter = false;
          return;
        }
        if (state.view === 'map' && state.moveSearch) {
          renderSideListFromBounds(getFilteredSalons(), false);
        }
      });

      return true;
    }

    function openPreviewForSalon(salon) {
      if (!salon || !previewCard) return;
      state.selectedId = salon.id;
      previewImg.src = salon.img;
      previewImg.alt = 'تصویر نمونه سالن ' + salon.name;
      previewBadge.textContent = salon.badge;
      previewRating.textContent = salon.rating;
      previewTitle.textContent = salon.name;
      previewAddress.textContent = salon.address;
      previewTags.innerHTML = salon.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('');
      previewPhoneText.textContent = salon.maskedPhone;
      previewRevealBtn.setAttribute('data-full-phone', salon.fullPhone);
      previewRevealBtn.textContent = 'نمایش شماره';
      previewRevealBtn.disabled = false;
      previewRevealBtn.style.opacity = '1';

      if (state.nearMe || state.sort === 'nearest') {
        previewDist.textContent = formatDistanceKm(salon.distanceKm);
        previewDist.hidden = false;
      } else {
        previewDist.hidden = true;
      }

      previewCard.hidden = false;

      var rows = mapSideList.querySelectorAll('.salon-row');
      for (var i = 0; i < rows.length; i++) {
        rows[i].classList.toggle('selected', rows[i].getAttribute('data-id') === salon.id);
      }
      updateActiveMarkerIcons(salon.id);
    }

    function renderSideListFromBounds(filtered, openFirst) {
      var visibleSalons = filtered;
      if (leafletMap && state.moveSearch && typeof L !== 'undefined') {
        var bounds = leafletMap.getBounds();
        visibleSalons = filtered.filter(function (s) {
          return bounds.contains([s.lat, s.lng]);
        });
      }

      mapListCount.textContent = toFaDigits(visibleSalons.length) + ' سالن';
      mapSideEmpty.hidden = visibleSalons.length > 0;
      if (state.view === 'map') {
        resultsSummary.textContent = toFaDigits(visibleSalons.length) + ' سالن روی نقشه';
      }

      var showDist = state.nearMe || state.sort === 'nearest';
      mapSideList.innerHTML = visibleSalons.map(function (s) {
        var distBadge = showDist ? '<span class="salon-row-dist">' + formatDistanceKm(s.distanceKm) + '</span>' : '';
        var tagsHtml = s.tags.slice(0, 2).map(function (t) { return '<span>' + t + '</span>'; }).join('');
        return [
          '<article class="salon-row' + (s.id === state.selectedId ? ' selected' : '') + '" data-id="' + s.id + '">',
          '  <img src="' + s.img + '" alt="' + s.name + '" decoding="async">',
          '  <div class="salon-meta">',
          '    <div class="salon-meta-top"><h3>' + s.name + '</h3></div>',
          '    <p>' + s.city + '، ' + s.area + ' · ★ ' + s.rating + '</p>',
          '    <div class="salon-tags">' + tagsHtml + '</div>',
          '    <div class="salon-links">',
          '      <a href="./salon.html">مشاهده پروفایل <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg></a>',
          distBadge,
          '    </div>',
          '  </div>',
          '</article>'
        ].join('');
      }).join('');

      var activeSalon = visibleSalons.find(function (s) { return s.id === state.selectedId; }) || visibleSalons[0];
      if (activeSalon) {
        if (openFirst !== false) {
          openPreviewForSalon(activeSalon);
        }
      } else if (openFirst !== false) {
        previewCard.hidden = true;
      }
    }

    function syncLeafletMarkers(filtered, fitMap) {
      var hasLeaflet = ensureLeafletMap();
      var currentIds = filtered.map(function (s) { return s.id; }).join(',');
      var shouldFit = fitMap || currentIds !== lastMapFilteredIds;
      lastMapFilteredIds = currentIds;

      if (hasLeaflet && markersLayer) {
        markersLayer.clearLayers();
        markersById = {};

        filtered.forEach(function (salon) {
          var marker = L.marker([salon.lat, salon.lng], {
            icon: createPinIcon(salon.id === state.selectedId),
            title: salon.name
          });
          marker.on('click', function () {
            openPreviewForSalon(salon);
            var targetRow = mapSideList.querySelector('.salon-row[data-id="' + salon.id + '"]');
            if (targetRow) {
              targetRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
          });
          marker.addTo(markersLayer);
          markersById[salon.id] = marker;
        });

        updateUserMarkerOnMap();

        if (shouldFit && filtered.length > 0) {
          var latLngs = filtered.map(function (s) { return [s.lat, s.lng]; });
          if (state.nearMe) {
            latLngs.push([state.userLatLng.lat, state.userLatLng.lng]);
          }
          var bounds = L.latLngBounds(latLngs);
          suppressMoveEndFilter = true;
          if (filtered.length === 1) {
            leafletMap.flyTo([filtered[0].lat, filtered[0].lng], 14, { duration: 0.7 });
          } else {
            leafletMap.flyToBounds(bounds, { padding: [52, 52], maxZoom: 13, duration: 0.7 });
          }
          setTimeout(function () { suppressMoveEndFilter = false; }, 900);
        }
      }
    }

    function renderMapView(filtered, options) {
      var opts = options || {};
      syncLeafletMarkers(filtered, Boolean(opts.fitBounds));
      renderSideListFromBounds(filtered, opts.openPreview !== false);
    }

    function renderAll(options) {
      var opts = options || {};
      var filtered = getFilteredSalons();
      updateSummaryUI(filtered);
      renderGridView(filtered);
      if (state.view === 'map') {
        renderMapView(filtered, { openPreview: opts.openPreview, fitBounds: opts.fitBounds });
      }
    }

    function setView(viewName) {
      state.view = viewName === 'map' ? 'map' : 'list';
      var isMap = state.view === 'map';

      viewListBtn.classList.toggle('active', !isMap);
      viewListBtn.setAttribute('aria-selected', !isMap ? 'true' : 'false');
      viewMapBtn.classList.toggle('active', isMap);
      viewMapBtn.setAttribute('aria-selected', isMap ? 'true' : 'false');

      gridView.hidden = isMap;
      mapView.hidden = !isMap;

      var filtered = getFilteredSalons();
      updateSummaryUI(filtered);
      if (isMap) {
        renderMapView(filtered, { openPreview: true, fitBounds: true });
        if (leafletMap) {
          requestAnimationFrame(function () {
            leafletMap.invalidateSize();
            setTimeout(function () {
              if (leafletMap) leafletMap.invalidateSize();
            }, 180);
          });
        }
      } else {
        renderGridView(filtered);
      }
    }

    function activateNearMe() {
      state.nearMe = true;
      state.sort = 'nearest';
      sortSelect.value = 'nearest';
      nearMeBtn.classList.add('active');
      nearMeBtn.setAttribute('aria-pressed', 'true');
      nearMeBar.hidden = false;
      nearMeStatusText.textContent = 'در حال دریافت موقعیت مکانی شما...';

      var finishFallback = function () {
        if (!state.nearMe) return;
        state.userLatLng = { lat: DEMO_CENTER.lat, lng: DEMO_CENTER.lng };
        state.nearMeLabel = 'موقعیت شما: کرج، عظیمیه (نمایشی) — سالن‌ها بر اساس کمترین فاصله مرتب شدند';
        nearMeStatusText.textContent = state.nearMeLabel;
        state.page = 1;
        renderAll({ fitBounds: state.view === 'map' });
      };

      if (navigator.geolocation) {
        var settled = false;
        var fallbackTimer = setTimeout(function () {
          if (!settled) {
            settled = true;
            finishFallback();
          }
        }, 1600);

        navigator.geolocation.getCurrentPosition(
          function (pos) {
            if (settled || !state.nearMe) return;
            settled = true;
            clearTimeout(fallbackTimer);
            var lat = pos.coords.latitude;
            var lng = pos.coords.longitude;
            var insideIran = lat >= 24 && lat <= 40 && lng >= 44 && lng <= 64;
            if (insideIran) {
              state.userLatLng = { lat: lat, lng: lng };
              state.nearMeLabel = 'موقعیت شما شناسایی شد — سالن‌ها بر اساس کمترین فاصله مرتب شدند';
              nearMeStatusText.textContent = state.nearMeLabel;
              state.page = 1;
              renderAll({ fitBounds: state.view === 'map' });
              showToast('سالن‌های نزدیک به موقعیت شما مرتب شدند.');
            } else {
              finishFallback();
            }
          },
          function () {
            if (settled) return;
            settled = true;
            clearTimeout(fallbackTimer);
            finishFallback();
          },
          { timeout: 1500, maximumAge: 60000 }
        );
      } else {
        finishFallback();
      }
      renderAll();
    }

    function deactivateNearMe() {
      state.nearMe = false;
      state.radius = 'all';
      nearMeBtn.classList.remove('active');
      nearMeBtn.setAttribute('aria-pressed', 'false');
      nearMeBar.hidden = true;
      radiusBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-radius') === 'all');
      });
      if (state.sort === 'nearest') {
        state.sort = 'recommended';
        sortSelect.value = 'recommended';
      }
      state.page = 1;
      renderAll({ fitBounds: state.view === 'map' });
      showToast('حالت «نزدیک من» غیرفعال شد.');
    }

    function resetAllFilters() {
      state.query = '';
      state.city = 'همه شهرها';
      state.area = 'همه محله‌ها';
      state.category = 'all';
      state.chip = 'all';
      state.sort = 'recommended';
      state.page = 1;

      searchInput.value = '';
      citySelect.value = 'همه شهرها';
      syncAreasForCity();
      categorySelect.value = 'all';
      sortSelect.value = 'recommended';

      quickChips.forEach(function (c) {
        c.classList.toggle('active', c.getAttribute('data-chip') === 'all');
      });

      if (state.nearMe) {
        state.nearMe = false;
        state.radius = 'all';
        nearMeBtn.classList.remove('active');
        nearMeBtn.setAttribute('aria-pressed', 'false');
        nearMeBar.hidden = true;
        radiusBtns.forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-radius') === 'all');
        });
      }

      renderAll({ fitBounds: true, openPreview: true });
      showToast('تمامی فیلترها پاک شدند.');
    }

    // Hero 3D Showcase Mouse Parallax
    var heroSection = document.getElementById('directory-hero');
    var radarStage = document.getElementById('heroRadarStage');
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (heroSection && radarStage && !reduceMotion) {
      heroSection.addEventListener('mousemove', function (e) {
        var rect = heroSection.getBoundingClientRect();
        var nx = (e.clientX - rect.left) / rect.width - 0.5;
        var ny = (e.clientY - rect.top) / rect.height - 0.5;
        radarStage.style.setProperty('--px', (nx * 16).toFixed(1) + 'px');
        radarStage.style.setProperty('--py', (ny * 10).toFixed(1) + 'px');
        radarStage.style.setProperty('--rx', (4 - ny * 8).toFixed(1) + 'deg');
        radarStage.style.setProperty('--ry', (8 + nx * 10).toFixed(1) + 'deg');
      });
      heroSection.addEventListener('mouseleave', function () {
        radarStage.style.setProperty('--px', '0px');
        radarStage.style.setProperty('--py', '0px');
        radarStage.style.setProperty('--rx', '4deg');
        radarStage.style.setProperty('--ry', '8deg');
      });
    }

    // Event Listeners
    searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      state.query = searchInput.value;
      state.page = 1;
      renderAll({ fitBounds: true });
      smoothScrollToTarget(resultsToolbar);
    });

    searchInput.addEventListener('input', function () {
      state.query = searchInput.value;
      state.page = 1;
      renderAll({ fitBounds: true });
    });

    citySelect.addEventListener('change', function () {
      state.city = citySelect.value;
      state.area = 'همه محله‌ها';
      syncAreasForCity();
      state.page = 1;
      renderAll({ fitBounds: true, openPreview: true });
    });

    areaSelect.addEventListener('change', function () {
      state.area = areaSelect.value;
      state.page = 1;
      renderAll({ fitBounds: true, openPreview: true });
    });

    categorySelect.addEventListener('change', function () {
      state.category = categorySelect.value;
      state.chip = 'all';
      quickChips.forEach(function (c) {
        c.classList.toggle('active', c.getAttribute('data-chip') === 'all');
      });
      state.page = 1;
      renderAll({ fitBounds: true });
    });

    quickChips.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var chip = btn.getAttribute('data-chip') || 'all';
        state.chip = chip;
        state.category = 'all';
        categorySelect.value = 'all';
        quickChips.forEach(function (c) { c.classList.toggle('active', c === btn); });
        state.page = 1;
        renderAll({ fitBounds: true });
      });
    });

    sortSelect.addEventListener('change', function () {
      state.sort = sortSelect.value;
      state.page = 1;
      renderAll();
    });

    nearMeBtn.addEventListener('click', function () {
      if (state.nearMe) deactivateNearMe();
      else activateNearMe();
    });

    exitNearMeBtn.addEventListener('click', deactivateNearMe);

    radiusBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.radius = btn.getAttribute('data-radius') || 'all';
        radiusBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
        state.page = 1;
        renderAll({ fitBounds: true });
      });
    });

    clearFiltersBtn.addEventListener('click', resetAllFilters);
    emptyResetBtn.addEventListener('click', resetAllFilters);
    mapEmptyResetBtn.addEventListener('click', resetAllFilters);

    viewListBtn.addEventListener('click', function () { setView('list'); });
    viewMapBtn.addEventListener('click', function () { setView('map'); });

    // Card Phone Reveal & Compare Toggle (Event Delegation on Grid)
    gridEl.addEventListener('click', function (e) {
      var compareBtn = e.target.closest('.directory-compare-pill');
      if (compareBtn) {
        var compareId = compareBtn.getAttribute('data-compare-id');
        if (compareId) toggleCompareSalon(compareId);
        return;
      }

      var btn = e.target.closest('.directory-reveal-btn');
      if (!btn) return;
      var full = btn.getAttribute('data-full-phone');
      var row = btn.closest('.directory-phone-row');
      var textEl = row ? row.querySelector('.dir-phone-text') : null;
      if (textEl && full) {
        textEl.textContent = full;
        btn.textContent = 'کپی شد';
        btn.disabled = true;
        btn.style.opacity = '0.72';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(full).catch(function () {});
        }
        showToast('شماره تماس سالن نمایش داده شد.');
      }
    });

    // Compare Dock & Modal Events
    if (compareThumbs) {
      compareThumbs.addEventListener('click', function (e) {
        var removeBtn = e.target.closest('[data-compare-remove]');
        if (!removeBtn) return;
        toggleCompareSalon(removeBtn.getAttribute('data-compare-remove'));
      });
    }
    if (compareClearBtn) {
      compareClearBtn.addEventListener('click', function () {
        state.compareIds = [];
        updateCompareUI();
        closeCompareModal();
      });
    }
    if (compareOpenBtn) {
      compareOpenBtn.addEventListener('click', openCompareModal);
    }
    if (compareModalClose) {
      compareModalClose.addEventListener('click', closeCompareModal);
    }
    if (compareModal) {
      compareModal.addEventListener('click', function (e) {
        if (e.target === compareModal) {
          closeCompareModal();
          return;
        }
        var removeBtn = e.target.closest('[data-compare-remove]');
        if (removeBtn) {
          toggleCompareSalon(removeBtn.getAttribute('data-compare-remove'));
          return;
        }
        var revBtn = e.target.closest('.directory-reveal-btn');
        if (revBtn) {
          var full = revBtn.getAttribute('data-full-phone');
          var row = revBtn.closest('.directory-phone-row');
          var textEl = row ? row.querySelector('.dir-phone-text') : null;
          if (textEl && full) {
            textEl.textContent = full;
            revBtn.textContent = 'کپی شد';
            revBtn.disabled = true;
            revBtn.style.opacity = '0.72';
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(full).catch(function () {});
            }
            showToast('شماره تماس سالن نمایش داده شد.');
          }
        }
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && compareModal && !compareModal.hidden) {
        closeCompareModal();
      }
    });

    // Map Side-List Click -> Smooth Leaflet flyTo & Open Preview Card
    mapSideList.addEventListener('click', function (e) {
      if (e.target.closest('a')) return;
      var row = e.target.closest('.salon-row');
      if (!row) return;
      var id = row.getAttribute('data-id');
      var salon = SALONS.find(function (s) { return s.id === id; });
      if (salon) {
        var dist = haversineKm(state.userLatLng.lat, state.userLatLng.lng, salon.lat, salon.lng);
        salon = Object.assign({}, salon, { distanceKm: dist });
        if (leafletMap) {
          suppressMoveEndFilter = true;
          leafletMap.flyTo([salon.lat, salon.lng], 14, { duration: 0.8 });
          setTimeout(function () { suppressMoveEndFilter = false; }, 1000);
        }
        openPreviewForSalon(salon);
      }
    });

    previewCloseBtn.addEventListener('click', function () {
      previewCard.hidden = true;
    });

    previewRevealBtn.addEventListener('click', function () {
      var full = previewRevealBtn.getAttribute('data-full-phone');
      if (full) {
        previewPhoneText.textContent = full;
        previewRevealBtn.textContent = 'کپی شد';
        previewRevealBtn.disabled = true;
        previewRevealBtn.style.opacity = '0.72';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(full).catch(function () {});
        }
        showToast('شماره تماس سالن نمایش داده شد.');
      }
    });

    previewRouteBtn.addEventListener('click', function () {
      showToast('مسیریابی روی نقشه در حال آماده‌سازی برای نسخه نهایی است.');
    });

    moveSearchToggle.addEventListener('change', function () {
      state.moveSearch = moveSearchToggle.checked;
      renderSideListFromBounds(getFilteredSalons(), false);
    });

    mapLocateFloatBtn.addEventListener('click', function () {
      activateNearMe();
      if (leafletMap) {
        suppressMoveEndFilter = true;
        leafletMap.flyTo([state.userLatLng.lat, state.userLatLng.lng], 13, { duration: 0.8 });
        setTimeout(function () { suppressMoveEndFilter = false; }, 1000);
      }
    });

    mapZoomInBtn.addEventListener('click', function () {
      if (leafletMap) leafletMap.zoomIn();
    });

    mapZoomOutBtn.addEventListener('click', function () {
      if (leafletMap) leafletMap.zoomOut();
    });

    mapZoomResetBtn.addEventListener('click', function () {
      var filtered = getFilteredSalons();
      if (leafletMap && typeof L !== 'undefined' && filtered.length > 0) {
        var bounds = L.latLngBounds(filtered.map(function (s) { return [s.lat, s.lng]; }));
        leafletMap.flyToBounds(bounds, { padding: [52, 52], maxZoom: 13, duration: 0.7 });
      }
    });

    // Sync Header City Selector Pill clicks to Directory City Select
    var headerCityOpts = document.querySelectorAll('[data-city-option]');
    for (var hc = 0; hc < headerCityOpts.length; hc++) {
      headerCityOpts[hc].addEventListener('click', function () {
        var chosen = this.getAttribute('data-city-option');
        if (chosen && CITY_AREAS[chosen]) {
          state.city = chosen;
          citySelect.value = chosen;
          state.area = 'همه محله‌ها';
          syncAreasForCity();
          state.page = 1;
          renderAll({ fitBounds: true, openPreview: true });
        }
      });
    }

    // Parse URL Parameters (?city=...&area=...&cat=...&view=map&near=1&q=...)
    var params = new URLSearchParams(window.location.search);
    var urlCity = params.get('city');
    var urlArea = params.get('area');
    var urlCat = params.get('cat');
    var urlView = params.get('view');
    var urlNear = params.get('near');
    var urlQuery = params.get('q');

    if (urlCity && (urlCity === 'همه شهرها' || CITY_AREAS[urlCity])) {
      state.city = urlCity;
      citySelect.value = urlCity;
    }
    syncAreasForCity();
    if (urlArea) {
      var hasArea = Array.prototype.some.call(areaSelect.options, function (opt) { return opt.value === urlArea; });
      if (hasArea) {
        state.area = urlArea;
        areaSelect.value = urlArea;
      }
    }
    if (urlCat && CATEGORY_LABELS[urlCat]) {
      state.category = urlCat;
      categorySelect.value = urlCat;
    }
    if (urlQuery) {
      state.query = urlQuery;
      searchInput.value = urlQuery;
    }

    updateCompareUI();

    if (urlView === 'map') {
      setView('map');
    } else {
      setView('list');
    }

    if (urlNear === '1') {
      activateNearMe();
    } else if (urlView !== 'map') {
      renderAll({ openPreview: true });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderNavigation();
    initSmoothAnchors();
    initStickySectionTabs();
    initServicesSection();
    initRevealPhones();
    initBookingButtons();
    initQrModalButton();
    initReviewForm();
    initInstagramDmSimulation();
    initExploreLightbox();
    initBenefitsSwiper();
    initSalonPortfolioLightbox();
    initSecondaryInteractions();
    initForSalonsPage();
    initSalonsDirectoryPage();
  });
})();
