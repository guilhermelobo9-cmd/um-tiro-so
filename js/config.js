// Configurações globais, paletas acessíveis (incluindo Fotofobia e Daltônico), ranks e constantes — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  UTS.GAME_VERSION = '2.0.0';
  UTS.ARENA_W = 360;
  UTS.ARENA_H = 560;
  UTS.LAUNCHER_X = 180;
  UTS.LAUNCHER_Y = 520;
  UTS.DAILY_ROUNDS = 5;
  UTS.MAX_LIVES = 3;
  UTS.BASE_BOUNCES = 3;
  UTS.MAX_ORBS = 28;
  UTS.MEGA_ORB_R = 4.0;
  UTS.MEGA_SALVO_COUNT = 5;
  UTS.MEGA_BASE_BOUNCES = 4;
  UTS.MEGA_MAX_ORBS = 64;
  UTS.MEGA_PASS_PCT = 100;

  // IDs Google AdMob (modo de teste seguro por padrão; pronto p/ Play Store)
  UTS.ADMOB = {
    IS_TESTING: true,
    APP_ID: 'ca-app-pub-3940256099942544~3347511713',
    REWARDED_EXTRA_LIFE_ID: 'ca-app-pub-3940256099942544/5224354917',
    REWARDED_HINT_ID: 'ca-app-pub-3940256099942544/5224354917'
  };

  // 4 temas visuais completos — incluindo Modo Fotofobia (baixo brilho, zero flash)
  UTS.THEMES = [
    {
      id: 'neon',
      name: 'Arcade Prisma',
      tagline: 'Contraste profundo e trilhas luminosas',
      dark: true,
      photophobia: false,
      metaColor: '#0B0E1A',
      bgTop: '#0D1224',
      bgBottom: '#080B16',
      arenaBg: '#10162B',
      arenaBorder: '#26335E',
      gridDot: 'rgba(130, 160, 255, 0.10)',
      ink: '#F4F7FF',
      muted: '#94A3C8',
      panel: 'rgba(20, 27, 51, 0.88)',
      accent: '#00E5FF',
      accent2: '#FF3D8B',
      orb: '#FFFFFF',
      orbGlow: '#00E5FF',
      crystal1: '#00E5FF',
      crystal2: '#FFB800',
      crystal3: '#FF3D8B',
      portal2: '#39FF88',
      portal3: '#B967FF',
      bomb: '#FF4D4D',
      vortex: '#7C5CFF',
      bumper: '#3B4D80',
      bumperEdge: '#7391E0',
      boost: '#FFE600',
      hazard: '#FF1744',
      lightning: '#5CF2FF',
      prism: '#4DFFE3',
      teleportA: '#38BDF8',
      teleportB: '#FF9F1C',
      magnet: '#A78BFA',
      pierce: '#FFE066',
      boss: '#FF2E93'
    },
    {
      id: 'ceramic',
      name: 'Estúdio Cerâmica',
      tagline: 'Claro editorial tátil para jogar de dia',
      dark: false,
      photophobia: false,
      metaColor: '#F5EFE4',
      bgTop: '#F7F1E6',
      bgBottom: '#EAE0CF',
      arenaBg: '#FCF8F2',
      arenaBorder: '#D4C5AE',
      gridDot: 'rgba(72, 54, 38, 0.10)',
      ink: '#231A14',
      muted: '#736253',
      panel: 'rgba(255, 251, 245, 0.92)',
      accent: '#E04F33',
      accent2: '#1B7F79',
      orb: '#231A14',
      orbGlow: '#E04F33',
      crystal1: '#1B7F79',
      crystal2: '#D98218',
      crystal3: '#C9384A',
      portal2: '#1F9D55',
      portal3: '#7A42C4',
      bomb: '#E03E2D',
      vortex: '#3B5BDB',
      bumper: '#D8CBB8',
      bumperEdge: '#7C6A56',
      boost: '#C79200',
      hazard: '#B81D24',
      lightning: '#0B84D6',
      prism: '#0EA5A4',
      teleportA: '#0284C7',
      teleportB: '#D97706',
      magnet: '#6D28D9',
      pierce: '#D97706',
      boss: '#B5175B'
    },
    {
      id: 'fotofobia',
      name: 'Fotofobia Suave',
      tagline: 'Baixa luminância, tons quentes e zero flashes',
      dark: true,
      photophobia: true,
      metaColor: '#141311',
      bgTop: '#161513',
      bgBottom: '#100F0D',
      arenaBg: '#1B1916',
      arenaBorder: '#332E28',
      gridDot: 'rgba(210, 190, 165, 0.06)',
      ink: '#D9CFC1',
      muted: '#8E8375',
      panel: 'rgba(30, 27, 24, 0.94)',
      accent: '#C98A4B',
      accent2: '#6F9E8C',
      orb: '#E3D7C6',
      orbGlow: '#C98A4B',
      crystal1: '#6F9E8C',
      crystal2: '#C98A4B',
      crystal3: '#B8665E',
      portal2: '#7EA368',
      portal3: '#957AA6',
      bomb: '#C26A51',
      vortex: '#6A83A8',
      bumper: '#2B2722',
      bumperEdge: '#595045',
      boost: '#BFA054',
      hazard: '#A8423B',
      lightning: '#8FB5A3',
      prism: '#8BB8A8',
      teleportA: '#6E9CB8',
      teleportB: '#C98A4B',
      magnet: '#8E7BA8',
      pierce: '#C9A45C',
      boss: '#C77A6B'
    },
    {
      id: 'sunset',
      name: 'Horizonte Synth',
      tagline: 'Crepúsculo quente com ouro e magenta',
      dark: true,
      photophobia: false,
      unlockScore: 1500,
      unlockLabel: 'Faça 1.500 pts para desbloquear',
      metaColor: '#1A0D1E',
      bgTop: '#241029',
      bgBottom: '#120817',
      arenaBg: '#1E0E24',
      arenaBorder: '#4F2559',
      gridDot: 'rgba(255, 175, 130, 0.09)',
      ink: '#FFF2F7',
      muted: '#C49BB8',
      panel: 'rgba(38, 17, 46, 0.90)',
      accent: '#FF9E3D',
      accent2: '#FF477E',
      orb: '#FFF8EB',
      orbGlow: '#FF9E3D',
      crystal1: '#FF9E3D',
      crystal2: '#FFD166',
      crystal3: '#FF477E',
      portal2: '#2EC4B6',
      portal3: '#C77DFF',
      bomb: '#FF595E',
      vortex: '#9B5DE5',
      bumper: '#3D1E47',
      bumperEdge: '#9E528E',
      boost: '#FFE066',
      hazard: '#FF2A54',
      lightning: '#FFD166',
      prism: '#4CC9F0',
      teleportA: '#38BDF8',
      teleportB: '#FF9E3D',
      magnet: '#C084FC',
      pierce: '#FFE066',
      boss: '#FF477E'
    }
  ];

  // Paleta Okabe-Ito segura para daltonismo (aplicada sobre qualquer tema quando Modo Daltônico está ativo)
  UTS.COLORBLIND_OVERRIDES = {
    crystal1: '#56B4E9', // Azul céu (1 HP — círculo)
    crystal2: '#E69F00', // Laranja âmbar (2 HP — losango)
    crystal3: '#CC79A7', // Rosa púrpura (3 HP — hexágono)
    portal2: '#009E73',  // Verde azulado (x2)
    portal3: '#F0E442',  // Amarelo alto contraste (x3)
    bomb: '#D55E00',     // Vermelhão (estrela)
    vortex: '#0072B2',   // Azul cobalto (espiral)
    prism: '#56B4E9',    // Azul céu (triângulo divisor)
    teleportA: '#0072B2',
    teleportB: '#E69F00',
    magnet: '#CC79A7',
    pierce: '#F0E442',
    boost: '#F0E442'
  };

  UTS.ORB_SKINS = [
    {
      id: 'classic',
      name: 'Prisma Puro',
      tagline: 'Núcleo luminoso clássico com trilha suave',
      iconKey: 'skinClassic',
      unlockReq: null
    },
    {
      id: 'comet',
      name: 'Cometa Estelar',
      tagline: 'Estrela dourada com rastros de poeira cósmica',
      iconKey: 'skinComet',
      unlockReq: null
    },
    {
      id: 'plasma',
      name: 'Esfera Plasma',
      tagline: 'Arcos elétricos giratórios de alta energia',
      iconKey: 'skinPlasma',
      unlockReq: { type: 'score', value: 500, label: 'Faça 500 pts para desbloquear' }
    },
    {
      id: 'blade',
      name: 'Lâmina Prisma',
      tagline: 'Shuriken geométrica giratória cortando a arena',
      iconKey: 'skinBlade',
      unlockReq: { type: 'combo', value: 18, label: 'Faça Combo ×18 para desbloquear' }
    },
    {
      id: 'supernova',
      name: 'Coroa Supernova',
      tagline: 'Halo prismático multicolorido dos mestres',
      iconKey: 'skinSupernova',
      unlockReq: { type: 'boss', value: 1, label: 'Destrua 1 Núcleo Chefe para desbloquear' }
    }
  ];

  UTS.isSkinUnlocked = function (skin, save) {
    if (!skin || !skin.unlockReq) return true;
    const req = skin.unlockReq;
    if (req.type === 'score') return Math.max(save.bestScore || 0, save.bestMegaScore || 0) >= req.value;
    if (req.type === 'combo') return (save.bestCombo || 0) >= req.value;
    if (req.type === 'boss') return (save.bossesDefeated || 0) >= req.value;
    return false;
  };

  UTS.getDifficultyTier = function (levelNum, isMega = false) {
    const n = Math.max(1, levelNum || 1);
    if (!isMega) {
      if (n <= 3) {
        const b = n <= 2 ? 6 : 5;
        return {
          tier: 1, id: 'warmup', label: 'AQUECIMENTO', stars: '★☆☆☆', color: '#39FF88',
          scoreMult: 1.0, baseBounces: b, previewLength: n === 1 ? 390 : 340, previewBounces: 2,
          minPct: n === 1 ? 48 : n === 2 ? 38 : 30,
          maxPct: n === 1 ? 68 : n === 2 ? 54 : 44,
          allowHazards: false, allowMoving: false, blockStraight: n >= 3,
          rulesText: 'Mira longa • Laterais ricocheteiam'
        };
      }
      if (n <= 6) {
        return {
          tier: 2, id: 'tactical', label: 'TÁTICO', stars: '★★☆☆', color: '#00E5FF',
          scoreMult: 1.25, baseBounces: 5, previewLength: 270, previewBounces: 2,
          minPct: 24, maxPct: 36,
          allowHazards: false, allowMoving: false, blockStraight: true,
          rulesText: 'Blindagem & Raios • Mira média'
        };
      }
      if (n <= 10) {
        return {
          tier: 3, id: 'danger', label: 'PERIGO', stars: '★★★☆', color: '#FFB800',
          scoreMult: 1.5, baseBounces: n <= 8 ? 4 : 3, previewLength: 195, previewBounces: 1,
          minPct: 12, maxPct: 22,
          allowHazards: true, allowMoving: n >= 7, blockStraight: true,
          rulesText: n >= 7 ? 'Minas ✕ • Escudo Móvel' : 'Minas ✕ • Mira média'
        };
      }
      if (n <= 15) {
        return {
          tier: 4, id: 'veteran', label: 'VETERANO', stars: '★★★★', color: '#FF3D8B',
          scoreMult: 2.0, baseBounces: 3, previewLength: 145, previewBounces: 0,
          minPct: 7, maxPct: 13,
          allowHazards: true, allowMoving: true, blockStraight: true,
          rulesText: 'Mira curta • Minas ✕'
        };
      }
      return {
        tier: 5, id: 'legend', label: 'LENDÁRIO', stars: 'MESTRE', color: '#B967FF',
        scoreMult: 2.5, baseBounces: 3, previewLength: 120, previewBounces: 0,
        minPct: 5, maxPct: 9,
        allowHazards: true, allowMoving: true, blockStraight: true,
        rulesText: 'Mira sniper • Minas ✕ • ×2.5 pts'
      };
    }

    // Patamares progressivos do Modo Demolição Total (Ondas 1 -> ∞)
    if (n <= 2) {
      const passPct = n === 1 ? 75 : 80;
      return {
        tier: 1, id: 'warmup', label: 'AQUECIMENTO', stars: '★☆☆☆', color: '#39FF88',
        scoreMult: 1.0, baseBounces: 5, previewLength: 320, previewBounces: 2,
        passPct, minPct: n === 1 ? 52 : 42, maxPct: n === 1 ? 75 : 62,
        allowHazards: false, allowMoving: false, blockStraight: false,
        rulesText: `Meta ${passPct}% • 5 micro-bolinhas`
      };
    }
    if (n <= 4) {
      const passPct = n === 3 ? 85 : 88;
      return {
        tier: 2, id: 'tactical', label: 'TÁTICO', stars: '★★☆☆', color: '#00E5FF',
        scoreMult: 1.3, baseBounces: 5, previewLength: 250, previewBounces: 1,
        passPct, minPct: 28, maxPct: 44,
        allowHazards: n >= 4, allowMoving: false, blockStraight: true,
        rulesText: n >= 4 ? `Meta ${passPct}% • Minas ✕` : `Meta ${passPct}% • 5 micro-bolinhas`
      };
    }
    if (n <= 6) {
      const passPct = n === 5 ? 92 : 95;
      return {
        tier: 3, id: 'danger', label: 'PERIGO', stars: '★★★☆', color: '#FFB800',
        scoreMult: 1.6, baseBounces: 4, previewLength: 185, previewBounces: 1,
        passPct, minPct: 14, maxPct: 24,
        allowHazards: true, allowMoving: true, blockStraight: true,
        rulesText: `Meta ${passPct}% • Escudo Móvel`
      };
    }
    if (n <= 9) {
      return {
        tier: 4, id: 'veteran', label: 'VETERANO', stars: '★★★★', color: '#FF3D8B',
        scoreMult: 2.0, baseBounces: 4, previewLength: 150, previewBounces: 0,
        passPct: 98, minPct: 8, maxPct: 15,
        allowHazards: true, allowMoving: true, blockStraight: true,
        rulesText: 'Meta 98% • Mira curta • ✕'
      };
    }
    return {
      tier: 5, id: 'legend', label: 'LENDÁRIO', stars: 'MESTRE', color: '#B967FF',
      scoreMult: 2.5, baseBounces: 4, previewLength: 130, previewBounces: 0,
      passPct: 100, minPct: 5, maxPct: 11,
      allowHazards: true, allowMoving: true, blockStraight: true,
      rulesText: '100% Obrigatório • ×2.5 pts'
    };
  };

  // Arsenal de 4 Poderes das Bolinhas (custo: 1 carga por disparo; infinito no Laboratório)
  UTS.ORB_POWERS = [
    { id: 'pierce', name: 'Perfurante', nameEn: 'Pierce', desc: 'Atravessa 2 cristais sem desviar', descEn: 'Pierces through 2 crystals', iconKey: 'pierce', color: '#FFE066' },
    { id: 'explosive', name: 'Explosiva', nameEn: 'Blast', desc: '3 mini-explosões em área ao bater', descEn: '3 area blast hits on impact', iconKey: 'explosive', color: '#FF6B35' },
    { id: 'triple', name: 'Rajada ×3', nameEn: 'Triple', desc: 'Dispara 3 bolinhas em leque', descEn: 'Fires 3 orbs in a spread', iconKey: 'triple', color: '#00E5FF' },
    { id: 'giant', name: 'Gigante', nameEn: 'Giant', desc: 'Bola 1.85× maior com 2 de dano', descEn: '1.85× larger orb with 2× damage', iconKey: 'giant', color: '#FF3D8B' }
  ];

  UTS.RANKS = [
    { min: 0, title: 'Aprendiz de Faísca', iconKey: 'crystal' },
    { min: 1000, title: 'Arquiteto de Ricochete', iconKey: 'portal' },
    { min: 3000, title: 'Mestre do Prisma', iconKey: 'bolt' },
    { min: 6500, title: 'Engenheiro do Caos', iconKey: 'bomb' },
    { min: 12000, title: 'Lenda de Um Tiro Só', iconKey: 'crown' }
  ];

  // Selos de Maestria (Conquistas vetoriais desbloqueáveis)
  UTS.BADGES = [
    { id: 'first_clear', name: 'Primeiro Limpo', desc: 'Limpe sua 1ª arena em 100%', iconKey: 'crystal', color: '#00E5FF' },
    { id: 'combo_20', name: 'Maestro ASMR', desc: 'Alcance Combo ×20 em um único tiro', iconKey: 'bolt', color: '#5CF2FF' },
    { id: 'chain_3', name: 'Reação Nuclear', desc: 'Detone 3+ bombas em dominó no mesmo tiro', iconKey: 'bomb', color: '#FF4D4D' },
    { id: 'prism_master', name: 'Refração Pura', desc: 'Divida uma esfera usando o Prisma Divisor', iconKey: 'prism', color: '#4DFFE3' },
    { id: 'boss_slayer', name: 'Caçador de Chefes', desc: 'Destrua 1 Núcleo Chefe', iconKey: 'crown', color: '#FF2E93' },
    { id: 'demo_100', name: 'Enxame Limpo', desc: 'Faça 100% em uma onda da Demolição Total', iconKey: 'demolition', color: '#FFB800' },
    { id: 'daily_hero', name: 'Mestre do Dia', desc: 'Complete todas as 5 arenas do Desafio Diário', iconKey: 'daily', color: '#39FF88' },
    { id: 'proc_5', name: 'Explorador Infinito', desc: 'Chegue ao Mapa #5 nos Mapas Procedurais', iconKey: 'procedural', color: '#B967FF' }
  ];

  UTS.getPalette = function (themeId, colorblind) {
    const base = UTS.THEMES.find((t) => t.id === themeId) || UTS.THEMES[0];
    if (!colorblind) return base;
    return Object.assign({}, base, UTS.COLORBLIND_OVERRIDES);
  };

  UTS.getRank = function (bestScore) {
    let current = UTS.RANKS[0];
    for (const r of UTS.RANKS) {
      if (bestScore >= r.min) current = r;
    }
    return current;
  };

  // PRNG determinístico Mulberry32 para o Desafio Diário e níveis procedurais
  UTS.mulberry32 = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  UTS.getDailyInfo = function () {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const epochDays = Math.floor(Date.UTC(yyyy, now.getMonth(), now.getDate()) / 86400000);
    const edition = Math.max(1, epochDays - 20810);
    const seed = (yyyy * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) * 2654435761;
    return { key, edition, seed: seed >>> 0, dateLabel: `${dd}/${mm}/${yyyy}` };
  };
})();
