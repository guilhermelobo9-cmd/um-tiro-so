// Fases Artesanais + Curva Progressiva de Dificuldade + Demolição com Micro-Bolinhas — Um Tiro Só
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
  function bomb(x, y, blastR = 78, r = 16) {
    return { id: id('b'), type: 'bomb', x, y, r, blastR: Math.min(82, Math.max(58, Math.round(blastR * 0.80))) };
  }
  function bumper(x1, y1, x2, y2, r = 8, moveAmp = 0, moveSpeed = 1.45) {
    const b = { id: id('w'), type: 'bumper', x1, y1, x2, y2, r };
    if (moveAmp > 0) {
      b.baseX1 = x1;
      b.baseX2 = x2;
      b.moveAmp = moveAmp;
      b.moveSpeed = moveSpeed;
      b.movePhase = 0;
    }
    return b;
  }
  function vortex(x, y, spin = 1, pullR = 94, strength = 770) {
    return { id: id('v'), type: 'vortex', x, y, r: 18, pullR, strength, spin };
  }
  function boost(x, y, bonus = 2) {
    return { id: id('e'), type: 'boost', x, y, r: 14, bonus };
  }
  function hazard(x, y, r = 13.5) {
    return { id: id('h'), type: 'hazard', x, y, r };
  }
  function lightning(x, y, dir = 'h', r = 15) {
    return { id: id('l'), type: 'lightning', x, y, r, dir };
  }
  function magnet(x, y, pullR = 138, r = 15.5) {
    return { id: id('g'), type: 'magnet', x, y, r, pullR };
  }
  function prism(x, y, charges = 2, r = 17) {
    return { id: id('m'), type: 'prism', x, y, r, charges };
  }
  function teleportPair(x1, y1, x2, y2, pairKey = 'tp1', r = 16) {
    const pid = `${pairKey}_${_uid++}`;
    return [
      { id: id('t'), type: 'teleport', pairId: pid, slot: 'A', x: x1, y: y1, r },
      { id: id('t'), type: 'teleport', pairId: pid, slot: 'B', x: x2, y: y2, r }
    ];
  }
  function boss(x, y, hp = 6, r = 25) {
    return { id: id('k'), type: 'boss', x, y, r, hp };
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function isSpotFree(entities, x, y, minGap = 42) {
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
      [92, 346], [268, 346], [180, 362], [112, 296], [248, 296],
      [84, 276], [276, 276], [180, 242]
    ];
    for (const [cx, cy] of candidates) {
      const x = Math.max(52, Math.min(308, Math.round(cx)));
      const y = Math.max(90, Math.min(410, Math.round(cy)));
      if (isSpotFree(entities, x, y, 42)) return { x, y };
    }
    for (let k = 0; k < 20; k++) {
      const x = Math.round(56 + rng() * 248);
      const y = Math.round(140 + rng() * 250);
      if (isSpotFree(entities, x, y, 38)) return { x, y };
    }
    return { x: 84, y: 375 };
  }

  // Faixa alvo de ângulos vencedores derivada diretamente do Patamar Progressivo (UTS.getDifficultyTier)
  function getDifficultyBounds(diff) {
    const t = UTS.getDifficultyTier(diff, false);
    const minWins = Math.max(4, Math.round((t.minPct / 100) * 80));
    const maxWins = Math.max(minWins + 4, Math.round((t.maxPct / 100) * 80));
    return {
      minWins,
      maxWins,
      allowHazards: t.allowHazards,
      blockStraight: t.blockStraight,
      tierInfo: t
    };
  }

  function largestContiguousCluster(angles, maxStep) {
    if (angles.length === 0) return [];
    let best = [angles[0]];
    let cur = [angles[0]];
    for (let i = 1; i < angles.length; i++) {
      if (angles[i] - angles[i - 1] <= maxStep) {
        cur.push(angles[i]);
      } else {
        if (cur.length > best.length) best = cur;
        cur = [angles[i]];
      }
    }
    if (cur.length > best.length) best = cur;
    return best;
  }

  // Calibra a arena dentro da faixa [minWins, maxWins] correspondente ao momento da rampa
  function verifyAndTuneLevel(level, rng = Math.random) {
    const SAMPLES = 80;
    const minA = -Math.PI + 0.17;
    const maxA = -0.17;
    const step = ((maxA - minA) / (SAMPLES - 1)) * 1.65;
    const diff = level.difficulty || level.stage || 1;
    const bounds = getDifficultyBounds(diff);

    for (let attempt = 0; attempt < 10; attempt++) {
      let bestAngle = -Math.PI / 2 + 0.25;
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

      // A partir da Fase 2, evita que soltar reto (-90°) limpe tudo sem mirar
      if (bounds.blockStraight && attempt < 6 && UTS.simulateHeadless(level, -Math.PI / 2).cleared) {
        if (bounds.allowHazards) {
          for (const hy of [372, 342, 312]) {
            if (isSpotFree(level.entities, 180, hy, 36)) {
              level.entities.push(hazard(180, hy, 13.5));
              break;
            }
          }
        } else {
          for (const by of [320, 292, 346]) {
            if (isSpotFree(level.entities, 180, by, 36)) {
              level.entities.push(bumper(146, by, 214, by, 8));
              break;
            }
          }
        }
        continue;
      }

      // Se estiver fácil demais para a faixa atual, endurece gradualmente
      if (winAngles.length > bounds.maxWins && attempt < 6) {
        const maxHpCap = diff <= 4 ? 2 : 3;
        const softCrystals = level.entities.filter((e) => e.type === 'crystal' && e.hp < maxHpCap);
        if ((!bounds.allowHazards || attempt % 2 === 0) && softCrystals.length >= 4) {
          const stride = Math.max(2, Math.floor(softCrystals.length / 3));
          for (let k = 0; k < softCrystals.length; k += stride) {
            softCrystals[k].hp = Math.min(maxHpCap, softCrystals[k].hp + 1);
            softCrystals[k].r = softCrystals[k].hp === 3 ? 18 : 16.5;
          }
          continue;
        }
        if (bounds.allowHazards) {
          const midWin = winAngles[Math.floor(winAngles.length / 2)];
          const hx = Math.round(180 + Math.cos(midWin) * 145);
          const hy = Math.round(520 + Math.sin(midWin) * 145);
          if (hx > 44 && hx < 316 && hy > 180 && hy < 425 && isSpotFree(level.entities, hx, hy, 38)) {
            level.entities.push(hazard(hx, hy, 13.5));
            continue;
          }
        }
        const candY = 304 + (attempt % 3) * 24;
        if (isSpotFree(level.entities, 180, candY, 38)) {
          level.entities.push(bumper(148, candY, 212, candY, 8));
          continue;
        }
      }

      // Verifica se já atingiu o mínimo confortável de ângulos vencedores
      const cluster = largestContiguousCluster(winAngles, step);
      const minCluster = diff <= 3 ? 3 : 2;
      if (winAngles.length >= bounds.minWins && cluster.length >= minCluster) {
        level.solutionAngle = cluster[Math.floor(cluster.length / 2)];
        level.hintOffset = (rng() - 0.5) * 0.07;
        level.winWindowCount = winAngles.length;
        return level;
      }

      // Se estiver DIFÍCIL DEMAIS (winAngles < minWins), abre margem real de acerto!
      if (bestRes && bestRes.unhitIds && bestRes.unhitIds.length > 0) {
        const unhitSet = new Set(bestRes.unhitIds);
        // 1º: Amacia blindagem dos cristais ou do Chefe sobrevivente
        let softened = false;
        for (const e of level.entities) {
          if (e.type === 'crystal' && unhitSet.has(e.id) && e.hp > 1) {
            e.hp -= 1;
            softened = true;
          } else if (e.type === 'boss' && unhitSet.has(e.id) && e.hp > 4) {
            e.hp -= 1;
            softened = true;
          }
        }
        if (softened) continue;

        // 2º: Aumenta levemente o alcance das bombas existentes ou dá +1 ricochete
        const bombs = level.entities.filter((e) => e.type === 'bomb');
        if (attempt < 4 && bombs.length > 0 && bombs[0].blastR < 86) {
          for (const b of bombs) b.blastR = Math.min(88, b.blastR + 7);
          continue;
        }

        // 3º: Converte cristal atingido vizinho em bomba ou adiciona portal auxiliar
        const target = level.entities.find((e) => unhitSet.has(e.id));
        if (target && attempt % 2 === 0) {
          let nearestHit = null;
          let nearestD = Infinity;
          for (const e of level.entities) {
            if (e.type === 'crystal' && !unhitSet.has(e.id)) {
              const d = Math.hypot(e.x - target.x, e.y - target.y);
              if (d < nearestD) {
                nearestD = d;
                nearestHit = e;
              }
            }
          }
          if (nearestHit && nearestD <= 88) {
            nearestHit.type = 'bomb';
            nearestHit.r = 16;
            nearestHit.blastR = Math.min(86, Math.max(70, Math.ceil(nearestD + 16)));
            delete nearestHit.hp;
            continue;
          }
        }

        const spot = findFreeSpot(level.entities, 180 + Math.cos(bestAngle) * 72, 285, rng);
        level.entities.push(portal(spot.x, spot.y, 2, 1));
      } else if (winAngles.length > 0 && winAngles.length < bounds.minWins) {
        // Já vence em poucos ângulos, mas queremos janela mais generosa nas fases iniciais:
        level.baseBounces = Math.min(diff <= 2 ? 6 : 5, (level.baseBounces || UTS.BASE_BOUNCES) + 1);
        for (const b of level.entities) {
          if (b.type === 'bomb') b.blastR = Math.min(92, b.blastR + 7);
        }
      }
    }

    // Garantia final de janela humana (>= 5° contínuos, nunca pixel-hunt de 1 ângulo isolado!)
    let bestA = -Math.PI / 2 + 0.28;
    let bestScore = -1;
    for (let i = 2; i < SAMPLES - 2; i++) {
      const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
      if (bounds.blockStraight && Math.abs(a + Math.PI / 2) < 0.05) continue;
      const rCenter = UTS.simulateHeadless(level, a);
      const rLeft = UTS.simulateHeadless(level, a - 0.03);
      const rRight = UTS.simulateHeadless(level, a + 0.03);
      const combined = rCenter.clearedRatio * 2 + rLeft.clearedRatio + rRight.clearedRatio;
      if (combined > bestScore) {
        bestScore = combined;
        bestA = a;
      }
    }

    for (let fix = 0; fix < 6; fix++) {
      const rC = UTS.simulateHeadless(level, bestA);
      const rL = UTS.simulateHeadless(level, bestA - 0.025);
      const rR = UTS.simulateHeadless(level, bestA + 0.025);
      if (rC.cleared && (rL.cleared || rR.cleared)) break;
      const unionIds = new Set([...(rC.unhitIds || []), ...(rL.clearedRatio >= rR.clearedRatio ? rL.unhitIds : rR.unhitIds)]);
      if (unionIds.size === 0) break;
      let softened = false;
      for (const e of level.entities) {
        if (e.type === 'crystal' && unionIds.has(e.id) && e.hp > 1) {
          e.hp = 1;
          softened = true;
        } else if (e.type === 'boss' && unionIds.has(e.id) && e.hp > 3) {
          e.hp = Math.max(3, e.hp - 1);
          softened = true;
        }
      }
      if (!softened) {
        level.entities = level.entities.filter((e) => e.type !== 'crystal' || !unionIds.has(e.id));
      }
    }

    level.solutionAngle = bestA;
    level.hintOffset = (rng() - 0.5) * 0.07;
    level.winWindowCount = Math.max(3, bounds.minWins);
    return level;
  }

  // 10 arenas iniciais artesanais com progressão suave (sem anuladores ✕ nas Fases 1-5!)
  function buildHandcraftedStage(stageNum) {
    _uid = stageNum * 100;
    let title = '';
    let subtitle = '';
    let entities = [];

    switch (stageNum) {
      case 1:
        title = 'A Primeira Faísca';
        subtitle = 'Mire pelo portal ×3 para detonar o núcleo central!';
        entities = [
          portal(180, 340, 3, 2),
          bomb(180, 182, 110),
          crystal(114, 152, 1), crystal(146, 124, 1), crystal(180, 114, 1),
          crystal(214, 124, 1), crystal(246, 152, 1),
          crystal(126, 212, 1), crystal(234, 212, 1),
          crystal(96, 232, 1), crystal(264, 232, 1)
        ];
        break;

      case 2:
        title = 'Efeito Dominó';
        subtitle = 'Mire pelos portais ou laterais para acionar as bombas em cadeia!';
        entities = [
          bumper(152, 318, 208, 318, 8),
          portal(82, 344, 2, 2),
          portal(278, 344, 2, 2),
          bomb(94, 236, 106),
          bomb(152, 194, 106),
          bomb(210, 152, 106),
          bomb(266, 114, 106),
          crystal(62, 214, 1), crystal(104, 274, 1), crystal(132, 232, 1),
          crystal(152, 150, 1), crystal(186, 198, 1), crystal(212, 114, 1),
          crystal(248, 88, 1), crystal(298, 114, 1), crystal(288, 156, 1),
          crystal(242, 160, 1)
        ];
        break;

      case 3:
        title = 'Cascata Elétrica';
        subtitle = 'Acerte o cristal Relâmpago para cortar a fileira inteira!';
        entities = [
          bumper(148, 392, 212, 392, 8),
          portal(116, 352, 2, 1),
          portal(244, 352, 2, 1),
          portal(126, 258, 3, 1),
          portal(234, 258, 3, 1),
          bumper(36, 215, 86, 165, 8),
          bumper(324, 215, 274, 165, 8),
          lightning(180, 114, 'h', 15),
          bomb(142, 166, 94),
          bomb(218, 166, 94),
          crystal(72, 114, 1), crystal(124, 114, 1), crystal(236, 114, 1), crystal(288, 114, 1),
          crystal(108, 182, 1), crystal(180, 178, 1), crystal(252, 182, 1),
          crystal(146, 214, 1), crystal(214, 214, 1)
        ];
        break;

      case 4:
        title = 'Curva Gravitacional';
        subtitle = 'Deixe os vórtices curvarem seu disparo por trás do escudo!';
        entities = [
          bumper(140, 266, 220, 266, 9),
          vortex(88, 258, 1, 104, 830),
          vortex(272, 258, -1, 104, 830),
          portal(112, 342, 2, 1),
          portal(248, 342, 2, 1),
          portal(180, 196, 3, 2),
          bomb(180, 128, 106),
          crystal(116, 126, 1), crystal(148, 96, 1), crystal(180, 86, 1),
          crystal(212, 96, 1), crystal(244, 126, 1),
          crystal(136, 160, 1), crystal(224, 160, 1)
        ];
        break;

      case 5:
        title = 'Chefe: Guardião Prisma';
        subtitle = 'Quebre o Núcleo Chefe (6 HP) usando portais ×3 e raios!';
        entities = [
          bumper(144, 376, 216, 376, 8),
          portal(112, 348, 3, 1),
          portal(248, 348, 3, 1),
          boost(180, 282, 2),
          lightning(108, 152, 'h', 15),
          lightning(252, 152, 'h', 15),
          bomb(116, 208, 94),
          bomb(244, 208, 94),
          boss(180, 152, 6, 25),
          crystal(180, 86, 1),
          crystal(126, 102, 1), crystal(234, 102, 1),
          crystal(72, 152, 1), crystal(288, 152, 1),
          crystal(80, 224, 1), crystal(280, 224, 1)
        ];
        break;

      case 6:
        title = 'Perigo Vermelho';
        subtitle = 'Novo! O Prisma Divisor abre o tiro em ±35° — desvie do ✕!';
        entities = [
          hazard(180, 368, 14),
          bumper(70, 245, 142, 272, 8),
          bumper(290, 245, 218, 272, 8),
          portal(112, 336, 2, 1),
          portal(248, 336, 2, 1),
          prism(180, 232, 2, 17),
          bomb(122, 150, 96),
          bomb(238, 150, 96),
          crystal(90, 115, 1), crystal(135, 105, 2, 17), crystal(180, 120, 2, 17),
          crystal(225, 105, 2, 17), crystal(270, 115, 1),
          crystal(150, 178, 1), crystal(210, 178, 1),
          crystal(88, 185, 1), crystal(272, 185, 1)
        ];
        break;

      case 7:
        title = 'Pinball Cósmico';
        subtitle = 'Escudo móvel patrulhando o centro + anulador ✕!';
        entities = [
          hazard(180, 386, 14),
          bumper(146, 304, 214, 304, 8, 46, 1.45),
          portal(124, 372, 2, 1),
          portal(236, 372, 2, 1),
          boost(88, 304, 2),
          boost(272, 304, 2),
          bumper(55, 250, 115, 210, 8),
          bumper(305, 250, 245, 210, 8),
          portal(180, 225, 3, 1),
          bomb(140, 138, 94),
          bomb(220, 138, 94),
          crystal(92, 135, 1), crystal(132, 102, 2), crystal(180, 96, 2),
          crystal(228, 102, 2), crystal(268, 135, 1),
          crystal(138, 172, 1), crystal(222, 172, 1),
          crystal(82, 178, 1), crystal(278, 178, 1)
        ];
        break;

      case 8:
        title = 'Órbita Magnética';
        subtitle = 'Quebre o Cristal Ímã para puxar os alvos para a explosão!';
        entities = [
          hazard(180, 366, 14),
          vortex(118, 285, 1, 96, 800),
          vortex(242, 285, -1, 96, 800),
          portal(180, 285, 3, 1),
          magnet(180, 178, 138, 15.5),
          bomb(96, 170, 94),
          bomb(180, 130, 96),
          bomb(264, 170, 94),
          crystal(66, 135, 1), crystal(116, 115, 2), crystal(180, 86, 3, 19),
          crystal(244, 115, 2), crystal(294, 135, 1),
          crystal(136, 195, 1), crystal(224, 195, 1),
          crystal(86, 220, 1), crystal(274, 220, 1)
        ];
        break;

      case 9:
        title = 'Zigue-Zague Teleporte';
        subtitle = 'Entre no Teleporte A para sair atrás do escudo pelo B!';
        entities = [
          bumper(112, 340, 248, 340, 8),
          hazard(180, 392, 13.5),
          ...teleportPair(70, 342, 290, 240, 'tp9', 16),
          portal(290, 342, 3, 1),
          bomb(92, 248, 96),
          bomb(154, 202, 96),
          bomb(216, 156, 96),
          bomb(180, 106, 96),
          crystal(64, 210, 1), crystal(124, 236, 2),
          crystal(150, 174, 2), crystal(216, 190, 1),
          crystal(248, 122, 2), crystal(296, 132, 1),
          crystal(144, 96, 2), crystal(216, 96, 2), crystal(180, 68, 1)
        ];
        break;

      default:
        title = 'Chefe: Supernova 10';
        subtitle = 'Chefe da Campanha (6 HP) + raios + anuladores!';
        entities = [
          hazard(134, 376, 13.5),
          hazard(226, 376, 13.5),
          portal(180, 388, 3, 1),
          bumper(132, 315, 228, 315, 8),
          portal(82, 290, 2, 1),
          portal(278, 290, 2, 1),
          vortex(180, 242, 1, 90, 750),
          lightning(180, 198, 'x', 15),
          bomb(104, 148, 96),
          bomb(256, 148, 96),
          boss(180, 138, 6, 26),
          crystal(80, 118, 1), crystal(280, 118, 1),
          crystal(136, 84, 1), crystal(180, 74, 2), crystal(224, 84, 1),
          crystal(68, 208, 1), crystal(292, 208, 1)
        ];
        break;
    }

    const tier = UTS.getDifficultyTier(stageNum, false);
    return verifyAndTuneLevel({
      stage: stageNum,
      difficulty: stageNum,
      tierInfo: tier,
      title,
      subtitle,
      baseBounces: tier.baseBounces,
      previewLength: tier.previewLength,
      previewBounces: tier.previewBounces,
      entities
    }, UTS.mulberry32(stageNum * 977));
  }

  // Gerador procedural determinístico (Arenas 11+ e Desafio Diário) com dificuldade parametrizada
  function buildProceduralStage(stageNum, seedOverride = null, labelPrefix = 'Arena', difficultyOverride = null) {
    const seed = seedOverride !== null ? seedOverride : (stageNum * 2654435761) >>> 0;
    const rng = UTS.mulberry32(seed);
    _uid = (stageNum + 50) * 100;
    const diff = difficultyOverride !== null ? difficultyOverride : stageNum;

    const archetype = Math.floor(rng() * 4);
    const entities = [];
    const tierChance2 = diff <= 2 ? 0 : Math.min(0.42, 0.10 + diff * 0.022);
    const tierChance3 = diff >= 8 ? Math.min(0.20, 0.04 + (diff - 7) * 0.02) : 0;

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
      title = 'Catedral de Prismas';
      subtitle = 'Simetria espelhada — multiplique pelos portais!';
      const yShield = 300 + Math.floor(rng() * 26);
      entities.push(bumper(138, yShield, 222, yShield, 8));
      if (diff >= 7) entities.push(hazard(180, 376, 13.5));
      entities.push(portal(112, 356, 3, 1));
      entities.push(portal(248, 356, 3, 1));
      entities.push(portal(86, 258, 2, 1));
      entities.push(portal(274, 258, 2, 1));

      const bY = 150 + Math.floor(rng() * 26);
      entities.push(bomb(108, bY, 96));
      entities.push(bomb(252, bY, 96));
      entities.push(bomb(180, 106, 98));

      for (let r = 0; r < 3; r++) {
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
      title = 'Singularidade Dupla';
      subtitle = 'Deixe a gravidade curvar sua trajetória!';
      if (diff >= 6) entities.push(hazard(180, 376, 13.5));
      entities.push(vortex(116, 275, 1, 98, 810));
      entities.push(vortex(244, 275, -1, 98, 810));
      entities.push(portal(126, 348, 3, 1));
      entities.push(portal(234, 348, 3, 1));
      entities.push(boost(180, 225, 2));
      entities.push(bomb(180, 138, 98));
      entities.push(bomb(92, 175, 94));
      entities.push(bomb(268, 175, 94));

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
      title = 'Trilha de Pólvora';
      subtitle = 'Acione a primeira bomba para varrer a diagonal!';
      const flip = rng() > 0.5 ? 1 : -1;
      const cx = (x) => (flip === 1 ? x : 360 - x);

      entities.push(bumper(cx(124), 322, cx(238), 296, 8));
      if (diff >= 7) entities.push(hazard(180, 376, 13.5));
      entities.push(portal(cx(78), 350, 3, 1));
      entities.push(bomb(cx(92), 238, 96));
      entities.push(bomb(cx(156), 192, 96));
      entities.push(bomb(cx(220), 146, 98));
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
      title = 'Funil Hiperprisma';
      subtitle = 'Tabelas anguladas com sobrecarga de velocidade';
      if (diff >= 6) entities.push(hazard(180, 384, 13.5));
      entities.push(bumper(42, 240, 105, 195, 8));
      entities.push(bumper(318, 240, 255, 195, 8));
      entities.push(portal(126, 358, 3, 1));
      entities.push(portal(234, 358, 3, 1));
      entities.push(portal(180, 235, 2, 2));
      entities.push(boost(92, 295, 2));
      entities.push(boost(268, 295, 2));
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

    const tier = UTS.getDifficultyTier(diff, false);
    if (tier.allowMoving && entities.some((e) => e.type === 'bumper')) {
      const b0 = entities.find((e) => e.type === 'bumper');
      if (b0 && Math.abs(b0.y1 - b0.y2) < 12) {
        b0.baseX1 = b0.x1;
        b0.baseX2 = b0.x2;
        b0.moveAmp = 42;
        b0.moveSpeed = 1.45;
        b0.movePhase = 0;
      }
    }
    return verifyAndTuneLevel({
      stage: stageNum,
      difficulty: diff,
      tierInfo: tier,
      title,
      subtitle,
      baseBounces: tier.baseBounces,
      previewLength: tier.previewLength,
      previewBounces: tier.previewBounces,
      entities
    }, rng);
  }

  // Meta progressiva da Demolição Total derivada do Patamar Progressivo
  function getDemolitionPassPct(waveNum) {
    return UTS.getDifficultyTier(waveNum, true).passPct;
  }

  // Validador progressivo e rápido (< 600ms) para Demolição Total
  function verifyDemolitionLevel(level, rng = Math.random) {
    const SAMPLES = 16;
    const minA = -Math.PI + 0.18;
    const maxA = -0.18;
    const w = level.stage || 1;
    const tier = level.tierInfo || UTS.getDifficultyTier(w, true);
    const reqRatio = (level.passPct || tier.passPct || 90) / 100;
    const minPassWins = Math.max(2, Math.round((tier.minPct / 100) * SAMPLES));
    const maxPassWins = Math.max(minPassWins + 2, Math.round((tier.maxPct / 100) * SAMPLES));
    const allowHazards = tier.allowHazards;

    for (let attempt = 0; attempt < 3; attempt++) {
      let bestAngle = -Math.PI / 2 + 0.32;
      let bestRatio = -1;
      let bestRes = null;
      const passAngles = [];
      const fullClearAngles = [];

      if (w >= 2 && UTS.simulateHeadless(level, -Math.PI / 2).clearedRatio >= reqRatio) {
        if (allowHazards) {
          for (const hy of [374, 344, 404]) {
            if (isSpotFree(level.entities, 180, hy, 32)) {
              level.entities.push(hazard(180, hy, 13.5));
              break;
            }
          }
        } else {
          if (isSpotFree(level.entities, 180, 336, 30)) {
            level.entities.push(bumper(142, 336, 218, 336, 8));
          }
        }
      }

      for (let i = 0; i < SAMPLES; i++) {
        const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
        const res = UTS.simulateHeadless(level, a);
        if (res.clearedRatio >= reqRatio) passAngles.push(a);
        if (res.cleared) fullClearAngles.push(a);
        if (res.clearedRatio > bestRatio) {
          bestRatio = res.clearedRatio;
          bestAngle = a;
          bestRes = res;
        }
      }

      if (passAngles.length > maxPassWins && attempt < 3) {
        if (allowHazards) {
          const midW = passAngles[Math.floor(passAngles.length / 2)];
          const hx = Math.round(180 + Math.cos(midW) * 135);
          const hy = Math.round(520 + Math.sin(midW) * 135);
          if (hx > 40 && hx < 320 && hy > 265 && hy < 440 && isSpotFree(level.entities, hx, hy, 32)) {
            level.entities.push(hazard(hx, hy, 13.5));
            continue;
          }
        }
        const soft = level.entities.filter((e) => e.type === 'crystal' && e.hp === 1);
        if (soft.length >= 12) {
          for (let k = attempt % 4; k < soft.length; k += 4) soft[k].hp = 2;
          continue;
        }
      }

      if (passAngles.length >= minPassWins && fullClearAngles.length >= 1) {
        level.solutionAngle = fullClearAngles[Math.floor(fullClearAngles.length / 2)];
        level.hintOffset = (rng() - 0.5) * 0.07;
        level.winWindowCount = passAngles.length;
        return level;
      }

      if (bestRes && bestRes.unhitIds && bestRes.unhitIds.length > 0) {
        const unhitSet = new Set(bestRes.unhitIds);
        let softened = false;
        for (const e of level.entities) {
          if (e.type === 'crystal' && unhitSet.has(e.id) && e.hp > 1) {
            e.hp = 1;
            softened = true;
          }
        }
        if (softened) continue;

        const surv = level.entities.find((e) => unhitSet.has(e.id));
        if (surv) {
          for (const e of level.entities) {
            if (e.type === 'crystal' && !unhitSet.has(e.id) && Math.hypot(e.x - surv.x, e.y - surv.y) < 76) {
              e.type = 'bomb';
              e.r = 14;
              e.blastR = 78;
              delete e.hp;
              break;
            }
          }
        }
      }
    }

    // Garante ao menos uma trajetória 100% real para o Bônus Devastação Perfeita!
    let bestA = -Math.PI / 2 + 0.30;
    let bestR = { cleared: false, clearedRatio: -1, unhitIds: [] };
    for (let i = 0; i < SAMPLES; i++) {
      const a = minA + (i / (SAMPLES - 1)) * (maxA - minA);
      if (w >= 2 && Math.abs(a + Math.PI / 2) < 0.04) continue;
      const r = UTS.simulateHeadless(level, a);
      if (r.clearedRatio > bestR.clearedRatio) {
        bestR = r;
        bestA = a;
      }
    }
    for (let fix = 0; fix < 8 && !bestR.cleared; fix++) {
      if (!bestR.unhitIds || bestR.unhitIds.length === 0) break;
      const unhit = new Set(bestR.unhitIds);
      let softened = false;
      for (const e of level.entities) {
        if (e.type === 'crystal' && unhit.has(e.id) && e.hp > 1) {
          e.hp = 1;
          softened = true;
        } else if (e.type === 'boss' && unhit.has(e.id) && e.hp > 4) {
          e.hp = Math.max(4, e.hp - 2);
          softened = true;
        }
      }
      if (!softened) {
        level.entities = level.entities.filter((e) => e.type !== 'crystal' || !unhit.has(e.id));
      }
      bestR = UTS.simulateHeadless(level, bestA);
    }

    level.solutionAngle = bestA;
    level.hintOffset = (rng() - 0.5) * 0.07;
    level.winWindowCount = Math.max(3, minPassWins);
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
    const passPct = getDemolitionPassPct(waveNum);
    // Blindagem começa leve na Onda 1 (5%) e sobe gradualmente até ~32%
    const armorRate = waveNum <= 1 ? 0.05 : Math.min(0.32, 0.08 + waveNum * 0.03);
    const heavyRate = waveNum >= 6 ? Math.min(0.12, (waveNum - 5) * 0.025) : 0;

    function pickMicroHp() {
      const v = rng();
      if (v < heavyRate) return 3;
      if (v < heavyRate + armorRate) return 2;
      return 1;
    }

    let title = `Onda ${waveNum}`;
    let subtitle = `Rajada de 5 micro-bolinhas • Meta: ${passPct}% (100% = +500 Bônus!)`;

    if (archetype === 0) {
      // Colmeia Supernova (Onda 1 = sem anuladores ✕; Ondas 5, 9... = com anuladores!)
      title = `Onda ${waveNum} — Colmeia Supernova`;
      subtitle = waveNum <= 2
        ? 'Mire nos portais ×3 para lançar um enxame na colmeia!'
        : 'Desvie dos anuladores ✕ e infiltre a colmeia!';

      if (waveNum >= 5) {
        entities.push(hazard(180, 378, 14));
        entities.push(bumper(144, 332, 216, 332, 8, 48, 1.55));
      } else {
        entities.push(bumper(148, 356, 212, 356, 8));
      }
      const pCharges = waveNum <= 2 ? 2 : 3;
      entities.push(portal(98, 356, 3, pCharges));
      entities.push(portal(262, 356, 3, pCharges));
      entities.push(portal(180, 286, 2, pCharges));

      const bombCoords = [
        [108, 152], [252, 152], [180, 102]
      ];
      for (const [bx, by] of bombCoords) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 70 });
      }
      entities.push(lightning(180, 166, 'x', 14.5));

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
      // Fortaleza Explosiva (Onda 2 = escudo sem ✕; Ondas 6, 10... = com ✕!)
      title = `Onda ${waveNum} — Fortaleza Explosiva`;
      subtitle = 'Tabelinha lateral para invadir o paiol da fortaleza!';

      entities.push(bumper(126, 344, 234, 344, 8));
      if (waveNum >= 6) {
        entities.push(hazard(132, 292, 13.5));
        entities.push(hazard(228, 292, 13.5));
      }
      const pCharges2 = waveNum <= 2 ? 2 : 3;
      entities.push(portal(72, 352, 3, pCharges2));
      entities.push(portal(288, 352, 3, pCharges2));
      entities.push(portal(180, 282, 2, pCharges2));

      const vaultBombs = [
        [116, 132], [244, 132],
        [116, 196], [244, 196], [180, 162]
      ];
      for (const [bx, by] of vaultBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 70 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 64 + row * 19.5;
        for (let col = 0; col < 13; col++) {
          const x = 48 + col * 22;
          const isBorder = row === 0 || row === 9 || col === 0 || col === 12;
          if (row === 9 && col >= 4 && col <= 8) continue;
          const hp = isBorder && waveNum >= 4 ? 2 : pickMicroHp();
          if (isMicroSpotFree(entities, x, y, 8.2)) {
            entities.push(crystal(x, Math.round(y), hp, 8.2));
          }
        }
      }
    } else if (archetype === 2) {
      // Galáxia Vórtice (Onda 3 = sem ✕; Ondas 7+ = com ✕!)
      title = `Onda ${waveNum} — Furacão Cósmico`;
      subtitle = waveNum >= 4
        ? 'Cuidado com o anulador central ✕ — curve pelos vórtices!'
        : 'Curve a rajada pelos vórtices para varrer a galáxia!';

      if (waveNum >= 4) entities.push(hazard(180, 372, 13.5));
      if (waveNum >= 7) entities.push(hazard(180, 268, 13.5));
      entities.push(portal(106, 356, 3, 4));
      entities.push(portal(254, 356, 3, 4));
      entities.push(vortex(112, 262, 1, 98, 820));
      entities.push(vortex(248, 262, -1, 98, 820));
      entities.push(portal(180, 212, 3, 4));

      const ringBombs = [
        [180, 146], [106, 146], [254, 146], [180, 84], [142, 204], [218, 204]
      ];
      for (const [bx, by] of ringBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 78 });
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
      // Muralha do Chefe (Onda 4, 8, 12...)
      title = `Onda ${waveNum} — Muralha do Chefe`;
      subtitle = 'Destrua o Chefe central e os blocos com raios!';

      entities.push(hazard(180, 396, 13.5));
      if (waveNum >= 8) {
        entities.push(hazard(126, 344, 13));
        entities.push(hazard(234, 344, 13));
      }
      entities.push(bumper(34, 298, 96, 268, 7.5));
      entities.push(bumper(326, 298, 264, 268, 7.5));
      entities.push(portal(92, 362, 3, 4));
      entities.push(portal(268, 362, 3, 4));
      entities.push(portal(180, 302, 3, 4));
      entities.push(boss(180, 146, Math.min(12, 6 + Math.floor(waveNum / 2)), 23));
      entities.push(lightning(108, 146, 'h', 14));
      entities.push(lightning(252, 146, 'h', 14));

      const diagBombs = [
        [84, 206], [180, 92], [276, 206], [180, 202]
      ];
      for (const [bx, by] of diagBombs) {
        entities.push({ id: id('b'), type: 'bomb', x: bx, y: by, r: 14, blastR: 76 });
      }

      for (let row = 0; row < 10; row++) {
        const y = 60 + row * 19;
        for (let col = 0; col < 13; col++) {
          const x = 44 + col * 22.5;
          if (isMicroSpotFree(entities, x, y, 7.8)) {
            const hp = row % 4 === 0 && waveNum >= 4 ? 2 : pickMicroHp();
            entities.push(crystal(Math.round(x), Math.round(y), hp, 7.8));
          }
        }
      }
    }

    const tier = UTS.getDifficultyTier(waveNum, true);
    return verifyDemolitionLevel({
      stage: waveNum,
      passPct: tier.passPct,
      tierInfo: tier,
      title,
      subtitle,
      isMega: true,
      orbRadius: UTS.MEGA_ORB_R,
      salvoCount: UTS.MEGA_SALVO_COUNT,
      maxOrbs: UTS.MEGA_MAX_ORBS,
      baseBounces: tier.baseBounces,
      previewLength: tier.previewLength,
      previewBounces: tier.previewBounces,
      entities
    }, rng);
  }

  // Modo Mapas Procedurais Infinitos: 6 biomas procedurais aleatórios por seed + Chefe a cada 5 mapas!
  function buildEndlessProceduralStage(mapNum, runSeed) {
    const seed = ((runSeed >>> 0) ^ Math.imul(mapNum, 0x9E3779B9)) >>> 0;
    const rng = UTS.mulberry32(seed);
    _uid = (mapNum + 800) * 200;

    const tier = UTS.getDifficultyTier(mapNum, false);
    const isBossMap = mapNum % 5 === 0;
    const biome = isBossMap ? 5 : Math.floor(rng() * 5);
    const entities = [];

    const tierChance2 = mapNum <= 2 ? 0 : Math.min(0.45, 0.12 + mapNum * 0.025);
    const tierChance3 = mapNum >= 9 ? Math.min(0.22, (mapNum - 8) * 0.03) : 0;

    function pickHp() {
      const r = rng();
      if (r < tierChance3) return 3;
      if (r < tierChance3 + tierChance2) return 2;
      return 1;
    }

    function addFree(ent, gap = 36) {
      if (ent.type === 'bumper') {
        entities.push(ent);
        return true;
      }
      if (isSpotFree(entities, ent.x, ent.y, gap)) {
        entities.push(ent);
        return true;
      }
      return false;
    }

    let title = `Mapa #${mapNum}`;
    let subtitle = 'Mapa procedural inédito — 1 tiro para limpar tudo!';

    if (biome === 5) {
      // Bioma 6: Câmara do Chefe Procedural (Mapas 5, 10, 15...)
      const bossHp = Math.min(10, 5 + Math.floor(mapNum / 5) * 2);
      title = `Chefe Procedural #${mapNum}`;
      subtitle = `Núcleo Chefe (${bossHp} HP) gerado por seed!`;
      const bY = 128 + Math.round((rng() - 0.5) * 24);
      entities.push(boss(180, bY, bossHp, 25));

      const shieldY = 315 + Math.round((rng() - 0.5) * 28);
      entities.push(bumper(138, shieldY, 222, shieldY, 8, tier.allowMoving ? 44 : 0, 1.45));
      if (tier.allowHazards) addFree(hazard(180, 382, 13.5), 34);

      addFree(portal(96 + Math.round(rng() * 24), 352, 3, 1), 36);
      addFree(portal(264 - Math.round(rng() * 24), 352, 3, 1), 36);
      addFree(lightning(108, bY, 'h', 14.5), 36);
      addFree(lightning(252, bY, 'h', 14.5), 36);
      addFree(bomb(112, bY + 66, 94), 36);
      addFree(bomb(248, bY + 66, 94), 36);

      const guardCount = 4 + Math.floor(rng() * 3);
      for (let g = 0; g < guardCount; g++) {
        const ox = 46 + Math.round(rng() * 88);
        const gy = 84 + Math.round(rng() * 145);
        const hp = pickHp();
        if (isSpotFree(entities, 180 - ox, gy, 34) && isSpotFree(entities, 180 + ox, gy, 34)) {
          entities.push(crystal(180 - ox, gy, hp, 15));
          entities.push(crystal(180 + ox, gy, hp, 15));
        }
      }
    } else if (biome === 0) {
      // Bioma 1: Arena Relâmpago Procedural (Rede Elétrica ⚡!)
      title = `Rede Elétrica #${mapNum}`;
      subtitle = 'Dispare nos nós de raio para cortar linhas inteiras!';
      const y1 = 108 + Math.round(rng() * 20);
      const y2 = 178 + Math.round(rng() * 22);
      if (mapNum >= 2) entities.push(bumper(140, 326, 220, 326, 8, tier.allowMoving ? 42 : 0, 1.4));
      if (tier.allowHazards) addFree(hazard(180, 384, 13.5), 34);
      addFree(portal(106 + Math.round(rng() * 24), 356, 3, 1), 36);
      addFree(portal(254 - Math.round(rng() * 24), 356, 3, 1), 36);
      addFree(lightning(180, y1, 'h', 15), 34);
      addFree(lightning(180, y2, rng() > 0.4 ? 'x' : 'h', 15), 34);
      addFree(bomb(116, 240, 92), 34);
      addFree(bomb(244, 240, 92), 34);

      for (const rowY of [y1, y2]) {
        for (const ox of [54, 108]) {
          addFree(crystal(180 - ox, rowY, pickHp(), 15), 32);
          addFree(crystal(180 + ox, rowY, pickHp(), 15), 32);
        }
      }
      for (let k = 0; k < 4; k++) {
        const cx = 64 + Math.round(rng() * 232);
        const cy = 74 + Math.round(rng() * 175);
        addFree(crystal(cx, cy, pickHp(), 15), 34);
      }
    } else if (biome === 1) {
      // Bioma 2: Constelação Espelhada Aleatória
      title = `Constelação #${mapNum}`;
      subtitle = 'Geometria simétrica gerada sob medida!';
      const yShield = 296 + Math.round(rng() * 44);
      if (mapNum >= 2) entities.push(bumper(136, yShield, 224, yShield, 8, tier.allowMoving ? 46 : 0, 1.5));
      if (tier.allowHazards) addFree(hazard(180, 382, 13.5), 34);
      const pOff = 64 + Math.round(rng() * 34);
      addFree(portal(180 - pOff, 354, rng() > 0.4 ? 3 : 2, 1), 36);
      addFree(portal(180 + pOff, 354, rng() > 0.4 ? 3 : 2, 1), 36);
      if (rng() > 0.35) addFree(prism(180, 246, 2, 17), 36);

      const bOff = 56 + Math.round(rng() * 34);
      const bY = 136 + Math.round(rng() * 42);
      addFree(bomb(180 - bOff, bY, 96), 34);
      addFree(bomb(180 + bOff, bY, 96), 34);
      if (rng() > 0.45) addFree(bomb(180, 98, 94), 34);

      for (let k = 0; k < 7; k++) {
        const ox = 36 + Math.round(rng() * 98);
        const cy = 78 + Math.round(rng() * 155);
        const hp = pickHp();
        if (isSpotFree(entities, 180 - ox, cy, 34) && isSpotFree(entities, 180 + ox, cy, 34)) {
          entities.push(crystal(180 - ox, cy, hp, 15.5));
          entities.push(crystal(180 + ox, cy, hp, 15.5));
        }
      }
      addFree(crystal(180, 178, pickHp(), 16.5), 34);
    } else if (biome === 2) {
      // Bioma 3: Galáxia Orbital Aleatória
      title = `Órbita Caótica #${mapNum}`;
      subtitle = 'Vórtices aleatórios curvam a trajetória do seu tiro!';
      const vOff = 58 + Math.round(rng() * 28);
      const vY = 248 + Math.round(rng() * 38);
      entities.push(vortex(180 - vOff, vY, 1, 96, 800));
      entities.push(vortex(180 + vOff, vY, -1, 96, 800));
      if (tier.allowHazards) addFree(hazard(180, 376, 13.5), 34);
      addFree(portal(112, 356, 3, 1), 36);
      addFree(portal(248, 356, 3, 1), 36);
      addFree(bomb(180, 136, 98), 34);
      if (rng() > 0.4) addFree(magnet(180, 196, 135, 15.5), 34);
      addFree(bomb(96, 168, 92), 34);
      addFree(bomb(264, 168, 92), 34);

      const nRing = 6 + Math.floor(rng() * 4);
      for (let i = 0; i < nRing; i++) {
        const a = -Math.PI * 0.92 + (i / (nRing - 1)) * (Math.PI * 0.84);
        const rx = 74 + (i % 2) * 26;
        const ry = 54 + (i % 2) * 16;
        addFree(crystal(Math.round(180 + Math.cos(a) * rx), Math.round(148 + Math.sin(a) * ry), pickHp(), 15), 32);
      }
      for (let k = 0; k < 4; k++) {
        addFree(crystal(68 + Math.round(rng() * 224), 92 + Math.round(rng() * 130), pickHp(), 15), 34);
      }
    } else if (biome === 3) {
      // Bioma 4: Dominó Assimétrico Aleatório
      title = `Dominó Aleatório #${mapNum}`;
      subtitle = 'Encontre o primeiro gatilho da reação em cadeia!';
      const flip = rng() > 0.5 ? 1 : -1;
      const fx = (x) => (flip === 1 ? x : 360 - x);
      const sY = 312 + Math.round(rng() * 24);
      entities.push(bumper(fx(120), sY, fx(236), sY - 22, 8, tier.allowMoving ? 36 : 0, 1.4));
      if (tier.allowHazards) addFree(hazard(180, 384, 13.5), 34);
      addFree(portal(fx(76 + Math.round(rng() * 20)), 352, 3, 1), 36);
      if (rng() > 0.45 && isSpotFree(entities, fx(280), 346, 34) && isSpotFree(entities, fx(272), 232, 34)) {
        entities.push(...teleportPair(fx(280), 346, fx(272), 232, `tpp${mapNum}`, 16));
      } else {
        addFree(portal(fx(272), 246, 2, 1), 36);
      }

      const chainPts = [[92, 238], [156, 192], [220, 146], [272, 108]];
      for (const [bx, by] of chainPts) {
        addFree(bomb(fx(bx), by + Math.round((rng() - 0.5) * 14), 96), 34);
      }
      for (let k = 0; k < 12; k++) {
        const px = 56 + Math.round(rng() * 248);
        const py = 74 + Math.round(rng() * 195);
        addFree(crystal(px, py, pickHp(), 15.5), 34);
      }
    } else {
      // Bioma 5: Funil Pinball Procedural
      title = `Pinball Prisma #${mapNum}`;
      subtitle = 'Use os rebatedores angulados e a sobrecarga +2!';
      const wallY = 228 + Math.round(rng() * 28);
      entities.push(bumper(36, wallY, 102, wallY - 42, 8));
      entities.push(bumper(324, wallY, 258, wallY - 42, 8));
      if (tier.allowHazards) addFree(hazard(180, 384, 13.5), 34);
      addFree(portal(120, 356, 3, 1), 36);
      addFree(portal(240, 356, 3, 1), 36);
      addFree(rng() > 0.45 ? prism(180, 286, 2, 17) : boost(180, 290, 2), 34);
      addFree(bomb(128, 146, 94), 34);
      addFree(bomb(232, 146, 94), 34);
      if (rng() > 0.5) addFree(lightning(180, 114, 'h', 14.5), 34);

      for (let k = 0; k < 12; k++) {
        const gx = 68 + Math.round(rng() * 224);
        const gy = 76 + Math.round(rng() * 145);
        addFree(crystal(gx, gy, pickHp(), 15.5), 34);
      }
    }

    const seedCode = (seed & 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
    return verifyAndTuneLevel({
      stage: mapNum,
      difficulty: mapNum,
      tierInfo: tier,
      seedCode,
      title,
      subtitle,
      baseBounces: tier.baseBounces,
      previewLength: tier.previewLength,
      previewBounces: tier.previewBounces,
      entities
    }, rng);
  }

  UTS.Levels = {
    getCampaignStage(stageNum) {
      if (stageNum <= 10) return buildHandcraftedStage(stageNum);
      return buildProceduralStage(stageNum);
    },

    getProceduralEndlessStage(mapNum, runSeed) {
      return buildEndlessProceduralStage(mapNum, runSeed);
    },

    getDemolitionStage(waveNum) {
      return buildDemolitionStage(waveNum);
    },

    getDailyStages() {
      const info = UTS.getDailyInfo();
      const stages = [];
      // Mini-rampa diária: Arena 1 bem acessível -> Arena 5 desafio tático!
      const dailyDiffs = [1, 2, 4, 6, 9];
      for (let i = 1; i <= UTS.DAILY_ROUNDS; i++) {
        const roundSeed = (info.seed ^ (i * 0x9E3779B9)) >>> 0;
        const st = buildProceduralStage(i, roundSeed, `Desafio #${info.edition} • Arena`, dailyDiffs[i - 1]);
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
        st.subtitle = 'Arraste com Pintar Enxame para desenhar blocos ou dispare!';
        return st;
      }
      _uid = 9000;
      return {
        stage: 0,
        title: 'Laboratório ASMR',
        subtitle: 'Toque nas ferramentas ou use Lotar 100+ para mega destruição!',
        isMega: true,
        orbRadius: UTS.MEGA_ORB_R,
        salvoCount: UTS.MEGA_SALVO_COUNT,
        maxOrbs: UTS.MEGA_MAX_ORBS,
        baseBounces: 5,
        previewBounces: 2,
        entities: [
          portal(180, 370, 3, 4),
          portal(115, 280, 3, 4),
          portal(245, 280, 3, 4),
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
