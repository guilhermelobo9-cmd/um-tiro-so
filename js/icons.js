// Biblioteca própria de ícones vetoriais geométricos (estilo Prisma / Arcade) — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  const PATHS = {
    home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/>',
    play: '<polygon points="7,4 20,12 7,20" fill="currentColor" stroke="none"/>',
    demolition: '<polygon points="12,2 15,8 22,9 17,14 18,21 12,17.5 6,21 7,14 2,9 9,8"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>',
    procedural: '<polygon points="12,2 21,7 21,17 12,22 3,17 3,7"/><polyline points="3,7 12,12 21,7"/><line x1="12" y1="12" x2="12" y2="22"/>',
    daily: '<rect x="3" y="4" width="18" height="17" rx="3"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/><polygon points="12,12 13.3,14.6 16,15 14,16.8 14.5,19.5 12,18.2 9.5,19.5 10,16.8 8,15 10.7,14.6" fill="currentColor" stroke="none"/>',
    sandbox: '<path d="M9 3h6"/><path d="M10 3v5.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 8.5V3"/><line x1="7.5" y1="15" x2="16.5" y2="15"/>',
    themes: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.4" fill="currentColor" stroke="none"/><circle cx="14.5" cy="9.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="14.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="9.5" cy="15" r="1.4" fill="currentColor" stroke="none"/>',
    eye: '<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    moon: '<path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11z"/>',
    soundOn: '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/>',
    soundOff: '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><line x1="16" y1="9" x2="22" y2="15"/><line x1="22" y1="9" x2="16" y2="15"/>',
    help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.2-2.5 3.8"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>',
    hint: '<path d="M9 18h6"/><path d="M10 21h4"/><path d="M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.1 1.4 1.3 2.4h5c.2-1 .6-1.8 1.3-2.4A6 6 0 0 0 12 3z"/>',
    turbo: '<polyline points="5,6 12,12 5,18"/><polyline points="12,6 19,12 12,18"/>',
    camera: '<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 6l1.2-2h4.6l1.2 2"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    video: '<rect x="2.5" y="5.5" width="13.5" height="13" rx="2.5"/><polygon points="16,10 21.5,7 21.5,17 16,14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    crystal: '<polygon points="12,2.5 18.7,5.3 21.5,12 18.7,18.7 12,21.5 5.3,18.7 2.5,12 5.3,5.3"/><circle cx="12" cy="12" r="3.5"/>',
    prism: '<polygon points="12,3 21,19 3,19"/><line x1="12" y1="11" x2="6.5" y2="16.5"/><line x1="12" y1="11" x2="17.5" y2="16.5"/><circle cx="12" cy="11" r="1.6" fill="currentColor" stroke="none"/>',
    teleport: '<circle cx="7" cy="12" r="4.2"/><circle cx="17" cy="12" r="4.2"/><path d="M11.2 10.2h1.6M11.2 13.8h1.6"/>',
    magnet: '<path d="M6 4v8a6 6 0 0 0 12 0V4"/><line x1="6" y1="8" x2="9.5" y2="8"/><line x1="14.5" y1="8" x2="18" y2="8"/>',
    pierce: '<line x1="4" y1="20" x2="19" y2="5"/><polyline points="12,5 19,5 19,12"/><circle cx="9.5" cy="14.5" r="2.2"/>',
    explosive: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><line x1="12" y1="2.5" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="21.5"/><line x1="2.5" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="21.5" y2="12"/><line x1="5.2" y1="5.2" x2="7.8" y2="7.8"/><line x1="16.2" y1="16.2" x2="18.8" y2="18.8"/><line x1="18.8" y1="5.2" x2="16.2" y2="7.8"/><line x1="7.8" y1="16.2" x2="5.2" y2="18.8"/>',
    triple: '<line x1="12" y1="20" x2="12" y2="5"/><polyline points="9,8 12,5 15,8"/><line x1="12" y1="20" x2="5" y2="9"/><line x1="12" y1="20" x2="19" y2="9"/>',
    giant: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5" fill="currentColor" stroke="none"/>',
    flame: '<path d="M12 2.5c2.2 3 5.5 5.6 5.5 10a5.5 5.5 0 0 1-11 0c0-2.4 1.1-4.5 2.4-6.2.4 1.6 1.5 2.4 2.4 2.4-.4-2.1.2-4.3.7-6.2z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    skip: '<polygon points="5,5 14,12 5,19" fill="currentColor" stroke="none"/><line x1="17" y1="5" x2="17" y2="19"/>',
    replay: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3,3 3,8 8,8"/><polygon points="10.5,8.8 16,12 10.5,15.2" fill="currentColor" stroke="none"/>',
    medal: '<circle cx="12" cy="9.5" r="5.5"/><path d="M8.5 14.5L7 21.5l5-2.6 5 2.6-1.5-7"/>',
    portal: '<path d="M12 3a9 9 0 0 1 8.5 6"/><path d="M12 21a9 9 0 0 1-8.5-6"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    bomb: '<polygon points="12,2 14.5,7.2 20,5.5 17.2,10.5 22,13.5 16.5,15.2 17.5,21 12,17.5 6.5,21 7.5,15.2 2,13.5 6.8,10.5 4,5.5 9.5,7.2"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>',
    bolt: '<polygon points="13.5,2 5,13.5 11.5,13.5 10.5,22 19,10.5 12.5,10.5" fill="currentColor" stroke="none"/>',
    vortex: '<circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/><path d="M12 4a8 8 0 0 1 7.6 5.5"/><path d="M12 20a8 8 0 0 1-7.6-5.5"/><path d="M6.5 6.8a6 6 0 0 1 8.5-.5"/><path d="M17.5 17.2a6 6 0 0 1-8.5.5"/>',
    hazard: '<polygon points="12,2.5 15,6 19.5,5.5 18.5,10 21.5,13.5 17.5,16 17,20.5 12,18.5 7,20.5 6.5,16 2.5,13.5 5.5,10 4.5,5.5 9,6"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/>',
    crown: '<polygon points="3,18 5,7 9.5,12 12,5 14.5,12 19,7 21,18"/><line x1="3" y1="20.5" x2="21" y2="20.5"/>',
    target: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/>',
    swarm: '<circle cx="6" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="6" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="6" cy="18" r="2" fill="currentColor" stroke="none"/><circle cx="12" cy="18" r="2" fill="currentColor" stroke="none"/><circle cx="18" cy="18" r="2" fill="currentColor" stroke="none"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3,3 3,8 8,8"/>',
    trash: '<polyline points="4,7 20,7"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    heartFull: '<path d="M12 20.5l-1.4-1.3C5.4 14.5 2 11.4 2 7.6 2 4.6 4.4 2.5 7.3 2.5c1.7 0 3.4.8 4.7 2.2 1.3-1.4 3-2.2 4.7-2.2 2.9 0 5.3 2.1 5.3 5.1 0 3.8-3.4 6.9-8.6 11.6L12 20.5z" fill="currentColor" stroke="none"/>',
    heartEmpty: '<path d="M12 19.6l-1.2-1.1C5.9 14.1 2.8 11.3 2.8 7.8c0-2.5 2-4.4 4.5-4.4 1.6 0 3.1.8 4.1 2.1l.6.8.6-.8c1-1.3 2.5-2.1 4.1-2.1 2.5 0 4.5 1.9 4.5 4.4 0 3.5-3.1 6.3-8 10.7L12 19.6z"/>',
    starFull: '<polygon points="12,2.5 14.8,8.5 21.5,9.3 16.5,13.9 17.8,20.5 12,17.2 6.2,20.5 7.5,13.9 2.5,9.3 9.2,8.5" fill="currentColor" stroke="none"/>',
    starEmpty: '<polygon points="12,3 14.6,8.6 20.8,9.4 16.2,13.7 17.4,19.8 12,16.8 6.6,19.8 7.8,13.7 3.2,9.4 9.4,8.6"/>',
    // Prévias reais das 5 Skins de Orbes
    skinClassic: '<circle cx="12" cy="12" r="7" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="9.5" opacity="0.35"/>',
    skinComet: '<polygon points="12,2.5 14.3,9 21,9.6 15.8,14 17.4,20.5 12,16.8 6.6,20.5 8.2,14 3,9.6 9.7,9" fill="currentColor" stroke="none"/>',
    skinPlasma: '<circle cx="12" cy="12" r="4.8" fill="currentColor" stroke="none"/><path d="M12 3a9 9 0 0 1 8 5"/><path d="M12 21a9 9 0 0 1-8-5"/>',
    skinBlade: '<polygon points="12,2 14.6,9.4 22,12 14.6,14.6 12,22 9.4,14.6 2,12 9.4,9.4" fill="currentColor" stroke="none"/>',
    skinSupernova: '<circle cx="12" cy="12" r="5.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="9.2" stroke-dasharray="4 3"/>'
  };

  UTS.icon = function (name, size = 16, cls = '') {
    const body = PATHS[name] || PATHS.crystal;
    return `<svg class="ui-ico ${cls}" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  };

  UTS.renderHearts = function (current, max = 3) {
    let out = '';
    for (let i = 0; i < max; i++) {
      out += i < current
        ? UTS.icon('heartFull', 14, 'ico-heart-full')
        : UTS.icon('heartEmpty', 14, 'ico-heart-empty');
    }
    return out;
  };

  UTS.renderTierStars = function (tierNum) {
    if (tierNum >= 5) return UTS.icon('crown', 11, 'ico-inline');
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += i < tierNum ? UTS.icon('starFull', 10, 'ico-star') : UTS.icon('starEmpty', 10, 'ico-star-dim');
    }
    return out;
  };
})();
