(() => {
  const ready = new WeakSet();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let viewer, viewing, returnFocus;

  function openViewer(gallery, index, trigger) {
    if (!viewer) {
      viewer = document.createElement('dialog');
      viewer.className = 'image-viewer';
      viewer.setAttribute('aria-label', 'Image viewer');
      viewer.innerHTML = '<header><span class="gallery-count"></span><div class="viewer-actions"><button type="button" data-prev aria-label="Previous image">←</button><button type="button" data-next aria-label="Next image">→</button><button type="button" data-close aria-label="Close image viewer">✕</button></div></header><img alt=""><p></p>';
      document.body.append(viewer);
      viewer.querySelector('[data-close]').onclick = () => viewer.close();
      viewer.querySelector('[data-prev]').onclick = () => showViewer(viewing.index - 1);
      viewer.querySelector('[data-next]').onclick = () => showViewer(viewing.index + 1);
      viewer.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault(); showViewer(viewing.index + (event.key === 'ArrowRight' ? 1 : -1));
        }
      });
      viewer.addEventListener('click', event => { if (event.target === viewer) { const r = viewer.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) viewer.close(); } });
      viewer.addEventListener('close', () => { document.documentElement.style.overflow = ''; returnFocus?.focus({ preventScroll: true }); });
    }
    viewing = { gallery, index };
    returnFocus = trigger;
    showViewer(index);
    viewer.showModal();
    document.documentElement.style.overflow = 'hidden';
  }
  function showViewer(index) {
    const slides = [...viewing.gallery.querySelectorAll('.gallery-slide')];
    viewing.index = Math.max(0, Math.min(index, slides.length - 1));
    const slide = slides[viewing.index];
    const source = slide.querySelector('img');
    const image = viewer.querySelector('img');
    image.src = source.src; image.alt = source.alt;
    image.style.imageRendering = viewing.gallery.classList.contains('small-renders') ? 'pixelated' : 'auto';
    viewer.querySelector('p').textContent = slide.querySelector('figcaption').textContent;
    viewer.querySelector('.gallery-count').textContent = `${viewing.index + 1} / ${slides.length}`;
    viewer.querySelector('[data-prev]').disabled = viewing.index === 0;
    viewer.querySelector('[data-next]').disabled = viewing.index === slides.length - 1;
  }
  function init() {
    document.querySelectorAll('.work-gallery').forEach(gallery => {
      if (gallery.closest('x-dc') || ready.has(gallery)) return;
      ready.add(gallery);
      const viewport = gallery.querySelector('.gallery-viewport');
      const slides = [...viewport.querySelectorAll('.gallery-slide')];
      let current = 0;
      const tools = document.createElement('div');
      tools.className = 'gallery-tools';
      tools.innerHTML = '<button type="button" aria-label="Previous image">←</button><span class="gallery-count" aria-live="polite"></span><button type="button" aria-label="Next image">→</button><span class="gallery-hint">Click image to enlarge</span>';
      const [previous, next] = tools.querySelectorAll('button');
      const thumbs = document.createElement('div');
      thumbs.className = 'gallery-thumbs';
      thumbs.setAttribute('aria-label', 'Choose an image');
      const select = index => viewport.scrollTo({ left: viewport.clientWidth * Math.max(0, Math.min(index, slides.length - 1)), behavior: reduced.matches ? 'instant' : 'smooth' });
      slides.forEach((slide, index) => {
        const image = slide.querySelector('img');
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', `View image ${index + 1}: ${image.alt}`);
        const thumbnail = document.createElement('img'); thumbnail.src = image.src; thumbnail.alt = ''; thumbnail.loading = 'lazy';
        button.append(thumbnail); button.onclick = () => select(index); thumbs.append(button);
        slide.querySelector('a').addEventListener('click', event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault(); openViewer(gallery, index, event.currentTarget);
        });
      });
      function sync() {
        current = Math.max(0, Math.min(slides.length - 1, Math.round(viewport.scrollLeft / Math.max(1, viewport.clientWidth))));
        tools.querySelector('.gallery-count').textContent = `${current + 1} / ${slides.length}`;
        previous.disabled = current === 0; next.disabled = current === slides.length - 1;
        [...thumbs.children].forEach((button, i) => button.setAttribute('aria-pressed', String(i === current)));
      }
      previous.onclick = () => select(current - 1); next.onclick = () => select(current + 1);
      let pending = false;
      viewport.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(() => { sync(); pending = false; }); } }, { passive: true });
      viewport.tabIndex = 0;
      viewport.setAttribute('role', 'region'); viewport.setAttribute('aria-label', gallery.getAttribute('aria-label') || 'Image gallery');
      viewport.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); select(current + (event.key === 'ArrowRight' ? 1 : -1)); }
      });
      new ResizeObserver(() => { viewport.scrollTo({ left: current * viewport.clientWidth, behavior: 'instant' }); sync(); }).observe(viewport);
      gallery.append(tools, thumbs); sync();
    });
  }
  init();
  new MutationObserver(init).observe(document.body, { childList: true, subtree: true });
})();
