/* ==========================================================================
   lightbox.js — Full-Screen Lightbox Viewer with Zoom, Swipe, Keyboard
   ========================================================================== */

const Lightbox = (() => {
  'use strict';

  let images = [];
  let currentIndex = 0;
  let isOpen = false;
  let isZoomed = false;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let currentX = 0;
  let currentY = 0;
  let offsetX = 0;
  let offsetY = 0;
  let swipeStartX = 0;
  let swipeStartTime = 0;
  let zoomLevel = 1;
  let isFullscreen = false;

  const MIN_SWIPE_DISTANCE = 50;

  /* ---- DOM references ---- */
  const el = document.getElementById('lightbox');
  const img = document.getElementById('lightbox-image');
  const wrapper = document.getElementById('lightbox-image-wrapper');
  const titleEl = document.getElementById('lightbox-title');
  const categoryEl = document.getElementById('lightbox-category');
  const counterEl = document.getElementById('lightbox-counter');
  const zoomLevelEl = document.getElementById('lightbox-zoom-level');
  const closeBtn = document.getElementById('lightbox-close');
  const prevBtn = document.getElementById('lightbox-prev');
  const nextBtn = document.getElementById('lightbox-next');
  const zoomBtn = document.getElementById('lightbox-zoom');
  const likeBtn = document.getElementById('lightbox-like');
  const favBtn = document.getElementById('lightbox-fav');
  const downloadBtn = document.getElementById('lightbox-download');
  const shareBtn = document.getElementById('lightbox-share');
  const fullscreenBtn = document.getElementById('lightbox-fullscreen');
  const copyLinkBtn = document.getElementById('lightbox-copy-link');
  const swipeLeft = document.querySelector('.lightbox__swipe-indicator--left');
  const swipeRight = document.querySelector('.lightbox__swipe-indicator--right');

  /* ---- Initialize ---- */
  function init() {
    bindEvents();
  }

  /* ---- Open lightbox ---- */
  function open(imageList, index) {
    images = imageList;
    currentIndex = index;
    isOpen = true;
    isZoomed = false;
    zoomLevel = 1;

    el.classList.add('open');
    document.body.style.overflow = 'hidden';
    updateImage();

    if (Favorites) {
      Favorites.addToRecentlyViewed(images[currentIndex]);
    }
  }

  /* ---- Close lightbox ---- */
  function close() {
    isOpen = false;
    el.classList.remove('open');
    document.body.style.overflow = '';
    resetZoom();

    if (isFullscreen) {
      exitFullscreen();
    }
  }

  /* ---- Update displayed image ---- */
  function updateImage() {
    const image = images[currentIndex];
    if (!image) return;

    img.src = image.url;
    img.alt = image.title;
    titleEl.textContent = image.title;
    categoryEl.textContent = image.category;
    counterEl.textContent = `${currentIndex + 1} / ${images.length}`;

    updateLikeButton();
    updateFavButton();
    resetZoom();
  }

  /* ---- Navigate ---- */
  function prev() {
    if (currentIndex > 0) {
      currentIndex--;
      updateImage();
      if (Favorites) Favorites.addToRecentlyViewed(images[currentIndex]);
    }
  }

  function next() {
    if (currentIndex < images.length - 1) {
      currentIndex++;
      updateImage();
      if (Favorites) Favorites.addToRecentlyViewed(images[currentIndex]);
    }
  }

  /* ---- Zoom ---- */
  function toggleZoom() {
    isZoomed = !isZoomed;
    wrapper.classList.toggle('zoomed', isZoomed);
    zoomLevel = isZoomed ? 2 : 1;
    zoomLevelEl.textContent = `${Math.round(zoomLevel * 100)}%`;
    zoomLevelEl.classList.toggle('visible', isZoomed);
  }

  function resetZoom() {
    isZoomed = false;
    zoomLevel = 1;
    wrapper.classList.remove('zoomed', 'dragging');
    zoomLevelEl.classList.remove('visible');
    zoomLevelEl.textContent = '100%';
    offsetX = 0;
    offsetY = 0;
    img.style.transform = '';
  }

  /* ---- Like ---- */
  function toggleLike() {
    const image = images[currentIndex];
    if (!image) return;

    image.liked = !image.liked;
    image.likes += image.liked ? 1 : -1;
    image.likes = Math.max(0, image.likes);

    updateLikeButton();
    Gallery.updateLikeCount(image.id, image.liked);
  }

  function updateLikeButton() {
    const image = images[currentIndex];
    if (!image) return;
    likeBtn.classList.toggle('liked', image.liked);
    likeBtn.setAttribute('aria-label', image.liked ? 'Unlike image' : 'Like image');
  }

  /* ---- Favorite ---- */
  function toggleFavorite() {
    const image = images[currentIndex];
    if (!image) return;

    const isFav = Favorites.toggleFavorite(image);
    updateFavButton();
    Favorites.updateUI();
    Favorites.updateBadge();
  }

  function updateFavButton() {
    const image = images[currentIndex];
    if (!image) return;
    const isFav = Favorites.isFavorite(image.id);
    favBtn.classList.toggle('favorited', isFav);
    favBtn.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
  }

  /* ---- Download ---- */
  function download() {
    const image = images[currentIndex];
    if (!image) return;

    const extension = image.url.split('.').pop().split('?')[0] || 'jpg';
    Utils.downloadFile(image.url, `${image.title.replace(/\s+/g, '_').toLowerCase()}.${extension}`);
    Utils.showToast('Download started', 'success');
  }

  /* ---- Share ---- */
  async function share() {
    const image = images[currentIndex];
    if (!image) return;

    const shareData = {
      title: image.title,
      text: `Check out "${image.title}" on Pixora!`,
      url: image.url
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // user cancelled
      }
    } else {
      Utils.showToast('Share using the options below', 'info');
    }
  }

  /* ---- Copy Link ---- */
  async function copyLink() {
    const image = images[currentIndex];
    if (!image) return;

    const success = await Utils.copyToClipboard(image.url);
    if (success) {
      Utils.showToast('Link copied to clipboard', 'success');
    }
  }

  /* ---- Fullscreen ---- */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      enterFullscreen();
    } else {
      exitFullscreen();
    }
  }

  function enterFullscreen() {
    try {
      document.documentElement.requestFullscreen();
      isFullscreen = true;
    } catch {
      Utils.showToast('Fullscreen not available', 'error');
    }
  }

  function exitFullscreen() {
    try {
      document.exitFullscreen();
      isFullscreen = false;
    } catch {
      // ignore
    }
  }

  /* ---- Swipe / Drag ---- */
  function handleTouchStart(e) {
    if (isZoomed) {
      const touch = e.touches[0];
      startX = touch.clientX - offsetX;
      startY = touch.clientY - offsetY;
      isDragging = true;
      wrapper.classList.add('dragging');
      return;
    }

    swipeStartX = e.touches[0].clientX;
    swipeStartTime = Date.now();
  }

  function handleTouchMove(e) {
    if (isZoomed && isDragging) {
      const touch = e.touches[0];
      offsetX = touch.clientX - startX;
      offsetY = touch.clientY - startY;
      img.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${zoomLevel})`;
      return;
    }

    if (!isZoomed && e.touches.length === 1) {
      const dx = e.touches[0].clientX - swipeStartX;
      const indicator = dx > 0 ? swipeRight : swipeLeft;
      indicator.classList.add('active');
      setTimeout(() => indicator.classList.remove('active'), 300);
    }
  }

  function handleTouchEnd(e) {
    if (isZoomed && isDragging) {
      isDragging = false;
      wrapper.classList.remove('dragging');
      return;
    }

    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dt = Date.now() - swipeStartTime;

    if (Math.abs(dx) > MIN_SWIPE_DISTANCE || (Math.abs(dx) > 30 && dt < 300)) {
      if (dx > 0) {
        prev();
      } else {
        next();
      }
    }
  }

  /* ---- Mouse wheel zoom ---- */
  function handleWheel(e) {
    if (!isOpen) return;
    e.preventDefault();

    if (e.deltaY < 0) {
      if (!isZoomed) toggleZoom();
    } else {
      if (isZoomed) toggleZoom();
    }
  }

  /* ---- Keyboard ---- */
  function handleKeydown(e) {
    if (!isOpen) return;

    switch (e.key) {
      case 'Escape':
        close();
        break;
      case 'ArrowLeft':
        e.preventDefault();
        prev();
        break;
      case 'ArrowRight':
        e.preventDefault();
        next();
        break;
      case '+':
      case '=':
        if (!isZoomed) toggleZoom();
        break;
      case '-':
        if (isZoomed) toggleZoom();
        break;
      case 'f':
      case 'F':
        toggleFullscreen();
        break;
    }
  }

  /* ---- Bind events ---- */
  function bindEvents() {
    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', prev);
    nextBtn.addEventListener('click', next);
    zoomBtn.addEventListener('click', toggleZoom);
    likeBtn.addEventListener('click', toggleLike);
    favBtn.addEventListener('click', toggleFavorite);
    downloadBtn.addEventListener('click', download);
    shareBtn.addEventListener('click', share);
    fullscreenBtn.addEventListener('click', toggleFullscreen);
    copyLinkBtn.addEventListener('click', copyLink);

    el.addEventListener('click', (e) => {
      if (e.target === el) close();
    });

    wrapper.addEventListener('touchstart', handleTouchStart, { passive: true });
    wrapper.addEventListener('touchmove', handleTouchMove, { passive: true });
    wrapper.addEventListener('touchend', handleTouchEnd, { passive: true });

    img.addEventListener('dblclick', toggleZoom);
    wrapper.addEventListener('wheel', handleWheel, { passive: false });

    document.addEventListener('keydown', handleKeydown);
    document.addEventListener('fullscreenchange', () => {
      isFullscreen = !!document.fullscreenElement;
    });
  }

  return { init, open, close, prev, next };
})();
