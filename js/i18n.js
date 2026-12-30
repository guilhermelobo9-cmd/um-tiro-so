// Sistema Bilíngue Automático (PT-BR / EN) para Web, Poki e CrazyGames — One Shot - Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  const DICT = {
    pt: {
      brandBadge: 'REAÇÃO EM CADEIA • FÍSICA + ASMR',
      heroTitle: 'UM TIRO SÓ',
      heroDesc: 'Você tem <strong>apenas 1 disparo</strong>. Atravesse portais <strong>×3</strong>, curve em vórtices e detone bombas em dominó para limpar <strong>100% dos cristais</strong>.',
      btnCampaign: 'JOGAR CAMPANHA',
      btnCampaignSub: '1 tiro por arena • Progressão em 5 patamares',
      btnDemolition: 'DEMOLIÇÃO TOTAL (100+ ALVOS)',
      btnDemolitionSub: 'Rajada de 5 micro-bolinhas • Mega destruição',
      btnProcedural: 'MAPAS PROCEDURAIS (INFINITO)',
      btnProceduralSub: 'Mapas inéditos por seed • 6 biomas + Chefes',
      btnStreak: 'SEQUÊNCIA PERFEITA (1 VIDA)',
      btnStreakSub: 'Sem erro! Quantas arenas seguidas você limpa?',
      btnDaily: 'DESAFIO DIÁRIO',
      btnDailySub: '5 arenas iguais para todo mundo hoje',
      btnSandbox: 'LABORATÓRIO ASMR',
      btnSandboxSub: 'Pinte centenas de blocos e monte cascatas',
      btnStages: 'Fases',
      btnThemes: 'Temas',
      btnCbOff: 'Dalt.: OFF',
      btnCbOn: 'Dalt.: ON',
      lblLives: 'VIDAS',
      lblRound: 'RODADA',
      lblMode: 'MODO',
      lblFree: 'LIVRE',
      lblTargets: 'ALVOS',
      lblCombo: 'COMBO',
      lblScore: 'PONTOS',
      fireBtn: 'DISPARAR 1 TIRO',
      abortBtn: 'ENCERRAR TIRO',
      hintLabel: 'Dica',
      hintActive: 'Ativa',
      hintFree: 'Livre',
      replayBtn: 'Rever Tiro',
      storyBtn: 'Card Stories',
      copyBtn: 'Copiar',
      reviveBtn: 'GANHAR +1 VIDA EXTRA',
      reviveSub: 'Assista a um anúncio curto para continuar na mesma arena',
      tryHintBtn: 'Tentar com Zona de Dica',
      retryPerfectBtn: 'Tentar 100% Perfeito nesta Onda',
      stagesTitle: 'Arenas da Campanha',
      badgesTitle: 'Selos de Maestria',
      themesTitle: 'Temas & Skins de Orbes',
      helpTitle: 'Guia Rápido das Peças',
      seedTitle: 'Desafio por Seed',
      copyLink: 'Copiar Link',
      playSeed: 'JOGAR SEED',
      langLabel: 'Idioma',
      recordLine: (score, combo) => `Recorde: ${score} pts • Combo Máx: ×${combo}`,
      replaySubtitle: 'REPLAY — Assista de novo ou toque em REC para gravar!'
    },
    en: {
      brandBadge: 'CHAIN REACTION • PHYSICS + ASMR',
      heroTitle: 'ONE SHOT',
      heroDesc: 'You get <strong>just 1 shot</strong>. Split through <strong>×3 portals</strong>, bend around vortices and trigger domino shockwaves to clear <strong>100% of the arena</strong>.',
      btnCampaign: 'PLAY CAMPAIGN',
      btnCampaignSub: '1 shot per arena • 5 progressive tiers',
      btnDemolition: 'TOTAL DEMOLITION (100+ TARGETS)',
      btnDemolitionSub: '5 micro-ball burst • Massive destruction',
      btnProcedural: 'PROCEDURAL MAPS (ENDLESS)',
      btnProceduralSub: 'Infinite seed maps • 6 biomes + Bosses',
      btnStreak: 'PERFECT STREAK (1 LIFE)',
      btnStreakSub: 'Zero mistakes! How many arenas in a row?',
      btnDaily: 'DAILY CHALLENGE',
      btnDailySub: '5 synced arenas for everyone today',
      btnSandbox: 'ASMR SANDBOX',
      btnSandboxSub: 'Paint hundreds of blocks and build chains',
      btnStages: 'Stages',
      btnThemes: 'Themes',
      btnCbOff: 'Colorbl.: OFF',
      btnCbOn: 'Colorbl.: ON',
      lblLives: 'LIVES',
      lblRound: 'ROUND',
      lblMode: 'MODE',
      lblFree: 'FREE',
      lblTargets: 'TARGETS',
      lblCombo: 'COMBO',
      lblScore: 'SCORE',
      fireBtn: 'FIRE 1 SHOT',
      abortBtn: 'END SHOT',
      hintLabel: 'Hint',
      hintActive: 'Active',
      hintFree: 'Free',
      replayBtn: 'Replay Shot',
      storyBtn: 'Story Card',
      copyBtn: 'Copy',
      reviveBtn: 'GET +1 EXTRA LIFE',
      reviveSub: 'Watch a short ad to continue on this arena',
      tryHintBtn: 'Retry with Aim Hint',
      retryPerfectBtn: 'Retry for 100% Perfect',
      stagesTitle: 'Campaign Arenas',
      badgesTitle: 'Mastery Badges',
      themesTitle: 'Themes & Orb Skins',
      helpTitle: 'Quick Piece Guide',
      seedTitle: 'Seed Challenge',
      copyLink: 'Copy Link',
      playSeed: 'PLAY SEED',
      langLabel: 'Language',
      recordLine: (score, combo) => `Best: ${score} pts • Max Combo: ×${combo}`,
      replaySubtitle: 'REPLAY — Watch again or tap REC to record!'
    }
  };

  function detectDefaultLang() {
    const params = new URLSearchParams(window.location.search);
    const ql = (params.get('lang') || '').toLowerCase();
    if (ql === 'en' || ql === 'pt') return ql;
    // Em portais globais (Poki / CrazyGames), prioriza o idioma do navegador (EN fora do Brasil/Portugal)
    const nav = (navigator.language || 'en').toLowerCase();
    return nav.startsWith('pt') ? 'pt' : 'en';
  }

  UTS.i18n = {
    lang: detectDefaultLang(),

    setLang(l) {
      this.lang = l === 'en' ? 'en' : 'pt';
      document.documentElement.lang = this.lang === 'en' ? 'en' : 'pt-BR';
      this.applyStaticDOM();
    },

    t(key, ...args) {
      const table = DICT[this.lang] || DICT.pt;
      const val = table[key] !== undefined ? table[key] : DICT.pt[key];
      if (typeof val === 'function') return val(...args);
      return val !== undefined ? val : key;
    },

    applyStaticDOM() {
      const setTxt = (id, key) => {
        const node = document.getElementById(id);
        if (node) node.textContent = this.t(key);
      };
      const setHtml = (id, key) => {
        const node = document.getElementById(id);
        if (node) node.innerHTML = this.t(key);
      };

      setTxt('home-brand-badge', 'brandBadge');
      setTxt('home-title', 'heroTitle');
      setHtml('home-hero-desc', 'heroDesc');
      setTxt('lbl-play-campaign', 'btnCampaign');
      setTxt('campaign-continue-label', 'btnCampaignSub');
      setTxt('lbl-play-demolition', 'btnDemolition');
      setTxt('lbl-play-procedural', 'btnProcedural');
      setTxt('lbl-play-streak', 'btnStreak');
      setTxt('lbl-play-daily', 'btnDaily');
      setTxt('lbl-play-sandbox', 'btnSandbox');
      setTxt('lbl-play-sandbox-sub', 'btnSandboxSub');
      setTxt('lbl-targets', 'lblTargets');
      setTxt('lbl-combo', 'lblCombo');
      setTxt('lbl-score', 'lblScore');
      setTxt('lbl-btn-stages', 'btnStages');
      setTxt('lbl-btn-themes', 'btnThemes');
      setTxt('lbl-res-replay', 'replayBtn');
      setTxt('lbl-res-story', 'storyBtn');
      setTxt('lbl-res-copy', 'copyBtn');
      setTxt('lbl-res-revive', 'reviveBtn');
      setTxt('lbl-res-revive-sub', 'reviveSub');
      setTxt('lbl-res-hint', 'tryHintBtn');
      setTxt('btn-res-retry-perfect', 'retryPerfectBtn');
      setTxt('lbl-stages-title', 'stagesTitle');
      setTxt('lbl-badges-title', 'badgesTitle');
      setTxt('themes-title', 'themesTitle');
      setTxt('help-title', 'helpTitle');
      setTxt('lbl-seed-title', 'seedTitle');
      setTxt('lbl-copy-seed', 'copyLink');
      setTxt('btn-load-seed', 'playSeed');
    }
  };
})();
