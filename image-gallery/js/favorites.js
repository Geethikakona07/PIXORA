/* ==========================================================================
   favorites.js — Favorites (LocalStorage), Recently Viewed, Badge
   ========================================================================== */

const Favorites = (() => {
  'use strict';

  const STORAGE_FAVORITES = 'pixora_favorites';
  const STORAGE_RECENT = 'pixora_recent';
  const MAX_RECENT = 12;

  let favorites = [];
  let recentlyViewed = [];

  /* ---- Initialize ---- */
  function init() {
    loadFavorites();
    loadRecentlyViewed();
    updateUI();
    updateBadge();
    bindEvents();
  }

  /* ---- Load from localStorage ---- */
  function loadFavorites() {
    favorites = Utils.getStorage(STORAGE_FAVORITES, []);
  }

  function loadRecentlyViewed() {
    recentlyViewed = Utils.getStorage(STORAGE_RECENT, []);
    renderRecentlyViewed();
  }

  /* ---- Save to localStorage ---- */
  function saveFavorites() {
    Utils.setStorage(STORAGE_FAVORITES, favorites);
  }

  function saveRecentlyViewed() {
    Utils.setStorage(STORAGE_RECENT, recentlyViewed);
  }

  /* ---- Check if an image is favorited ---- */
  function isFavorite(id) {
    return favorites.some(fav => fav.id === id);
  }

  /* ---- Toggle favorite ---- */
  function toggleFavorite(image) {
    const index = favorites.findIndex(fav => fav.id === image.id);

    if (index >= 0) {
      favorites.splice(index, 1);
      saveFavorites();
      Utils.showToast(`Removed "${image.title}" from favorites`, 'info');
      return false;
    } else {
      const favEntry = {
        id: image.id,
        title: image.title,
        category: image.category,
        url: image.url,
        thumbnail: image.thumbnail || image.url,
        dateAdded: new Date().toISOString()
      };
      favorites.unshift(favEntry);
      saveFavorites();
      Utils.showToast(`Added "${image.title}" to favorites`, 'favorite');
      return true;
    }
  }

  /* ---- Remove a specific favorite ---- */
  function removeFavorite(id) {
    const idx = favorites.findIndex(fav => fav.id === id);
    if (idx >= 0) {
      const removed = favorites[idx];
      favorites.splice(idx, 1);
      saveFavorites();
      updateUI();
      updateBadge();
      Utils.showToast(`Removed "${removed.title}" from favorites`, 'info');
    }
  }

  /* ---- Add to recently viewed ---- */
  function addToRecentlyViewed(image) {
    recentlyViewed = recentlyViewed.filter(rv => rv.id !== image.id);

    recentlyViewed.unshift({
      id: image.id,
      title: image.title,
      url: image.url,
      thumbnail: image.thumbnail || image.url
    });

    if (recentlyViewed.length > MAX_RECENT) {
      recentlyViewed = recentlyViewed.slice(0, MAX_RECENT);
    }

    saveRecentlyViewed();
    renderRecentlyViewed();
  }

  /* ---- Render recently viewed strip ---- */
  function renderRecentlyViewed() {
    const container = document.getElementById('recently-viewed');
    const list = document.getElementById('recently-viewed-list');
    if (!container || !list) return;

    if (recentlyViewed.length === 0) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';
    list.innerHTML = recentlyViewed.map(rv => `
      <div class="recently-viewed__item" data-id="${rv.id}" tabindex="0" role="button" aria-label="View ${rv.title}">
        <img src="${rv.thumbnail}" alt="${rv.title}" loading="lazy" width="72" height="72">
      </div>
    `).join('');

    list.querySelectorAll('.recently-viewed__item').forEach(item => {
      item.addEventListener('click', () => {
        const allImages = Gallery.getAllImages();
        const image = allImages.find(img => img.id === item.dataset.id);
        if (image && Lightbox) {
          const filteredImages = Gallery.getFilteredImages();
          const idx = filteredImages.findIndex(img => img.id === image.id);
          Lightbox.open(filteredImages, idx >= 0 ? idx : 0);
        }
      });
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          item.click();
        }
      });
    });
  }

  /* ---- Update the favorites drawer UI ---- */
  function updateUI() {
    const list = document.getElementById('favorites-drawer-list');
    const count = document.getElementById('favorites-drawer-count');
    const empty = list ? list.querySelector('.favorites-drawer__empty') : null;

    if (count) count.textContent = `(${favorites.length})`;

    if (!list) return;

    if (favorites.length === 0) {
      list.innerHTML = `
        <div class="favorites-drawer__empty">
          <div class="favorites-drawer__empty-icon" aria-hidden="true">&#9825;</div>
          <p>No favorites yet</p>
          <p style="font-size:0.85rem;margin-top:4px;opacity:0.7">Click the heart icon on any image to add it here.</p>
        </div>
      `;
      return;
    }

    list.innerHTML = favorites.map(fav => `
      <div class="favorites-drawer__item" data-id="${fav.id}" tabindex="0" role="button" aria-label="View ${fav.title}">
        <img class="favorites-drawer__item-img" src="${fav.thumbnail}" alt="${fav.title}" loading="lazy">
        <div class="favorites-drawer__item-info">
          <div class="favorites-drawer__item-title">${fav.title}</div>
          <div class="favorites-drawer__item-category">${fav.category || 'Image'}</div>
        </div>
        <button class="favorites-drawer__item-remove" data-id="${fav.id}" aria-label="Remove ${fav.title} from favorites">&times;</button>
      </div>
    `).join('');

    list.querySelectorAll('.favorites-drawer__item').forEach(item => {
      item.addEventListener('click', (e) => {
        if (e.target.closest('.favorites-drawer__item-remove')) return;
        const allImages = Gallery.getAllImages();
        const image = allImages.find(img => img.id === item.dataset.id);
        if (image && Lightbox) {
          const filteredImages = Gallery.getFilteredImages();
          const idx = filteredImages.findIndex(img => img.id === image.id);
          Lightbox.open(filteredImages, idx >= 0 ? idx : 0);
        }
      });
      item.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          item.click();
        }
      });
    });

    list.querySelectorAll('.favorites-drawer__item-remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        removeFavorite(btn.dataset.id);
        updateGalleryCards();
      });
    });
  }

  /* ---- Update favorite badges on gallery cards ---- */
  function updateGalleryCards() {
    document.querySelectorAll('.image-card').forEach(card => {
      const btn = card.querySelector('.fav-btn');
      if (btn) {
        const id = btn.dataset.id;
        const isFav = isFavorite(id);
        btn.classList.toggle('favorited', isFav);
        btn.querySelector('span').innerHTML = isFav ? '&#11088;' : '&#9734;';
        btn.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
      }
    });

    if (Lightbox) {
      const wrapper = document.getElementById('lightbox-fav');
      if (wrapper) {
        const currentImg = document.getElementById('lightbox-image');
        if (currentImg && currentImg.src) {
          const idx = [...document.querySelectorAll('.gallery-item')].findIndex(
            item => item.querySelector('img')?.src === currentImg.src
          );
          if (idx >= 0) {
            const image = Gallery.getFilteredImages()[idx];
            if (image) {
              const isFav = isFavorite(image.id);
              wrapper.classList.toggle('favorited', isFav);
              wrapper.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
            }
          }
        }
      }
    }
  }

  /* ---- Update the badge count on the favorites toggle button ---- */
  function updateBadge() {
    const badge = document.getElementById('favorites-badge');
    if (badge) {
      badge.textContent = favorites.length;
      badge.classList.toggle('visible', favorites.length > 0);
    }
  }

  /* ---- Toggle favorites drawer ---- */
  function toggleDrawer() {
    const drawer = document.getElementById('favorites-drawer');
    const overlay = document.getElementById('favorites-overlay');
    if (!drawer) return;

    const isOpen = drawer.classList.contains('open');
    drawer.classList.toggle('open', !isOpen);
    overlay.classList.toggle('open', !isOpen);
    document.body.style.overflow = isOpen ? '' : 'hidden';
  }

  function closeDrawer() {
    const drawer = document.getElementById('favorites-drawer');
    const overlay = document.getElementById('favorites-overlay');
    if (drawer) drawer.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ---- Bind events ---- */
  function bindEvents() {
    const toggleBtn = document.getElementById('favorites-toggle');
    if (toggleBtn) toggleBtn.addEventListener('click', toggleDrawer);

    const closeBtn = document.getElementById('favorites-drawer-close');
    if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

    const overlay = document.getElementById('favorites-overlay');
    if (overlay) overlay.addEventListener('click', closeDrawer);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    });
  }

  return {
    init,
    isFavorite,
    toggleFavorite,
    removeFavorite,
    addToRecentlyViewed,
    updateUI,
    updateBadge,
    toggleDrawer,
    closeDrawer
  };
})();
