/* ==========================================================================
   utils.js — Utility Functions
   ========================================================================== */

const Utils = (() => {
  'use strict';

  function debounce(fn, ms = 250) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

  function throttle(fn, ms = 100) {
    let last = 0;
    return function (...args) {
      const now = Date.now();
      if (now - last >= ms) {
        last = now;
        fn.apply(this, args);
      }
    };
  }

  function generateId() {
    return `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  function timeAgo(date) {
    const diff = Date.now() - new Date(date).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  }

  function formatCount(num) {
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M';
    if (num >= 1_000) return (num / 1_000).toFixed(1) + 'K';
    return num.toString();
  }

  function isTouchDevice() {
    return 'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      navigator.msMaxTouchPoints > 0;
  }

  function setStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function getStorage(key, fallback = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : fallback;
    } catch {
      return fallback;
    }
  }

  function sanitize(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /* ---- Toast ---- */
  function showToast(message, type = 'success', duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success: '&#10003;', error: '&#9888;', favorite: '&#9825;', info: '&#8505;' };
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.innerHTML = `
      <span class="toast__icon">${icons[type] || icons.info}</span>
      <span class="toast__message">${message}</span>
      <button class="toast__dismiss" aria-label="Dismiss">&times;</button>`;
    container.appendChild(toast);
    toast.querySelector('.toast__dismiss').addEventListener('click', () => removeToast(toast));
    if (duration > 0) setTimeout(() => removeToast(toast), duration);
  }

  function removeToast(toast) {
    if (!toast || toast.classList.contains('removing')) return;
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => toast.remove());
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    }
  }

  function downloadFile(url, filename = 'image.jpg') {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  function isInViewport(el, threshold = 0) {
    const rect = el.getBoundingClientRect();
    return (
      rect.bottom >= -threshold &&
      rect.right >= -threshold &&
      rect.top <= window.innerHeight + threshold &&
      rect.left <= window.innerWidth + threshold
    );
  }

  /* ================================================================
     Image Loading Optimizations
     ================================================================ */

  function getPlaceholderGradient(category) {
    const bgColors = {
      nature: '#2d4a1a', architecture: '#1a2a3a', people: '#4a2a1a',
      technology: '#0d1a2a', food: '#3a1a1a', art: '#2a1a3a'
    };
    return bgColors[category] || '#333';
  }

  /**
   * Generate a tiny inline SVG blur placeholder.
   * Returns a cropped SVG data URI that renders instantly.
   */
  function generateBlurPlaceholder(category, width = 20, height = 15) {
    const colors = {
      nature: '#3a7a3a', architecture: '#3a5a7a', people: '#8a5a3a',
      technology: '#1a2a4a', food: '#7a3a2a', art: '#5a2a7a'
    };
    const color = colors[category] || '#555';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${color}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  /**
   * Detect effective connection type for adaptive loading.
   * Returns 'slow' for 2G/slow-2G, 'medium' for 3G, 'fast' for 4G/WiFi.
   */
  function getConnectionType() {
    if ('connection' in navigator) {
      const conn = navigator.connection;
      const type = conn.effectiveType || '';
      if (type.includes('2g') || type === 'slow-2g') return 'slow';
      if (type === '3g') return 'medium';
      if (type === '4g' || type === '5g') return 'fast';
      if (conn.downlink < 0.5) return 'slow';
      if (conn.downlink < 1.5) return 'medium';
    }
    return 'fast';
  }

  /**
   * Returns scaled image dimensions based on connection speed.
   */
  function getOptimalDimensions(connectionType) {
    switch (connectionType) {
      case 'slow': return { thumb: 200, full: 600 };
      case 'medium': return { thumb: 300, full: 900 };
      case 'fast': return { thumb: 400, full: 1200 };
      default: return { thumb: 300, full: 900 };
    }
  }

  /**
   * Preload a single image in memory and return a promise.
   */
  function preloadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = () => reject(url);
      img.src = url;
    });
  }

  /**
   * Batch preload images with concurrency limit.
   */
  function preloadImages(urls, concurrency = 3) {
    const results = [];
    let index = 0;

    function next() {
      if (index >= urls.length) return Promise.resolve(results);
      const i = index++;
      return preloadImage(urls[i])
        .then(url => { results[i] = url; })
        .catch(url => { results[i] = null; })
        .then(next);
    }

    const workers = Array(Math.min(concurrency, urls.length)).fill(null).map(next);
    return Promise.all(workers).then(() => results);
  }

  /**
   * Cache API integration: store a response in the cache.
   */
  async function cacheImage(url) {
    if (!('caches' in window)) return false;
    try {
      const cache = await caches.open('pixora-images-v1');
      const response = await fetch(url, { mode: 'cors' });
      if (response.ok) {
        await cache.put(url, response);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  /**
   * Try to load from cache first, falling back to network.
   */
  async function loadWithCache(url) {
    if (!('caches' in window)) return url;
    try {
      const cache = await caches.open('pixora-images-v1');
      const cached = await cache.match(url);
      if (cached && cached.ok) {
        const blob = await cached.blob();
        return URL.createObjectURL(blob);
      }
      // Cache miss: fetch and cache in background
      cacheImage(url);
      return url;
    } catch {
      return url;
    }
  }

  /**
   * Track actual image load time for analytics.
   */
  function measureLoadTime(url) {
    const start = performance.now();
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(performance.now() - start);
      img.onerror = () => resolve(-1);
      img.src = url;
    });
  }

  return {
    debounce, throttle, generateId, timeAgo, formatCount,
    isTouchDevice, setStorage, getStorage, sanitize,
    showToast, removeToast, copyToClipboard, downloadFile, isInViewport,
    getPlaceholderGradient, generateBlurPlaceholder,
    getConnectionType, getOptimalDimensions,
    preloadImage, preloadImages, cacheImage, loadWithCache, measureLoadTime
  };
})();
