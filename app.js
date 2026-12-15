(() => {
  const VALID_TABS = ['accueil', 'projets', 'playlist'];
  const tabButtons = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));
  const tabPanels = new Map(
    VALID_TABS.map((name) => [name, document.getElementById(`panel-${name}`)])
  );
  const audioEl = document.getElementById('audio-soir-automne');
  const miniPlayerBtn = document.getElementById('mini-player-pill');
  const spectrogramDialog = document.getElementById('spectrogram-dialog');
  const openSpectrogramBtn = document.getElementById('open-spectrogram-btn');
  const closeSpectrogramBtn = document.getElementById('close-spectrogram-btn');

  let activeTab = 'accueil';

  function updateMiniPlayer() {
    if (!audioEl || !miniPlayerBtn) return;
    const isPlaying = !audioEl.paused && !audioEl.ended;
    miniPlayerBtn.hidden = !(isPlaying && activeTab !== 'accueil');
  }

  function activateTab(tabName, options = {}) {
    const targetTab = VALID_TABS.includes(tabName) ? tabName : 'accueil';
    const { updateHash = true, scrollTop = true, scrollTargetId = null } = options;

    activeTab = targetTab;

    tabButtons.forEach((btn) => {
      const isSelected = btn.dataset.tab === targetTab;
      btn.setAttribute('aria-selected', String(isSelected));
      btn.tabIndex = isSelected ? 0 : -1;
    });

    tabPanels.forEach((panel, name) => {
      if (!panel) return;
      const isSelected = name === targetTab;
      panel.hidden = !isSelected;
      panel.classList.toggle('is-active', isSelected);
    });

    if (updateHash) {
      const desiredHash = `#${targetTab}`;
      if (window.location.hash !== desiredHash) {
        history.replaceState(null, '', desiredHash);
      }
    }

    updateMiniPlayer();

    if (scrollTargetId) {
      const targetEl = document.getElementById(scrollTargetId);
      if (targetEl) {
        requestAnimationFrame(() => {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        return;
      }
    }

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function getTabFromHash() {
    const raw = window.location.hash.replace(/^#/, '').toLowerCase();
    if (VALID_TABS.includes(raw)) return raw;
    if (raw === 'soir-d-automne' || raw === 'spectrogramme') return 'accueil';
    if (raw === 'collection-3d') return 'projets';
    return 'accueil';
  }

  // Tab bar clicks and keyboard navigation
  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => {
      activateTab(btn.dataset.tab);
    });

    btn.addEventListener('keydown', (event) => {
      let nextIndex = null;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabButtons.length;
      if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabButtons.length) % tabButtons.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = tabButtons.length - 1;

      if (nextIndex !== null) {
        event.preventDefault();
        const nextBtn = tabButtons[nextIndex];
        nextBtn.focus();
        activateTab(nextBtn.dataset.tab);
      }
    });
  });

  // Cross-tab internal links & buttons
  document.querySelectorAll('[data-tab-link]').forEach((el) => {
    el.addEventListener('click', (event) => {
      const targetTab = el.getAttribute('data-tab-link');
      const scrollTargetId = el.getAttribute('data-scroll-target');
      if (!targetTab) return;
      event.preventDefault();
      activateTab(targetTab, {
        updateHash: true,
        scrollTop: !scrollTargetId,
        scrollTargetId,
      });
    });
  });

  // Keep audio mini-pill in sync across tabs
  if (audioEl && miniPlayerBtn) {
    ['play', 'pause', 'ended'].forEach((evt) => {
      audioEl.addEventListener(evt, updateMiniPlayer);
    });

    miniPlayerBtn.addEventListener('click', () => {
      if (!audioEl.paused) {
        audioEl.pause();
      } else {
        audioEl.play().catch(() => {});
      }
      updateMiniPlayer();
    });
  }

  // Spectrogram lightbox
  if (spectrogramDialog && openSpectrogramBtn && closeSpectrogramBtn) {
    openSpectrogramBtn.addEventListener('click', () => {
      if (typeof spectrogramDialog.showModal === 'function') {
        spectrogramDialog.showModal();
      }
    });

    closeSpectrogramBtn.addEventListener('click', () => {
      spectrogramDialog.close();
    });

    spectrogramDialog.addEventListener('click', (event) => {
      if (event.target === spectrogramDialog) {
        spectrogramDialog.close();
      }
    });
  }

  // Browser hash navigation support
  window.addEventListener('hashchange', () => {
    const raw = window.location.hash.replace(/^#/, '').toLowerCase();
    const scrollTargetId =
      raw === 'soir-d-automne' || raw === 'spectrogramme' || raw === 'collection-3d' ? raw : null;
    activateTab(getTabFromHash(), {
      updateHash: false,
      scrollTop: !scrollTargetId,
      scrollTargetId,
    });
  });

  // Initial state from URL hash
  const initialHash = window.location.hash.replace(/^#/, '').toLowerCase();
  const initialScrollTarget =
    initialHash === 'soir-d-automne' || initialHash === 'spectrogramme' || initialHash === 'collection-3d'
      ? initialHash
      : null;
  activateTab(getTabFromHash(), {
    updateHash: false,
    scrollTop: false,
    scrollTargetId: initialScrollTarget,
  });
})();
