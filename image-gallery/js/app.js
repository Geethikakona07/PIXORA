/* ==========================================================================
   app.js — Main Application Entry Point
   ========================================================================== */

const App = (() => {
  'use strict';

  function init() {
    setupTheme();
    showConnectionInfo();
    Gallery.init();
    Filters.init();
    Lightbox.init();
    Favorites.init();
    setupSearchShortcut();
    setupOfflineDetection();
    setupImageCache();
    setupDOMOptimizations();
  }

  /* ---- Dark/Light Theme ---- */
  function setupTheme() {
    const saved = localStorage.getItem('pixora_theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    } else if (prefersDark) {
      document.documentElement.setAttribute('data-theme', 'dark');
    }

    document.getElementById('theme-toggle').addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('pixora_theme', next);
    });
  }

  /* ---- Show connection speed in the filters bar ---- */
  function showConnectionInfo() {
    const conn = Utils.getConnectionType();
    if (conn === 'slow' || conn === 'medium') {
      const filtersBar = document.querySelector('.filters-bar__inner');
      if (filtersBar) {
        const badge = document.createElement('span');
        badge.className = `connection-badge connection-badge--${conn}`;
        badge.innerHTML = conn === 'slow'
          ? '&#9888; Slow Connection — Loading optimized'
          : '&#9889; Medium Connection';
        badge.title = 'Image quality adjusted for your connection speed';
        filtersBar.appendChild(badge);
      }

      if (conn === 'slow') {
        Utils.showToast(
          'Slow connection detected. Loading smaller images for faster experience.',
          'info', 5000
        );
      }
    }
  }

  /* ---- Keyboard shortcut for search (Ctrl+K / Cmd+K) ---- */
  function setupSearchShortcut() {
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('gallery-search').focus();
      }
    });
  }

  /* ---- Offline detection ---- */
  function setupOfflineDetection() {
    if (!navigator.onLine) {
      Utils.showToast('You are offline. Some features may be limited.', 'error', 5000);
    }
    window.addEventListener('offline', () => {
      Utils.showToast('You are offline. Some features may be limited.', 'error', 5000);
    });
    window.addEventListener('online', () => {
      Utils.showToast('You are back online!', 'success', 3000);
    });
  }

  /* ---- Pre-warm image cache on idle ---- */
  function setupImageCache() {
    if ('requestIdleCallback' in window) {
      requestIdleCallback(() => {
        const images = Gallery.getAllImages();
        const urls = images.slice(0, 12).map(img => img.thumbUrl);
        Utils.preloadImages(urls, 3);
      }, { timeout: 3000 });
    }
  }

  /* ---- Optimize DOM: passive event listeners, etc. ---- */
  function setupDOMOptimizations() {
    /* Add passive scroll listener for performance */
    document.addEventListener('scroll', () => {}, { passive: true });

    /* Detect resize for potential reflow optimization */
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        document.body.style.pointerEvents = '';
      }, 200);
    }, { passive: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { init };
})();
