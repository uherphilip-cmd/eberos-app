'use strict';

(() => {
  // View preferences belong to this tab, separately for each character or NPC.
  const preferences = new Map();
  function rememberPath(key, open) {
    preferences.set(key, open);
    try { sessionStorage.setItem(key, String(open)); } catch {}
  }
  function pathIsOpen(key, fallback) {
    if (preferences.has(key)) return preferences.get(key);
    try {
      const stored = sessionStorage.getItem(key);
      if (stored !== null) return stored === 'true';
    } catch {}
    return fallback;
  }

  const renderPowerPath = renderPowerPathR5;
  renderPowerPathR5 = function (owner, counter) {
    const tile = renderPowerPath(owner, counter);
    const head = tile.querySelector('.fate-path-head-v175');
    const title = head.querySelector('strong');
    const label = title.textContent;
    const key = 'eberos.machtpfad.' + owner.id + '.' + counter;
    const body = el('div', {class: 'machtpfad-inhalt', id: uid()});
    const toggle = el('button', {type: 'button', class: 'machtpfad-schalter', 'aria-controls': body.id});
    title.replaceWith(toggle);
    toggle.append(title);
    while (head.nextSibling) body.append(head.nextSibling);
    tile.append(body);

    function display(open) {
      body.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', label + (open ? ' einklappen' : ' ausklappen'));
    }
    toggle.onclick = () => {
      const open = body.hidden;
      display(open);
      rememberPath(key, open);
    };
    display(pathIsOpen(key, true));
    return tile;
  };

  const renderCatalogPath = renderSynergyPathV1721R2;
  renderSynergyPathV1721R2 = function (owner, path) {
    const details = renderCatalogPath(owner, path);
    const key = 'eberos.synergiepfad.' + owner.id + '.' + path.id;
    let previous = pathIsOpen(key, details.open);
    details.open = previous;
    details.querySelector('summary').addEventListener('click',()=>rememberPath(key,!details.open));
    details.addEventListener('toggle', () => {
      if (!details.isConnected || details.open === previous) return;
      previous = details.open;
      rememberPath(key, previous);
    });
    return details;
  };

  document.head.append(el('style', {text: `
    .machtpfad-schalter {
      display: inline-flex; align-items: center; gap: .45rem; text-align: start;
      color: inherit; background: transparent; border-color: transparent; padding: .3rem .2rem;
    }
    .machtpfad-schalter::before { content: '▸'; }
    .machtpfad-schalter[aria-expanded="true"]::before { content: '▾'; }
    .fate-path-v175:has(.machtpfad-inhalt[hidden]) { align-self: start; }
    .catalog-synergy-path-v1721r2 > summary::before { content: '▸'; }
    .catalog-synergy-path-v1721r2[open] > summary::before { content: '▾'; }
    .catalog-synergy-path-v1721r2 > summary > div { flex: 1; min-width: 0; }
    @media screen {
      .power-library-v176, .power-group-body-v176, .power-skill-list-v176,
      .catalog-synergy-list-v1721r2, .catalog-synergy-path-body-v1721r2 {
        min-width: 0; grid-template-columns: minmax(0, 1fr);
      }
      .power-skill-group-v176, .power-row-v176 > *, .power-select-row-v176 > *,
      .power-detail-section-v176, .catalog-synergy-power-head-v1721r2 > div { min-width: 0; }
      .power-detail-v176, .catalog-synergy-preview-v1721r2, .synergy-section-v175 {
        overflow-wrap: anywhere;
      }
      .power-actions-v176 { flex-wrap: wrap; }
      @container (max-width: 48rem) {
        .fate-path-v175 .power-row-v176, .fate-path-v175 .power-select-row-v176,
        .fate-path-v175 .power-progress-head-r5 { grid-template-columns: minmax(0, 1fr); }
        .fate-path-v175 .power-actions-v176 { justify-content: flex-start; }
        .fate-path-v175 .power-badge-v176 { white-space: normal; }
      }
      .synergy-player-sections-v1721r2 {
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
      }
    }
    @media print {
      .machtpfad-inhalt[hidden] { display: block !important; }
      .machtpfad-schalter::before { display: none; }
    }
  `}));
})();
