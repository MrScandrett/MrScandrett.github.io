/* ============================================================================
   USGS OFFICIAL DIAGRAM (Pan vs Lightbox fixed + Field Key)
   ============================================================================ */

function initUsgsDiagram() {
    const viewport = document.getElementById('usgs-diagram-viewport');
    const wrapper = document.getElementById('usgs-diagram-wrapper');
    const img = document.getElementById('usgs-diagram-img');
    const loading = document.getElementById('usgs-diagram-loading');
    const zoomLevelEl = document.getElementById('usgs-zoom-level');
    const zoomOutBtn = document.getElementById('usgs-zoom-out-btn');
    const zoomResetBtn = document.getElementById('usgs-zoom-reset-btn');
    const langBtn = document.getElementById('usgs-lang-toggle-btn');
    const lightboxBtn = document.getElementById('usgs-lightbox-btn');
    if (!viewport || !wrapper || !img) return;

    const DIAGRAM_SOURCES = {
        en: {
            src: 'https://labs.waterdata.usgs.gov/visualizations/images/USGS_WaterCycle_English_ONLINE.webp',
            alt: 'Illustrated diagram of the water cycle showing the major pools and fluxes of water on Earth, published by the U.S. Geological Survey.'
        },
        es: {
            src: 'https://labs.waterdata.usgs.gov/visualizations/images/USGS_WaterCycle_Spanish_ONLINE.webp',
            alt: 'Diagrama ilustrado del ciclo del agua que muestra los principales reservorios y flujos de agua en la Tierra, publicado por el Servicio Geologico de los Estados Unidos.'
        }
    };
    const MIN_ZOOM = 1;
    const MAX_ZOOM = 5;
    const ZOOM_STEP = 0.4;

    const state = { zoom: 1, panX: 0, panY: 0, lang: 'en', loadedFull: false };
    let dragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragDistance = 0;
    let suppressClick = false;

    function applyTransform() {
        wrapper.style.transform = `translate(${state.panX}px, ${state.panY}px) scale(${state.zoom})`;
        if (zoomLevelEl) zoomLevelEl.textContent = `${Math.round(state.zoom * 100)}%`;
        if (zoomOutBtn) zoomOutBtn.disabled = state.zoom <= MIN_ZOOM;
        if (zoomResetBtn) zoomResetBtn.disabled = state.zoom <= MIN_ZOOM;
    }

    function clampPan() {
        const container = viewport.getBoundingClientRect();
        const scaledWidth = wrapper.offsetWidth * state.zoom;
        const scaledHeight = wrapper.offsetHeight * state.zoom;
        const maxX = Math.max((scaledWidth - container.width) / 2, 0);
        const maxY = Math.max((scaledHeight - container.height) / 2, 0);
        state.panX = Math.max(Math.min(state.panX, maxX), -maxX);
        state.panY = Math.max(Math.min(state.panY, maxY), -maxY);
    }

    function setZoom(nextZoom) {
        state.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
        if (state.zoom === MIN_ZOOM) {
            state.panX = 0;
            state.panY = 0;
        }
        clampPan();
        applyTransform();
    }

    function resetView() {
        state.zoom = MIN_ZOOM;
        state.panX = 0;
        state.panY = 0;
        applyTransform();
    }

    const fullResolutionBtn = document.getElementById('usgs-load-full-btn');

    function loadFullResolution(lang) {
        const target = DIAGRAM_SOURCES[lang];
        loading.textContent = 'Loading high-resolution diagram…';
        loading.hidden = false;
        if (fullResolutionBtn) {
            fullResolutionBtn.disabled = true;
            fullResolutionBtn.textContent = 'Loading…';
        }
        const probe = new Image();
        probe.onload = () => {
            img.src = target.src;
            img.alt = target.alt;
            state.loadedFull = true;
            loading.hidden = true;
            if (fullResolutionBtn) {
                fullResolutionBtn.disabled = false;
                fullResolutionBtn.textContent = 'Full Resolution Loaded';
            }
        };
        probe.onerror = () => {
            loading.hidden = true;
            if (fullResolutionBtn) {
                fullResolutionBtn.disabled = false;
                fullResolutionBtn.textContent = 'Try Full Resolution Again';
            }
        };
        probe.src = target.src;
    }

    document.getElementById('usgs-zoom-in-btn')?.addEventListener('click', () => setZoom(state.zoom + ZOOM_STEP));
    zoomOutBtn?.addEventListener('click', () => setZoom(state.zoom - ZOOM_STEP));
    zoomResetBtn?.addEventListener('click', resetView);
    lightboxBtn?.addEventListener('click', () => img.click());

    fullResolutionBtn?.addEventListener('click', () => {
        loadFullResolution(state.lang);
    });

    langBtn?.addEventListener('click', () => {
        state.lang = state.lang === 'en' ? 'es' : 'en';
        langBtn.textContent = state.lang === 'en' ? 'Español' : 'English';
        langBtn.setAttribute('aria-pressed', String(state.lang === 'es'));
        loadFullResolution(state.lang);
    });

    const descriptionBtn = document.getElementById('usgs-description-btn');
    const descriptionPanel = document.getElementById('usgs-description-panel');
    descriptionBtn?.addEventListener('click', () => {
        const isOpen = !descriptionPanel.hidden;
        descriptionPanel.hidden = isOpen;
        descriptionBtn.setAttribute('aria-expanded', String(!isOpen));
        descriptionBtn.textContent = isOpen ? 'Read the Official USGS Description' : 'Hide USGS Description';
    });

    viewport.addEventListener('wheel', (event) => {
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
        setZoom(state.zoom + delta);
    }, { passive: false });

    wrapper.addEventListener('pointerdown', (event) => {
        if (event.pointerType !== 'mouse' || event.button !== 0 || state.zoom <= MIN_ZOOM) return;
        dragging = true;
        dragDistance = 0;
        suppressClick = false;
        wrapper.classList.add('is-dragging');
        dragStartX = event.clientX - state.panX;
        dragStartY = event.clientY - state.panY;
        wrapper.setPointerCapture(event.pointerId);
    });

    wrapper.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        const nextX = event.clientX - dragStartX;
        const nextY = event.clientY - dragStartY;
        dragDistance += Math.hypot(nextX - state.panX, nextY - state.panY);
        if (dragDistance > 5) suppressClick = true;
        state.panX = nextX;
        state.panY = nextY;
        clampPan();
        applyTransform();
    });

    function stopDragging() {
        dragging = false;
        wrapper.classList.remove('is-dragging');
    }
    wrapper.addEventListener('pointerup', stopDragging);
    wrapper.addEventListener('pointercancel', stopDragging);
    wrapper.addEventListener('dragstart', (event) => event.preventDefault());

    wrapper.addEventListener('click', (event) => {
        if (suppressClick) {
            event.preventDefault();
            event.stopPropagation();
            suppressClick = false;
        }
    }, true);

    let pinchStartDistance = null;
    let pinchStartZoom = state.zoom;
    let touchDragStart = null;

    function touchDistance(touches) {
        const dx = touches[0].clientX - touches[1].clientX;
        const dy = touches[0].clientY - touches[1].clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    wrapper.addEventListener('touchstart', (event) => {
        if (event.touches.length === 2) {
            pinchStartDistance = touchDistance(event.touches);
            pinchStartZoom = state.zoom;
        } else if (event.touches.length === 1 && state.zoom > MIN_ZOOM) {
            touchDragStart = {
                x: event.touches[0].clientX - state.panX,
                y: event.touches[0].clientY - state.panY
            };
        }
    }, { passive: true });

    wrapper.addEventListener('touchmove', (event) => {
        if (event.touches.length === 2 && pinchStartDistance) {
            event.preventDefault();
            const scaleChange = touchDistance(event.touches) / pinchStartDistance;
            setZoom(pinchStartZoom * scaleChange);
        } else if (event.touches.length === 1 && touchDragStart) {
            suppressClick = true;
            state.panX = event.touches[0].clientX - touchDragStart.x;
            state.panY = event.touches[0].clientY - touchDragStart.y;
            clampPan();
            applyTransform();
        }
    }, { passive: false });

    wrapper.addEventListener('touchend', () => {
        pinchStartDistance = null;
        touchDragStart = null;
    });

    // USGS Pools & Fluxes Field Key Tabs
    const keyCopy = {
        pools: '<strong>Pools store water:</strong> Oceans (96.5% of all water), ice sheets &amp; glaciers, snowpack, permafrost, groundwater aquifers, soil moisture, freshwater &amp; saline lakes, wetlands, rivers, living organisms, and atmospheric moisture.',
        fluxes: '<strong>Fluxes move water between pools:</strong> Evaporation, evapotranspiration, atmospheric transport, precipitation, snowmelt, surface runoff, streamflow, infiltration, groundwater recharge, and natural discharge at springs and coasts.',
        human: '<strong>Human interactions:</strong> Dams and artificial reservoirs alter river timing; irrigation, municipal supply, and industrial cooling withdraw surface and groundwater; urban pavement increases fast runoff and agricultural/industrial discharge affects water quality.'
    };
    const keyTabs = Array.from(document.querySelectorAll('.usgs-key-tab'));
    const keyBody = document.getElementById('usgs-key-body');
    function selectKey(key) {
        keyTabs.forEach((tab) => {
            const active = tab.dataset.usgsKey === key;
            tab.classList.toggle('is-active', active);
            tab.setAttribute('aria-selected', String(active));
        });
        if (keyBody) keyBody.innerHTML = keyCopy[key] || keyCopy.pools;
    }
    keyTabs.forEach((tab) => tab.addEventListener('click', () => selectKey(tab.dataset.usgsKey)));
    selectKey('pools');

    applyTransform();
}

export { initUsgsDiagram };
