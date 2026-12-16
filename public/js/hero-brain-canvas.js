

(function () {
  'use strict';

  function detectGPUTier() {
    try {
      const probe = document.createElement('canvas');
      probe.width = 1; probe.height = 1;
      const gl = probe.getContext('webgl', { powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false })
             || probe.getContext('experimental-webgl', { powerPreference: 'high-performance' });
      if (!gl) return { tier: 'cpu', renderer: 'No WebGL', vendor: '' };

      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      let renderer = 'Unknown GPU', vendor = '';
      if (dbg) {
        renderer = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || 'Unknown';
        vendor   = gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL)   || '';
      }

      const rLow = renderer.toLowerCase();
      const isSoftware = /swiftshader|softpipe|llvmpipe|mesa offscreen|microsoft basic/i.test(rLow);
      const isIntegrated = /intel|uhd|hd graphics|iris|radeon vega|apple m[0-9]/i.test(rLow)
                        && !/rtx|gtx|rx [0-9]/i.test(rLow);

      const loseCtx = gl.getExtension('WEBGL_lose_context');
      if (loseCtx) loseCtx.loseContext();

      let tier = 'dedicated';
      if (isSoftware) tier = 'cpu';
      else if (isIntegrated) tier = 'igpu';

      return { tier, renderer, vendor };
    } catch (_) {
      return { tier: 'cpu', renderer: 'Detection error', vendor: '' };
    }
  }

  function supportsOffscreenWorker() {
    return (
      typeof OffscreenCanvas !== 'undefined' &&
      typeof Worker !== 'undefined' &&
      typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function'
    );
  }

  let tooltipEl, tooltipTitleEl, tooltipTagEl, tooltipDescEl;
  let tipLerpX = 0, tipLerpY = 0;
  let currentRegionKey = null;
  let isHovering = false;
  let lastMouseX = 0, lastMouseY = 0;

  const BRAIN_REGIONS = {
    frontal:     { name: 'Lobus Frontal',              tag: 'Korteks Prefrontal',    desc: 'Fungsi eksekutif, penalaran logis, pengambilan keputusan, & memori kerja.' },
    parietal:    { name: 'Lobus Parietal',             tag: 'Korteks Somatosensori', desc: 'Integrasi persepsi sensorik, orientasi visuospasial, & kalkulasi kognitif.' },
    temporal:    { name: 'Lobus Temporal & Hipokampus',tag: 'Biomarker Alzheimer',   desc: 'Konsolidasi memori jangka panjang, pemahaman bahasa, & formasi ingatan baru.' },
    occipital:   { name: 'Lobus Oksipital',            tag: 'Korteks Visual',        desc: 'Pemrosesan persepsi visual primer, pengenalan bentuk, & analisis pola ruang.' },
    cerebellum:  { name: 'Serebelum (Otak Kecil)',     tag: 'Koordinasi Motorik',    desc: 'Presisi gerak motorik halus, keseimbangan postur, & kontrol kinetik.' },
    brainstem:   { name: 'Batang Otak (Brainstem)',    tag: 'Pusat Otonom',          desc: 'Pusat transmisi saraf kranial, regulasi respirasi otonom, & kesadaran vital.' }
  };

  function cacheTooltipDOM(canvas) {
    tooltipEl      = document.getElementById('brain-tooltip');
    tooltipTitleEl = document.getElementById('bt-title');
    tooltipTagEl   = document.getElementById('bt-tag');
    tooltipDescEl  = document.getElementById('bt-desc');

    function tooltipLoop() {
      requestAnimationFrame(tooltipLoop);
      if (!tooltipEl) return;
      if (currentRegionKey && isHovering && BRAIN_REGIONS[currentRegionKey]) {
        const reg = BRAIN_REGIONS[currentRegionKey];
        if (!tooltipEl.dataset.region || tooltipEl.dataset.region !== currentRegionKey) {
          tooltipEl.dataset.region = currentRegionKey;
          if (tooltipTitleEl) tooltipTitleEl.textContent = reg.name;
          if (tooltipTagEl)   tooltipTagEl.textContent   = reg.tag;
          if (tooltipDescEl)  tooltipDescEl.textContent  = reg.desc;
        }

        const heroRight = canvas ? canvas.parentElement : null;
        if (heroRight) {
          const hrRect  = heroRight.getBoundingClientRect();
          const cRect   = canvas.getBoundingClientRect();
          const offX    = cRect.left - hrRect.left;
          const offY    = cRect.top  - hrRect.top;
          const tipW    = tooltipEl.offsetWidth  || 310;
          const tipH    = tooltipEl.offsetHeight || 75;
          const curX    = offX + lastMouseX;
          const curY    = offY + lastMouseY;
          let targetX   = curX + 22;
          if (targetX + tipW > hrRect.width  - 12) targetX = curX - tipW - 16;
          let targetY   = curY - 48;
          if (targetY < 12) targetY = curY + 24;
          targetX = Math.max(8, Math.min(hrRect.width  - tipW - 8, targetX));
          targetY = Math.max(8, Math.min(hrRect.height - tipH - 8, targetY));

          if (!tooltipEl.classList.contains('active')) {
            tipLerpX = targetX; tipLerpY = targetY;
            tooltipEl.classList.add('active');
          } else {
            tipLerpX += (targetX - tipLerpX) * 0.18;
            tipLerpY += (targetY - tipLerpY) * 0.18;
          }
          tooltipEl.style.transform = `translate3d(${Math.round(tipLerpX)}px,${Math.round(tipLerpY)}px,0)`;
        }
      } else {
        tooltipEl.classList.remove('active');
      }
    }
    requestAnimationFrame(tooltipLoop);
  }

  function launchWorkerPath(canvas, gpuTier) {
    const worker = new Worker('/js/brain-canvas-worker.js');

    const offscreen = canvas.transferControlToOffscreen();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = rect.width, h = rect.height;

    worker.postMessage({
      type: 'init',
      canvas: offscreen,
      dpr,
      width: w,
      height: h,
      dark: document.documentElement.getAttribute('data-theme') === 'dark'
    }, [offscreen]);

    worker.onmessage = (e) => {
      if (e.data.type === 'region') {
        currentRegionKey = e.data.key;
        if (!currentRegionKey && tooltipEl) tooltipEl.classList.remove('active');
      }
    };

    const ro = new ResizeObserver(() => {
      const r = canvas.getBoundingClientRect();
      const newDpr = Math.min(window.devicePixelRatio || 1, 2);
      worker.postMessage({ type: 'resize', width: r.width, height: r.height, dpr: newDpr });
    });
    ro.observe(canvas);

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      lastMouseX = e.clientX - r.left;
      lastMouseY = e.clientY - r.top;
      isHovering = true;
      worker.postMessage({ type: 'pointer', x: lastMouseX, y: lastMouseY, isHovered: true });
    });
    canvas.addEventListener('mouseleave', () => {
      isHovering = false;
      currentRegionKey = null;
      worker.postMessage({ type: 'pointer', x: -9999, y: -9999, isHovered: false });
      if (tooltipEl) tooltipEl.classList.remove('active');
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      worker.postMessage({ type: 'click', x: e.clientX - r.left, y: e.clientY - r.top });
    });
    canvas.addEventListener('touchstart', (e) => {
      if (!e.touches.length) return;
      const r = canvas.getBoundingClientRect();
      const t = e.touches[0];
      lastMouseX = t.clientX - r.left; lastMouseY = t.clientY - r.top;
      isHovering = true;
      worker.postMessage({ type: 'pointer', x: lastMouseX, y: lastMouseY, isHovered: true });
    }, { passive: true });
    canvas.addEventListener('touchmove', (e) => {
      if (!e.touches.length) return;
      const r = canvas.getBoundingClientRect();
      const t = e.touches[0];
      lastMouseX = t.clientX - r.left; lastMouseY = t.clientY - r.top;
      worker.postMessage({ type: 'pointer', x: lastMouseX, y: lastMouseY, isHovered: true });
    }, { passive: true });
    canvas.addEventListener('touchend', () => {
      setTimeout(() => {
        isHovering = false; currentRegionKey = null;
        worker.postMessage({ type: 'pointer', x: -9999, y: -9999, isHovered: false });
        if (tooltipEl) tooltipEl.classList.remove('active');
      }, 2400);
    });

    const io = new IntersectionObserver((entries) => {
      worker.postMessage({ type: 'visibility', visible: entries[0].isIntersecting });
    }, { threshold: 0.05 });
    io.observe(canvas);

    document.addEventListener('visibilitychange', () => {
      worker.postMessage({ type: 'visibility', visible: !document.hidden });
    });

    const themeObserver = new MutationObserver(() => {
      worker.postMessage({ type: 'theme', dark: document.documentElement.getAttribute('data-theme') === 'dark' });
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    console.log(`[Neura] Brain canvas v2.0 — GPU path: ${gpuTier.tier.toUpperCase()} | ${gpuTier.vendor} ${gpuTier.renderer}`);
  }

  function launchMainThreadPath(canvas, gpuTier) {

    
    const script = document.createElement('script');
    script.src = '/js/hero-brain-canvas-fallback.js?v=1.7';
    script.async = true;
    document.head.appendChild(script);
    console.log(`[Neura] Brain canvas v2.0 — CPU fallback path | ${gpuTier.renderer}`);
  }

  function init() {
    const canvas = document.getElementById('hero-brain-canvas');
    if (!canvas) return;

    
    canvas.style.transform = 'translateZ(0)';
    canvas.style.willChange = 'transform';

    const gpuTier = detectGPUTier();

    cacheTooltipDOM(canvas);

    if (supportsOffscreenWorker()) {
      launchWorkerPath(canvas, gpuTier);
    } else {
      launchMainThreadPath(canvas, gpuTier);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
