# Pixora — Modern Image Gallery

A professional, feature-rich image gallery web application built with vanilla HTML5, CSS3, and JavaScript ES6+. Designed to showcase front-end development skills with a focus on performance, accessibility, and modern UI patterns.

## Features

### Core
- Masonry grid layout with responsive columns
- Lightbox viewer with zoom, pan, and navigation
- Keyboard controls (Arrow keys, Escape, Ctrl+K)
- Touch swipe support for mobile
- Image download with proper naming
- Fullscreen mode
- Lazy loading with Intersection Observer

### Filtering & Search
- Category filters with active counts
- Real-time search with debounced input
- Sort by name, date, and popularity
- Combined filter + search + sort logic

### UI/UX
- Glassmorphism design with backdrop blur
- Dark/light theme with system preference detection
- Smooth animations and transitions
- Fully responsive (mobile, tablet, desktop)
- Recently viewed image strip

### Advanced
- Infinite scroll pagination
- Favorites system with localStorage persistence
- Image like counter
- Share via native Web Share API
- Copy image link to clipboard

### Accessibility
- Semantic HTML5 landmarks
- ARIA attributes (roles, labels, live regions)
- Focus management with visible focus indicators
- Screen reader friendly status updates
- Reduced motion support

### Performance
- CSS-only masonry columns (no JS layout calculation)
- Debounced search input
- Virtualized rendering via pagination
- Lazy image loading
- Optimized DOM operations with DocumentFragment

## Project Structure

```
image-gallery/
├── index.html          # Main HTML document
├── css/
│   ├── base.css        # Reset, variables, theming, utilities
│   └── style.css       # All component styles & responsive
├── js/
│   ├── utils.js        # Debounce, storage, toast, helpers
│   ├── gallery.js      # Masonry grid, rendering, lazy load
│   ├── lightbox.js     # Viewer, zoom, swipe, keyboard
│   ├── filters.js      # Category, search, sort logic
│   ├── favorites.js    # Favorites drawer, recently viewed
│   └── app.js          # Entry point, theme, shortcuts
├── assets/             # Reserved for static assets
└── README.md           # This file
```

## Getting Started

No build tools or dependencies required. Open `index.html` in any modern browser.

```bash
# Clone or navigate to the project directory
cd image-gallery

# Serve locally (optional — any static server works)
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `←` / `→` | Previous / Next image (lightbox) |
| `Escape` | Close lightbox / favorites drawer |
| `+` / `-` | Zoom in / out (lightbox) |
| `F` | Toggle fullscreen (lightbox) |
| `Ctrl+K` / `Cmd+K` | Focus search bar |

## Browser Support

- Chrome 90+
- Firefox 90+
- Safari 15+
- Edge 90+

## License

MIT
