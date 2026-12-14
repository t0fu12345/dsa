(function () {
  'use strict';

  const ROUTES = [
    { id: 'home', href: 'index.html', label: 'Tổng quan' },
    { id: 'big-o', href: 'big-o.html', label: 'I. Big-O' },
    { id: 'array', href: 'array.html', label: 'II. Mảng' },
    { id: 'linear-ds', href: 'linear-ds.html', label: 'III. Stack & List' },
    { id: 'tree', href: 'tree.html', label: 'IV. Cây' },
    { id: 'graph', href: 'graph.html', label: 'V. Đồ thị' },
    { id: 'sorting', href: 'sorting.html', label: 'VI. Sắp xếp' },
    { id: 'searching', href: 'searching.html', label: 'VII. Tìm kiếm' },
  ];

  // Feature-detect native Popover API; load polyfill only when missing.
  if (typeof HTMLElement !== 'undefined' && !Object.hasOwn(HTMLElement.prototype, 'popover')) {
    const polyfill = document.createElement('script');
    polyfill.type = 'module';
    polyfill.src = 'https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js';
    document.head.appendChild(polyfill);
  }

  function createSvgIcon(paths, size = 18) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      paths +
      '</svg>'
    );
  }

  const ICON_LOGO = createSvgIcon(
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v4.5a2 2 0 0 0 2 2H14"/>',
    18
  );

  const ICON_MENU = createSvgIcon(
    '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>',
    18
  );

  const ICON_CHECK = createSvgIcon(
    '<circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/>',
    16
  );

  function buildHeaderHtml(activePage) {
    const itemsHtml = ROUTES.map(function (route) {
      const isActive = route.id === activePage;
      const ariaCurrent = isActive ? ' aria-current="page"' : '';
      return (
        '<li><a class="dsa-nav-link" href="' +
        route.href +
        '"' +
        ariaCurrent +
        '>' +
        route.label +
        '</a></li>'
      );
    }).join('');

    return (
      '<header class="dsa-header" id="dsa-site-header">' +
      '  <div class="dsa-header-inner" id="dsa-header-inner">' +
      '    <a class="dsa-brand" href="index.html" aria-label="DSA Visual Studio — Trang chủ">' +
      '      <span class="dsa-brand-mark">' +
      ICON_LOGO +
      '      </span>' +
      '      <span>DSA Visual</span>' +
      '      <span class="dsa-brand-sub">I–VII</span>' +
      '    </a>' +
      '    <nav class="dsa-nav" aria-label="Điều hướng chương học">' +
      '      <button type="button" class="dsa-menu-btn" id="dsa-menu-btn" popovertarget="dsa-site-menu" popovertargetaction="toggle" aria-controls="dsa-site-menu" aria-label="Mở danh sách chương">' +
      ICON_MENU +
      '        <span>Chương</span>' +
      '      </button>' +
      '      <ul id="dsa-site-menu" class="dsa-menu" popover="auto">' +
      itemsHtml +
      '      </ul>' +
      '    </nav>' +
      '  </div>' +
      '</header>'
    );
  }

  function setupResponsiveNav(header, inner, menu) {
    let lastCollapsedWidth = 0;

    function measureAndSync(force) {
      const isWide = header.classList.contains('is-wide');
      const currentWidth = header.clientWidth;

      if (!force && !isWide && currentWidth <= lastCollapsedWidth) {
        return;
      }

      const wasOpen =
        !isWide &&
        menu.hasAttribute('popover') &&
        typeof menu.matches === 'function' &&
        menu.matches(':popover-open');

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      menu.removeAttribute('popover');

      const fits = inner.scrollWidth <= inner.clientWidth + 1;

      if (fits) {
        header.classList.add('is-wide');
        menu.removeAttribute('popover');
        lastCollapsedWidth = 0;
      } else {
        header.classList.remove('is-wide');
        menu.setAttribute('popover', 'auto');
        lastCollapsedWidth = currentWidth;
        if (wasOpen && typeof menu.showPopover === 'function') {
          try {
            menu.showPopover();
          } catch (_) {
            // Ignore if popover cannot be re-opened during rapid resize
          }
        }
      }

      requestAnimationFrame(function () {
        header.classList.remove('is-measuring');
      });
    }

    measureAndSync(true);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(function () {
        measureAndSync(false);
      });
      ro.observe(header);
      ro.observe(menu);
    } else {
      window.addEventListener('resize', function () {
        measureAndSync(true);
      });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        measureAndSync(true);
      });
    }
  }

  function ensureToastContainer() {
    let container = document.getElementById('dsa-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'dsa-toast-container';
      container.className = 'dsa-toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'false');
      document.body.appendChild(container);
    }
    return container;
  }

  window.showToast = function showToast(msg, duration) {
    if (!msg) return;
    const ms = typeof duration === 'number' && duration > 0 ? duration : 2800;
    const container = ensureToastContainer();

    const toast = document.createElement('div');
    toast.className = 'dsa-toast';
    toast.setAttribute('role', 'status');

    const iconWrap = document.createElement('span');
    iconWrap.style.color = '#34d399';
    iconWrap.style.display = 'inline-flex';
    iconWrap.style.flexShrink = '0';
    iconWrap.innerHTML = ICON_CHECK;

    const text = document.createElement('span');
    text.textContent = String(msg);

    toast.appendChild(iconWrap);
    toast.appendChild(text);
    container.appendChild(toast);

    requestAnimationFrame(function () {
      toast.classList.add('is-visible');
    });

    window.setTimeout(function () {
      toast.classList.remove('is-visible');
      window.setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 220);
    }, ms);
  };

  function initNav() {
    if (document.getElementById('dsa-site-header')) {
      return;
    }

    const activePage = (document.body && document.body.dataset && document.body.dataset.page) || 'home';
    let mount = document.getElementById('dsa-nav');
    if (!mount) {
      mount = document.createElement('div');
      mount.id = 'dsa-nav';
      document.body.insertBefore(mount, document.body.firstChild);
    }

    mount.innerHTML = buildHeaderHtml(activePage);

    const header = document.getElementById('dsa-site-header');
    const inner = document.getElementById('dsa-header-inner');
    const menu = document.getElementById('dsa-site-menu');

    if (header && inner && menu) {
      setupResponsiveNav(header, inner, menu);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNav);
  } else {
    initNav();
  }
})();
