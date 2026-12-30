// Motor Físico 2D Determinístico Sub-Stepped + Raycast de Mira + Solver Headless — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  const W = UTS.ARENA_W;
  const H = UTS.ARENA_H;
  const ORB_R = 7.5;
  const ORB_SPEED = 540;
  const SUB_DT = 1 / 240;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rotateVec(vx, vy, rad) {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return { vx: vx * c - vy * s, vy: vx * s + vy * c };
  }

  // Distância mínima de ponto (px, py) ao segmento (x1, y1)-(x2, y2)
  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return { x: x1, y: y1 };
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return { x: x1 + t * dx, y: y1 + t * dy };
  }

  function cloneEntities(entities) {
    return entities.map((e) => Object.assign({}, e));
  }

  class ArenaSimulation {
    constructor(level, headless = false) {
      this.headless = headless;
      this.W = W;
      this.H = H;
      this.orbRadius = level.orbRadius || ORB_R;
      this.salvoCount = level.salvoCount || 1;
      this.maxOrbsLimit = level.maxOrbs || UTS.MAX_ORBS;
      this.baseBounces = level.baseBounces || UTS.BASE_BOUNCES;
      this.isMega = !!level.isMega;
      this.entities = cloneEntities(level.entities);
      this.orbs = [];
      this.pendingLaunches = [];
      this.pendingBombs = [];
      this.pendingLightnings = [];
      this.bossesBroken = 0;
      this.maxBombChain = 0;
      this.prismSplits = 0;
      this.events = [];
      this.time = 0;
      this.combo = 0;
      this.maxOrbsSeen = 0;
      this.wallBouncesTotal = 0;
      this.shotFired = false;
      this.finished = false;
      this.closestMissDist = Infinity;
      this.nextOrbId = 1;

      this.totalCrystals = 0;
      for (const e of this.entities) {
        if (e.type === 'crystal' || e.type === 'boss') {
          e.alive = true;
          e.maxHp = e.hp;
          if (e.type === 'boss') {
            e.shieldAngle = typeof e.shieldAngle === 'number' ? e.shieldAngle : -Math.PI / 2;
            e.shieldSpeed = e.shieldSpeed || 1.25;
            e.shieldHalfArc = e.shieldHalfArc || 1.02;
          }
          this.totalCrystals++;
        } else if (e.type === 'bomb' || e.type === 'boost' || e.type === 'lightning' || e.type === 'magnet') {
          e.alive = true;
        } else if (e.type === 'portal' || e.type === 'prism') {
          e.maxCharges = e.charges;
        } else if (e.type === 'bumper' && e.moveAmp) {
          e.baseX1 = e.x1;
          e.baseX2 = e.x2;
        }
      }
      this.remainingCrystals = this.totalCrystals;
    }

    fire(angleRad, startX = UTS.LAUNCHER_X, startY = UTS.LAUNCHER_Y, baseBounces = null, opts = null) {
      if (this.shotFired) return;
      const a = clamp(angleRad, -Math.PI + 0.14, -0.14);
      this.shotFired = true;
      const b = baseBounces !== null ? baseBounces : this.baseBounces;
      const power = (opts && opts.power) || null;
      const pierceCount = power === 'pierce' ? 2 : ((opts && opts.pierceCount) || 0);
      const explosiveCount = power === 'explosive' ? 3 : 0;
      const orbDamage = power === 'giant' ? 2 : 1;
      const orbScale = power === 'giant' ? 1.85 : 1.0;

      const angles = power === 'triple'
        ? [clamp(a - 0.13, -Math.PI + 0.14, -0.14), a, clamp(a + 0.13, -Math.PI + 0.14, -0.14)]
        : [a];

      for (const ang of angles) {
        const vx = Math.cos(ang) * ORB_SPEED;
        const vy = Math.sin(ang) * ORB_SPEED;
        this.spawnOrb(startX, startY, vx, vy, b, null, {
          pierceLeft: pierceCount,
          explosiveLeft: explosiveCount,
          damage: orbDamage,
          radiusScale: orbScale
        });
      }

      const mainVx = Math.cos(a) * ORB_SPEED;
      const mainVy = Math.sin(a) * ORB_SPEED;
      for (let k = 1; k < this.salvoCount; k++) {
        this.pendingLaunches.push({
          triggerAt: this.time + k * 0.055,
          x: startX,
          y: startY,
          vx: mainVx,
          vy: mainVy,
          b,
          orbOpts: {
            pierceLeft: pierceCount,
            explosiveLeft: explosiveCount,
            damage: orbDamage,
            radiusScale: orbScale
          }
        });
      }
      if (!this.headless) {
        this.events.push({ kind: 'launch', x: startX, y: startY, angle: a, power });
      }
    }

    spawnOrb(x, y, vx, vy, bouncesLeft, inheritedCooldowns = null, orbOpts = null) {
      if (this.orbs.length >= this.maxOrbsLimit) return null;
      const o = typeof orbOpts === 'number' ? { pierceLeft: orbOpts } : (orbOpts || {});
      const orb = {
        id: this.nextOrbId++,
        x,
        y,
        vx,
        vy,
        r: this.orbRadius * (o.radiusScale || 1),
        bouncesLeft,
        pierceLeft: o.pierceLeft || 0,
        explosiveLeft: o.explosiveLeft || 0,
        damage: o.damage || 1,
        alive: true,
        age: 0,
        trail: this.headless ? null : [{ x, y }],
        cooldowns: inheritedCooldowns ? Object.assign({}, inheritedCooldowns) : {}
      };
      this.orbs.push(orb);
      if (this.orbs.length > this.maxOrbsSeen) this.maxOrbsSeen = this.orbs.length;
      return orb;
    }

    triggerPowerBlast(cx, cy, blastR = 54) {
      if (!this.headless) {
        this.events.push({ kind: 'power_boom', x: cx, y: cy, blastR });
      }
      for (const e of this.entities) {
        if (!e.alive) continue;
        const dx = e.x - cx;
        const dy = e.y - cy;
        if (dx * dx + dy * dy > (blastR + (e.r || 14)) ** 2) continue;
        if (e.type === 'crystal' || e.type === 'boss') {
          e.hp -= 1;
          if (e.hp <= 0) {
            e.alive = false;
            this.remainingCrystals--;
            this.combo++;
            if (e.type === 'boss') {
              this.bossesBroken++;
              this.detonateBossSupernova(e);
            } else if (!this.headless) {
              this.events.push({ kind: 'crystal_break', x: e.x, y: e.y, r: e.r, tier: e.maxHp, combo: this.combo, fromBomb: true });
            }
          } else if (!this.headless) {
            this.events.push({
              kind: e.type === 'boss' ? 'boss_hit' : 'crystal_hit',
              x: e.x, y: e.y, r: e.r, hp: e.hp, maxHp: e.maxHp, combo: this.combo
            });
          }
        } else if (e.type === 'bomb') {
          this.pendingBombs.push({ bomb: e, triggerAt: this.time + 0.06, chainDepth: 1 });
        } else if (e.type === 'lightning') {
          this.pendingLightnings.push({ node: e, triggerAt: this.time + 0.06, chainDepth: 1 });
        } else if (e.type === 'magnet') {
          this.triggerMagnet(e);
        }
      }
    }

    triggerMagnet(node) {
      if (!node.alive) return;
      node.alive = false;
      this.combo++;
      const pullR = node.pullR || 138;
      for (const e of this.entities) {
        if (!e.alive || e.type !== 'crystal') continue;
        const dx = node.x - e.x;
        const dy = node.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 22 && dist <= pullR) {
          const move = (dist - 22) * 0.56;
          e.x = clamp(e.x + (dx / dist) * move, 24, W - 24);
          e.y = clamp(e.y + (dy / dist) * move, 32, UTS.LAUNCHER_Y - 64);
        }
      }
      if (!this.headless) {
        this.events.push({ kind: 'magnet_pull', x: node.x, y: node.y, pullR });
      }
    }

    triggerLightning(node, chainDepth = 0) {
      if (!node.alive) return;
      node.alive = false;
      this.combo++;
      const dir = node.dir || 'h'; // 'h' | 'v' | 'x'
      const halfBand = 20;
      if (!this.headless) {
        this.events.push({ kind: 'lightning', x: node.x, y: node.y, dir, chainDepth });
      }

      for (const e of this.entities) {
        if (!e.alive || e.id === node.id) continue;
        const hitH = (dir === 'h' || dir === 'x') && Math.abs(e.y - node.y) <= halfBand + (e.r || 14);
        const hitV = (dir === 'v' || dir === 'x') && Math.abs(e.x - node.x) <= halfBand + (e.r || 14);
        if (!hitH && !hitV) continue;

        if (e.type === 'crystal' || e.type === 'boss') {
          e.hp -= 1;
          if (e.hp <= 0) {
            e.alive = false;
            this.remainingCrystals--;
            this.combo++;
            if (e.type === 'boss') {
              this.bossesBroken++;
              this.detonateBossSupernova(e);
            } else if (!this.headless) {
              this.events.push({ kind: 'crystal_break', x: e.x, y: e.y, r: e.r, tier: e.maxHp, combo: this.combo, fromBomb: true });
            }
          } else if (!this.headless) {
            this.events.push({
              kind: e.type === 'boss' ? 'boss_hit' : 'crystal_hit',
              x: e.x, y: e.y, r: e.r, hp: e.hp, maxHp: e.maxHp, combo: this.combo
            });
          }
        } else if (e.type === 'bomb') {
          this.pendingBombs.push({ bomb: e, triggerAt: this.time + 0.06, chainDepth: chainDepth + 1 });
        } else if (e.type === 'lightning') {
          this.pendingLightnings.push({ node: e, triggerAt: this.time + 0.075, chainDepth: chainDepth + 1 });
        }
      }
    }

    detonateBossSupernova(boss) {
      if (!this.headless) {
        this.events.push({ kind: 'boss_break', x: boss.x, y: boss.y, r: boss.r, blastR: 112 });
      }
      const blastR = 112;
      for (const e of this.entities) {
        if (!e.alive || e.id === boss.id) continue;
        const dx = e.x - boss.x;
        const dy = e.y - boss.y;
        if (dx * dx + dy * dy > (blastR + (e.r || 14)) ** 2) continue;
        if (e.type === 'crystal') {
          e.hp -= 2;
          if (e.hp <= 0) {
            e.alive = false;
            this.remainingCrystals--;
            this.combo++;
            if (!this.headless) {
              this.events.push({ kind: 'crystal_break', x: e.x, y: e.y, r: e.r, tier: e.maxHp, combo: this.combo, fromBomb: true });
            }
          }
        } else if (e.type === 'bomb') {
          this.pendingBombs.push({ bomb: e, triggerAt: this.time + 0.08, chainDepth: 1 });
        } else if (e.type === 'lightning') {
          this.pendingLightnings.push({ node: e, triggerAt: this.time + 0.08, chainDepth: 1 });
        }
      }
    }

    detonateBomb(bomb, chainDepth = 0) {
      if (!bomb.alive) return;
      bomb.alive = false;
      this.combo++;
      if (chainDepth + 1 > this.maxBombChain) this.maxBombChain = chainDepth + 1;
      if (!this.headless) {
        this.events.push({ kind: 'bomb', x: bomb.x, y: bomb.y, blastR: bomb.blastR, chainDepth });
      }

      const rSq = bomb.blastR * bomb.blastR;
      const chainRSq = (bomb.blastR * 1.03) * (bomb.blastR * 1.03);

      for (const e of this.entities) {
        if (!e.alive) continue;
        if (e.type === 'crystal' || e.type === 'boss') {
          const dx = e.x - bomb.x;
          const dy = e.y - bomb.y;
          if (dx * dx + dy * dy <= (bomb.blastR + e.r * 0.45) ** 2) {
            e.hp -= 1;
            if (e.hp <= 0) {
              e.alive = false;
              this.remainingCrystals--;
              this.combo++;
              if (e.type === 'boss') {
                this.bossesBroken++;
                this.detonateBossSupernova(e);
              } else if (!this.headless) {
                this.events.push({
                  kind: 'crystal_break',
                  x: e.x,
                  y: e.y,
                  r: e.r,
                  tier: e.maxHp,
                  combo: this.combo,
                  fromBomb: true
                });
              }
            } else if (!this.headless) {
              this.events.push({
                kind: e.type === 'boss' ? 'boss_hit' : 'crystal_hit',
                x: e.x, y: e.y, r: e.r, hp: e.hp, maxHp: e.maxHp, combo: this.combo
              });
            }
          }
        } else if (e.type === 'bomb' && e.id !== bomb.id) {
          const dx = e.x - bomb.x;
          const dy = e.y - bomb.y;
          if (dx * dx + dy * dy <= chainRSq) {
            this.pendingBombs.push({ bomb: e, triggerAt: this.time + 0.085, chainDepth: chainDepth + 1 });
          }
        } else if (e.type === 'lightning') {
          const dx = e.x - bomb.x;
          const dy = e.y - bomb.y;
          if (dx * dx + dy * dy <= chainRSq) {
            this.pendingLightnings.push({ node: e, triggerAt: this.time + 0.07, chainDepth: chainDepth + 1 });
          }
        }
      }

      // Impulsiona orbes próximos para fora da onda de choque (sem dar ricochetes grátis!)
      for (const orb of this.orbs) {
        if (!orb.alive) continue;
        const dx = orb.x - bomb.x;
        const dy = orb.y - bomb.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < rSq * 1.25 && dSq > 1e-4) {
          const d = Math.sqrt(dSq);
          orb.vx = (dx / d) * ORB_SPEED;
          orb.vy = (dy / d) * ORB_SPEED;
        }
      }
    }

    stepSub(dt) {
      if (this.finished || !this.shotFired) return;
      this.time += dt;

      // Atualiza escudos móveis e escudos rotativos dos Chefes
      for (const e of this.entities) {
        if (e.type === 'bumper' && e.moveAmp) {
          const off = Math.sin(this.time * (e.moveSpeed || 1.5) + (e.movePhase || 0)) * e.moveAmp;
          e.x1 = e.baseX1 + off;
          e.x2 = e.baseX2 + off;
        } else if (e.type === 'boss' && e.alive) {
          e.shieldAngle = (e.shieldAngle || 0) + (e.shieldSpeed || 1.25) * dt;
        }
      }

      // Dispara bolinhas menores em rajada rápida no mesmo ângulo travado (Modo Demolição)
      for (let i = this.pendingLaunches.length - 1; i >= 0; i--) {
        const pl = this.pendingLaunches[i];
        if (this.time >= pl.triggerAt) {
          this.pendingLaunches.splice(i, 1);
          this.spawnOrb(pl.x, pl.y, pl.vx, pl.vy, pl.b, null, pl.orbOpts || null);
          if (!this.headless) {
            this.events.push({ kind: 'mini_launch', x: pl.x, y: pl.y });
          }
        }
      }

      // Processa detonações em cadeia agendadas (bombas + raios relâmpago)
      for (let i = this.pendingBombs.length - 1; i >= 0; i--) {
        const item = this.pendingBombs[i];
        if (this.time >= item.triggerAt) {
          this.pendingBombs.splice(i, 1);
          this.detonateBomb(item.bomb, item.chainDepth);
        }
      }
      for (let i = this.pendingLightnings.length - 1; i >= 0; i--) {
        const item = this.pendingLightnings[i];
        if (this.time >= item.triggerAt) {
          this.pendingLightnings.splice(i, 1);
          this.triggerLightning(item.node, item.chainDepth);
        }
      }

      if (this.remainingCrystals <= 0) {
        this.remainingCrystals = 0;
        this.finished = true;
        if (!this.headless) {
          this.events.push({ kind: 'clear', combo: this.combo, time: this.time });
        }
        return;
      }

      const spawnedThisTick = [];

      for (const orb of this.orbs) {
        if (!orb.alive) continue;
        orb.age += dt;

        // Segurança anti-loop infinito em órbitas fechadas de vórtice
        if (orb.age > 15.0) {
          orb.alive = false;
          continue;
        }

        // Atualiza cooldowns de contato por entidade
        for (const k in orb.cooldowns) {
          orb.cooldowns[k] -= dt;
          if (orb.cooldowns[k] <= 0) delete orb.cooldowns[k];
        }

        // 1. Forças contínuas (Vórtices gravitacionais)
        for (const e of this.entities) {
          if (e.type !== 'vortex') continue;
          const dx = e.x - orb.x;
          const dy = e.y - orb.y;
          const dSq = dx * dx + dy * dy;
          const pullR = e.pullR || 92;
          if (dSq < pullR * pullR && dSq > 16) {
            const d = Math.sqrt(dSq);
            const falloff = 1 - d / pullR;
            const nx = dx / d;
            const ny = dy / d;
            const spin = e.spin || 1;
            const pull = (e.strength || 760) * falloff;
            const swirl = pull * 0.42 * spin;
            orb.vx += (nx * pull - ny * swirl) * dt;
            orb.vy += (ny * pull + nx * swirl) * dt;
            // Normaliza velocidade de volta à faixa energética
            const sp = Math.hypot(orb.vx, orb.vy);
            if (sp > 1e-3) {
              const targetSp = ORB_SPEED * 1.03;
              orb.vx = (orb.vx / sp) * targetSp;
              orb.vy = (orb.vy / sp) * targetSp;
            }
          }
        }

        // 2. Integração de posição
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;

        // 3. Colisão com paredes da arena:
        // Laterais e teto SEMPRE ricocheteiam (nunca eliminam a bolinha).
        // A bolinha só some quando encosta na parte de baixo!
        let hitWall = false;
        let wallX = orb.x;
        let wallY = orb.y;
        if (orb.x - orb.r < 0) {
          orb.x = orb.r;
          orb.vx = Math.abs(orb.vx);
          hitWall = true;
          wallX = 0;
        } else if (orb.x + orb.r > W) {
          orb.x = W - orb.r;
          orb.vx = -Math.abs(orb.vx);
          hitWall = true;
          wallX = W;
        }
        if (orb.y - orb.r < 0) {
          orb.y = orb.r;
          orb.vy = Math.abs(orb.vy);
          hitWall = true;
          wallY = 0;
        } else if (orb.y + orb.r >= H && orb.vy > 0) {
          // Encostou na borda inferior -> bolinha some!
          orb.alive = false;
          if (!this.headless) {
            this.events.push({ kind: 'orb_fade', x: orb.x, y: H - 2 });
          }
          continue;
        }

        if (hitWall) {
          // Evita travamento horizontal infinito entre paredes esquerda/direita
          if (Math.abs(orb.vy) < 42) {
            orb.vy += 28;
            const sp = Math.hypot(orb.vx, orb.vy) || ORB_SPEED;
            orb.vx = (orb.vx / sp) * ORB_SPEED;
            orb.vy = (orb.vy / sp) * ORB_SPEED;
          }
          this.wallBouncesTotal++;
          if (!this.headless) {
            this.events.push({ kind: 'wall', x: wallX, y: wallY });
          }
        }

        // 4. Interação com entidades do tabuleiro
        for (const e of this.entities) {
          if (e.type === 'crystal' || e.type === 'boss') {
            if (!e.alive) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            const dist = Math.hypot(dx, dy);
            const minDist = orb.r + e.r;

            // Registra quase-acerto dramático quando falta só 1 alvo!
            if (this.remainingCrystals === 1) {
              const gap = Math.max(0, dist - minDist);
              if (gap < this.closestMissDist) this.closestMissDist = gap;
            }

            if (dist <= minDist) {
              const nx = dist > 1e-4 ? dx / dist : 0;
              const ny = dist > 1e-4 ? dy / dist : -1;

              // Chefe com Escudo Rotativo: se o orbe bater no arco protegido, ricocheteia sem causar dano!
              let blockedByShield = false;
              if (e.type === 'boss') {
                const hitAng = Math.atan2(dy, dx);
                const diffA = Math.abs(Math.atan2(Math.sin(hitAng - (e.shieldAngle || 0)), Math.cos(hitAng - (e.shieldAngle || 0))));
                if (diffA <= (e.shieldHalfArc || 1.02)) {
                  blockedByShield = true;
                }
              }

              const isPiercing = e.type === 'crystal' && (orb.pierceLeft || 0) > 0 && !orb.cooldowns[e.id];
              if (!isPiercing) {
                orb.x = e.x + nx * (minDist + 0.4);
                orb.y = e.y + ny * (minDist + 0.4);
                const dot = orb.vx * nx + orb.vy * ny;
                if (dot < 0) {
                  orb.vx -= 2 * dot * nx;
                  orb.vy -= 2 * dot * ny;
                }
              }

              if (!orb.cooldowns[e.id]) {
                orb.cooldowns[e.id] = isPiercing ? 0.09 : 0.04;
                if (blockedByShield) {
                  if (!this.headless) {
                    this.events.push({ kind: 'boss_shield', x: e.x + nx * e.r, y: e.y + ny * e.r });
                  }
                  continue;
                }
                if (isPiercing) {
                  orb.pierceLeft -= 1;
                }
                const dmg = orb.damage || 1;
                e.hp -= dmg;
                this.combo++;
                if (e.hp <= 0) {
                  e.alive = false;
                  this.remainingCrystals--;
                  if (e.type === 'boss') {
                    this.bossesBroken++;
                    this.detonateBossSupernova(e);
                  } else {
                    if (this.isMega && this.combo % 22 === 0) {
                      orb.bouncesLeft = Math.min(5, orb.bouncesLeft + 1);
                    }
                    if (!this.headless) {
                      this.events.push({
                        kind: 'crystal_break',
                        x: e.x,
                        y: e.y,
                        r: e.r,
                        tier: e.maxHp,
                        combo: this.combo
                      });
                    }
                  }
                } else if (!this.headless) {
                  this.events.push({
                    kind: e.type === 'boss' ? 'boss_hit' : 'crystal_hit',
                    x: e.x,
                    y: e.y,
                    r: e.r,
                    hp: e.hp,
                    maxHp: e.maxHp,
                    combo: this.combo
                  });
                }
                if ((orb.explosiveLeft || 0) > 0) {
                  orb.explosiveLeft -= 1;
                  this.triggerPowerBlast(e.x, e.y, 54);
                }
              }
            }
          } else if (e.type === 'lightning') {
            if (!e.alive) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              this.triggerLightning(e, 0);
            }
          } else if (e.type === 'magnet') {
            if (!e.alive) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              this.triggerMagnet(e);
            }
          } else if (e.type === 'bomb') {
            if (!e.alive) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist <= orb.r + e.r) {
              this.detonateBomb(e, 0);
            }
          } else if (e.type === 'hazard') {
            // Anulador Vermelho: destrói instantaneamente o orbe que encostar!
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              orb.alive = false;
              if (!this.headless) {
                this.events.push({ kind: 'hazard_zap', x: orb.x, y: orb.y });
              }
              break;
            }
          } else if (e.type === 'portal') {
            if (e.charges <= 0 || orb.cooldowns[e.id]) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              e.charges -= 1;
              orb.cooldowns[e.id] = 0.24;
              const cdCopy = Object.assign({}, orb.cooldowns);
              // Clones herdam apenas os ricochetes restantes do orbe original (sem resetar grátis!)
              const inheritedBounces = Math.max(1, orb.bouncesLeft);

              if (e.mult === 3) {
                const left = rotateVec(orb.vx, orb.vy, -0.22);
                const right = rotateVec(orb.vx, orb.vy, 0.22);
                spawnedThisTick.push({ x: orb.x, y: orb.y, vx: left.vx, vy: left.vy, b: inheritedBounces, cd: cdCopy });
                spawnedThisTick.push({ x: orb.x, y: orb.y, vx: right.vx, vy: right.vy, b: inheritedBounces, cd: cdCopy });
              } else {
                const left = rotateVec(orb.vx, orb.vy, -0.13);
                const right = rotateVec(orb.vx, orb.vy, 0.13);
                orb.vx = left.vx;
                orb.vy = left.vy;
                spawnedThisTick.push({ x: orb.x, y: orb.y, vx: right.vx, vy: right.vy, b: inheritedBounces, cd: cdCopy });
              }

              if (!this.headless) {
                this.events.push({ kind: 'portal', x: e.x, y: e.y, mult: e.mult, chargesLeft: e.charges });
              }
            }
          } else if (e.type === 'prism') {
            if (e.charges <= 0 || orb.cooldowns[e.id]) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              e.charges -= 1;
              this.prismSplits++;
              orb.cooldowns[e.id] = 0.26;
              const cdCopy = Object.assign({}, orb.cooldowns);
              const inheritedBounces = Math.max(1, orb.bouncesLeft);
              // Divide em 2 feixes abertos a ±35° (±0.61 rad)
              const left = rotateVec(orb.vx, orb.vy, -0.61);
              const right = rotateVec(orb.vx, orb.vy, 0.61);
              orb.vx = left.vx;
              orb.vy = left.vy;
              spawnedThisTick.push({ x: orb.x, y: orb.y, vx: right.vx, vy: right.vy, b: inheritedBounces, cd: cdCopy });
              if (!this.headless) {
                this.events.push({ kind: 'prism_split', x: e.x, y: e.y, chargesLeft: e.charges });
              }
            }
          } else if (e.type === 'teleport') {
            const cdKey = `tp_${e.pairId}`;
            if (orb.cooldowns[cdKey]) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              const partner = this.entities.find((o) => o.type === 'teleport' && o.pairId === e.pairId && o.id !== e.id);
              if (partner) {
                orb.cooldowns[cdKey] = 0.28;
                const sp = Math.hypot(orb.vx, orb.vy) || ORB_SPEED;
                const nx = orb.vx / sp;
                const ny = orb.vy / sp;
                const offset = partner.r + orb.r + 2;
                orb.x = clamp(partner.x + nx * offset, orb.r + 1, W - orb.r - 1);
                orb.y = clamp(partner.y + ny * offset, orb.r + 1, H - orb.r - 1);
                if (orb.trail) orb.trail = [{ x: orb.x, y: orb.y }];
                if (!this.headless) {
                  this.events.push({ kind: 'teleport', fromX: e.x, fromY: e.y, toX: partner.x, toY: partner.y });
                }
              }
            }
          } else if (e.type === 'boost') {
            if (!e.alive) continue;
            const dx = orb.x - e.x;
            const dy = orb.y - e.y;
            if (dx * dx + dy * dy <= (orb.r + e.r) ** 2) {
              e.alive = false;
              const cloneVec = rotateVec(orb.vx, orb.vy, 0.24);
              spawnedThisTick.push({ x: orb.x, y: orb.y, vx: cloneVec.vx, vy: cloneVec.vy, b: orb.bouncesLeft, cd: Object.assign({}, orb.cooldowns) });
              if (!this.headless) {
                this.events.push({ kind: 'boost', x: e.x, y: e.y, bonus: 1 });
              }
            }
          } else if (e.type === 'bumper') {
            const cp = closestPointOnSegment(orb.x, orb.y, e.x1, e.y1, e.x2, e.y2);
            const dx = orb.x - cp.x;
            const dy = orb.y - cp.y;
            const dist = Math.hypot(dx, dy);
            const minDist = orb.r + (e.r || 8);
            if (dist <= minDist) {
              const nx = dist > 1e-4 ? dx / dist : 0;
              const ny = dist > 1e-4 ? dy / dist : -1;
              orb.x = cp.x + nx * (minDist + 0.5);
              orb.y = cp.y + ny * (minDist + 0.5);
              const dot = orb.vx * nx + orb.vy * ny;
              if (dot < 0) {
                orb.vx -= 2 * dot * nx;
                orb.vy -= 2 * dot * ny;
                if (!this.headless && !orb.cooldowns[e.id]) {
                  orb.cooldowns[e.id] = 0.05;
                  this.events.push({ kind: 'bumper', x: cp.x, y: cp.y });
                }
              }
            }
          }
        }

        // Registra trilha visual
        if (!this.headless && orb.trail) {
          const last = orb.trail[orb.trail.length - 1];
          if (!last || (orb.x - last.x) ** 2 + (orb.y - last.y) ** 2 > 14) {
            orb.trail.push({ x: orb.x, y: orb.y });
            if (orb.trail.length > 16) orb.trail.shift();
          }
        }
      }

      for (const s of spawnedThisTick) {
        this.spawnOrb(s.x, s.y, s.vx, s.vy, s.b, s.cd);
      }

      // Verifica término
      if (this.remainingCrystals <= 0) {
        this.remainingCrystals = 0;
        this.finished = true;
        if (!this.headless) {
          this.events.push({ kind: 'clear', combo: this.combo, time: this.time });
        }
        return;
      }

      const anyOrbAlive = this.orbs.some((o) => o.alive);
      if (!anyOrbAlive && this.pendingBombs.length === 0 && this.pendingLightnings.length === 0 && this.pendingLaunches.length === 0) {
        this.finished = true;
        if (!this.headless) {
          this.events.push({
            kind: 'fail',
            remaining: this.remainingCrystals,
            total: this.totalCrystals,
            closestMissDist: this.closestMissDist
          });
        }
      }
    }

    stepFrame(frameDt) {
      const clamped = Math.min(0.05, frameDt);
      const steps = Math.max(1, Math.round(clamped / SUB_DT));
      const dt = clamped / steps;
      for (let i = 0; i < steps; i++) {
        this.stepSub(dt);
        if (this.finished) break;
      }
    }

    // Detecta momento cinematográfico: falta 1 cristal e um orbe está indo direto nele!
    shouldSlowMo() {
      if (this.finished || this.remainingCrystals !== 1) return null;
      const lastCrystal = this.entities.find((e) => (e.type === 'crystal' || e.type === 'boss') && e.alive);
      if (!lastCrystal) return null;
      for (const orb of this.orbs) {
        if (!orb.alive) continue;
        const dx = lastCrystal.x - orb.x;
        const dy = lastCrystal.y - orb.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 105 && dist > lastCrystal.r + orb.r) {
          const closing = (orb.vx * dx + orb.vy * dy) / dist;
          if (closing > 280) {
            return { target: lastCrystal, orb, dist };
          }
        }
      }
      return null;
    }
  }

  // Traça a linha pontilhada de mira usando exatamente a mesma geometria da física!
  UTS.computeAimPreview = function (entities, angleRad, maxLength = 430, maxBounces = 2, orbR = ORB_R) {
    const a = clamp(angleRad, -Math.PI + 0.14, -0.14);
    let x = UTS.LAUNCHER_X;
    let y = UTS.LAUNCHER_Y;
    let vx = Math.cos(a) * ORB_SPEED;
    let vy = Math.sin(a) * ORB_SPEED;
    const pts = [{ x, y }];
    let traveled = 0;
    let bounces = 0;
    const dt = 1 / 240;

    for (let step = 0; step < 360; step++) {
      // Vórtices também curvam a prévia honestamente!
      for (const e of entities) {
        if (e.type !== 'vortex') continue;
        const dx = e.x - x;
        const dy = e.y - y;
        const dSq = dx * dx + dy * dy;
        const pullR = e.pullR || 92;
        if (dSq < pullR * pullR && dSq > 16) {
          const d = Math.sqrt(dSq);
          const falloff = 1 - d / pullR;
          const nx = dx / d;
          const ny = dy / d;
          const spin = e.spin || 1;
          const pull = (e.strength || 760) * falloff;
          const swirl = pull * 0.42 * spin;
          vx += (nx * pull - ny * swirl) * dt;
          vy += (ny * pull + nx * swirl) * dt;
          const sp = Math.hypot(vx, vy);
          if (sp > 1e-3) {
            vx = (vx / sp) * (ORB_SPEED * 1.03);
            vy = (vy / sp) * (ORB_SPEED * 1.03);
          }
        }
      }

      const nxPos = x + vx * dt;
      const nyPos = y + vy * dt;
      traveled += Math.hypot(nxPos - x, nyPos - y);
      x = nxPos;
      y = nyPos;

      let bounced = false;
      if (x - orbR < 0) { x = orbR; vx = Math.abs(vx); bounced = true; }
      else if (x + orbR > W) { x = W - orbR; vx = -Math.abs(vx); bounced = true; }
      if (y - orbR < 0) { y = orbR; vy = Math.abs(vy); bounced = true; }
      else if (y + orbR > H) { y = H - orbR; vy = -Math.abs(vy); bounced = true; }

      for (const e of entities) {
        if (e.type === 'bumper') {
          const cp = closestPointOnSegment(x, y, e.x1, e.y1, e.x2, e.y2);
          const dx = x - cp.x;
          const dy = y - cp.y;
          const dist = Math.hypot(dx, dy);
          const minDist = orbR + (e.r || 8);
          if (dist <= minDist) {
            const nx = dist > 1e-4 ? dx / dist : 0;
            const ny = dist > 1e-4 ? dy / dist : -1;
            x = cp.x + nx * (minDist + 0.5);
            y = cp.y + ny * (minDist + 0.5);
            const dot = vx * nx + vy * ny;
            if (dot < 0) {
              vx -= 2 * dot * nx;
              vy -= 2 * dot * ny;
              bounced = true;
            }
          }
        } else if (e.type === 'crystal' || e.type === 'boss' || e.type === 'bomb' || e.type === 'lightning' || e.type === 'magnet' || e.type === 'portal' || e.type === 'prism' || e.type === 'teleport' || e.type === 'hazard') {
          const dx = x - e.x;
          const dy = y - e.y;
          if (dx * dx + dy * dy <= (orbR + e.r) ** 2) {
            pts.push({ x, y, hitType: e.type });
            return pts;
          }
        }
      }

      if (step % 3 === 0 || bounced) {
        pts.push({ x, y, bounce: bounced });
      }
      if (bounced) {
        bounces++;
        if (bounces > maxBounces) break;
      }
      if (traveled >= maxLength) break;
    }

    return pts;
  };

  // Simula 1 ângulo completo em modo headless em < 0.2ms para garantir que toda arena tem solução 100%!
  UTS.simulateHeadless = function (level, angleRad) {
    const sim = new ArenaSimulation(level, true);
    sim.fire(angleRad);
    let guard = 0;
    while (!sim.finished && guard < 2600) {
      sim.stepSub(SUB_DT);
      guard++;
    }
    return {
      cleared: sim.remainingCrystals === 0,
      clearedRatio: sim.totalCrystals > 0 ? (sim.totalCrystals - sim.remainingCrystals) / sim.totalCrystals : 1,
      remaining: sim.remainingCrystals,
      combo: sim.combo,
      unhitIds: sim.entities.filter((e) => (e.type === 'crystal' || e.type === 'boss') && e.alive).map((e) => e.id)
    };
  };

  UTS.ArenaSimulation = ArenaSimulation;
})();
