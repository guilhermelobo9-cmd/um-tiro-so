// Controlador Principal, Estado Local, Modos (Campanha, Desafio Diário, Laboratório ASMR) e AdMob/Capacitor — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  const STORAGE_KEY = 'um_tiro_so_save_v1';

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return {
      bestScore: 0,
      bestStage: 1,
      bestCombo: 0,
      bestMegaWave: 1,
      bestMegaScore: 0,
      bestProcMap: 1,
      bestProcScore: 0,
      bestStreak: 0,
      bossesDefeated: 0,
      orbSkin: 'classic',
      themeId: 'neon',
      colorblind: false,
      muted: false,
      dailyCompletedKey: null,
      dailyBestScore: 0,
      badges: []
    };
  }

  function persistSave(save) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  const save = loadSave();
  if (!Array.isArray(save.badges)) save.badges = [];
  UTS.audio.muted = !!save.muted;

  // Elementos DOM
  const el = {
    canvas: document.getElementById('arena-canvas'),
    metaTheme: document.getElementById('meta-theme-color'),
    modePill: document.getElementById('hud-mode-pill'),
    diffPill: document.getElementById('hud-diff-pill'),
    stageTitle: document.getElementById('hud-stage-title'),
    subtitle: document.getElementById('hud-subtitle'),
    livesLbl: document.getElementById('lives-label'),
    lives: document.getElementById('hud-lives'),
    targets: document.getElementById('hud-targets'),
    combo: document.getElementById('hud-combo'),
    score: document.getElementById('hud-score'),
    btnHome: document.getElementById('btn-home'),
    btnRec: document.getElementById('btn-rec'),
    recLabel: document.getElementById('rec-label'),
    btnHelp: document.getElementById('btn-help'),
    powerBar: document.getElementById('power-bar'),
    powerChargesPill: document.getElementById('power-charges-pill'),
    btnSeed: document.getElementById('btn-seed'),
    megaProgWrap: document.getElementById('mega-progress-wrap'),
    megaProgFill: document.getElementById('mega-progress-fill'),
    megaProgMarker: document.getElementById('mega-progress-marker'),
    megaProgLabel: document.getElementById('mega-progress-label'),
    modalHelp: document.getElementById('modal-help'),
    btnCloseHelp: document.getElementById('btn-close-help'),
    modalSeed: document.getElementById('modal-seed'),
    btnCloseSeed: document.getElementById('btn-close-seed'),
    seedCurrentDisplay: document.getElementById('seed-current-display'),
    btnCopySeed: document.getElementById('btn-copy-seed'),
    inputSeed: document.getElementById('input-seed'),
    btnLoadSeed: document.getElementById('btn-load-seed'),
    btnPhotophobia: document.getElementById('btn-photophobia'),
    btnSound: document.getElementById('btn-sound'),
    btnTurbo: document.getElementById('btn-turbo'),
    btnNudgeLeft: document.getElementById('btn-nudge-left'),
    btnNudgeRight: document.getElementById('btn-nudge-right'),
    btnFire: document.getElementById('btn-fire'),
    btnHint: document.getElementById('btn-hint'),
    sandboxToolbar: document.getElementById('sandbox-toolbar'),
    btnSandboxMega: document.getElementById('btn-sandbox-mega'),
    btnSandboxReset: document.getElementById('btn-sandbox-reset'),
    btnSandboxClear: document.getElementById('btn-sandbox-clear'),

    modalHome: document.getElementById('modal-home'),
    homeRankBadge: document.getElementById('home-rank-badge'),
    homeRankTitle: document.getElementById('home-rank-title'),
    homeBestStats: document.getElementById('home-best-stats'),
    demolitionBestLabel: document.getElementById('demolition-best-label'),
    proceduralBestLabel: document.getElementById('procedural-best-label'),
    streakBestLabel: document.getElementById('streak-best-label'),
    dailyEditionLabel: document.getElementById('daily-edition-label'),
    btnPlayCampaign: document.getElementById('btn-play-campaign'),
    btnPlayDemolition: document.getElementById('btn-play-demolition'),
    btnPlayProcedural: document.getElementById('btn-play-procedural'),
    btnPlayStreak: document.getElementById('btn-play-streak'),
    btnPlayDaily: document.getElementById('btn-play-daily'),
    btnPlaySandbox: document.getElementById('btn-play-sandbox'),
    btnOpenStages: document.getElementById('btn-open-stages'),
    btnOpenThemes: document.getElementById('btn-open-themes'),
    btnToggleCb: document.getElementById('btn-toggle-cb'),
    modalStages: document.getElementById('modal-stages'),
    btnCloseStages: document.getElementById('btn-close-stages'),
    stagesSummary: document.getElementById('stages-summary'),
    stagesGrid: document.getElementById('stages-grid'),

    modalResult: document.getElementById('modal-result'),
    resKicker: document.getElementById('res-kicker'),
    resTitle: document.getElementById('res-title'),
    resDesc: document.getElementById('res-desc'),
    resCombo: document.getElementById('res-combo'),
    resOrbs: document.getElementById('res-orbs'),
    resPoints: document.getElementById('res-points'),
    dailyStrip: document.getElementById('daily-progress-strip'),
    btnResNext: document.getElementById('btn-res-next'),
    btnResRetryPerfect: document.getElementById('btn-res-retry-perfect'),
    btnResRevive: document.getElementById('btn-res-revive'),
    btnResHint: document.getElementById('btn-res-hint'),
    btnResReplay: document.getElementById('btn-res-replay'),
    btnResStory: document.getElementById('btn-res-story'),
    btnResCopy: document.getElementById('btn-res-copy'),

    btnOpenBadges: document.getElementById('btn-open-badges'),
    homeBadgesCount: document.getElementById('home-badges-count'),
    modalBadges: document.getElementById('modal-badges'),
    btnCloseBadges: document.getElementById('btn-close-badges'),
    badgesSummary: document.getElementById('badges-summary'),
    badgesGrid: document.getElementById('badges-grid'),

    modalThemes: document.getElementById('modal-themes'),
    btnToggleLang: document.getElementById('btn-toggle-lang'),
    skinList: document.getElementById('skin-list'),
    themeList: document.getElementById('theme-list'),
    btnCloseThemes: document.getElementById('btn-close-themes'),
    toast: document.getElementById('toast')
  };

  const renderer = new UTS.ArenaRenderer(el.canvas);
  const recorder = new UTS.Share.ReplayRecorder(el.canvas);

  // Estado da Sessão
  const session = {
    mode: 'campaign', // 'campaign' | 'daily' | 'sandbox'
    stageNum: 1,
    lives: UTS.MAX_LIVES,
    score: 0,
    maxComboSession: 0,
    reviveUsedThisStage: false,
    procRunSeed: 1,
    hintsLeft: 2,
    showHint: false,
    powerCharges: 2,
    armedPower: null, // 'pierce' | 'explosive' | 'triple' | 'giant' | null
    streakCount: 0,
    streakClearCounter: 0,

    dailyPack: null,
    dailyIndex: 0,
    dailyResults: [],

    sandboxTool: 'shoot',
    sandboxBlueprint: null,
    sandboxUid: 50000,

    level: null,
    sim: null,
    aimAngle: -Math.PI / 2,
    lastAimAngle: null,
    lastShotAngle: null,
    isReplaying: false,
    preloadedMega: null,
    isPointerAiming: false,
    isSandboxPainting: false,
    aimCancelling: false,
    turbo: false,
    canSkipShot: false,
    hitStopTimer: 0,
    slowMoCuePlayed: false,
    roundResolved: false,
    lastStoryPayload: null
  };

  let toastTimer = null;
  function showToast(msg, ms = 2200) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.add('hidden'), ms);
  }

  function unlockBadge(badgeId) {
    if (session.isReplaying || !badgeId) return;
    if (save.badges.includes(badgeId)) return;
    const b = UTS.BADGES.find((x) => x.id === badgeId);
    if (!b) return;
    save.badges.push(badgeId);
    persistSave(save);
    showToast(`Selo desbloqueado: ${b.name}!`, 2800);
  }

  function applyThemeCSS() {
    const pal = UTS.getPalette(save.themeId, save.colorblind);
    const root = document.documentElement.style;
    root.setProperty('--bg-top', pal.bgTop);
    root.setProperty('--bg-bottom', pal.bgBottom);
    root.setProperty('--arena-bg', pal.arenaBg);
    root.setProperty('--arena-border', pal.arenaBorder);
    root.setProperty('--panel', pal.panel);
    root.setProperty('--ink', pal.ink);
    root.setProperty('--muted', pal.muted);
    root.setProperty('--accent', pal.accent);
    root.setProperty('--accent2', pal.accent2);
    if (el.metaTheme) el.metaTheme.setAttribute('content', pal.metaColor);

    el.btnPhotophobia.classList.toggle('active-toggle', save.themeId === 'fotofobia');
    el.btnSound.innerHTML = UTS.icon(save.muted ? 'soundOff' : 'soundOn', 17);
    const cbTxt = UTS.i18n ? UTS.i18n.t(save.colorblind ? 'btnCbOn' : 'btnCbOff') : (save.colorblind ? 'Dalt.: ON' : 'Dalt.: OFF');
    el.btnToggleCb.innerHTML = `${UTS.icon('eye', 14)}${cbTxt}`;
    if (el.btnToggleLang && UTS.i18n) {
      el.btnToggleLang.textContent = UTS.i18n.lang === 'en' ? 'EN → PT' : 'PT → EN';
    }
  }

  function hydrateStaticIcons() {
    document.querySelectorAll('[data-ico]').forEach((node) => {
      const key = node.getAttribute('data-ico');
      const sz = Number(node.getAttribute('data-ico-size')) || 14;
      node.innerHTML = UTS.icon(key, sz);
    });
  }

  function refreshHomeStats() {
    const rank = UTS.getRank(Math.max(save.bestScore, save.bestMegaScore || 0));
    el.homeRankBadge.innerHTML = UTS.icon(rank.iconKey || 'crystal', 20);
    el.homeRankTitle.textContent = rank.title;
    el.homeBestStats.textContent = UTS.i18n
      ? UTS.i18n.t('recordLine', Math.max(save.bestScore, save.bestMegaScore || 0), save.bestCombo)
      : `Recorde: ${Math.max(save.bestScore, save.bestMegaScore || 0)} pts • Combo Máx: ×${save.bestCombo}`;

    if (el.demolitionBestLabel) {
      el.demolitionBestLabel.textContent = (save.bestMegaScore || 0) > 0
        ? `Recorde: ${save.bestMegaScore} pts (Onda ${save.bestMegaWave || 1}) • Micro-bolinhas!`
        : 'Rajada de micro-bolinhas • Até 60 em enxame!';
    }

    if (el.proceduralBestLabel) {
      el.proceduralBestLabel.textContent = (save.bestProcScore || 0) > 0
        ? `Recorde: ${save.bestProcScore} pts (Mapa #${save.bestProcMap || 1}) • Seed nova sempre!`
        : 'Mapas inéditos por seed • 6 biomas + Chefes';
    }

    if (el.streakBestLabel) {
      const bs = save.bestStreak || 0;
      el.streakBestLabel.textContent = bs > 0
        ? `Recorde: ${bs} ${bs === 1 ? 'arena seguida' : 'arenas seguidas'} sem errar!`
        : (UTS.i18n ? UTS.i18n.t('btnStreakSub') : 'Sem erro! Quantas arenas seguidas você limpa?');
    }

    const dailyInfo = UTS.getDailyInfo();
    const doneToday = save.dailyCompletedKey === dailyInfo.key;
    el.dailyEditionLabel.textContent = doneToday
      ? `Diário #${dailyInfo.edition} concluído (${save.dailyBestScore} pts) • Jogar novamente`
      : `Edição #${dailyInfo.edition} (${dailyInfo.dateLabel}) • 5 arenas sincronizadas`;

    if (el.homeBadgesCount) {
      el.homeBadgesCount.textContent = `${save.badges.length}/${UTS.BADGES.length}`;
    }
  }

  function updateHUD() {
    if (!session.sim || !session.level) return;
    const t = (k) => (UTS.i18n ? UTS.i18n.t(k) : k);
    if (session.mode === 'campaign') {
      el.modePill.textContent = `${UTS.i18n && UTS.i18n.lang === 'en' ? 'CAMPAIGN • ARENA' : 'CAMPANHA • ARENA'} ${session.stageNum}`;
      el.livesLbl.textContent = t('lblLives');
      el.lives.innerHTML = UTS.renderHearts(session.lives, UTS.MAX_LIVES);
    } else if (session.mode === 'procedural') {
      el.modePill.textContent = `${UTS.i18n && UTS.i18n.lang === 'en' ? 'PROCEDURAL • MAP' : 'PROCEDURAL • MAPA'} ${session.stageNum}`;
      el.livesLbl.textContent = t('lblLives');
      el.lives.innerHTML = UTS.renderHearts(session.lives, UTS.MAX_LIVES);
    } else if (session.mode === 'streak') {
      el.modePill.textContent = `${UTS.i18n && UTS.i18n.lang === 'en' ? 'STREAK' : 'SEQUÊNCIA'} ×${session.streakCount}`;
      el.livesLbl.textContent = t('lblLives');
      el.lives.innerHTML = UTS.renderHearts(session.lives, 1);
    } else if (session.mode === 'demolition') {
      el.modePill.textContent = `${UTS.i18n && UTS.i18n.lang === 'en' ? 'DEMOLITION • WAVE' : 'DEMOLIÇÃO • ONDA'} ${session.stageNum}`;
      el.livesLbl.textContent = t('lblLives');
      el.lives.innerHTML = UTS.renderHearts(session.lives, UTS.MAX_LIVES);
    } else if (session.mode === 'daily') {
      el.modePill.textContent = `${UTS.i18n && UTS.i18n.lang === 'en' ? 'DAILY' : 'DESAFIO DIÁRIO'} #${session.dailyPack.info.edition}`;
      el.livesLbl.textContent = t('lblRound');
      el.lives.textContent = `${session.dailyIndex + 1}/${UTS.DAILY_ROUNDS}`;
    } else {
      el.modePill.textContent = UTS.i18n && UTS.i18n.lang === 'en' ? 'ASMR SANDBOX' : 'LABORATÓRIO ASMR';
      el.livesLbl.textContent = t('lblMode');
      el.lives.textContent = t('lblFree');
    }

    el.stageTitle.textContent = session.level.title;
    if (el.diffPill) {
      const t = session.level.tierInfo;
      if (t && session.mode !== 'sandbox') {
        el.diffPill.classList.remove('hidden');
        const multTag = t.scoreMult > 1 ? ` ×${t.scoreMult}` : '';
        el.diffPill.innerHTML = `${UTS.renderTierStars(t.tier)}<span>${t.label}${multTag}</span>`;
        el.diffPill.style.color = t.color;
      } else {
        el.diffPill.classList.add('hidden');
      }
    }
    const clearedNow = session.sim.totalCrystals - session.sim.remainingCrystals;
    el.targets.textContent = `${clearedNow}/${session.sim.totalCrystals}`;
    el.combo.textContent = `×${session.sim.combo}`;
    el.score.textContent = String(session.score);
    if (session.sim.shotFired && !session.sim.finished && session.canSkipShot) {
      el.btnFire.disabled = false;
      el.btnFire.classList.add('skip-mode');
      el.btnFire.textContent = t('abortBtn');
    } else {
      el.btnFire.disabled = session.sim.shotFired;
      el.btnFire.classList.remove('skip-mode');
      el.btnFire.textContent = t('fireBtn');
    }

    // Barra compacta de 4 poderes das bolinhas (infinito no Laboratório ASMR!)
    if (el.powerBar) {
      const inFlight = !!(session.sim && session.sim.shotFired);
      const isInfinite = session.mode === 'sandbox';
      el.powerBar.classList.toggle('hidden', inFlight);
      if (el.powerChargesPill) {
        el.powerChargesPill.textContent = isInfinite ? '∞' : String(session.powerCharges);
      }
      const isEn = !!(UTS.i18n && UTS.i18n.lang === 'en');
      const chips = el.powerBar.querySelectorAll('[data-power]');
      chips.forEach((chip) => {
        const pid = chip.getAttribute('data-power');
        const def = UTS.ORB_POWERS ? UTS.ORB_POWERS.find((p) => p.id === pid) : null;
        if (def) {
          chip.style.setProperty('--p-col', def.color);
          const lblSpan = chip.querySelector('span:last-child');
          if (lblSpan) lblSpan.textContent = isEn ? def.nameEn : def.name;
        }
        chip.classList.toggle('armed', session.armedPower === pid);
        chip.disabled = !isInfinite && session.powerCharges <= 0 && session.armedPower !== pid;
      });
    }

    // Botão Seed no Modo Procedural
    if (el.btnSeed) {
      if (session.mode === 'procedural' && session.level.seedCode) {
        el.btnSeed.classList.remove('hidden');
        el.btnSeed.innerHTML = `${UTS.icon('procedural', 12)} #${session.level.seedCode}`;
      } else {
        el.btnSeed.classList.add('hidden');
      }
    }

    // Barra de Meta ao Vivo na Demolição Total
    if (el.megaProgWrap) {
      if (session.mode === 'demolition') {
        el.megaProgWrap.classList.remove('hidden');
        const reqPct = session.level.passPct || 85;
        const curPct = session.sim.totalCrystals > 0
          ? Math.round((clearedNow / session.sim.totalCrystals) * 100)
          : 0;
        el.megaProgFill.style.width = `${curPct}%`;
        el.megaProgFill.classList.toggle('goal-met', curPct >= reqPct);
        el.megaProgMarker.style.left = `${reqPct}%`;
        el.megaProgLabel.textContent = `${curPct}% / ${reqPct}%`;
      } else {
        el.megaProgWrap.classList.add('hidden');
      }
    }

    if (el.btnHint) {
      el.btnHint.innerHTML = session.mode === 'sandbox'
        ? `${UTS.icon('hint', 14)} ${t('hintFree')}`
        : session.showHint
          ? `${UTS.icon('hint', 14)} ${t('hintActive')}`
          : `${UTS.icon('hint', 14)} ${t('hintLabel')} (${session.hintsLeft})`;
    }
  }

  function loadLevelIntoSession(level, isRetry = false) {
    session.level = level;
    if (!isRetry) session.lastAimAngle = null;
    session.sim = new UTS.ArenaSimulation(level, false);
    session.turbo = false;
    session.canSkipShot = false;
    session.armedPower = null;
    session.hitStopTimer = 0;
    session.slowMoCuePlayed = false;
    session.roundResolved = false;
    session.aimCancelling = false;
    el.btnTurbo.classList.add('hidden');
    el.btnTurbo.classList.remove('active');
    const tierRules = level.tierInfo && session.mode !== 'sandbox' ? level.tierInfo.rulesText : (level.subtitle || 'Arraste na arena para mirar!');
    el.subtitle.textContent = tierRules;
    renderer.clearFX();
    updateHUD();
  }

  function startCampaign(startStage = 1) {
    session.mode = 'campaign';
    session.stageNum = Math.max(1, startStage || 1);
    session.lives = UTS.MAX_LIVES;
    session.score = 0;
    session.maxComboSession = 0;
    session.hintsLeft = 2;
    session.showHint = false;
    session.powerCharges = 2;
    session.armedPower = null;
    session.streakClearCounter = 0;
    session.reviveUsedThisStage = false;
    el.sandboxToolbar.classList.add('hidden');
    el.modalHome.classList.add('hidden');
    if (el.modalStages) el.modalStages.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(UTS.Levels.getCampaignStage(session.stageNum));
  }

  // Carrega onda instantaneamente se já pré-gerada em segundo plano!
  function loadDemolitionWaveAsync(waveNum) {
    if (session.preloadedMega && session.preloadedMega.wave === waveNum) {
      const cached = session.preloadedMega.level;
      session.preloadedMega = null;
      loadLevelIntoSession(cached);
      return;
    }
    showToast(`Gerando Onda ${waveNum}…`, 3000);
    el.btnFire.disabled = true;
    requestAnimationFrame(() => {
      setTimeout(() => {
        const lv = UTS.Levels.getDemolitionStage(waveNum);
        if (session.mode === 'demolition' && session.stageNum === waveNum) {
          loadLevelIntoSession(lv);
        }
      }, 24);
    });
  }

  function preloadNextDemolitionWave(nextWave) {
    if (session.preloadedMega && session.preloadedMega.wave === nextWave) return;
    setTimeout(() => {
      if (session.mode === 'demolition' && !session.preloadedMega) {
        session.preloadedMega = {
          wave: nextWave,
          level: UTS.Levels.getDemolitionStage(nextWave)
        };
      }
    }, 320);
  }

  function startDemolition() {
    session.mode = 'demolition';
    session.stageNum = 1;
    session.lives = UTS.MAX_LIVES;
    session.score = 0;
    session.maxComboSession = 0;
    session.hintsLeft = 2;
    session.showHint = false;
    session.powerCharges = 2;
    session.armedPower = null;
    session.streakClearCounter = 0;
    session.reviveUsedThisStage = false;
    session.preloadedMega = null;
    el.sandboxToolbar.classList.add('hidden');
    el.modalHome.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadDemolitionWaveAsync(1);
  }

  function startProcedural(customSeed = null) {
    session.mode = 'procedural';
    session.stageNum = 1;
    session.lives = UTS.MAX_LIVES;
    session.score = 0;
    session.maxComboSession = 0;
    session.hintsLeft = 2;
    session.showHint = false;
    session.powerCharges = 2;
    session.armedPower = null;
    session.streakClearCounter = 0;
    session.reviveUsedThisStage = false;
    session.procRunSeed = customSeed !== null
      ? (customSeed >>> 0)
      : (((Date.now() ^ Math.floor(Math.random() * 0xFFFFFF)) >>> 0) || 1337);
    el.sandboxToolbar.classList.add('hidden');
    el.modalHome.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(UTS.Levels.getProceduralEndlessStage(1, session.procRunSeed));
  }

  function startStreak() {
    session.mode = 'streak';
    session.stageNum = 1;
    session.streakCount = 0;
    session.lives = 1;
    session.score = 0;
    session.maxComboSession = 0;
    session.hintsLeft = 1;
    session.showHint = false;
    session.powerCharges = 2;
    session.armedPower = null;
    session.streakClearCounter = 0;
    session.reviveUsedThisStage = false;
    session.procRunSeed = (((Date.now() ^ Math.floor(Math.random() * 0xFFFFFF)) >>> 0) || 7777);
    el.sandboxToolbar.classList.add('hidden');
    el.modalHome.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(UTS.Levels.getProceduralEndlessStage(1, session.procRunSeed));
  }

  function startDaily() {
    session.mode = 'daily';
    session.dailyPack = UTS.Levels.getDailyStages();
    session.dailyIndex = 0;
    session.dailyResults = [];
    session.score = 0;
    session.maxComboSession = 0;
    session.hintsLeft = 2;
    session.showHint = false;
    el.sandboxToolbar.classList.add('hidden');
    el.modalHome.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(session.dailyPack.stages[0]);
  }

  function startSandbox(megaPreset = false) {
    session.mode = 'sandbox';
    session.score = 0;
    session.maxComboSession = 0;
    session.showHint = false;
    session.sandboxTool = 'shoot';
    updateSandboxToolButtons();
    const tpl = UTS.Levels.createSandboxTemplate(megaPreset);
    session.sandboxBlueprint = tpl.entities.map((e) => Object.assign({}, e));
    el.sandboxToolbar.classList.remove('hidden');
    el.modalHome.classList.add('hidden');
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(tpl);
  }

  function updateSandboxToolButtons() {
    const btns = el.sandboxToolbar.querySelectorAll('[data-tool]');
    btns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-tool') === session.sandboxTool));
  }

  // Ponte oficial de Anúncio Premiado Google AdMob (@capacitor-community/admob v6)
  let admobInitialized = false;
  async function initAdMobIfNative() {
    if (admobInitialized) return;
    if (!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) return;
    const admob = window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
    if (!admob || !admob.initialize) return;
    try {
      await admob.initialize({
        initializeForTesting: !!UTS.ADMOB.IS_TESTING
      });
      admobInitialized = true;
      // Pré-carrega o anúncio de Ressuscitar em segundo plano para abrir sem atraso
      if (admob.prepareRewardVideoAd) {
        admob.prepareRewardVideoAd({
          adId: UTS.ADMOB.REWARDED_EXTRA_LIFE_ID,
          isTesting: !!UTS.ADMOB.IS_TESTING
        }).catch(() => {});
      }
    } catch (_) {}
  }

  async function runRewardedPlacement(label, placement = 'revive') {
    // 1. Poki SDK v2 ou CrazyGames SDK v3 (se rodando em portal web)
    if (UTS.Portal && UTS.Portal.isPortalIframe()) {
      const portalRes = await UTS.Portal.showRewardedAd(placement);
      if (portalRes === true) {
        showToast(`${label} liberado!`);
        return true;
      }
      if (portalRes === false) {
        showToast(UTS.i18n && UTS.i18n.lang === 'en' ? 'Watch the full ad to earn the reward.' : 'Assista ao anúncio até o fim para receber o bônus.');
        return false;
      }
    }

    // 2. Android Capacitor (Google AdMob)
    if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
      const admob = window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob;
      if (admob && admob.prepareRewardVideoAd && admob.showRewardVideoAd) {
        try {
          await initAdMobIfNative();
          const adId = placement === 'hint'
            ? UTS.ADMOB.REWARDED_HINT_ID
            : UTS.ADMOB.REWARDED_EXTRA_LIFE_ID;
          showToast('Carregando anúncio premiado…', 1800);
          await admob.prepareRewardVideoAd({
            adId,
            isTesting: !!UTS.ADMOB.IS_TESTING
          });
          const reward = await admob.showRewardVideoAd();
          if (reward && (reward.amount > 0 || reward.type)) {
            showToast(`${label} liberado!`);
            return true;
          }
          showToast('Assista ao anúncio até o fim para receber o bônus.');
          return false;
        } catch (_) {
          showToast('Anúncio indisponível no momento — tente novamente.');
          return false;
        }
      }
    }
    showToast(`${label} liberado!`);
    return true;
  }

  function abortActiveShot() {
    if (!session.sim || !session.sim.shotFired || session.sim.finished) return;
    for (const o of session.sim.orbs) o.alive = false;
    session.sim.pendingLaunches.length = 0;
    session.sim.pendingBombs.length = 0;
    session.sim.pendingLightnings.length = 0;
    session.sim.finished = true;
    session.canSkipShot = false;
    processSimulationEvents();
  }

  function fireCurrentAim() {
    if (!session.sim) return;
    if (session.sim.shotFired && !session.sim.finished && session.canSkipShot) {
      abortActiveShot();
      return;
    }
    if (session.sim.shotFired) return;
    if (session.sim.totalCrystals === 0 && session.mode === 'sandbox') {
      showToast('Adicione ao menos 1 cristal no Laboratório!');
      return;
    }
    session.lastAimAngle = session.aimAngle;
    session.lastShotAngle = session.aimAngle;
    session.canSkipShot = false;
    const isSandbox = session.mode === 'sandbox';
    const activeP = session.armedPower && (isSandbox || session.powerCharges > 0) ? session.armedPower : null;
    if (activeP && !isSandbox) {
      session.powerCharges -= 1;
    }
    session.armedPower = null;
    if (UTS.Portal) UTS.Portal.gameplayStart();
    session.sim.fire(session.aimAngle, UTS.LAUNCHER_X, UTS.LAUNCHER_Y, null, activeP ? { power: activeP } : null);
    renderer.triggerRecoil(1.0);
    UTS.audio.playLaunch();
    updateHUD();

    setTimeout(() => {
      if (session.sim && session.sim.shotFired && !session.sim.finished) {
        session.canSkipShot = true;
        updateHUD();
      }
    }, 480);

    // Mostra botão Turbo após 1.0s caso o jogador queira acelerar cascatas longas
    setTimeout(() => {
      if (session.sim && session.sim.shotFired && !session.sim.finished) {
        el.btnTurbo.classList.remove('hidden');
      }
    }, 1000);
  }

  function processSimulationEvents() {
    if (!session.sim) return;
    const pal = UTS.getPalette(save.themeId, save.colorblind);

    while (session.sim.events.length > 0) {
      const ev = session.sim.events.shift();
      if (ev.kind === 'crystal_break') {
        const col = ev.tier >= 3 ? pal.crystal3 : ev.tier === 2 ? pal.crystal2 : pal.crystal1;
        const isMega = session.level && session.level.isMega;
        renderer.spawnBurst(ev.x, ev.y, col, isMega ? 7 : 11, 155, pal.photophobia);
        renderer.triggerComboPulse();
        UTS.audio.playCrystalHit(ev.combo - 1, true);
        if (isMega) {
          if (ev.combo === 15 || ev.combo === 35 || ev.combo === 60 || ev.combo === 90 || ev.combo === 120) {
            const tag = ev.combo >= 90 ? `×${ev.combo} APOCALIPSE!` : ev.combo >= 60 ? `×${ev.combo} INSANO!` : `×${ev.combo} CAOS!`;
            renderer.spawnFloatText(ev.x, ev.y - 12, tag, pal.accent, true);
          }
        } else if (ev.combo >= 4 && ev.combo % 3 === 0) {
          renderer.spawnFloatText(ev.x, ev.y - 12, `×${ev.combo}!`, pal.accent, ev.combo >= 12);
        }
      } else if (ev.kind === 'crystal_hit') {
        renderer.spawnBurst(ev.x, ev.y, pal.crystal2, 5, 95, pal.photophobia);
        UTS.audio.playCrystalHit(ev.combo - 1, false);
      } else if (ev.kind === 'portal') {
        const col = ev.mult === 3 ? pal.portal3 : pal.portal2;
        renderer.spawnShockwave(ev.x, ev.y, 44, col, true);
        renderer.spawnFloatText(ev.x, ev.y - 16, `×${ev.mult} PORTAL!`, col, true);
        UTS.audio.playPortal(ev.mult);
      } else if (ev.kind === 'prism_split') {
        const pCol = pal.prism || pal.accent;
        renderer.spawnShockwave(ev.x, ev.y, 46, pCol, true);
        renderer.spawnBurst(ev.x, ev.y, pCol, 10, 150, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 16, 'PRISMA ±35°!', pCol, true);
        UTS.audio.playPrismSplit();
        unlockBadge('prism_master');
      } else if (ev.kind === 'teleport') {
        const colA = pal.teleportA || '#38BDF8';
        const colB = pal.teleportB || '#FF9F1C';
        renderer.spawnShockwave(ev.fromX, ev.fromY, 34, colA, true);
        renderer.spawnShockwave(ev.toX, ev.toY, 38, colB, true);
        renderer.spawnBurst(ev.toX, ev.toY, colB, 8, 130, pal.photophobia);
        renderer.spawnFloatText(ev.toX, ev.toY - 14, 'WARP!', colB, false);
        UTS.audio.playTeleport();
      } else if (ev.kind === 'bomb') {
        renderer.spawnShockwave(ev.x, ev.y, ev.blastR, pal.bomb, pal.photophobia);
        renderer.spawnBurst(ev.x, ev.y, pal.bomb, 18, 210, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 14, ev.chainDepth > 0 ? 'DOMINÓ!' : 'CHOQUE!', pal.bomb, true);
        UTS.audio.playBomb(ev.chainDepth);
        if (!pal.photophobia) {
          session.hitStopTimer = ev.chainDepth >= 2 ? 0.042 : 0.022;
        }
      } else if (ev.kind === 'lightning') {
        const lCol = pal.lightning || pal.accent;
        renderer.spawnLightningBeam(ev.x, ev.y, ev.dir, lCol, pal.photophobia);
        renderer.spawnBurst(ev.x, ev.y, lCol, 14, 190, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 14, ev.dir === 'x' ? 'CRUZ ELÉTRICA!' : 'RAIO!', lCol, true);
        UTS.audio.playLightning();
        if (!pal.photophobia) {
          session.hitStopTimer = 0.018;
        }
      } else if (ev.kind === 'magnet_pull') {
        const mCol = pal.magnet || '#A78BFA';
        renderer.spawnShockwave(ev.x, ev.y, ev.pullR * 0.72, mCol, pal.photophobia);
        renderer.spawnBurst(ev.x, ev.y, mCol, 14, 160, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 16, 'IMPLOSÃO!', mCol, true);
        UTS.audio.playMagnetPull();
      } else if (ev.kind === 'power_boom') {
        renderer.spawnShockwave(ev.x, ev.y, ev.blastR || 54, '#FF6B35', pal.photophobia);
        renderer.spawnBurst(ev.x, ev.y, '#FF6B35', 12, 175, pal.photophobia);
        UTS.audio.playBomb(0);
      } else if (ev.kind === 'boss_shield') {
        renderer.spawnBurst(ev.x, ev.y, pal.accent, 6, 120, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 12, 'ESCUDO!', pal.accent, false);
        UTS.audio.playShieldClang();
      } else if (ev.kind === 'boss_hit') {
        const bCol = pal.boss || pal.accent2;
        renderer.spawnBurst(ev.x, ev.y, bCol, 7, 130, pal.photophobia);
        UTS.audio.playBossHit(ev.hp, ev.maxHp);
      } else if (ev.kind === 'boss_break') {
        const bCol = pal.boss || pal.accent2;
        renderer.spawnShockwave(ev.x, ev.y, ev.blastR || 112, bCol, pal.photophobia);
        renderer.spawnBurst(ev.x, ev.y, bCol, 28, 240, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 18, 'CHEFE DESTRUÍDO!', pal.accent, true);
        UTS.audio.playBossBreak();
        if (!session.isReplaying) {
          save.bossesDefeated = (save.bossesDefeated || 0) + 1;
          persistSave(save);
          unlockBadge('boss_slayer');
          if (UTS.Portal) UTS.Portal.happyTime();
        }
        if (!pal.photophobia) {
          session.hitStopTimer = 0.048;
        }
      } else if (ev.kind === 'boost') {
        renderer.spawnShockwave(ev.x, ev.y, 36, pal.boost, true);
        renderer.spawnFloatText(ev.x, ev.y - 12, '+1 ORBE!', pal.boost, false);
        UTS.audio.playBoost();
      } else if (ev.kind === 'hazard_zap') {
        const hCol = pal.hazard || '#FF1744';
        renderer.spawnBurst(ev.x, ev.y, hCol, 12, 165, pal.photophobia);
        renderer.spawnFloatText(ev.x, ev.y - 12, '✕ ANULADO!', hCol, false);
        UTS.audio.playHazardZap();
      } else if (ev.kind === 'mini_launch') {
        renderer.triggerRecoil(0.65);
        UTS.audio.playCrystalHit(2, false);
      } else if (ev.kind === 'wall' || ev.kind === 'bumper') {
        UTS.audio.playWallBounce();
      }
    }

    updateHUD();

    if (session.sim.finished && !session.roundResolved) {
      session.roundResolved = true;
      el.btnTurbo.classList.add('hidden');
      setTimeout(() => onRoundFinished(), 340);
    }
  }

  function onRoundFinished() {
    const sim = session.sim;
    if (!sim) return;

    // Se era apenas um Replay ("Rever Tiro"), reabre o resultado sem alterar pontos nem vidas!
    if (session.isReplaying) {
      session.isReplaying = false;
      if (sim.remainingCrystals === 0) {
        UTS.audio.playVictory(true);
        renderer.spawnConfetti(UTS.getPalette(save.themeId, save.colorblind));
      }
      el.modalResult.classList.remove('hidden');
      return;
    }

    const total = Math.max(1, sim.totalCrystals);
    const hitCount = total - sim.remainingCrystals;
    const pct = Math.round((hitCount / total) * 100);
    const cleared = sim.remainingCrystals === 0;

    if (sim.combo > session.maxComboSession) session.maxComboSession = sim.combo;
    if (sim.combo > save.bestCombo) save.bestCombo = sim.combo;

    // Checagem automática de Selos de Maestria
    if (cleared) unlockBadge('first_clear');
    if (sim.combo >= 20) unlockBadge('combo_20');
    if (sim.maxBombChain >= 3) unlockBadge('chain_3');
    if (session.mode === 'demolition' && cleared) unlockBadge('demo_100');
    if (session.mode === 'procedural' && cleared && session.stageNum + 1 >= 5) unlockBadge('proc_5');

    // Modo Laboratório ASMR: restaura peças automaticamente para testar de novo!
    if (session.mode === 'sandbox') {
      if (cleared) UTS.audio.playVictory();
      showToast(cleared ? `Limpeza 100%! Combo ×${sim.combo} — Peças restauradas!` : `${pct}% atingido (Combo ×${sim.combo}) — Restaurando!`);
      setTimeout(() => {
        if (session.mode === 'sandbox' && session.sandboxBlueprint) {
          loadLevelIntoSession({
            stage: 0,
            title: 'Laboratório ASMR',
            subtitle: 'Toque nas ferramentas abaixo ou dispare novamente!',
            previewBounces: 2,
            entities: session.sandboxBlueprint.map((e) => Object.assign({}, e))
          });
        }
      }, 650);
      persistSave(save);
      return;
    }

    const tierMult = (session.level && session.level.tierInfo && session.level.tierInfo.scoreMult) || 1;
    const roundPoints = Math.round(
      (cleared
        ? 250 + sim.combo * 25 + session.stageNum * 20
        : Math.round(pct * 0.9) + sim.combo * 8) * tierMult
    );

    if (cleared) {
      UTS.audio.playVictory();
      renderer.spawnConfetti(UTS.getPalette(save.themeId, save.colorblind));
      if (UTS.Portal) UTS.Portal.happyTime();
    } else {
      UTS.audio.playNearMiss();
    }
    if (UTS.Portal) UTS.Portal.gameplayStop();

    el.resCombo.textContent = `×${sim.combo}`;
    el.resOrbs.textContent = String(sim.maxOrbsSeen);
    el.resPoints.textContent = `+${roundPoints}`;
    el.btnResCopy.classList.add('hidden');
    el.dailyStrip.classList.add('hidden');
    el.btnResRevive.classList.add('hidden');
    el.btnResHint.classList.add('hidden');
    if (el.btnResRetryPerfect) el.btnResRetryPerfect.classList.add('hidden');

    // Recarga de Poderes: a cada 2 limpezas 100% ou Combo >= 20
    if ((cleared && (++session.streakClearCounter % 2 === 0)) || sim.combo >= 20) {
      if (session.powerCharges < 4) {
        session.powerCharges++;
        showToast('+1 Carga de Poder!');
      }
    }

    if (session.mode === 'campaign' || session.mode === 'procedural' || session.mode === 'streak') {
      const isProc = session.mode === 'procedural';
      const isStreak = session.mode === 'streak';
      if (cleared) {
        session.score += roundPoints;
        if (session.score > save.bestScore) save.bestScore = session.score;
        if (isStreak) {
          session.streakCount += 1;
          save.bestStreak = Math.max(save.bestStreak || 0, session.streakCount);
        } else if (isProc) {
          save.bestProcScore = Math.max(save.bestProcScore || 0, session.score);
          save.bestProcMap = Math.max(save.bestProcMap || 1, session.stageNum + 1);
        } else if (session.stageNum + 1 > save.bestStage) {
          save.bestStage = session.stageNum + 1;
        }
        persistSave(save);

        el.resKicker.textContent = isStreak
          ? `SEQUÊNCIA PERFEITA ×${session.streakCount}!`
          : isProc
            ? `MAPA #${session.stageNum} (${session.level.seedCode || ''}) LIMPO!`
            : `ARENA ${session.stageNum} CONCLUÍDA!`;
        el.resTitle.textContent = isStreak ? `×${session.streakCount}` : '100%';
        el.resDesc.textContent = isStreak
          ? `${session.streakCount} ${session.streakCount === 1 ? 'arena seguida limpa' : 'arenas seguidas limpas'} sem errar!`
          : `Limpeza total em 1 tiro! Combo máximo ×${sim.combo}.`;
        el.btnResNext.textContent = isStreak
          ? `ARENA #${session.stageNum + 1} (SEQUÊNCIA) →`
          : isProc
            ? `GERAR MAPA #${session.stageNum + 1} →`
            : `IR PARA ARENA ${session.stageNum + 1} →`;
        el.btnResNext.onclick = async () => {
          if (UTS.Portal) await UTS.Portal.maybeCommercialBreak();
          session.stageNum += 1;
          session.showHint = false;
          session.reviveUsedThisStage = false;
          el.modalResult.classList.add('hidden');
          const nextLv = (isProc || isStreak)
            ? UTS.Levels.getProceduralEndlessStage(session.stageNum, session.procRunSeed)
            : UTS.Levels.getCampaignStage(session.stageNum);
          loadLevelIntoSession(nextLv);
        };
      } else {
        session.lives -= 1;
        updateHUD();

        const rem = sim.remainingCrystals;
        const nearNote = rem === 1 && sim.closestMissDist < 18
          ? ` Passou a ${Math.max(1, Math.round(sim.closestMissDist))}mm do último cristal!`
          : '';

        if (session.lives > 0) {
          el.resKicker.textContent = rem === 1 ? 'POR UM TRIZ! SOBROU SÓ 1!' : `FALTAM ${rem} CRISTAIS`;
          el.resTitle.textContent = `${pct}%`;
          el.resDesc.textContent = `Você ainda tem ${session.lives} ${session.lives === 1 ? 'vida' : 'vidas'}.${nearNote}`;
          el.btnResNext.textContent = 'TENTAR DE NOVO ↺';
          el.btnResNext.onclick = () => {
            el.modalResult.classList.add('hidden');
            loadLevelIntoSession(session.level, true);
          };
          el.btnResHint.classList.remove('hidden');
          el.btnResHint.onclick = async () => {
            const ok = await runRewardedPlacement('Dica de Ângulo', 'hint');
            if (!ok) return;
            session.showHint = true;
            el.modalResult.classList.add('hidden');
            loadLevelIntoSession(session.level);
          };
        } else {
          if (session.score > save.bestScore) save.bestScore = session.score;
          if (isProc) save.bestProcScore = Math.max(save.bestProcScore || 0, session.score);
          if (isStreak) save.bestStreak = Math.max(save.bestStreak || 0, session.streakCount);
          persistSave(save);

          el.resKicker.textContent = isStreak ? 'FIM DA SEQUÊNCIA!' : 'FIM DAS VIDAS';
          el.resTitle.textContent = isStreak ? `×${session.streakCount}` : `${pct}%`;
          el.resDesc.textContent = isStreak
            ? `Você limpou ${session.streakCount} ${session.streakCount === 1 ? 'arena seguida' : 'arenas seguidas'} sem errar (${session.score} pts)!`
            : `Pontuação final: ${session.score} pts no ${isProc ? 'Mapa Procedural' : 'Arena'} ${session.stageNum}.${nearNote}`;
          el.btnResNext.textContent = isStreak ? 'NOVA SEQUÊNCIA (1 VIDA)' : isProc ? 'NOVA SEED PROCEDURAL' : 'RECOMEÇAR CAMPANHA';
          el.btnResNext.onclick = () => (isStreak ? startStreak() : isProc ? startProcedural() : startCampaign());

          if (!session.reviveUsedThisStage) {
            el.btnResRevive.classList.remove('hidden');
            el.btnResRevive.onclick = async () => {
              const ok = await runRewardedPlacement('+1 Vida Extra', 'revive');
              if (ok) {
                session.reviveUsedThisStage = true;
                session.lives = 1;
                session.showHint = true;
                el.modalResult.classList.add('hidden');
                loadLevelIntoSession(session.level);
              }
            };
          }
        }
      }

      const rank = UTS.getRank(Math.max(save.bestScore, session.score));
      session.lastStoryPayload = {
        modeLabel: isStreak
          ? `SEQUÊNCIA PERFEITA • 1 VIDA`
          : isProc
            ? `PROCEDURAL • MAPA #${session.stageNum} (${session.level.seedCode || ''})`
            : `CAMPANHA • ARENA ${session.stageNum}`,
        headlineValue: isStreak ? `×${session.streakCount}` : `${pct}%`,
        headlineSub: isStreak ? 'ARENAS SEGUIDAS SEM ERRAR!' : cleared ? 'LIMPEZA EM 1 TIRO!' : sim.remainingCrystals === 1 ? 'SOBROU SÓ 1 CRISTAL!' : 'REAÇÃO EM CADEIA',
        score: session.score,
        maxCombo: Math.max(session.maxComboSession, sim.combo),
        stageLabel: isStreak ? `Recorde ×${save.bestStreak || session.streakCount}` : isProc ? `Mapa #${session.stageNum}` : `Arena ${session.stageNum}`,
        rankTitle: rank.title
      };
    } else if (session.mode === 'demolition') {
      const reqPct = (session.level && session.level.passPct) || 90;
      const passedWave = cleared || pct >= reqPct;
      const megaPoints = Math.round((hitCount * 14 + sim.combo * 12 + (cleared ? 500 : passedWave ? 180 : 0)) * tierMult);

      if (passedWave) {
        UTS.audio.playVictory();
        preloadNextDemolitionWave(session.stageNum + 1);
        session.score += megaPoints;
        save.bestMegaScore = Math.max(save.bestMegaScore || 0, session.score);
        save.bestMegaWave = Math.max(save.bestMegaWave || 1, session.stageNum + 1);
        if (session.score > save.bestScore) save.bestScore = session.score;
        persistSave(save);

        el.resPoints.textContent = `+${megaPoints}`;
        el.resKicker.textContent = cleared
          ? `DEVASTAÇÃO PERFEITA 100%! (+500 BÔNUS)`
          : `ONDA ${session.stageNum} CONCLUÍDA! (${hitCount}/${total})`;
        el.resTitle.textContent = `${pct}%`;
        el.resDesc.textContent = cleared
          ? `Todos os ${total} blocos pulverizados pelas micro-bolinhas!`
          : `Você destruiu ${hitCount} de ${total} blocos (meta da Onda ${session.stageNum}: ${reqPct}%+).`;
        el.btnResNext.textContent = `PRÓXIMA ONDA (${session.stageNum + 1}) →`;
        el.btnResNext.onclick = () => {
          session.stageNum += 1;
          session.showHint = false;
          session.reviveUsedThisStage = false;
          el.modalResult.classList.add('hidden');
          loadDemolitionWaveAsync(session.stageNum);
        };

        if (!cleared && el.btnResRetryPerfect) {
          el.btnResRetryPerfect.classList.remove('hidden');
          el.btnResRetryPerfect.onclick = () => {
            el.modalResult.classList.add('hidden');
            loadLevelIntoSession(session.level);
          };
        }
      } else {
        session.lives -= 1;
        updateHUD();
        el.resPoints.textContent = '+0';

        if (session.lives > 0) {
          const needed = Math.max(1, Math.ceil(total * (reqPct / 100)) - hitCount);
          el.resKicker.textContent = needed <= 3
            ? `QUASE!! FALTARAM SÓ ${needed} BLOCOS P/ ${reqPct}%!`
            : `${hitCount}/${total} DESTRUÍDOS (META: ${reqPct}%)`;
          el.resTitle.textContent = `${pct}%`;
          el.resDesc.textContent = `Faltaram ${needed} blocos para atingir os ${reqPct}% desta onda. Restam ${session.lives} ${session.lives === 1 ? 'vida' : 'vidas'}.`;
          el.btnResNext.textContent = 'TENTAR DE NOVO ↺';
          el.btnResNext.onclick = () => {
            el.modalResult.classList.add('hidden');
            loadLevelIntoSession(session.level, true);
          };
          el.btnResHint.classList.remove('hidden');
          el.btnResHint.onclick = async () => {
            const ok = await runRewardedPlacement('Dica de Ângulo', 'hint');
            if (!ok) return;
            session.showHint = true;
            el.modalResult.classList.add('hidden');
            loadLevelIntoSession(session.level);
          };
        } else {
          save.bestMegaScore = Math.max(save.bestMegaScore || 0, session.score);
          persistSave(save);
          el.resKicker.textContent = 'FIM DAS VIDAS NA DEMOLIÇÃO';
          el.resTitle.textContent = `${pct}%`;
          el.resDesc.textContent = `Pontuação total: ${session.score} pts até a Onda ${session.stageNum}.`;
          el.btnResNext.textContent = 'RECOMEÇAR DEMOLIÇÃO';
          el.btnResNext.onclick = () => startDemolition();

          if (!session.reviveUsedThisStage) {
            el.btnResRevive.classList.remove('hidden');
            el.btnResRevive.onclick = async () => {
              const ok = await runRewardedPlacement('+1 Vida Extra', 'revive');
              if (ok) {
                session.reviveUsedThisStage = true;
                session.lives = 1;
                session.showHint = true;
                el.modalResult.classList.add('hidden');
                loadLevelIntoSession(session.level);
              }
            };
          }
        }
      }

      const rank = UTS.getRank(Math.max(save.bestScore, session.score));
      session.lastStoryPayload = {
        modeLabel: `DEMOLIÇÃO TOTAL • ONDA ${session.stageNum}`,
        headlineValue: `${hitCount}/${total}`,
        headlineSub: cleared ? '100% DEVASTAÇÃO EM 1 TIRO!' : `${pct}% PULVERIZADO!`,
        score: session.score,
        maxCombo: Math.max(session.maxComboSession, sim.combo),
        stageLabel: `Onda ${session.stageNum}`,
        rankTitle: rank.title
      };
    } else if (session.mode === 'daily') {
      session.score += roundPoints;
      session.dailyResults.push({ cleared, pct, combo: sim.combo });

      el.dailyStrip.innerHTML = session.dailyResults
        .map((r) => `<span class="daily-pip ${r.cleared ? 'clear' : r.pct >= 85 ? 'near' : 'miss'}"></span>`)
        .join('');
      el.dailyStrip.classList.remove('hidden');

      const isLast = session.dailyIndex >= UTS.DAILY_ROUNDS - 1;
      if (!isLast) {
        el.resKicker.textContent = `DIÁRIO #${session.dailyPack.info.edition} • ARENA ${session.dailyIndex + 1}/${UTS.DAILY_ROUNDS}`;
        el.resTitle.textContent = `${pct}%`;
        el.resDesc.textContent = cleared
          ? 'Arena limpa de primeira! Vamos para a próxima.'
          : `Sobraram ${sim.remainingCrystals} cristais. Próxima arena!`;
        el.btnResNext.textContent = `ARENA ${session.dailyIndex + 2}/${UTS.DAILY_ROUNDS} →`;
        el.btnResNext.onclick = () => {
          session.dailyIndex += 1;
          session.showHint = false;
          el.modalResult.classList.add('hidden');
          loadLevelIntoSession(session.dailyPack.stages[session.dailyIndex]);
        };
      } else {
        const clears = session.dailyResults.filter((r) => r.cleared).length;
        save.dailyCompletedKey = session.dailyPack.info.key;
        save.dailyBestScore = Math.max(save.dailyBestScore || 0, session.score);
        if (session.score > save.bestScore) save.bestScore = session.score;
        persistSave(save);
        unlockBadge('daily_hero');

        el.resKicker.textContent = `RESUMO DO DIÁRIO #${session.dailyPack.info.edition}`;
        el.resTitle.textContent = `${clears}/${UTS.DAILY_ROUNDS}`;
        el.resDesc.textContent = `Você limpou ${clears} de ${UTS.DAILY_ROUNDS} arenas com ${session.score} pts!`;
        el.btnResNext.textContent = 'VOLTAR AO MENU';
        el.btnResNext.onclick = () => {
          el.modalResult.classList.add('hidden');
          openHomeModal();
        };

        el.btnResCopy.classList.remove('hidden');
        el.btnResCopy.onclick = async () => {
          const txt = UTS.Share.buildDailyShareText(
            session.dailyPack.info.edition,
            session.dailyResults,
            session.score,
            session.maxComboSession
          );
          try {
            await navigator.clipboard.writeText(txt);
            showToast('Resultado copiado p/ WhatsApp!');
          } catch (_) {
            showToast('Copiado!');
          }
        };
      }

      const rank = UTS.getRank(save.bestScore);
      const clearsCount = session.dailyResults.filter((r) => r.cleared).length;
      session.lastStoryPayload = {
        modeLabel: `DESAFIO DIÁRIO #${session.dailyPack.info.edition}`,
        headlineValue: isLast ? `${clearsCount}/${UTS.DAILY_ROUNDS}` : `${pct}%`,
        headlineSub: isLast ? 'ARENAS LIMPAS HOJE' : 'REAÇÃO EM CADEIA',
        score: session.score,
        maxCombo: session.maxComboSession,
        stageLabel: `Diário #${session.dailyPack.info.edition}`,
        rankTitle: rank.title,
        emojiRow: session.dailyResults.map((r) => (r.cleared ? '💎' : r.pct >= 85 ? '🔥' : '💥')).join('')
      };
    }

    if (session.lastStoryPayload && save.badges.length > 0 && !session.lastStoryPayload.emojiRow) {
      session.lastStoryPayload.badgesLine = `SELOS DE MAESTRIA: ${save.badges.length}/${UTS.BADGES.length}`;
    }

    if (el.btnResReplay) {
      el.btnResReplay.classList.toggle('hidden', typeof session.lastShotAngle !== 'number');
    }

    if (UTS.Portal && UTS.Portal.isPortalIframe()) {
      el.btnResStory.classList.add('hidden');
      el.btnResCopy.classList.add('hidden');
    }

    el.modalResult.classList.remove('hidden');
  }

  function startInstantReplay() {
    if (!session.level || typeof session.lastShotAngle !== 'number') return;
    const angle = session.lastShotAngle;
    el.modalResult.classList.add('hidden');
    loadLevelIntoSession(session.level, true);
    session.isReplaying = true;
    session.aimAngle = angle;
    el.subtitle.textContent = 'REPLAY — Assista de novo ou toque em REC para gravar!';
    setTimeout(() => {
      if (session.isReplaying && session.sim && !session.sim.shotFired) {
        session.sim.fire(angle);
        renderer.triggerRecoil(1.0);
        UTS.audio.playLaunch();
        updateHUD();
        el.btnTurbo.classList.remove('hidden');
      }
    }, 260);
  }

  function renderStagesModal() {
    if (!el.stagesGrid) return;
    const unlockedMax = Math.max(1, save.bestStage || 1);
    const totalShown = Math.max(10, Math.min(20, unlockedMax + 2));
    el.stagesSummary.textContent = `Você desbloqueou até a Arena ${unlockedMax}. Toque para jogar direto:`;
    el.stagesGrid.innerHTML = '';
    for (let s = 1; s <= totalShown; s++) {
      const unlocked = s <= unlockedMax;
      const isBoss = s % 5 === 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `stage-tile ${unlocked ? 'unlocked' : 'locked'} ${isBoss && unlocked ? 'boss-tile' : ''}`;
      btn.innerHTML = unlocked
        ? `${isBoss ? UTS.icon('crown', 12) : ''}<span>${s}</span>`
        : UTS.icon('lock', 13);
      btn.onclick = () => {
        if (!unlocked) {
          showToast(`Vença a Arena ${s - 1} para desbloquear!`);
          return;
        }
        startCampaign(s);
      };
      el.stagesGrid.appendChild(btn);
    }
  }

  function renderBadgesModal() {
    if (!el.badgesGrid) return;
    el.badgesSummary.textContent = `${save.badges.length} de ${UTS.BADGES.length} selos desbloqueados:`;
    el.badgesGrid.innerHTML = '';
    for (const b of UTS.BADGES) {
      const unlocked = save.badges.includes(b.id);
      const card = document.createElement('div');
      card.className = `badge-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <span class="badge-ico-wrap" style="color:${unlocked ? b.color : 'var(--muted)'}">${UTS.icon(b.iconKey, 20)}</span>
        <strong>${b.name}</strong>
        <small>${b.desc}</small>
      `;
      el.badgesGrid.appendChild(card);
    }
  }

  function openHomeModal() {
    if (UTS.Portal) UTS.Portal.gameplayStop();
    refreshHomeStats();
    el.modalHome.classList.remove('hidden');
  }

  function renderThemeModal() {
    if (el.skinList) {
      el.skinList.innerHTML = '';
      for (const sk of UTS.ORB_SKINS) {
        const unlocked = UTS.isSkinUnlocked(sk, save);
        const curSkin = save.orbSkin || 'classic';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `theme-option ${curSkin === sk.id ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
        btn.innerHTML = `
          <div class="theme-row-left">
            <span class="skin-preview-box">${UTS.icon(sk.iconKey || 'skinClassic', 18)}</span>
            <div>
              <div style="font-weight:800;font-size:13px">${sk.name}</div>
              <div style="font-size:11px;opacity:0.78">${unlocked ? sk.tagline : sk.unlockReq.label}</div>
            </div>
          </div>
          <span style="font-size:11px;font-weight:800;color:var(--accent);display:inline-flex;align-items:center">${curSkin === sk.id ? 'ATIVO' : unlocked ? 'USAR' : UTS.icon('lock', 14)}</span>
        `;
        btn.onclick = () => {
          if (!unlocked) {
            showToast(sk.unlockReq.label);
            return;
          }
          save.orbSkin = sk.id;
          persistSave(save);
          renderThemeModal();
          showToast(`Skin equipada: ${sk.name}`);
        };
        el.skinList.appendChild(btn);
      }
    }

    el.themeList.innerHTML = '';
    for (const th of UTS.THEMES) {
      const unlocked = !th.unlockScore || save.bestScore >= th.unlockScore;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-option ${save.themeId === th.id ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
      const badge = th.photophobia ? '<span class="tag-chip">CONFORTO</span>' : !unlocked ? `<span class="tag-chip">${UTS.icon('lock', 11)}</span>` : '';
      btn.innerHTML = `
        <div>
          <div style="font-weight:800;font-size:13.5px;display:flex;align-items:center">${th.name}${badge}</div>
          <div style="font-size:11.5px;opacity:0.78">${unlocked ? th.tagline : th.unlockLabel}</div>
        </div>
        <div class="theme-swatches">
          <span class="swatch-dot" style="background:${th.arenaBg};border:1px solid ${th.arenaBorder}"></span>
          <span class="swatch-dot" style="background:${th.accent}"></span>
          <span class="swatch-dot" style="background:${th.accent2}"></span>
        </div>
      `;
      btn.onclick = () => {
        if (!unlocked) {
          showToast(th.unlockLabel);
          return;
        }
        save.themeId = th.id;
        persistSave(save);
        applyThemeCSS();
        renderThemeModal();
        showToast(`Tema: ${th.name}`);
      };
      el.themeList.appendChild(btn);
    }
  }

  // Controles de Mira no Canvas + Colocação de Peças no Laboratório ASMR
  function updateAimFromArenaPoint(pt) {
    if (pt.y > UTS.ARENA_H - 36) {
      session.aimCancelling = true;
      return;
    }
    session.aimCancelling = false;

    let dx = pt.x - UTS.LAUNCHER_X;
    let dy = pt.y - UTS.LAUNCHER_Y;
    // Se o dedo estiver abaixo do canhão, usa modo dial horizontal suave
    if (dy > -18) {
      const normX = Math.max(-1, Math.min(1, (pt.x - UTS.LAUNCHER_X) / 150));
      session.aimAngle = -Math.PI / 2 + normX * (Math.PI / 2 - 0.17);
      return;
    }
    const rawA = Math.atan2(dy, dx);
    session.aimAngle = Math.max(-Math.PI + 0.15, Math.min(-0.15, rawA));
  }

  function placeSandboxEntity(pt, isDragPaint = false) {
    if (!session.sim || session.sim.shotFired) return;
    const x = Math.round(Math.max(24, Math.min(UTS.ARENA_W - 24, pt.x)));
    const y = Math.round(Math.max(32, Math.min(UTS.LAUNCHER_Y - 58, pt.y)));

    if (session.sandboxTool === 'swarm') {
      // Pinta um cluster de micro-cristais sem sobrepor peças existentes!
      const offsets = isDragPaint
        ? [[0, 0], [-18, 0], [18, 0], [0, -18], [0, 18]]
        : [
            [-19, -19], [0, -19], [19, -19],
            [-19, 0],   [0, 0],   [19, 0],
            [-19, 19],  [0, 19],  [19, 19]
          ];
      let added = 0;
      for (const [ox, oy] of offsets) {
        const px = Math.max(24, Math.min(UTS.ARENA_W - 24, x + ox));
        const py = Math.max(32, Math.min(UTS.LAUNCHER_Y - 62, y + oy));
        if (UTS.Levels.isMicroSpotFree(session.sim.entities, px, py, 8.0)) {
          const ent = { id: `sb_${session.sandboxUid++}`, type: 'crystal', x: px, y: py, r: 8.0, hp: 1, maxHp: 1, alive: true };
          session.sim.entities.push(ent);
          session.sandboxBlueprint.push(Object.assign({}, ent));
          session.sim.totalCrystals++;
          session.sim.remainingCrystals++;
          added++;
        }
      }
      if (added > 0) {
        UTS.audio.playCrystalHit(Math.min(16, Math.floor(session.sim.totalCrystals / 8)), false);
        updateHUD();
      }
      return;
    }

    if (isDragPaint) return;

    const id = `sb_${session.sandboxUid++}`;
    let ent = null;
    if (session.sandboxTool === 'crystal') {
      ent = { id, type: 'crystal', x, y, r: 15, hp: 1, maxHp: 1, alive: true };
    } else if (session.sandboxTool === 'bomb') {
      ent = { id, type: 'bomb', x, y, r: 15.5, blastR: 82, alive: true };
    } else if (session.sandboxTool === 'lightning') {
      ent = { id, type: 'lightning', x, y, r: 15, dir: 'x', alive: true };
    } else if (session.sandboxTool === 'prism') {
      ent = { id, type: 'prism', x, y, r: 17, charges: 3, maxCharges: 3 };
    } else if (session.sandboxTool === 'teleport') {
      const pid = `sbtp_${session.sandboxUid++}`;
      const ax = Math.max(36, Math.min(UTS.ARENA_W - 96, x - 52));
      const bx = Math.max(96, Math.min(UTS.ARENA_W - 36, x + 52));
      const tpA = { id: `${pid}_a`, type: 'teleport', pairId: pid, slot: 'A', x: ax, y, r: 16 };
      const tpB = { id: `${pid}_b`, type: 'teleport', pairId: pid, slot: 'B', x: bx, y, r: 16 };
      session.sim.entities.push(tpA, tpB);
      session.sandboxBlueprint.push(Object.assign({}, tpA), Object.assign({}, tpB));
      UTS.audio.playTeleport();
      updateHUD();
      return;
    } else if (session.sandboxTool === 'magnet') {
      ent = { id, type: 'magnet', x, y, r: 15.5, pullR: 138, alive: true };
    } else if (session.sandboxTool === 'boss') {
      ent = { id, type: 'boss', x, y, r: 24, hp: 8, maxHp: 8, alive: true };
    } else if (session.sandboxTool === 'portal') {
      ent = { id, type: 'portal', x, y, r: 21, mult: 3, charges: 3, maxCharges: 3 };
    } else if (session.sandboxTool === 'vortex') {
      ent = { id, type: 'vortex', x, y, r: 18, pullR: 96, strength: 780, spin: 1 };
    } else if (session.sandboxTool === 'hazard') {
      ent = { id, type: 'hazard', x, y, r: 14 };
    }
    if (ent) {
      session.sim.entities.push(ent);
      session.sandboxBlueprint.push(Object.assign({}, ent));
      if (ent.type === 'crystal' || ent.type === 'boss') {
        session.sim.totalCrystals++;
        session.sim.remainingCrystals++;
      }
      UTS.audio.playCrystalHit(4, false);
      updateHUD();
    }
  }

  el.canvas.addEventListener('pointerdown', (e) => {
    if (!session.sim || session.sim.shotFired) return;
    UTS.audio.ensure();
    const pt = renderer.clientToArena(e.clientX, e.clientY);

    if (session.mode === 'sandbox' && session.sandboxTool !== 'shoot') {
      placeSandboxEntity(pt, false);
      if (session.sandboxTool === 'swarm') {
        session.isSandboxPainting = true;
        el.canvas.setPointerCapture(e.pointerId);
      }
      return;
    }

    session.isPointerAiming = true;
    el.canvas.setPointerCapture(e.pointerId);
    updateAimFromArenaPoint(pt);
  });

  el.canvas.addEventListener('pointermove', (e) => {
    if (!session.sim || session.sim.shotFired) return;
    if (session.isSandboxPainting && session.mode === 'sandbox' && session.sandboxTool === 'swarm') {
      const pt = renderer.clientToArena(e.clientX, e.clientY);
      placeSandboxEntity(pt, true);
      return;
    }
    if (!session.isPointerAiming) return;
    const pt = renderer.clientToArena(e.clientX, e.clientY);
    updateAimFromArenaPoint(pt);
  });

  el.canvas.addEventListener('pointerup', (e) => {
    if (session.isSandboxPainting) {
      session.isSandboxPainting = false;
      try { el.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      return;
    }
    if (!session.isPointerAiming) return;
    session.isPointerAiming = false;
    try { el.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    if (session.aimCancelling) {
      session.aimCancelling = false;
      showToast('Mira travada — ajuste fino com ◀ / ▶ ou toque em DISPARAR');
      return;
    }
    fireCurrentAim();
  });

  // Botões da Interface
  el.btnNudgeLeft.onclick = () => {
    session.aimAngle = Math.max(-Math.PI + 0.15, session.aimAngle - 0.0105);
  };
  el.btnNudgeRight.onclick = () => {
    session.aimAngle = Math.min(-0.15, session.aimAngle + 0.0105);
  };
  el.btnFire.onclick = () => fireCurrentAim();

  el.btnHint.onclick = async () => {
    if (!session.level || session.mode === 'sandbox') {
      showToast('No Laboratório qualquer ângulo vale!');
      return;
    }
    if (session.showHint) {
      showToast('A zona aproximada já está visível — ache o grau exato!');
      return;
    }
    if (session.hintsLeft <= 0) {
      showToast('Sem dicas restantes nesta partida!');
      return;
    }
    const ok = await runRewardedPlacement('Zona de Dica', 'hint');
    if (!ok) return;
    session.hintsLeft -= 1;
    session.showHint = true;
    updateHUD();
  };

  el.btnTurbo.onclick = () => {
    session.turbo = !session.turbo;
    el.btnTurbo.classList.toggle('active', session.turbo);
  };

  el.btnHome.onclick = () => openHomeModal();

  el.btnPhotophobia.onclick = () => {
    save.themeId = save.themeId === 'fotofobia' ? 'neon' : 'fotofobia';
    persistSave(save);
    applyThemeCSS();
    showToast(save.themeId === 'fotofobia' ? 'Modo Fotofobia Suave ativado' : 'Tema Arcade Prisma ativado');
  };

  el.btnSound.onclick = () => {
    save.muted = !save.muted;
    UTS.audio.muted = save.muted;
    persistSave(save);
    applyThemeCSS();
    showToast(save.muted ? 'Som silenciado' : 'Áudio ASMR ativado');
  };

  el.btnToggleCb.onclick = () => {
    save.colorblind = !save.colorblind;
    persistSave(save);
    applyThemeCSS();
    showToast(save.colorblind ? 'Modo Daltônico ativado (formas + Okabe-Ito)' : 'Modo Daltônico desativado');
  };

  el.btnRec.onclick = () => {
    if (!recorder.isSupported()) {
      showToast('Gravação WebM não suportada neste navegador');
      return;
    }
    if (recorder.recording) {
      recorder.stop();
      el.btnRec.classList.remove('recording');
      el.recLabel.textContent = 'REC';
      showToast('Clipe WebM salvo!');
    } else {
      if (recorder.start()) {
        el.btnRec.classList.add('recording');
        el.recLabel.textContent = 'STOP';
        showToast('Gravando gameplay p/ TikTok & Reels...');
      }
    }
  };

  el.btnPlayCampaign.onclick = () => startCampaign();
  el.btnPlayDemolition.onclick = () => startDemolition();
  if (el.btnPlayProcedural) el.btnPlayProcedural.onclick = () => startProcedural();
  if (el.btnPlayStreak) el.btnPlayStreak.onclick = () => startStreak();
  el.btnPlayDaily.onclick = () => startDaily();
  el.btnPlaySandbox.onclick = () => startSandbox(false);

  if (el.powerBar) {
    el.powerBar.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-power]');
      if (!btn || !session.sim || session.sim.shotFired) return;
      const pid = btn.getAttribute('data-power');
      const isSandbox = session.mode === 'sandbox';
      if (session.armedPower === pid) {
        session.armedPower = null;
        updateHUD();
        return;
      }
      if (!isSandbox && session.powerCharges <= 0) {
        showToast('Sem cargas! Faça limpezas 100% ou Combo ×20 para recarregar.');
        return;
      }
      session.armedPower = pid;
      updateHUD();
      const def = UTS.ORB_POWERS ? UTS.ORB_POWERS.find((p) => p.id === pid) : null;
      if (def) {
        const isEn = !!(UTS.i18n && UTS.i18n.lang === 'en');
        showToast(`${isEn ? def.nameEn : def.name}: ${isEn ? def.descEn : def.desc}`);
      }
    });
  }

  if (el.btnSandboxMega) {
    el.btnSandboxMega.onclick = () => {
      startSandbox(true);
      showToast('Mega Colmeia carregada no Laboratório!');
    };
  }

  if (el.btnHelp && el.modalHelp) {
    el.btnHelp.onclick = () => el.modalHelp.classList.remove('hidden');
    el.btnCloseHelp.onclick = () => el.modalHelp.classList.add('hidden');
  }

  if (el.btnSeed && el.modalSeed) {
    el.btnSeed.onclick = () => {
      const code = (session.level && session.level.seedCode) || '0000';
      el.seedCurrentDisplay.textContent = `#${code}`;
      el.inputSeed.value = '';
      el.modalSeed.classList.remove('hidden');
    };
    el.btnCloseSeed.onclick = () => el.modalSeed.classList.add('hidden');
    el.btnCopySeed.onclick = async () => {
      const code = (session.level && session.level.seedCode) || '0000';
      const url = `https://guilhermelobo9-cmd.github.io/um-tiro-so/?seed=${code}`;
      try {
        await navigator.clipboard.writeText(`🎲 Desafio no Um Tiro Só — Seed #${code}\n${url}`);
        showToast(`Link da Seed #${code} copiado!`);
      } catch (_) {
        showToast(`Seed #${code} pronta!`);
      }
    };
    el.btnLoadSeed.onclick = () => {
      const raw = (el.inputSeed.value || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
      if (!raw) {
        showToast('Digite um código hexadecimal (ex: EB4E)');
        return;
      }
      const parsed = parseInt(raw, 16);
      el.modalSeed.classList.add('hidden');
      // Ajusta o runSeed para que o Mapa 1 gere exatamente a seed digitada!
      const adjustedRunSeed = ((parsed ^ Math.imul(1, 0x9E3779B9)) >>> 0);
      startProcedural(adjustedRunSeed);
      showToast(`Mapa carregado com Seed #${raw.padStart(4, '0').slice(-4)}!`);
    };
  }

  el.btnOpenThemes.onclick = () => {
    renderThemeModal();
    el.modalThemes.classList.remove('hidden');
  };
  el.btnCloseThemes.onclick = () => el.modalThemes.classList.add('hidden');

  if (el.btnToggleLang && UTS.i18n) {
    el.btnToggleLang.onclick = () => {
      const next = UTS.i18n.lang === 'en' ? 'pt' : 'en';
      save.lang = next;
      persistSave(save);
      UTS.i18n.setLang(next);
      applyThemeCSS();
      refreshHomeStats();
      updateHUD();
      showToast(next === 'en' ? 'Language: English' : 'Idioma: Português');
    };
  }

  if (el.btnOpenStages && el.modalStages) {
    el.btnOpenStages.onclick = () => {
      renderStagesModal();
      el.modalStages.classList.remove('hidden');
    };
    el.btnCloseStages.onclick = () => el.modalStages.classList.add('hidden');
  }

  if (el.btnOpenBadges && el.modalBadges) {
    el.btnOpenBadges.onclick = () => {
      renderBadgesModal();
      el.modalBadges.classList.remove('hidden');
    };
    el.btnCloseBadges.onclick = () => el.modalBadges.classList.add('hidden');
  }

  if (el.btnResReplay) {
    el.btnResReplay.onclick = () => startInstantReplay();
  }

  el.btnResStory.onclick = async () => {
    if (!session.lastStoryPayload) return;
    const pal = UTS.getPalette(save.themeId, save.colorblind);
    const res = await UTS.Share.shareOrDownloadStoryCard(session.lastStoryPayload, pal);
    if (res === 'downloaded') showToast('Card Stories 1080×1920 baixado!');
  };

  // Ferramentas do Sandbox
  el.sandboxToolbar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-tool]');
    if (!btn) return;
    session.sandboxTool = btn.getAttribute('data-tool');
    updateSandboxToolButtons();
  });

  el.btnSandboxReset.onclick = () => {
    if (!session.sandboxBlueprint) return;
    loadLevelIntoSession({
      stage: 0,
      title: 'Laboratório ASMR',
      subtitle: 'Peças restauradas! Mire ou adicione mais elementos.',
      previewBounces: 2,
      entities: session.sandboxBlueprint.map((e) => Object.assign({}, e))
    });
  };

  el.btnSandboxClear.onclick = () => {
    session.sandboxBlueprint = [];
    loadLevelIntoSession({
      stage: 0,
      title: 'Laboratório ASMR',
      subtitle: 'Arena limpa — escolha +◆ Cristal, +✺ Bomba ou +×3 Portal!',
      previewBounces: 2,
      entities: []
    });
  };

  // Atalhos de Teclado (Desktop)
  window.addEventListener('keydown', (e) => {
    if (!el.modalHome.classList.contains('hidden') || !el.modalResult.classList.contains('hidden')) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      session.aimAngle = Math.max(-Math.PI + 0.15, session.aimAngle - 0.012);
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
      session.aimAngle = Math.min(-0.15, session.aimAngle + 0.012);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      fireCurrentAim();
    } else if (e.key === 'r' || e.key === 'R') {
      if (session.sim && session.sim.shotFired && !session.sim.finished) {
        abortActiveShot();
      }
    }
  });

  window.addEventListener('resize', () => renderer.resize());

  // Loop Principal 60/120Hz
  let lastTs = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    const pal = UTS.getPalette(save.themeId, save.colorblind);
    let slowMoInfo = null;

    if (session.sim && !session.sim.shotFired) {
      // Escudos móveis e escudos rotativos dos Chefes giram suavemente também durante a mira!
      const tNow = performance.now() / 1000;
      for (const e of session.sim.entities) {
        if (e.type === 'bumper' && e.moveAmp) {
          const off = Math.sin(tNow * (e.moveSpeed || 1.5) + (e.movePhase || 0)) * e.moveAmp;
          e.x1 = e.baseX1 + off;
          e.x2 = e.baseX2 + off;
        } else if (e.type === 'boss' && e.alive) {
          e.shieldAngle = (e.shieldAngle || -Math.PI / 2) + (e.shieldSpeed || 1.25) * rawDt;
        }
      }
    }

    if (session.sim && session.sim.shotFired && !session.sim.finished) {
      if (session.hitStopTimer > 0) {
        session.hitStopTimer -= rawDt;
      } else {
        slowMoInfo = !pal.photophobia ? session.sim.shouldSlowMo() : null;
        if (slowMoInfo && !session.slowMoCuePlayed) {
          session.slowMoCuePlayed = true;
          UTS.audio.playSlowMoCue();
        }
        const timeScale = session.turbo ? 3.5 : slowMoInfo ? 0.32 : 1.0;
        session.sim.stepFrame(rawDt * timeScale);
        processSimulationEvents();
      }
    }

    renderer.updateFX(rawDt);

    const curOrbR = session.level && session.level.orbRadius ? session.level.orbRadius : 7.5;
    const curSalvo = session.level && session.level.salvoCount ? session.level.salvoCount : 1;

    const previewLen = session.level && session.level.previewLength ? session.level.previewLength : 210;
    const previewBnc = session.level && typeof session.level.previewBounces === 'number' ? session.level.previewBounces : 1;

    const aimPoints = session.sim && !session.sim.shotFired
      ? UTS.computeAimPreview(session.sim.entities, session.aimAngle, previewLen, previewBnc, curOrbR)
      : null;

    const ghostAimPoints = session.sim && !session.sim.shotFired && typeof session.lastAimAngle === 'number'
      ? UTS.computeAimPreview(session.sim.entities, session.lastAimAngle, previewLen, previewBnc, curOrbR)
      : null;

    const fuzzyHintAngle = session.level && typeof session.level.solutionAngle === 'number'
      ? session.level.solutionAngle + (session.level.hintOffset || 0)
      : null;

    const feverThreshold = session.level && session.level.isMega ? 30 : 10;
    const isFever = !!(session.sim && session.sim.shotFired && !session.sim.finished && session.sim.combo >= feverThreshold);

    renderer.render({
      palette: pal,
      colorblind: save.colorblind,
      entities: session.sim ? session.sim.entities : [],
      orbs: session.sim ? session.sim.orbs : [],
      shotFired: session.sim ? session.sim.shotFired : false,
      combo: session.sim ? session.sim.combo : 0,
      orbRadius: curOrbR,
      salvoCount: curSalvo,
      orbSkin: save.orbSkin || 'classic',
      fever: isFever,
      aimAngle: session.aimAngle,
      lastAimAngle: session.lastAimAngle,
      aimPoints,
      ghostAimPoints,
      activePower: session.armedPower,
      aimCancelling: session.aimCancelling,
      showHint: session.showHint,
      solutionAngle: fuzzyHintAngle,
      slowMoTarget: slowMoInfo ? slowMoInfo.target : null
    });

    requestAnimationFrame(loop);
  }

  // Inicialização (suporta Poki SDK, CrazyGames SDK, AdMob, i18n EN/PT e ?seed=XXXX!)
  hydrateStaticIcons();
  if (UTS.i18n) {
    const startLang = save.lang || UTS.i18n.lang;
    UTS.i18n.setLang(startLang);
  }
  applyThemeCSS();
  initAdMobIfNative();
  if (UTS.Portal) {
    UTS.Portal.init().then(() => {
      if (UTS.Portal.isPortalIframe() && el.btnCopySeed) {
        el.btnCopySeed.classList.add('hidden');
      }
    });
  }
  const urlSeedRaw = new URLSearchParams(window.location.search).get('seed');
  if (urlSeedRaw && /^[0-9a-fA-F]{1,6}$/.test(urlSeedRaw)) {
    const parsed = parseInt(urlSeedRaw, 16);
    const adjustedRunSeed = ((parsed ^ Math.imul(1, 0x9E3779B9)) >>> 0);
    startProcedural(adjustedRunSeed);
    showToast(`Seed #${urlSeedRaw.toUpperCase().padStart(4, '0').slice(-4)} carregada!`);
  } else {
    loadLevelIntoSession(UTS.Levels.getCampaignStage(1));
    openHomeModal();
  }
  requestAnimationFrame(loop);

  // Registro opcional de Service Worker PWA (desativado dentro de iframes Poki / CrazyGames)
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !(UTS.Portal && UTS.Portal.isPortalIframe())) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
