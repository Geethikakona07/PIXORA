/* ==========================================================================
   gallery.js — Masonry Grid, Rendering, Infinite Scroll, Lazy Loading
   ========================================================================== */

const Gallery = (() => {
  'use strict';

  const SCROLL_THRESHOLD = 200;
  const PRELOAD_AHEAD = 2;

  let allImages = [];
  let filteredImages = [];
  let renderedCount = 0;
  let isLoading = false;
  let allLoaded = false;
  let sentinelObserver = null;
  let lazyObserver = null;
  let connectionType = 'fast';
  let dims = { thumb: 400, full: 1200 };

  /* ---- Adaptive batch size based on connection ---- */
  function getItemsPerPage() {
    switch (connectionType) {
      case 'slow': return 4;
      case 'medium': return 6;
      default: return 8;
    }
  }

  /* ---- Sample Image Data ---- */
  const categories = ['nature', 'architecture', 'people', 'technology', 'food', 'art'];
  const titles = {
    nature: [
      'Mountain Sunrise', 'Forest Path', 'Ocean Waves', 'Autumn Leaves',
      'Desert Dunes', 'Rainforest Canopy', 'Frozen Lake', 'Wildflower Meadow',
      'Waterfall Mist', 'Starry Night Sky', 'River Bend', 'Coastal Cliffs',
      'Pine Forest', 'Coral Reef', 'Lavender Fields', 'Thunderstorm Clouds',
      'Volcanic Landscape', 'Bamboo Grove', 'Arctic Aurora', 'Mossy Rocks'
    ],
    architecture: [
      'Modern Skyscraper', 'Ancient Temple', 'Glass Facade', 'Bridge at Dusk',
      'Minimalist Interior', 'Cathedral Arches', 'Urban Alley', 'Geometric Roof',
      'Floating Stairs', 'Concrete Curves', 'Historic Facade', 'Steel Structure',
      'Window Patterns', 'City Skyline', 'Spiral Staircase', 'Golden Gate View',
      'Underground Station', 'Glass Dome', 'Waterfront Pavilion', 'Brutalist Block'
    ],
    people: [
      'Street Portrait', 'Candid Smile', 'Urban Explorer', 'Morning Commute',
      'Festival Colors', 'Silhouette at Sunset', 'Creative Workspace', 'Coffee Break',
      'Dancing in Rain', 'Market Vendor', 'Busy Street', 'Quiet Reading',
      'Adventure Seeker', 'Family Moment', 'Late Night Study', 'Train Window',
      'Harvest Festival', 'Street Musician', 'Yoga at Dawn', 'Night Market'
    ],
    technology: [
      'Circuit Board', 'Data Center', 'Neon Keyboard', 'Drone Shot',
      'VR Headset', 'Server Racks', 'Code Screen', 'Robot Arm',
      'Digital Art', 'Smart City', 'Fiber Optics', 'Solar Panels',
      '3D Printer', 'AI Chip', 'Space Satellite', 'Quantum Processor',
      'Autonomous Vehicle', 'Hologram Display', 'Wearable Tech', 'Bio Lab'
    ],
    food: [
      'Artisan Pizza', 'Sushi Platter', 'Berry Smoothie', 'Chocolate Dessert',
      'Fresh Salad', 'Pasta Bowl', 'Coffee Art', 'Brunch Spread',
      'Spicy Curry', 'Fruit Tart', 'Grilled Steak', 'Ice Cream',
      'Bread Basket', 'Wine Glasses', 'Herb Garden', 'Truffle Pasta',
      'Dragon Fruit Bowl', 'Matcha Latte', 'Lobster Roll', 'Mango Sticky Rice'
    ],
    art: [
      'Oil Painting', 'Abstract Neon', 'Clay Sculpture', 'Street Mural',
      'Watercolor Bloom', 'Digital Collage', 'Charcoal Sketch', 'Origami Fold',
      'Stained Glass', 'Graffiti Tag', 'Photogram', 'Silk Tapestry',
      'Metal Welding', 'Sand Castle', 'Light Installation', 'Kinetic Mobile',
      'Resin Art', 'Calligraphy Stroke', 'Pixel Mosaic', 'Ice Sculpture'
    ]
  };

  /* ---- Generate the image data set ---- */
  function generateImages(count = 100) {
    const images = [];
    for (let i = 0; i < count; i++) {
      const category = categories[i % categories.length];
      const catTitles = titles[category];
      const idx = Math.floor(i / categories.length) % catTitles.length;
      const seed = i + 1;
      const date = new Date(Date.now() - (count - i) * 86400000 * (1 + Math.random()));

      images.push({
        id: Utils.generateId(),
        title: catTitles[idx] || `${category} ${seed}`,
        category,
        /* Thumbnail: small image for gallery grid */
        thumbUrl: `https://picsum.photos/seed/${seed}/${dims.thumb}/${Math.round(dims.thumb * 0.75)}`,
        /* Full: larger image for lightbox */
        url: `https://picsum.photos/seed/${seed}/${dims.full}/${Math.round(dims.full * 0.75)}`,
        width: dims.thumb,
        height: Math.round(dims.thumb * 0.75),
        likes: Math.floor(Math.random() * 250),
        liked: false,
        date: date.toISOString(),
        aspectRatio: 4 / 3
      });
    }
    return images;
  }

  /* ---- Initialize the gallery ---- */
  function init() {
    connectionType = Utils.getConnectionType();
    dims = Utils.getOptimalDimensions(connectionType);
    allImages = generateImages(100);
    filteredImages = [...allImages];
    renderedCount = 0;
    allLoaded = false;

    showProgressBar();
    renderGallery().then(() => {
      finishProgressBar();
      updateStats();
      setupInfiniteScroll();
      setupLazyLoading();
      preloadNextBatch();
    });
    setupGridDelegation();
  }

  /* ---- Delegated click handler on the grid ---- */
  function setupGridDelegation() {
    const grid = document.getElementById('gallery-grid');
    grid.addEventListener('click', (e) => {
      const item = e.target.closest('.gallery-item');
      if (!item) return;
      if (e.target.closest('.fav-btn') || e.target.closest('.view-btn')) return;
      const id = item.dataset.imageId;
      const image = filteredImages.find(img => img.id === id);
      if (image) openLightbox(image);
    });
  }

  /* ---- Render a batch of images (async for performance) ---- */
  function renderGallery() {
    return new Promise((resolve) => {
      const grid = document.getElementById('gallery-grid');
      const batch = filteredImages.slice(renderedCount, renderedCount + getItemsPerPage());

      if (batch.length === 0 && renderedCount === 0) {
        showEmptyState(grid);
        resolve();
        return;
      }

      /* Use requestAnimationFrame for smooth UI */
      requestAnimationFrame(() => {
        const fragment = document.createDocumentFragment();

        batch.forEach((image, index) => {
          const item = createGalleryItem(image, renderedCount + index);
          fragment.appendChild(item);
        });

        grid.appendChild(fragment);
        renderedCount += batch.length;

        if (renderedCount >= filteredImages.length) {
          allLoaded = true;
        }

        updateStats();
        resolve();
      });
    });
  }

  /* ---- Create a single gallery card ---- */
  function createGalleryItem(image, index) {
    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.setAttribute('role', 'listitem');
    item.dataset.id = image.id;
    item.dataset.index = index;
    item.style.animationDelay = `${(index % getItemsPerPage()) * 0.05}s`;

    const isFav = Favorites ? Favorites.isFavorite(image.id) : false;
    const favClass = isFav ? 'favorited' : '';
    const blurPlaceholder = Utils.generateBlurPlaceholder(image.category);

    item.innerHTML = `
      <article class="image-card">
        <div class="image-card__image-wrapper" style="background:${Utils.getPlaceholderGradient(image.category)}">
          <img
            class="image-card__image lazy"
            data-src="${image.thumbUrl}"
            src="${blurPlaceholder}"
            alt="${Utils.sanitize(image.title)}"
            loading="lazy"
            width="${image.width}"
            height="${image.height}"
          >
          <img class="image-card__placeholder" src="${blurPlaceholder}" alt="" aria-hidden="true">
          <div class="image-card__overlay">
            <div class="image-card__overlay-actions">
              <button class="image-card__overlay-btn fav-btn ${favClass}" data-id="${image.id}" aria-label="${isFav ? 'Remove from' : 'Add to'} favorites">
                <span aria-hidden="true">${isFav ? '&#11088;' : '&#9734;'}</span>
              </button>
              <button class="image-card__overlay-btn view-btn" data-id="${image.id}" aria-label="View image">
                <span aria-hidden="true">&#128065;</span>
              </button>
            </div>
          </div>
        </div>
        <div class="image-card__info">
          <span class="image-card__title">${Utils.sanitize(image.title)}</span>
          <div class="image-card__meta">
            <span class="image-card__likes">
              <span class="icon ${image.liked ? 'liked' : ''}" aria-hidden="true">&#9829;</span>
              ${Utils.formatCount(image.likes)}
            </span>
            <span class="image-card__category">${image.category}</span>
          </div>
        </div>
      </article>
    `;

    item.dataset.imageId = image.id;

    const favBtn = item.querySelector('.fav-btn');
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavoriteFromCard(image, favBtn);
    });

    item.querySelector('.view-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      openLightbox(image);
    });

    item.addEventListener('mousemove', (e) => {
      const rect = item.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      item.style.setProperty('--mouse-x', x + '%');
      item.style.setProperty('--mouse-y', y + '%');
    });

    return item;
  }

  /* ---- Toggle favorite from the card button ---- */
  function toggleFavoriteFromCard(image, btn) {
    const isFav = Favorites.toggleFavorite(image);
    btn.classList.toggle('favorited', isFav);
    btn.querySelector('span').innerHTML = isFav ? '&#11088;' : '&#9734;';
    btn.setAttribute('aria-label', isFav ? 'Remove from favorites' : 'Add to favorites');
    Favorites.updateUI();
    Favorites.updateBadge();
  }

  /* ---- Open lightbox for a given image ---- */
  function openLightbox(image) {
    if (Lightbox) {
      const idx = filteredImages.findIndex(img => img.id === image.id);
      Lightbox.open(filteredImages, idx >= 0 ? idx : 0);
    }
  }

  /* ---- Empty state ---- */
  function showEmptyState(grid) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon" aria-hidden="true">&#128270;</div>
        <h2 class="empty-state__title">No images found</h2>
        <p class="empty-state__text">Try adjusting your search or filter to find what you're looking for.</p>
      </div>
    `;
  }

  /* ---- Update stats ---- */
  function updateStats() {
    const visible = document.getElementById('visible-count');
    const total = document.getElementById('total-count');
    if (visible) visible.textContent = filteredImages.length;
    if (total) total.textContent = allImages.length;

    const statsEl = document.querySelector('.gallery-stats');
    if (statsEl) {
      statsEl.style.display = filteredImages.length === 0 ? 'none' : '';
    }
  }

  /* ---- Update chip counts ---- */
  function updateChipCounts() {
    document.querySelectorAll('.filter-chip').forEach(chip => {
      const filter = chip.dataset.filter;
      const count = filter === 'all'
        ? allImages.length
        : allImages.filter(img => img.category === filter).length;
      const countEl = chip.querySelector('.chip-count');
      if (countEl) countEl.textContent = count;
    });
  }

  /* ---- Refresh the gallery after filtering/sorting ---- */
  function refresh(filtered, reset = true) {
    filteredImages = filtered;
    const grid = document.getElementById('gallery-grid');

    if (reset) {
      grid.innerHTML = '';
      renderedCount = 0;
      allLoaded = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showProgressBar();
    }

    renderGallery().then(() => {
      finishProgressBar();
      updateStats();
      updateChipCounts();

      if (lazyObserver) {
        lazyObserver.disconnect();
        setupLazyLoading();
      }
      preloadNextBatch();
    });
  }

  /* ==================================================================
     Progress Bar
     ================================================================== */
  function showProgressBar() {
    let bar = document.getElementById('loading-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'loading-bar';
      bar.className = 'loading-bar';
      bar.innerHTML = '<div class="loading-bar__fill" id="loading-bar-fill"></div>';
      document.body.appendChild(bar);
    }
    bar.classList.remove('loading-bar--done');
    const fill = document.getElementById('loading-bar-fill');
    if (fill) fill.style.width = '30%';
  }

  function finishProgressBar() {
    const fill = document.getElementById('loading-bar-fill');
    const bar = document.getElementById('loading-bar');
    if (fill) fill.style.width = '100%';
    if (bar) {
      setTimeout(() => bar.classList.add('loading-bar--done'), 400);
      setTimeout(() => { if (bar) bar.remove(); }, 1500);
    }
  }

  /* ==================================================================
     Infinite Scroll via Intersection Observer
     ================================================================== */
  function setupInfiniteScroll() {
    const sentinel = document.getElementById('scroll-sentinel');
    if (!sentinel) return;
    if (sentinelObserver) sentinelObserver.disconnect();

    sentinelObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !isLoading && !allLoaded) {
          loadMore();
        }
      });
    }, { rootMargin: `${SCROLL_THRESHOLD}px` });

    sentinelObserver.observe(sentinel);
  }

  function loadMore() {
    if (isLoading || allLoaded) return;
    isLoading = true;

    const spinner = document.getElementById('loading-spinner');
    if (spinner) spinner.classList.remove('loading-spinner--hidden');

    renderGallery().then(() => {
      isLoading = false;
      if (spinner && allLoaded) spinner.classList.add('loading-spinner--hidden');
      setupLazyLoading();
      preloadNextBatch();
    });
  }

  /* ==================================================================
     Lazy Loading via Intersection Observer
     ================================================================== */
  function setupLazyLoading() {
    const lazyImages = document.querySelectorAll('.image-card__image.lazy:not(.loaded)');
    if (lazyObserver) lazyObserver.disconnect();

    lazyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          loadImage(img);
          lazyObserver.unobserve(img);
        }
      });
    }, {
      rootMargin: `${connectionType === 'slow' ? '400px' : '200px'} 0px`,
      threshold: 0.01
    });

    lazyImages.forEach(img => lazyObserver.observe(img));
  }

  function loadImage(img) {
    const src = img.dataset.src;
    if (!src) return;

    const temp = new Image();
    temp.onload = () => {
      img.src = src;
      img.classList.remove('lazy');
      img.classList.add('loaded');
      /* Update progress bar on each image loaded */
      advanceProgressBar();
    };
    temp.onerror = () => {
      img.classList.remove('lazy');
      img.classList.add('loaded');
      img.src = `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect fill="#333" width="400" height="300"/><text x="200" y="150" fill="#666" text-anchor="middle" font-family="sans-serif" font-size="16">Failed to load</text></svg>`
      )}`;
    };
    temp.src = src;
  }

  function advanceProgressBar() {
    const fill = document.getElementById('loading-bar-fill');
    if (!fill || fill.style.width === '100%') return;
    const current = parseFloat(fill.style.width) || 30;
    if (current < 90) {
      fill.style.width = Math.min(current + Math.random() * 8 + 2, 90) + '%';
    }
  }

  /* ==================================================================
     Preload images in the next batch before they enter the viewport
     ================================================================== */
  function preloadNextBatch() {
    const start = renderedCount + getItemsPerPage();
    const end = Math.min(start + getItemsPerPage() * PRELOAD_AHEAD, filteredImages.length);
    const urls = [];

    for (let i = start; i < end; i++) {
      if (filteredImages[i]) {
        urls.push(filteredImages[i].thumbUrl);
      }
    }

    if (urls.length > 0 && connectionType !== 'slow') {
      Utils.preloadImages(urls, connectionType === 'medium' ? 2 : 4);
    }
  }

  /* ---- Public API ---- */
  function getFilteredImages() {
    return filteredImages;
  }

  function getAllImages() {
    return allImages;
  }

  function updateLikeCount(imageId, increment) {
    const image = allImages.find(img => img.id === imageId);
    if (image) {
      if (increment) {
        image.likes += 1;
        image.liked = true;
      } else {
        image.likes = Math.max(0, image.likes - 1);
        image.liked = false;
      }
    }
    updateStats();
  }

  function getConnectionInfo() {
    return { type: connectionType, dims };
  }

  return {
    init, refresh, getFilteredImages, getAllImages,
    updateLikeCount, updateChipCounts, updateStats, getConnectionInfo
  };
})();
