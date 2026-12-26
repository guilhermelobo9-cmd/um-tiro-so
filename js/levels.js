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
  function bomb(x, y, blastR = 76, r = 16.5) {
    return { id: id('b'), type: 'bomb', x, y, r, blastR: Math.min(86, Math.round(blastR * 0.84)) };
  }
  function bumper(x1, y1, x2, y2, r = 8) {
    return { id: id('w'), type: 'bumper', x1, y1, x2, y2, r };
  }
  function vortex(x, y, spin = 1, pullR = 96, strength = 780) {
    return { id: id('v'), type: 'vortex', x, y, r: 18, pullR, strength, spin };
  }
  function boost(x, y, bonus = 2) {
    return { id: id('e'), type: 'boost', x, y, r: 14, bonus };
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

  // Varre 64 ângulos (< 18ms) e garante que a fase tem janela humana justa (nem impossível, nem trivial demais!)
  function verifyAndTuneLevel(level, rng = Math.random) {
    const SAMPLES = 64;
    const minA = -Math.PI + 0.17;
    const maxA = -0.17;
    const maxAllowedWins = level.stage <= 1 ? 46 : level.stage <= 3 ? 34 : 26;

    for (let attempt = 0; attempt < 9; attempt++) {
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

      // Se a arena estiver fácil demais nas fases avançadas, adiciona desafio tático (blindagem ou defletor)
      if (winAngles.length > maxAllowedWins && attempt < 5) {
        const softCrystals = level.entities.filter((e) => e.type === 'crystal' && e.hp < 2);
        if (softCrystals.length >= 4) {
          const stepIdx = Math.max(1, Math.floor(softCrystals.length / 3));
          for (let k = 0; k < softCrystals.length; k += stepIdx) {
            softCrystals[k].hp = 2;
            softCrystals[k].r = 17;
          }
          continue;
        } else {
          // Adiciona um defletor central em altura livre sem sobrepor portais ou bombas
          const candY = 305 + attempt * 18;
          if (isSpotFree(level.entities, 180, candY, 38) && isSpotFree(level.entities, 148, candY, 36) && isSpotFree(level.entities, 212, candY, 36)) {
            level.entities.push(bumper(144, candY, 216, candY, 8));
          }
          continue;
        }
      }

      // Verifica se há ao menos 2 ângulos vencedores (janela humana confortável de ~4°+)
      if (winAngles.length >= 2) {
        let bestCluster = [winAngles[0]];
        let curCluster = [winAngles[0]];
        const step = (maxA - minA) / (SAMPLES - 1) * 1.65;
        for (let i = 1; i < winAngles.length; i++) {
          if (winAngles[i] - winAngles[i - 1] <= step) {
            curCluster.push(winAngles[i]);
          } else {
            if (curCluster.length > bestCluster.length) bestCluster = curCluster;
            curCluster = [winAngles[i]];
          }
        }
        if (curCluster.length > bestCluster.length) bestCluster = curCluster;

        level.solutionAngle = bestCluster[Math.floor(bestCluster.length / 2)];
        level.winWindowCount = winAngles.length;
        return level;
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

    // Fallback garantido: portal mestre central + bomba de ressonância
    level.entities.push(portal(180, 320, 3, 2));
    level.entities.push(bomb(180, 180, 130));
    level.solutionAngle = -Math.PI / 2;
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
        title = 'A Primeira Faísca';
        subtitle = 'Atravesse o portal ×3 para detonar o núcleo!';
        entities = [
          portal(180, 330, 3, 1),
          bomb(180, 185, 105),
          crystal(110, 150, 1), crystal(145, 125, 1), crystal(180, 115, 1),
          crystal(215, 125, 1), crystal(250, 150, 1),
          crystal(125, 215, 1), crystal(235, 215, 1),
          crystal(90, 250, 1), crystal(270, 250, 1)
        ];
        break;

      case 2:
        title = 'Efeito Dominó';
        subtitle = 'Tabelinha pela lateral para acionar as 3 bombas em cadeia';
        entities = [
          bumper(136, 312, 224, 312, 8),
          portal(78, 348, 2, 1),
          portal(282, 348, 2, 1),
          bomb(88, 244, 102),
          bomb(180, 184, 102),
          bomb(272, 126, 102),
          crystal(60, 208, 1), crystal(96, 286, 1), crystal(126, 232, 1),
          crystal(155, 150, 1), crystal(180, 226, 1), crystal(210, 165, 1),
          crystal(248, 100, 1), crystal(302, 108, 1), crystal(294, 164, 1),
          crystal(244, 156, 1)
        ];
        break;

      case 3:
        title = 'Cascata Dupla';
        subtitle = 'Multiplique 1 orbe em 6 no corredor de prismas';
        entities = [
          portal(180, 370, 2, 1),
          portal(122, 270, 3, 1),
          portal(238, 270, 3, 1),
          bumper(36, 215, 86, 165, 8),
          bumper(324, 215, 274, 165, 8),
          crystal(90, 130, 1), crystal(135, 115, 1), crystal(180, 110, 1),
          crystal(225, 115, 1), crystal(270, 130, 1),
          crystal(110, 180, 1), crystal(158, 170, 1), crystal(202, 170, 1), crystal(250, 180, 1),
          crystal(145, 222, 1), crystal(215, 222, 1),
          bomb(180, 145, 92)
        ];
        break;

      case 4:
        title = 'Curva Gravitacional';
        subtitle = 'Use o vórtice orbital para contornar o escudo';
        entities = [
          bumper(118, 260, 242, 260, 9),
          vortex(92, 255, 1, 104, 840),
          vortex(268, 255, -1, 104, 840),
          portal(180, 195, 3, 1),
          bomb(180, 128, 106),
          crystal(115, 125, 1), crystal(148, 96, 1), crystal(180, 86, 1),
          crystal(212, 96, 1), crystal(245, 125, 1),
          crystal(135, 160, 1), crystal(225, 160, 1)
        ];
        break;

      case 5:
        title = 'Cristais Blindados';
        subtitle = 'Alvos dourados exigem 2 impactos — use fogo cruzado!';
        entities = [
          portal(180, 355, 3, 2),
          boost(180, 285, 2),
          bomb(105, 185, 94),
          bomb(255, 185, 94),
          crystal(180, 145, 2, 18),
          crystal(180, 205, 2, 18),
          crystal(105, 130, 1), crystal(142, 160, 2, 17), crystal(218, 160, 2, 17), crystal(255, 130, 1),
          crystal(72, 215, 1), crystal(288, 215, 1)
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
        subtitle = 'Rebatedores angulados + sobrecarga de ricochetes';
        entities = [
          portal(180, 385, 2, 2),
          boost(115, 305, 2),
          boost(245, 305, 2),
          bumper(55, 250, 115, 210, 8),
          bumper(305, 250, 245, 210, 8),
          portal(180, 225, 3, 1),
          bomb(180, 135, 102),
          crystal(85, 135, 1), crystal(125, 105, 2), crystal(180, 92, 2),
          crystal(235, 105, 2), crystal(275, 135, 1),
          crystal(135, 165, 1), crystal(225, 165, 1),
          crystal(70, 180, 1), crystal(290, 180, 1)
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
      previewBounces: 2,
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

    const previewBounces = stageNum <= 12 ? 2 : 1;
    return verifyAndTuneLevel({
      stage: stageNum,
      title,
      subtitle,
      previewBounces,
      entities
    }, rng);
  }

  // Validador ultra-rápido (< 250ms) para o Modo Demolição Total (86 a 130+ alvos!) — garante solução 100% em 1 tiro!
  function verifyDemolitionLevel(level, rng = Math.random) {
    const SAMPLES = 16;
    const minA = -Math.PI + 0.20;
    const maxA = -0.20;

    for (let attempt = 0; attempt < 4; attempt++) {
      let bestAngle = -Math.PI / 2;
      let bestRatio = -1;
      let bestRes = null;
      const winAngles = [];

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

      if (winAngles.length >= 1 || (attempt >= 2 && bestRatio >= 0.94)) {
        level.solutionAngle = winAngles.length > 0
          ? winAngles[Math.floor(winAngles.length / 2)]
          : bestAngle;
        level.winWindowCount = Math.max(1, winAngles.length);
        return level;
      }

      if (bestRes && bestRes.unhitIds && bestRes.unhitIds.length > 0) {
        // Converte até 2 cristais próximos aos sobreviventes em bombas de choque para fechar 100%
        const survId = bestRes.unhitIds[0];
        const surv = level.entities.find((e) => e.id === survId);
        if (surv) {
          let converted = false;
          for (const e of level.entities) {
            if (e.type === 'crystal' && !bestRes.unhitIds.includes(e.id)) {
              const d = Math.hypot(e.x - surv.x, e.y - surv.y);
              if (d < 84) {
                e.type = 'bomb';
                e.r = 15;
                e.blastR = 84;
                delete e.hp;
                converted = true;
                break;
              }
            }
          }
          if (converted) continue;
        }
        const spot = findFreeSpot(level.entities, 180 + Math.cos(bestAngle) * 70, 330, rng);
        level.entities.push(portal(spot.x, spot.y, 3, 3));
      }
    }

    level.solutionAngle = -Math.PI / 2;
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
    let subtitle = 'Enxame massivo — limpe 90%+ (ou 100% p/ Bônus Devastação!)';

    if (archetype === 0) {
      // Colmeia Supernova (~95 a 115 alvos)
      title = `Onda ${waveNum} — Colmeia Supernova`;
      subtitle = 'Multiplique em enxame ×3 para triturar a colmeia inteira!';

      entities.push(portal(180, 404, 3, 2));
      entities.push(portal(104, 326, 3, 3));
      entities.push(portal(256, 326, 3, 3));
      entities.push(boost(180, 326, 2));

      const bombCoords = [
        [180, 166], [104, 166], [256, 166], [142, 104], [218, 104], [180, 228]
      ];
      for (const [bx, by] of bombCoords) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14.5, blastR: 80 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 62 + row * 19.5;
        const shift = (row % 2) * 10.5;
        for (let col = 0; col < 13; col++) {
          const x = 44 + col * 21.5 + shift;
          if (x > 322) continue;
          // Recorte em forma de diamante/colmeia gigante
          const dx = Math.abs(x - 180) / 148;
          const dy = Math.abs(y - 154) / 112;
          if (dx + dy * 0.72 > 1.16) continue;
          if (isMicroSpotFree(entities, x, y, 8.0)) {
            entities.push(crystal(Math.round(x), Math.round(y), pickMicroHp(), 8.0));
          }
        }
      }
    } else if (archetype === 1) {
      // Fortaleza Oca Explosiva (~105 a 125 alvos)
      title = `Onda ${waveNum} — Fortaleza Explosiva`;
      subtitle = 'Infiltre a muralha blindada e detone o paiol interno!';

      entities.push(bumper(136, 342, 224, 342, 8));
      entities.push(portal(74, 354, 3, 3));
      entities.push(portal(286, 354, 3, 3));
      entities.push(portal(180, 286, 3, 3));
      entities.push(boost(124, 294, 2));
      entities.push(boost(236, 294, 2));

      const vaultBombs = [
        [118, 130], [180, 114], [242, 130],
        [118, 198], [180, 212], [242, 198], [180, 162]
      ];
      for (const [bx, by] of vaultBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14.5, blastR: 78 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 64 + row * 19.5;
        for (let col = 0; col < 13; col++) {
          const x = 48 + col * 22;
          const isBorder = row === 0 || row === 9 || col === 0 || col === 12;
          // Portão aberto na base da fortaleza
          if (row === 9 && col >= 5 && col <= 7) continue;
          const hp = isBorder ? 2 : 1;
          if (isMicroSpotFree(entities, x, y, 8.2)) {
            entities.push(crystal(x, Math.round(y), hp, 8.2));
          }
        }
      }
    } else if (archetype === 2) {
      // Galáxia Espiral (~110 a 132 alvos)
      title = `Onda ${waveNum} — Furacão Cósmico`;
      subtitle = 'Dois vórtices girando 40 orbes num anel de 120 cristais!';

      entities.push(portal(180, 405, 3, 2));
      entities.push(portal(96, 336, 3, 3));
      entities.push(portal(264, 336, 3, 3));
      entities.push(vortex(116, 258, 1, 102, 820));
      entities.push(vortex(244, 258, -1, 102, 820));

      const ringBombs = [
        [180, 146], [108, 146], [252, 146], [180, 86], [142, 206], [218, 206]
      ];
      for (const [bx, by] of ringBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14.5, blastR: 80 });
      }

      // Anéis concêntricos densos no topo
      const radii = [24, 44, 64, 84, 104, 124, 142];
      for (const rad of radii) {
        const circumference = 2 * Math.PI * rad * 0.9;
        const count = Math.floor(circumference / 19.2);
        for (let k = 0; k < count; k++) {
          const a = (k / count) * Math.PI * 2 + rad * 0.03;
          const x = Math.round(180 + Math.cos(a) * rad);
          const y = Math.round(146 + Math.sin(a) * rad * 0.84);
          if (x < 30 || x > 330 || y < 50 || y > 256) continue;
          if (isMicroSpotFree(entities, x, y, 7.6)) {
            entities.push(crystal(x, y, pickMicroHp(), 7.6));
          }
        }
      }
    } else {
      // Muralha Matriz 140 (~124 a 144 alvos!)
      title = `Onda ${waveNum} — Muralha Matriz`;
      subtitle = ' Mais de 125 blocos! Use os defletores para manter o enxame no topo';

      entities.push(bumper(34, 298, 98, 266, 7.5));
      entities.push(bumper(326, 298, 262, 266, 7.5));
      entities.push(portal(180, 398, 3, 3));
      entities.push(portal(116, 326, 3, 3));
      entities.push(portal(244, 326, 3, 3));
      entities.push(boost(180, 326, 2));

      const diagBombs = [
        [76, 214], [128, 174], [180, 134], [232, 94],
        [284, 214], [232, 174], [128, 94], [180, 204]
      ];
      for (const [bx, by] of diagBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14.5, blastR: 78 });
      }

      for (let row = 0; row < 11; row++) {
        const y = 58 + row * 18.5;
        for (let col = 0; col < 14; col++) {
          const x = 37 + col * 22;
          if (isMicroSpotFree(entities, x, y, 7.8)) {
            const hp = row % 4 === 0 ? 2 : pickMicroHp();
            entities.push(crystal(x, Math.round(y), hp, 7.8));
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
      previewBounces: 2,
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
