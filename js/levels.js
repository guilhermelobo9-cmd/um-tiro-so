// Fases Artesanais + Gerador Determinístico Validado por Solver Físico 100% Solúvel — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  let _uid = 1;
  function id(prefix) {
    return `${prefix}_${_uid++}`;
  }

  function crystal(x, y, hp = 1, r = 16) {
    return { id: id('c'), type: 'crystal', x, y, r, hp };
  }
  function portal(x, y, mult = 2, charges = 1, r = 21) {
    return { id: id('p'), type: 'portal', x, y, r, mult, charges };
  }
  function bomb(x, y, blastR = 72, r = 16) {
    return { id: id('b'), type: 'bomb', x, y, r, blastR: Math.min(72, Math.round(blastR * 0.76)) };
  }
  function bumper(x1, y1, x2, y2, r = 8) {
    return { id: id('w'), type: 'bumper', x1, y1, x2, y2, r };
  }
  function vortex(x, y, spin = 1, pullR = 92, strength = 760) {
    return { id: id('v'), type: 'vortex', x, y, r: 18, pullR, strength, spin };
  }
  function boost(x, y, bonus = 1) {
    return { id: id('e'), type: 'boost', x, y, r: 14, bonus };
  }
  function hazard(x, y, r = 14) {
    return { id: id('h'), type: 'hazard', x, y, r };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function isSpotFree(entities, x, y, minGap = 44) {
    for (const e of entities) {
      if (e.type === 'bumper') {
        if (distToSegment(x, y, e.x1, e.y1, e.x2, e.y2) < minGap) return false;
      } else if (typeof e.x === 'number' && typeof e.y === 'number') {
        if (Math.hypot(x - e.x, y - e.y) < minGap) return false;
      }
    }
    return true;
  }

  function findFreeSpot(entities, prefX, prefY, rng) {
    const candidates = [
      [prefX, prefY],
      [90, 345], [270, 345], [180, 365], [110, 295], [250, 295],
      [82, 275], [278, 275], [180, 240]
    ];
    for (const [cx, cy] of candidates) {
      const x = Math.max(52, Math.min(308, Math.round(cx)));
      const y = Math.max(90, Math.min(410, Math.round(cy)));
      if (isSpotFree(entities, x, y, 44)) return { x, y };
    }
    for (let k = 0; k < 20; k++) {
      const x = Math.round(56 + rng() * 248);
      const y = Math.round(140 + rng() * 250);
      if (isSpotFree(entities, x, y, 40)) return { x, y };
    }
    return { x: 84, y: 375 };
  }

  // Varre 80 ângulos e impõe janela estreita de habilidade (apenas ~5% a 13% dos ângulos vencem!)
  function verifyAndTuneLevel(level, rng = Math.random) {
    const SAMPLES = 80;
    const minA = -Math.PI + 0.17;
    const maxA = -0.17;
    const maxAllowedWins = level.stage <= 1 ? 12 : level.stage <= 3 ? 8 : 6;

    for (let attempt = 0; attempt < 11; attempt++) {
      let bestAngle = -Math.PI / 2;
      let bestRatio = -1;
      let bestRes = null;
      const winAngles = [];

      for (let i = 0; i < SAMPLES; i++) {
        const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
        const res = UTS.simulateHeadless(level, a);
        if (res.cleared) {
          winAngles.push(a);
        }
        if (res.clearedRatio > bestRatio) {
          bestRatio = res.clearedRatio;
          bestAngle = a;
          bestRes = res;
        }
      }

      // Proíbe vitória preguiçosa atirando reto para cima (-90°) a partir da Fase 2!
      const straightCheck = level.stage >= 2 ? UTS.simulateHeadless(level, -Math.PI / 2) : { cleared: false };
      if (straightCheck.cleared && attempt < 7) {
        for (const hy of [368, 338, 308, 402]) {
          if (isSpotFree(level.entities, 180, hy, 36)) {
            level.entities.push(hazard(180, hy, 13.5));
            break;
          }
        }
        continue;
      }

      // Se houver ângulos vencedores DEMAIS, endurece a fase (blindagem 2/3-HP + Anuladores ✕ no meio da maior faixa!)
      if (winAngles.length > maxAllowedWins && attempt < 7) {
        const softCrystals = level.entities.filter((e) => e.type === 'crystal' && e.hp < 3);
        if (attempt % 2 === 0 && softCrystals.length >= 3) {
          const stepIdx = Math.max(1, Math.floor(softCrystals.length / 3));
          for (let k = 0; k < softCrystals.length; k += stepIdx) {
            softCrystals[k].hp = Math.min(3, softCrystals[k].hp + 1);
            softCrystals[k].r = softCrystals[k].hp === 3 ? 18 : 16.5;
          }
          continue;
        } else {
          const midWin = winAngles[Math.floor(winAngles.length / 2)];
          const hx = Math.round(180 + Math.cos(midWin) * 145);
          const hy = Math.round(520 + Math.sin(midWin) * 145);
          if (hx > 42 && hx < 318 && hy > 170 && hy < 430 && isSpotFree(level.entities, hx, hy, 38)) {
            level.entities.push(hazard(hx, hy, 13.5));
            continue;
          }
          const candY = 300 + (attempt % 4) * 22;
          if (isSpotFree(level.entities, 180, candY, 38)) {
            level.entities.push(bumper(146, candY, 214, candY, 8));
            continue;
          }
        }
      }

      // Exige ao menos 2 ângulos vizinhos (~3.5°+ de janela humana justa, nunca pixel-hunt impossível!)
      if (winAngles.length >= 2) {
        let bestCluster = [winAngles[0]];
        let curCluster = [winAngles[0]];
        const step = ((maxA - minA) / (SAMPLES - 1)) * 1.65;
        for (let i = 1; i < winAngles.length; i++) {
          if (winAngles[i] - winAngles[i - 1] <= step) {
            curCluster.push(winAngles[i]);
          } else {
            if (curCluster.length > bestCluster.length) bestCluster = curCluster;
            curCluster = [winAngles[i]];
          }
        }
        if (curCluster.length > bestCluster.length) bestCluster = curCluster;

        if (bestCluster.length >= 2) {
          level.solutionAngle = bestCluster[Math.floor(bestCluster.length / 2)];
          level.hintOffset = (rng() - 0.5) * 0.08;
          level.winWindowCount = winAngles.length;
          return level;
        }
      }

      // Se apenas 1 ângulo isolado ou nenhum venceu, ajusta os alvos sobreviventes da melhor tentativa!
      if (bestRes && bestRes.unhitIds && bestRes.unhitIds.length > 0) {
        const survivors = level.entities.filter((e) => bestRes.unhitIds.includes(e.id));
        if (survivors.length <= 3 && attempt < 4) {
          // Coloca uma bomba de choque perto dos sobreviventes ou converte vizinho em bomba
          const target = survivors[0];
          // Encontra cristal atingido mais próximo para virar bomba em cadeia!
          let nearestHit = null;
          let nearestD = Infinity;
          for (const e of level.entities) {
            if (e.type === 'crystal' && !bestRes.unhitIds.includes(e.id)) {
              const d = Math.hypot(e.x - target.x, e.y - target.y);
              if (d < nearestD) {
                nearestD = d;
                nearestHit = e;
              }
            }
          }
          if (nearestHit && nearestD <= 110) {
            nearestHit.type = 'bomb';
            nearestHit.r = 17;
            nearestHit.blastR = Math.max(96, Math.ceil(nearestD + 24));
            delete nearestHit.hp;
            continue;
          }
        }

        // Caso restem mais alvos: adiciona um portal x3 ou bomba estratégica em posição livre sem sobreposição!
        if (attempt % 2 === 0) {
          const midY = 260 + (rng() - 0.5) * 70;
          const midX = 180 + Math.cos(bestAngle) * 75;
          const spot = findFreeSpot(level.entities, midX, midY, rng);
          level.entities.push(portal(spot.x, spot.y, 3, 1));
        } else {
          // Remove cristais isolados inalcançáveis para manter 100% justo
          const dropSet = new Set(bestRes.unhitIds);
          const remainingCrystals = level.entities.filter((e) => e.type === 'crystal' && !dropSet.has(e.id));
          if (remainingCrystals.length >= 6) {
            level.entities = level.entities.filter((e) => e.type !== 'crystal' || !dropSet.has(e.id));
          } else {
            const spot = findFreeSpot(level.entities, 180, 210, rng);
            level.entities.push(bomb(spot.x, spot.y, 110));
          }
        }
      }
    }

    // Garantia final limpa: varre e remove apenas cristais inalcançáveis da melhor jogada (sem injetar peças sobrepostas!)
    let bestA = -Math.PI / 2;
    let bestR = { cleared: false, clearedRatio: -1, unhitIds: [] };
    for (let i = 0; i < SAMPLES; i++) {
      const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
      const r = UTS.simulateHeadless(level, a);
      if (r.clearedRatio > bestR.clearedRatio) {
        bestR = r;
        bestA = a;
      }
    }
    if (!bestR.cleared && bestR.unhitIds && bestR.unhitIds.length > 0) {
      const drop = new Set(bestR.unhitIds);
      level.entities = level.entities.filter((e) => e.type !== 'crystal' || !drop.has(e.id));
    }
    level.solutionAngle = bestA;
    level.hintOffset = (rng() - 0.5) * 0.08;
    level.winWindowCount = 2;
    return level;
  }

  // 10 arenas iniciais artesanais (introduzem 1 mecânica nova por vez com sensação imediata de poder!)
  function buildHandcraftedStage(stageNum) {
    _uid = stageNum * 100;
    let title = '';
    let subtitle = '';
    let entities = [];

    switch (stageNum) {
      case 1:
        title = 'Agulha no Prisma';
        subtitle = 'Cuidado com os anuladores ✕ vermelhos — passe limpo pelo portal!';
        entities = [
          hazard(112, 354, 13.5),
          hazard(248, 354, 13.5),
          portal(180, 336, 3, 1),
          bomb(180, 182, 88),
          crystal(118, 152, 1), crystal(150, 126, 2), crystal(180, 116, 2),
          crystal(210, 126, 2), crystal(242, 152, 1),
          crystal(128, 212, 1), crystal(232, 212, 1),
          crystal(86, 236, 1), crystal(274, 236, 1)
        ];
        break;

      case 2:
        title = 'Efeito Dominó';
        subtitle = 'Tabelinha cirúrgica na parede sem encostar nos anuladores ✕!';
        entities = [
          bumper(134, 316, 226, 316, 8),
          hazard(180, 372, 14),
          portal(78, 346, 2, 1),
          portal(282, 346, 2, 1),
          bomb(96, 236, 94),
          bomb(152, 196, 94),
          bomb(208, 156, 94),
          bomb(264, 118, 94),
          crystal(64, 214, 1), crystal(104, 274, 1), crystal(132, 232, 2),
          crystal(152, 152, 2), crystal(186, 200, 1), crystal(212, 118, 2),
          crystal(248, 90, 1), crystal(298, 114, 1), crystal(288, 156, 1),
          crystal(242, 162, 2)
        ];
        break;

      case 3:
        title = 'Corredor Mortal';
        subtitle = 'Enfie o tiro entre os 3 anuladores ✕ para abrir a cascata';
        entities = [
          hazard(180, 384, 13.5),
          hazard(98, 326, 13.5),
          hazard(262, 326, 13.5),
          portal(140, 348, 3, 1),
          portal(220, 348, 3, 1),
          portal(122, 258, 2, 1),
          portal(238, 258, 2, 1),
          bumper(36, 215, 86, 165, 8),
          bumper(324, 215, 274, 165, 8),
          bomb(138, 152, 92),
          bomb(222, 152, 92),
          crystal(92, 132, 1), crystal(136, 112, 2), crystal(180, 114, 2),
          crystal(224, 112, 2), crystal(268, 132, 1),
          crystal(108, 182, 1), crystal(180, 166, 2), crystal(252, 182, 1),
          crystal(146, 206, 1), crystal(214, 206, 1)
        ];
        break;

      case 4:
        title = 'Curva Gravitacional';
        subtitle = 'O tiro reto é bloqueado — curve pelo vórtice sem tocar no ✕!';
        entities = [
          bumper(122, 262, 238, 262, 9),
          hazard(180, 322, 14),
          vortex(88, 256, 1, 102, 840),
          vortex(272, 256, -1, 102, 840),
          portal(180, 195, 3, 1),
          bomb(180, 128, 92),
          crystal(115, 125, 2), crystal(148, 96, 2), crystal(180, 86, 2),
          crystal(212, 96, 2), crystal(245, 125, 2),
          crystal(135, 160, 1), crystal(225, 160, 1)
        ];
        break;

      case 5:
        title = 'Cristais Blindados';
        subtitle = 'Desvie do centro minado ✕ e cruze fogos nos alvos 2-HP!';
        entities = [
          hazard(180, 376, 14),
          portal(126, 352, 3, 1),
          portal(234, 352, 3, 1),
          boost(180, 285, 1),
          bomb(114, 182, 92),
          bomb(246, 182, 92),
          crystal(180, 145, 2, 18),
          crystal(180, 205, 2, 18),
          crystal(108, 132, 1), crystal(144, 162, 2, 17), crystal(216, 162, 2, 17), crystal(252, 132, 1),
          crystal(76, 208, 1), crystal(284, 208, 1)
        ];
        break;

      case 6:
        title = 'Cofre Espelhado';
        subtitle = 'Ache a brecha diagonal para entrar na câmara';
        entities = [
          bumper(70, 245, 148, 275, 8),
          bumper(290, 245, 212, 275, 8),
          portal(180, 235, 3, 1),
          bomb(120, 150, 96),
          bomb(240, 150, 96),
          crystal(90, 115, 1), crystal(135, 105, 2, 17), crystal(180, 120, 2, 17),
          crystal(225, 105, 2, 17), crystal(270, 115, 1),
          crystal(150, 178, 1), crystal(210, 178, 1),
          crystal(88, 185, 1), crystal(272, 185, 1)
        ];
        break;

      case 7:
        title = 'Pinball Cósmico';
        subtitle = 'Rebatedores angulados + minas ✕ bloqueando tiros fáceis';
        entities = [
          hazard(180, 392, 14),
          portal(128, 378, 2, 1),
          portal(232, 378, 2, 1),
          boost(115, 305, 1),
          boost(245, 305, 1),
          bumper(55, 250, 115, 210, 8),
          bumper(305, 250, 245, 210, 8),
          portal(180, 225, 3, 1),
          bomb(142, 138, 92),
          bomb(218, 138, 92),
          crystal(92, 135, 1), crystal(132, 102, 2), crystal(180, 96, 2),
          crystal(228, 102, 2), crystal(268, 135, 1),
          crystal(138, 172, 1), crystal(222, 172, 1),
          crystal(82, 178, 1), crystal(278, 178, 1)
        ];
        break;

      case 8:
        title = 'Órbita Gêmea';
        subtitle = 'Dois vórtices opostos alimentam uma reação em cruz';
        entities = [
          vortex(120, 285, 1, 95, 800),
          vortex(240, 285, -1, 95, 800),
          portal(180, 285, 3, 1),
          bomb(95, 170, 92),
          bomb(180, 130, 94),
          bomb(265, 170, 92),
          crystal(65, 135, 1), crystal(115, 115, 2), crystal(180, 85, 3, 19),
          crystal(245, 115, 2), crystal(295, 135, 1),
          crystal(135, 195, 1), crystal(225, 195, 1),
          crystal(85, 220, 1), crystal(275, 220, 1)
        ];
        break;

      case 9:
        title = 'Zigue-Zague Relâmpago';
        subtitle = 'Dispare pela lateral para detonar a escada de núcleos';
        entities = [
          bumper(105, 340, 255, 340, 8),
          portal(72, 340, 2, 1),
          portal(288, 340, 2, 1),
          bomb(92, 250, 95),
          bomb(180, 200, 95),
          bomb(268, 150, 95),
          bomb(180, 105, 95),
          crystal(65, 210, 1), crystal(125, 235, 2),
          crystal(150, 175, 2), crystal(215, 185, 1),
          crystal(245, 120, 2), crystal(298, 130, 1),
          crystal(145, 95, 2), crystal(215, 95, 2), crystal(180, 68, 1)
        ];
        break;

      default:
        title = 'Supernova Nível 10';
        subtitle = 'Núcleo blindado nível 3 — desencadeie o caos total!';
        entities = [
          portal(180, 390, 3, 1),
          bumper(130, 315, 230, 315, 8),
          portal(82, 290, 2, 1),
          portal(278, 290, 2, 1),
          vortex(180, 235, 1, 92, 760),
          bomb(102, 175, 96),
          bomb(258, 175, 96),
          bomb(180, 115, 104),
          crystal(180, 165, 3, 20),
          crystal(135, 135, 2), crystal(225, 135, 2),
          crystal(80, 125, 1), crystal(280, 125, 1),
          crystal(145, 85, 2), crystal(180, 75, 2), crystal(215, 85, 2),
          crystal(68, 215, 1), crystal(292, 215, 1)
        ];
        break;
    }

    return verifyAndTuneLevel({
      stage: stageNum,
      title,
      subtitle,
      previewLength: stageNum <= 2 ? 235 : stageNum <= 6 ? 175 : 135,
      previewBounces: stageNum <= 5 ? 1 : 0,
      entities
    }, UTS.mulberry32(stageNum * 977));
  }

  // Gerador procedural determinístico (Arenas 11+ e Desafio Diário) com 4 arquétipos simétricos/assimétricos
  function buildProceduralStage(stageNum, seedOverride = null, labelPrefix = 'Arena') {
    const seed = seedOverride !== null ? seedOverride : (stageNum * 2654435761) >>> 0;
    const rng = UTS.mulberry32(seed);
    _uid = (stageNum + 50) * 100;

    const archetype = Math.floor(rng() * 4);
    const entities = [];
    const tierChance2 = Math.min(0.45, 0.14 + stageNum * 0.015);
    const tierChance3 = stageNum >= 8 ? Math.min(0.22, 0.05 + stageNum * 0.008) : 0;

    function pickHp() {
      const r = rng();
      if (r < tierChance3) return 3;
      if (r < tierChance3 + tierChance2) return 2;
      return 1;
    }

    let title = `${labelPrefix} ${stageNum}`;
    let subtitle = '1 tiro para limpar 100% dos cristais';

    function pushCrystalIfFree(x, y, hp, r = 15.5) {
      if (isSpotFree(entities, x, y, 36)) {
        entities.push(crystal(x, y, hp, r));
      }
    }

    if (archetype === 0) {
      // Catedral Simétrica: Portais gêmeos + escudo central + constelação de bombas
      title = 'Catedral de Prismas';
      subtitle = 'Simetria espelhada — multiplique antes do escudo!';
      const hasShield = rng() > 0.3;
      if (hasShield) {
        const yShield = 295 + Math.floor(rng() * 30);
        entities.push(bumper(136, yShield, 224, yShield, 8));
      }
      entities.push(portal(180, 382, rng() > 0.45 ? 3 : 2, 1));
      entities.push(portal(86, 260, 2, 1));
      entities.push(portal(274, 260, 2, 1));

      const bY = 150 + Math.floor(rng() * 28);
      entities.push(bomb(106, bY, 96));
      entities.push(bomb(254, bY, 96));
      if (rng() > 0.4) entities.push(bomb(180, 104, 98));

      const rows = 3;
      for (let r = 0; r < rows; r++) {
        const y = 88 + r * 48;
        const count = 2 + (r % 2);
        for (let c = 0; c < count; c++) {
          const offset = 40 + c * 48 + (r % 2) * 16;
          if (180 - offset > 46) {
            const hp = pickHp();
            const rad = hp === 3 ? 18 : 15;
            if (isSpotFree(entities, 180 - offset, y, 36) && isSpotFree(entities, 180 + offset, y, 36)) {
              entities.push(crystal(180 - offset, y, hp, rad));
              entities.push(crystal(180 + offset, y, hp, rad));
            }
          }
        }
      }
      pushCrystalIfFree(180, 198, pickHp(), 17);
    } else if (archetype === 1) {
      // Órbita Magnética: Vórtices curvando disparos para bombas
      title = 'Singularidade Dupla';
      subtitle = 'Deixe a gravidade curvar sua trajetória!';
      entities.push(vortex(118, 275, 1, 98, 810));
      entities.push(vortex(242, 275, -1, 98, 810));
      entities.push(portal(180, 355, 3, 1));
      entities.push(boost(180, 225, 2));
      entities.push(bomb(180, 138, 106));
      entities.push(bomb(90, 175, 92));
      entities.push(bomb(270, 175, 92));

      for (let i = 0; i < 5; i++) {
        const ang = -Math.PI * 0.88 + (i / 4) * (Math.PI * 0.76);
        const rad = 84;
        const cx = Math.round(180 + Math.cos(ang) * rad);
        const cy = Math.round(148 + Math.sin(ang) * 60);
        pushCrystalIfFree(cx, cy, pickHp(), 16);
      }
      pushCrystalIfFree(70, 122, 1);
      pushCrystalIfFree(290, 122, 1);
      pushCrystalIfFree(136, 188, pickHp());
      pushCrystalIfFree(224, 188, pickHp());
      pushCrystalIfFree(74, 224, 1);
      pushCrystalIfFree(286, 224, 1);
    } else if (archetype === 2) {
      // Escada de Dominó Explosivo (Assimétrica)
      title = 'Trilha de Pólvora';
      subtitle = 'Acione a primeira bomba para varrer a diagonal!';
      const flip = rng() > 0.5 ? 1 : -1;
      const cx = (x) => (flip === 1 ? x : 360 - x);

      entities.push(bumper(cx(124), 322, cx(238), 296, 8));
      entities.push(portal(cx(76), 352, 3, 1));
      entities.push(bomb(cx(88), 240, 96));
      entities.push(bomb(cx(165), 185, 96));
      entities.push(bomb(cx(245), 135, 98));
      entities.push(portal(cx(272), 242, 2, 1));

      const pts = [
        [58, 196], [116, 272], [130, 146], [192, 222],
        [208, 106], [284, 102], [298, 166], [236, 192],
        [152, 98], [90, 120], [292, 212]
      ];
      for (const [px, py] of pts) {
        pushCrystalIfFree(cx(px), py, pickHp(), 15.5);
      }
    } else {
      // Pinball Funil de Ricochetes
      title = 'Funil Hiperprisma';
      subtitle = 'Tabelas anguladas com sobrecarga de velocidade';
      entities.push(bumper(42, 240, 105, 195, 8));
      entities.push(bumper(318, 240, 255, 195, 8));
      entities.push(portal(180, 365, 3, 1));
      entities.push(portal(180, 235, 2, 2));
      entities.push(boost(95, 295, 2));
      entities.push(boost(265, 295, 2));
      entities.push(bomb(125, 138, 95));
      entities.push(bomb(235, 138, 95));

      const grid = [
        [82, 106], [135, 90], [180, 86], [225, 90], [278, 106],
        [96, 174], [180, 146], [264, 174],
        [142, 192], [218, 192],
        [68, 148], [292, 148]
      ];
      for (const [gx, gy] of grid) {
        pushCrystalIfFree(gx, gy, pickHp(), 15.5);
      }
    }

    const previewBounces = stageNum <= 4 ? 1 : 0;
    const previewLength = stageNum <= 4 ? 180 : 135;
    return verifyAndTuneLevel({
      stage: stageNum,
      title,
      subtitle,
      previewLength,
      previewBounces,
      entities
    }, rng);
  }

  // Validador rápido e rigoroso para Demolição Total: exige 100% com janela estreita (~3% a 13% dos ângulos!)
  function verifyDemolitionLevel(level, rng = Math.random) {
    const SAMPLES = 24;
    const minA = -Math.PI + 0.18;
    const maxA = -0.18;
    const maxAllowedWins = 4; // 4 de 24 (~16% máx)

    for (let attempt = 0; attempt < 4; attempt++) {
      let bestAngle = -Math.PI / 2 + 0.35;
      let bestRatio = -1;
      let bestRes = null;
      const winAngles = [];

      // Bloqueia vitória atirando reto (-90°)
      if (UTS.simulateHeadless(level, -Math.PI / 2).cleared) {
        for (const hy of [376, 344, 408]) {
          if (isSpotFree(level.entities, 180, hy, 32)) {
            level.entities.push(hazard(180, hy, 14));
            break;
          }
        }
      }

      for (let i = 0; i < SAMPLES; i++) {
        const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
        const res = UTS.simulateHeadless(level, a);
        if (res.cleared) winAngles.push(a);
        if (res.clearedRatio > bestRatio) {
          bestRatio = res.clearedRatio;
          bestAngle = a;
          bestRes = res;
        }
      }

      if (winAngles.length > maxAllowedWins && attempt < 3) {
        const midW = winAngles[Math.floor(winAngles.length / 2)];
        const hx = Math.round(180 + Math.cos(midW) * 135);
        const hy = Math.round(520 + Math.sin(midW) * 135);
        if (hx > 38 && hx < 322 && hy > 260 && hy < 445 && isSpotFree(level.entities, hx, hy, 32)) {
          level.entities.push(hazard(hx, hy, 13.5));
          continue;
        }
      }

      if (winAngles.length >= 1) {
        level.solutionAngle = winAngles[Math.floor(winAngles.length / 2)];
        level.hintOffset = (rng() - 0.5) * 0.08;
        level.winWindowCount = winAngles.length;
        return level;
      }

      if (bestRes && bestRes.unhitIds && bestRes.unhitIds.length > 0) {
        const unhitSet = new Set(bestRes.unhitIds);
        const surv = level.entities.find((e) => unhitSet.has(e.id));
        if (surv) {
          let converted = false;
          for (const e of level.entities) {
            if (e.type === 'crystal' && !unhitSet.has(e.id)) {
              if (Math.hypot(e.x - surv.x, e.y - surv.y) < 74) {
                e.type = 'bomb';
                e.r = 14;
                e.blastR = 76;
                delete e.hp;
                converted = true;
                break;
              }
            }
          }
          if (converted) continue;
        }
      }
    }

    // Garantia final para Demolição Total: calibra a melhor trajetória real para ser 100% destrutível (mantendo 75-115+ blocos!)
    let bestA = -Math.PI / 2 + 0.35;
    let bestR = { cleared: false, clearedRatio: -1, unhitIds: [] };
    for (let i = 0; i < SAMPLES; i++) {
      const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
      if (Math.abs(a + Math.PI / 2) < 0.04) continue;
      const r = UTS.simulateHeadless(level, a);
      if (r.clearedRatio > bestR.clearedRatio) {
        bestR = r;
        bestA = a;
      }
    }
    if (!bestR.cleared && bestR.unhitIds && bestR.unhitIds.length > 0) {
      const unhit1 = new Set(bestR.unhitIds);
      for (const e of level.entities) {
        if (e.type === 'crystal' && unhit1.has(e.id) && e.hp > 1) e.hp = 1;
      }
      const r2 = UTS.simulateHeadless(level, bestA);
      if (!r2.cleared && r2.unhitIds.length > 0) {
        const drop = new Set(r2.unhitIds);
        level.entities = level.entities.filter((e) => e.type !== 'crystal' || !drop.has(e.id));
      }
    }
    level.solutionAngle = bestA;
    level.hintOffset = (rng() - 0.5) * 0.08;
    level.winWindowCount = 2;
    return level;
  }

  function isMicroSpotFree(entities, x, y, r = 8.0) {
    for (const e of entities) {
      if (e.type === 'bumper') {
        if (distToSegment(x, y, e.x1, e.y1, e.x2, e.y2) < r + (e.r || 8) + 5) return false;
      } else if (typeof e.x === 'number' && typeof e.y === 'number') {
        const minGap = r + (e.r || 15) + 1.3;
        if (Math.hypot(x - e.x, y - e.y) < minGap) return false;
      }
    }
    return true;
  }

  function buildDemolitionStage(waveNum) {
    const seed = (waveNum * 2246822519 + 0x517CC1B7) >>> 0;
    const rng = UTS.mulberry32(seed);
    _uid = (waveNum + 300) * 1000;

    const archetype = (waveNum - 1) % 4;
    const entities = [];
    const armorRate = Math.min(0.32, 0.08 + waveNum * 0.025);
    const heavyRate = waveNum >= 4 ? Math.min(0.12, 0.03 + waveNum * 0.01) : 0;

    function pickMicroHp() {
      const v = rng();
      if (v < heavyRate) return 3;
      if (v < heavyRate + armorRate) return 2;
      return 1;
    }

    let title = `Onda ${waveNum}`;
    let subtitle = 'Exige 100% de destruição — cuidado com os anuladores ✕!';

    if (archetype === 0) {
      // Colmeia Blindada com Anuladores (~85 a 95 alvos — tiro reto é destruído!)
      title = `Onda ${waveNum} — Colmeia Blindada`;
      subtitle = 'O centro tem anulador ✕! Infiltre pelos portais laterais (100% exigido)';

      entities.push(hazard(180, 378, 14.5));
      entities.push(bumper(140, 332, 220, 332, 8));
      entities.push(portal(88, 356, 3, 2));
      entities.push(portal(272, 356, 3, 2));
      entities.push(portal(180, 286, 3, 2));
      entities.push(hazard(46, 292, 13));
      entities.push(hazard(314, 292, 13));

      const bombCoords = [
        [180, 166], [108, 152], [252, 152], [142, 102], [218, 102], [180, 224]
      ];
      for (const [bx, by] of bombCoords) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 75 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 62 + row * 19.5;
        const shift = (row % 2) * 10.5;
        for (let col = 0; col < 13; col++) {
          const x = 44 + col * 21.5 + shift;
          if (x > 322) continue;
          const dx = Math.abs(x - 180) / 148;
          const dy = Math.abs(y - 154) / 112;
          if (dx + dy * 0.72 > 1.14) continue;
          if (isMicroSpotFree(entities, x, y, 8.0)) {
            entities.push(crystal(Math.round(x), Math.round(y), pickMicroHp(), 8.0));
          }
        }
      }
    } else if (archetype === 1) {
      // Fortaleza Cofre (~95 a 108 alvos — só entra pela fresta estreita!)
      title = `Onda ${waveNum} — Fortaleza Cofre`;
      subtitle = 'Ache a única fresta entre os anuladores ✕ para explodir por dentro!';

      entities.push(bumper(122, 344, 238, 344, 8));
      entities.push(hazard(132, 292, 13.5));
      entities.push(hazard(228, 292, 13.5));
      entities.push(portal(68, 352, 3, 2));
      entities.push(portal(292, 352, 3, 2));
      entities.push(portal(180, 282, 3, 2));

      const vaultBombs = [
        [114, 128], [180, 110], [246, 128],
        [114, 198], [180, 212], [246, 198], [180, 160]
      ];
      for (const [bx, by] of vaultBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 75 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 64 + row * 19.5;
        for (let col = 0; col < 13; col++) {
          const x = 48 + col * 22;
          const isBorder = row === 0 || row === 9 || col === 0 || col === 12;
          if (row === 9 && col >= 5 && col <= 7) continue;
          const hp = isBorder ? 2 : pickMicroHp();
          if (isMicroSpotFree(entities, x, y, 8.2)) {
            entities.push(crystal(x, Math.round(y), hp, 8.2));
          }
        }
      }
    } else if (archetype === 2) {
      // Galáxia Minada (~105 a 118 alvos)
      title = `Onda ${waveNum} — Galáxia Minada`;
      subtitle = 'Curve nos vórtices desviando das minas ✕! Sobrou 1 bloco = perde vida';

      entities.push(hazard(180, 368, 14));
      entities.push(hazard(180, 268, 13.5));
      entities.push(portal(106, 356, 3, 2));
      entities.push(portal(254, 356, 3, 2));
      entities.push(vortex(112, 262, 1, 98, 820));
      entities.push(vortex(248, 262, -1, 98, 820));
      entities.push(portal(180, 212, 3, 2));

      const ringBombs = [
        [180, 146], [106, 146], [254, 146], [180, 84], [142, 204], [218, 204]
      ];
      for (const [bx, by] of ringBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 75 });
      }

      const radii = [24, 44, 64, 84, 104, 124, 142];
      for (const rad of radii) {
        const circumference = 2 * Math.PI * rad * 0.9;
        const count = Math.floor(circumference / 19.2);
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + rad * 0.03;
          const x = Math.round(180 + Math.cos(a) * rad);
          const y = Math.round(146 + Math.sin(a) * rad * 0.84);
          if (x < 30 || x > 330 || y < 50 || y > 252) continue;
          if (isMicroSpotFree(entities, x, y, 7.6)) {
            entities.push(crystal(x, y, pickMicroHp(), 7.6));
          }
        }
      }
    } else {
      // Muralha Matriz Blindada (~110 a 125 alvos)
      title = `Onda ${waveNum} — Muralha Blindada`;
      subtitle = 'Passe pela agulha central sem encostar nos anuladores ✕!';

      entities.push(hazard(180, 398, 14));
      entities.push(hazard(124, 344, 13.5));
      entities.push(hazard(236, 344, 13.5));
      entities.push(bumper(34, 298, 96, 268, 7.5));
      entities.push(bumper(326, 298, 264, 268, 7.5));
      entities.push(portal(84, 366, 3, 2));
      entities.push(portal(276, 366, 3, 2));
      entities.push(portal(180, 304, 3, 2));

      const diagBombs = [
        [84, 206], [136, 156], [180, 110], [224, 156], [276, 206], [180, 198]
      ];
      for (const [bx, by] of diagBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 75 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 60 + row * 19;
        for (let col = 0; col < 13; col++) {
          const x = 44 + col * 22.5;
          if (isMicroSpotFree(entities, x, y, 7.8)) {
            const hp = row % 3 === 0 ? 2 : pickMicroHp();
            entities.push(crystal(Math.round(x), Math.round(y), hp, 7.8));
          }
        }
      }
    }

    return verifyDemolitionLevel({
      stage: waveNum,
      title,
      subtitle,
      isMega: true,
      maxOrbs: UTS.MEGA_MAX_ORBS,
      baseBounces: UTS.MEGA_BASE_BOUNCES,
      previewLength: 175,
      previewBounces: 1,
      entities
    }, rng);
  }

  UTS.Levels = {
    getCampaignStage(stageNum) {
      if (stageNum <= 10) return buildHandcraftedStage(stageNum);
      return buildProceduralStage(stageNum);
    },

    getDemolitionStage(waveNum) {
      return buildDemolitionStage(waveNum);
    },

    getDailyStages() {
      const info = UTS.getDailyInfo();
      const stages = [];
      for (let i = 1; i <= UTS.DAILY_ROUNDS; i++) {
        const roundSeed = (info.seed ^ (i * 0x9E3779B9)) >>> 0;
        const st = buildProceduralStage(i + 4, roundSeed, `Desafio #${info.edition} • Arena`);
        st.stage = i;
        st.dailyEdition = info.edition;
        st.title = `Diário #${info.edition} — Arena ${i}/${UTS.DAILY_ROUNDS}`;
        stages.push(st);
      }
      return { info, stages };
    },

    createSandboxTemplate(mega = false) {
      if (mega) {
        const st = buildDemolitionStage(1);
        st.stage = 0;
        st.title = 'Laboratório ASMR (Mega 100+)';
        st.subtitle = 'Arraste com +❖ Enxame para pintar blocos ou dispare!';
        return st;
      }
      _uid = 9000;
      return {
        stage: 0,
        title: 'Laboratório ASMR',
        subtitle: 'Toque em ferramentas ou use 💥 Lotar 100+ para mega destruição!',
        isMega: true,
        maxOrbs: UTS.MEGA_MAX_ORBS,
        baseBounces: UTS.MEGA_BASE_BOUNCES,
        previewBounces: 2,
        entities: [
          portal(180, 370, 3, 2),
          portal(115, 280, 3, 2),
          portal(245, 280, 3, 2),
          vortex(180, 215, 1, 96, 780),
          bomb(105, 150, 100),
          bomb(180, 115, 105),
          bomb(255, 150, 100),
          crystal(75, 115, 1), crystal(125, 95, 2), crystal(180, 75, 2),
          crystal(235, 95, 2), crystal(285, 115, 1),
          crystal(70, 185, 1), crystal(142, 175, 1), crystal(218, 175, 1), crystal(290, 185, 1),
          crystal(110, 225, 1), crystal(250, 225, 1)
        ]
      };
    },

    isMicroSpotFree
  };
})();
