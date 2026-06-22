/* ==========================================================================
   filters.js — Category Filtering, Search, Sorting
   ========================================================================== */

const Filters = (() => {
  'use strict';

  let activeFilter = 'all';
  let searchQuery = '';
  let sortBy = 'default';

  /* ---- Initialize ---- */
  function init() {
    bindEvents();
    Gallery.updateChipCounts();
  }

  /* ---- Bind filter events ---- */
  function bindEvents() {
    const chips = document.querySelectorAll('.filter-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => setFilter(chip.dataset.filter));
    });

    const searchInput = document.getElementById('gallery-search');
    if (searchInput) {
      searchInput.addEventListener('input', Utils.debounce((e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        updateSearchClear();
        applyFilters();
        updateSearchStatus();
      }, 200));

      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          clearSearch();
        }
      });
    }

    const clearBtn = document.querySelector('.search-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', clearSearch);
    }

    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        sortBy = e.target.value;
        applyFilters();
      });
    }
  }

  /* ---- Set active filter ---- */
  function setFilter(filter) {
    activeFilter = filter;

    document.querySelectorAll('.filter-chip').forEach(chip => {
      const isActive = chip.dataset.filter === filter;
      chip.classList.toggle('active', isActive);
      chip.setAttribute('aria-pressed', isActive);
    });

    applyFilters();
  }

  /* ---- Clear search ---- */
  function clearSearch() {
    const searchInput = document.getElementById('gallery-search');
    if (searchInput) {
      searchInput.value = '';
      searchQuery = '';
      updateSearchClear();
      applyFilters();
      searchInput.focus();
    }
  }

  /* ---- Show/hide search clear button ---- */
  function updateSearchClear() {
    const clearBtn = document.querySelector('.search-clear');
    if (clearBtn) {
      clearBtn.classList.toggle('visible', searchQuery.length > 0);
    }
  }

  /* ---- Update search status for screen readers ---- */
  function updateSearchStatus() {
    const status = document.getElementById('search-status');
    const allImages = Gallery.getAllImages();
    const filtered = applyFilterLogic();

    if (status) {
      status.textContent = searchQuery
        ? `${filtered.length} of ${allImages.length} images shown`
        : '';
    }
  }

  /* ---- Apply all filters and refresh gallery ---- */
  function applyFilters() {
    const filtered = applyFilterLogic();
    const sorted = applySort(filtered);
    Gallery.refresh(sorted);
  }

  /* ---- Core filter logic ---- */
  function applyFilterLogic() {
    const allImages = Gallery.getAllImages();

    return allImages.filter(image => {
      if (activeFilter !== 'all' && image.category !== activeFilter) {
        return false;
      }

      if (searchQuery) {
        const titleMatch = image.title.toLowerCase().includes(searchQuery);
        const categoryMatch = image.category.toLowerCase().includes(searchQuery);
        if (!titleMatch && !categoryMatch) {
          return false;
        }
      }

      return true;
    });
  }

  /* ---- Sorting ---- */
  function applySort(images) {
    const sorted = [...images];

    switch (sortBy) {
      case 'name-asc':
        sorted.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case 'date-asc':
        sorted.sort((a, b) => new Date(a.date) - new Date(b.date));
        break;
      case 'date-desc':
        sorted.sort((a, b) => new Date(b.date) - new Date(a.date));
        break;
      case 'likes':
        sorted.sort((a, b) => b.likes - a.likes);
        break;
      default:
        break;
    }

    return sorted;
  }

  /* ---- Get current filter state ---- */
  function getState() {
    return { activeFilter, searchQuery, sortBy };
  }

  return { init, setFilter, clearSearch, applyFilters, getState };
})();
