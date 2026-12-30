// Renderizador HiDPI 60fps com partículas, ondas de choque, câmera lenta dramática e acessibilidade (Fotofobia + Daltônico)
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  function drawRegularPolygon(ctx, x, y, r, sides, rotation = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rotation + (i / sides) * Math.PI * 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawStar(ctx, x, y, outerR, innerR, points, rotation = 0) {
    ctx.beginPath();
    const total = points * 2;
    for (let i = 0; i < total; i++) {
      const rad = i % 2 === 0 ? outerR : innerR;
      const a = rotation + (i / total) * Math.PI * 2;
      const px = x + Math.cos(a) * rad;
      const py = y + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawVectorBolt(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x + s * 0.16, y - s);
    ctx.lineTo(x - s * 0.65, y + s * 0.12);
    ctx.lineTo(x - s * 0.04, y + s * 0.12);
    ctx.lineTo(x - s * 0.18, y + s);
    ctx.lineTo(x + s * 0.65, y - s * 0.14);
    ctx.lineTo(x + s * 0.04, y - s * 0.14);
    ctx.closePath();
  }

  function drawVectorCrown(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, y + h * 0.45);
    ctx.lineTo(x - w * 0.42, y - h * 0.35);
    ctx.lineTo(x - w * 0.16, y + h * 0.06);
    ctx.lineTo(x, y - h * 0.52);
    ctx.lineTo(x + w * 0.16, y + h * 0.06);
    ctx.lineTo(x + w * 0.42, y - h * 0.35);
    ctx.lineTo(x + w * 0.5, y + h * 0.45);
    ctx.closePath();
  }

  class ArenaRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

      this.particles = [];
      this.shockwaves = [];
      this.gridRipples = [];
      this.beams = [];
      this.floatTexts = [];
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.recoil = 0;
      this.comboPulse = 0;
      this.clock = 0;
      this.slowMoAlpha = 0;
      this.camZoom = 1;
      this.camFocusX = UTS.ARENA_W * 0.5;
      this.camFocusY = UTS.ARENA_H * 0.5;
      this.resize();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const cw = Math.max(260, rect.width || 360);
      const ch = Math.max(380, rect.height || 560);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      this.canvas.width = Math.round(cw * this.dpr);
      this.canvas.height = Math.round(ch * this.dpr);

      const pad = 10;
      const sx = (cw - pad * 2) / UTS.ARENA_W;
      const sy = (ch - pad * 2) / UTS.ARENA_H;
      this.scale = Math.min(sx, sy);
      this.offsetX = (cw - UTS.ARENA_W * this.scale) * 0.5;
      this.offsetY = (ch - UTS.ARENA_H * this.scale) * 0.5;
    }

    // Converte coordenadas de tela (clientX, clientY) para coordenadas lógicas da arena (360x560)
    clientToArena(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const lx = (clientX - rect.left - this.offsetX) / this.scale;
      const ly = (clientY - rect.top - this.offsetY) / this.scale;
      return { x: lx, y: ly };
    }

    clearFX() {
      this.particles = [];
      this.shockwaves = [];
      this.gridRipples = [];
      this.beams = [];
      this.floatTexts = [];
      this.shakeTime = 0;
      this.slowMoAlpha = 0;
      this.comboPulse = 0;
      this.camZoom = 1;
      this.camFocusX = UTS.ARENA_W * 0.5;
      this.camFocusY = UTS.ARENA_H * 0.5;
    }

    triggerRecoil(amount = 1) {
      this.recoil = Math.min(1.2, Math.max(this.recoil, amount));
    }

    triggerComboPulse() {
      this.comboPulse = 1.0;
    }

    spawnConfetti(pal) {
      const colors = pal.photophobia
        ? ['#C98A4B', '#6F9E8C', '#D9CFC1', '#957AA6']
        : ['#00E5FF', '#39FF88', '#FFB800', '#FF3D8B', '#B967FF', '#FFFFFF'];
      const count = pal.photophobia ? 22 : 46;
      for (let i = 0; i < count; i++) {
        if (this.particles.length >= 290) break;
        const a = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
        const sp = 140 + Math.random() * 240;
        this.particles.push({
          x: 60 + Math.random() * (UTS.ARENA_W - 120),
          y: 120 + Math.random() * 140,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp - 40,
          size: 3.5 + Math.random() * 3.5,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 14,
          life: 1.25,
          decay: 0.75 + Math.random() * 0.5,
          color: colors[i % colors.length]
        });
      }
    }

    spawnGridRipple(x, y, maxR = 145, amp = 10, photophobia = false) {
      if (photophobia) return;
      if (this.gridRipples.length >= 6) this.gridRipples.shift();
      this.gridRipples.push({ x, y, r: 10, maxR, amp, life: 1 });
    }

    spawnLightningBeam(x, y, dir, color, photophobia = false) {
      this.beams.push({ x, y, dir: dir || 'h', color, life: 1, photophobia });
      this.spawnGridRipple(x, y, 165, 11, photophobia);
      if (!photophobia) {
        this.shakeTime = 0.14;
        this.shakeMag = 3.8;
      }
    }

    spawnBurst(x, y, color, count = 12, speed = 150, photophobia = false) {
      const MAX_PARTICLES = 260;
      const room = MAX_PARTICLES - this.particles.length;
      if (room <= 0) return;
      let n = photophobia ? Math.ceil(count * 0.55) : count;
      if (this.particles.length > 140) n = Math.min(n, 4);
      n = Math.min(n, room);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const sp = speed * (0.45 + Math.random() * 0.75);
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          size: 2.5 + Math.random() * 3.5,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 9,
          life: 1,
          decay: 1.9 + Math.random() * 1.1,
          color
        });
      }
    }

    spawnShockwave(x, y, maxR, color, photophobia = false) {
      this.shockwaves.push({
        x,
        y,
        r: 10,
        maxR,
        life: 1,
        color
      });
      if (maxR >= 55) {
        this.spawnGridRipple(x, y, maxR * 1.55, Math.min(13, maxR * 0.12), photophobia);
      }
      if (!photophobia) {
        this.shakeTime = 0.16;
        this.shakeMag = 4.5;
      }
    }

    spawnFloatText(x, y, text, color, big = false) {
      if (this.floatTexts.length >= 14) {
        this.floatTexts.shift();
      }
      this.floatTexts.push({
        x: Math.max(44, Math.min(UTS.ARENA_W - 44, x)),
        y,
        text,
        color,
        big,
        life: 1
      });
    }

    updateFX(dt) {
      this.clock += dt;
      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
      }
      if (this.recoil > 0) {
        this.recoil = Math.max(0, this.recoil - dt * 7.5);
      }
      if (this.comboPulse > 0) {
        this.comboPulse = Math.max(0, this.comboPulse - dt * 4.5);
      }

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        p.vx *= 0.96;
        p.rot += p.vrot * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.shockwaves.length - 1; i >= 0; i--) {
        const sw = this.shockwaves[i];
        sw.life -= dt * 3.2;
        sw.r = sw.maxR * (1 - Math.pow(Math.max(0, sw.life), 2));
        if (sw.life <= 0) this.shockwaves.splice(i, 1);
      }

      for (let i = this.gridRipples.length - 1; i >= 0; i--) {
        const rip = this.gridRipples[i];
        rip.life -= dt * 2.1;
        rip.r = rip.maxR * (1 - Math.pow(Math.max(0, rip.life), 1.7));
        if (rip.life <= 0) this.gridRipples.splice(i, 1);
      }

      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt * 3.8;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }

      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 34 * dt;
        ft.life -= dt * 1.35;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }
    }

    render(state) {
      const ctx = this.ctx;
      const pal = state.palette;
      const cw = this.canvas.width / this.dpr;
      const ch = this.canvas.height / this.dpr;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Fundo externo suave
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
      bgGrad.addColorStop(0, pal.bgTop);
      bgGrad.addColorStop(1, pal.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      // Transformação para espaço lógico 360x560 + tremor de impacto (desativado em Fotofobia)
      let sx = 0;
      let sy = 0;
      if (this.shakeTime > 0 && !pal.photophobia) {
        const k = (this.shakeTime / 0.16) * this.shakeMag;
        sx = (Math.random() * 2 - 1) * k;
        sy = (Math.random() * 2 - 1) * k;
      }

      ctx.translate(this.offsetX + sx, this.offsetY + sy);
      ctx.scale(this.scale, this.scale);

      // Quadro da Arena (360 x 560)
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(0, 0, UTS.ARENA_W, UTS.ARENA_H, 18);
      ctx.fillStyle = pal.arenaBg;
      ctx.fill();
      ctx.clip();

      // Zoom suave cinematográfico no último alvo durante a câmera lenta (desativado em Fotofobia)
      const targetZoom = state.slowMoTarget && !pal.photophobia ? 1.13 : 1.0;
      const targetFx = state.slowMoTarget
        ? Math.max(90, Math.min(UTS.ARENA_W - 90, state.slowMoTarget.x))
        : UTS.ARENA_W * 0.5;
      const targetFy = state.slowMoTarget
        ? Math.max(110, Math.min(UTS.ARENA_H - 120, state.slowMoTarget.y))
        : UTS.ARENA_H * 0.5;
      this.camZoom += (targetZoom - this.camZoom) * 0.14;
      this.camFocusX += (targetFx - this.camFocusX) * 0.14;
      this.camFocusY += (targetFy - this.camFocusY) * 0.14;

      if (this.camZoom > 1.002) {
        ctx.translate(this.camFocusX, this.camFocusY);
        ctx.scale(this.camZoom, this.camZoom);
        ctx.translate(-this.camFocusX, -this.camFocusY);
      }

      // Matriz de pontos elástica (ondula fisicamente com explosões de bombas, raios e chefes!)
      const hasRipples = !pal.photophobia && this.gridRipples.length > 0;
      ctx.fillStyle = pal.gridDot;
      for (let gx = 24; gx < UTS.ARENA_W; gx += 26) {
        for (let gy = 24; gy < UTS.ARENA_H - 36; gy += 26) {
          if (!hasRipples) {
            ctx.fillRect(gx - 1, gy - 1, 2, 2);
            continue;
          }
          let dxSum = 0;
          let dySum = 0;
          let energy = 0;
          for (let r = 0; r < this.gridRipples.length; r++) {
            const rip = this.gridRipples[r];
            const ddx = gx - rip.x;
            const ddy = gy - rip.y;
            const dist = Math.hypot(ddx, ddy);
            const band = Math.abs(dist - rip.r);
            if (band < 38 && dist > 1) {
              const w = (1 - band / 38) * rip.life;
              const push = w * rip.amp;
              dxSum += (ddx / dist) * push;
              dySum += (ddy / dist) * push;
              if (w > energy) energy = w;
            }
          }
          if (energy > 0.08) {
            ctx.save();
            ctx.fillStyle = pal.accent;
            ctx.globalAlpha = Math.min(0.65, 0.14 + energy * 0.55);
            const sz = 2 + energy * 1.6;
            ctx.fillRect(gx + dxSum - sz * 0.5, gy + dySum - sz * 0.5, sz, sz);
            ctx.restore();
          } else {
            ctx.fillRect(gx - 1, gy - 1, 2, 2);
          }
        }
      }

      // Placar de Combo gigante translúcido no fundo (ótimo p/ clipes REC; desativado em Fotofobia)
      if (state.shotFired && (state.combo || 0) >= 8 && !pal.photophobia) {
        ctx.save();
        const scalePop = 1 + this.comboPulse * 0.12;
        const alpha = Math.min(0.14, 0.055 + (state.combo - 8) * 0.0022 + this.comboPulse * 0.04);
        ctx.translate(UTS.ARENA_W * 0.5, UTS.ARENA_H * 0.48);
        ctx.scale(scalePop, scalePop);
        ctx.fillStyle = state.combo >= 30 ? pal.accent2 : pal.accent;
        ctx.globalAlpha = alpha;
        ctx.font = '900 108px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`×${state.combo}`, 0, 0);
        ctx.restore();
      }

      // Se houver Dica de Ângulo ativa, desenha apenas um leque aproximado (±8°) — sem entregar o grau exato!
      if (state.showHint && typeof state.solutionAngle === 'number' && !state.shotFired) {
        ctx.save();
        const ha = state.solutionAngle;
        const spread = 0.14; // ~8 graus para cada lado: exige mira humana real!
        const pulse = 0.13 + 0.05 * Math.sin(this.clock * 4);
        ctx.fillStyle = pal.portal2;
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.moveTo(UTS.LAUNCHER_X, UTS.LAUNCHER_Y);
        ctx.arc(UTS.LAUNCHER_X, UTS.LAUNCHER_Y, 220, ha - spread, ha + spread);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Entidades do tabuleiro
      const entities = state.entities || [];
      this.drawEntities(ctx, entities, pal, state.colorblind);

      // Vinheta de Câmera Lenta Dramática no último cristal!
      if (state.slowMoTarget) {
        this.slowMoAlpha = Math.min(1, this.slowMoAlpha + 0.12);
      } else {
        this.slowMoAlpha = Math.max(0, this.slowMoAlpha - 0.12);
      }
      if (this.slowMoAlpha > 0.01 && state.slowMoTarget) {
        const tgt = state.slowMoTarget;
        ctx.save();
        ctx.strokeStyle = pal.accent;
        ctx.globalAlpha = 0.75 * this.slowMoAlpha;
        ctx.lineWidth = 2;
        const ringR = tgt.r + 10 + Math.sin(this.clock * 16) * 3;
        ctx.beginPath();
        ctx.arc(tgt.x, tgt.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Trilha fantasma sutil do tiro anterior (para ajuste fino de ±0.6°)
      if (!state.shotFired && state.ghostAimPoints && state.ghostAimPoints.length > 1) {
        this.drawGhostAim(ctx, state.ghostAimPoints, pal);
      }

      // Linha de mira laser pontilhada (quando preparando o tiro)
      if (!state.shotFired && state.aimPoints && state.aimPoints.length > 1) {
        this.drawAimLaser(ctx, state.aimPoints, pal, state.aimCancelling);
      }

      // Canhão / Lançador na base (exibe bolinhas menores + grau exato + marca do último tiro + poder armado!)
      this.drawLauncher(ctx, state.aimAngle, pal, !state.shotFired, state.orbRadius, state.salvoCount, state.lastAimAngle, state.activePower || null);

      // Ondas de choque
      for (const sw of this.shockwaves) {
        ctx.save();
        ctx.strokeStyle = sw.color;
        ctx.globalAlpha = Math.max(0, sw.life * (pal.photophobia ? 0.55 : 0.85));
        ctx.lineWidth = 3.5 * sw.life + 1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Raios elétricos (⚡ Relâmpago) atravessando a arena!
      for (const bm of this.beams) {
        this.drawLightningBeam(ctx, bm);
      }

      // Orbes ativos e trilhas (com suporte às 5 Skins!)
      if (state.orbs) {
        this.drawOrbs(ctx, state.orbs, pal, state.orbSkin || 'classic');
      }

      // Estilhaços de cristal
      for (const p of this.particles) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.moveTo(-p.size, -p.size * 0.6);
        ctx.lineTo(p.size, 0);
        ctx.lineTo(-p.size * 0.4, p.size);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Textos flutuantes de combo / eventos
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.3));
        ctx.font = `${ft.big ? '800 16px' : '700 12.5px'} system-ui, -apple-system, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      // Indicador de cancelamento se o dedo desceu até a borda inferior
      if (state.aimCancelling && !state.shotFired) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(60, UTS.ARENA_H - 76, 240, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11.5px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Solte aqui para cancelar o disparo', 180, UTS.ARENA_H - 62);
        ctx.restore();
      }

      // Faixa sutil na borda inferior indicando a única saída das bolinhas
      ctx.save();
      const bGrad = ctx.createLinearGradient(0, UTS.ARENA_H - 14, 0, UTS.ARENA_H);
      bGrad.addColorStop(0, 'rgba(255, 61, 139, 0)');
      bGrad.addColorStop(1, pal.photophobia ? 'rgba(168, 66, 59, 0.22)' : 'rgba(255, 61, 139, 0.26)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(0, UTS.ARENA_H - 14, UTS.ARENA_W, 14);
      ctx.restore();

      ctx.restore(); // Fim do clip da arena

      // Borda da arena (pulsa com aura de Febre de Combo quando ativo, exceto em Fotofobia)
      ctx.beginPath();
      ctx.roundRect(0, 0, UTS.ARENA_W, UTS.ARENA_H, 18);
      if (state.fever && !pal.photophobia) {
        ctx.lineWidth = 3;
        ctx.strokeStyle = pal.accent;
        ctx.shadowColor = pal.accent;
        ctx.shadowBlur = 12 + Math.sin(this.clock * 10) * 4;
      } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = pal.arenaBorder;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    drawEntities(ctx, entities, pal, colorblind) {
      // 1º passe: raios de ação sutis (bombas, vórtices e linhas de teleporte) para leitura estratégica clara
      for (const e of entities) {
        if (e.type === 'teleport' && e.slot === 'A') {
          const partner = entities.find((o) => o.type === 'teleport' && o.pairId === e.pairId && o.id !== e.id);
          if (partner) {
            ctx.save();
            ctx.strokeStyle = pal.teleportA || pal.accent;
            ctx.globalAlpha = pal.photophobia ? 0.12 : 0.18;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 6]);
            ctx.beginPath();
            ctx.moveTo(e.x, e.y);
            ctx.lineTo(partner.x, partner.y);
            ctx.stroke();
            ctx.restore();
          }
        } else if (e.type === 'magnet' && e.alive !== false) {
          ctx.save();
          ctx.strokeStyle = pal.magnet || pal.vortex;
          ctx.globalAlpha = pal.photophobia ? 0.14 : 0.22;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.pullR || 138, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (e.type === 'bomb' && e.alive !== false) {
          ctx.save();
          ctx.strokeStyle = pal.bomb;
          ctx.globalAlpha = pal.photophobia ? 0.16 : 0.22;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.blastR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (e.type === 'vortex') {
          ctx.save();
          const spin = e.spin || 1;
          ctx.strokeStyle = pal.vortex;
          ctx.globalAlpha = 0.17;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.pullR || 92, 0, Math.PI * 2);
          ctx.stroke();

          // Braços espirais animados
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 2;
          for (let arm = 0; arm < 3; arm++) {
            const baseA = this.clock * 2.4 * spin + (arm * Math.PI * 2) / 3;
            ctx.beginPath();
            for (let t = 0; t <= 1; t += 0.1) {
              const rad = 5 + t * 22;
              const ang = baseA + t * 2.1 * spin;
              const px = e.x + Math.cos(ang) * rad;
              const py = e.y + Math.sin(ang) * rad;
              if (t === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();
          }
          ctx.fillStyle = pal.vortex;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 2º passe: rebatedores, portais, cápsulas, bombas e cristais
      for (const e of entities) {
        if (e.type === 'bumper') {
          ctx.save();
          ctx.lineCap = 'round';
          ctx.strokeStyle = pal.bumperEdge;
          ctx.lineWidth = (e.r || 8) * 2;
          ctx.beginPath();
          ctx.moveTo(e.x1, e.y1);
          ctx.lineTo(e.x2, e.y2);
          ctx.stroke();

          ctx.strokeStyle = pal.bumper;
          ctx.lineWidth = Math.max(2, (e.r || 8) * 2 - 3.5);
          ctx.beginPath();
          ctx.moveTo(e.x1, e.y1);
          ctx.lineTo(e.x2, e.y2);
          ctx.stroke();
          ctx.restore();
        } else if (e.type === 'portal') {
          const active = e.charges > 0;
          const col = e.mult === 3 ? pal.portal3 : pal.portal2;
          ctx.save();
          ctx.globalAlpha = active ? 1 : 0.22;
          ctx.strokeStyle = col;
          ctx.lineWidth = 3;

          // Dois arcos giratórios
          const rot = this.clock * (e.mult === 3 ? 2.6 : 1.8);
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.r, rot + k * Math.PI, rot + k * Math.PI + Math.PI * 0.72);
            ctx.stroke();
          }

          ctx.fillStyle = col;
          ctx.globalAlpha = active ? 0.14 : 0.04;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r - 2, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = active ? 1 : 0.35;
          ctx.fillStyle = pal.ink;
          ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`×${e.mult}`, e.x, e.y);

          // Pontos de carga restantes
          if ((e.maxCharges || 1) > 1 && active) {
            for (let c = 0; c < e.charges; c++) {
              const cx = e.x - ((e.charges - 1) * 4) + c * 8;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(cx, e.y + e.r + 5, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        } else if (e.type === 'prism') {
          const active = e.charges > 0;
          const col = pal.prism || pal.accent;
          ctx.save();
          ctx.globalAlpha = active ? 1 : 0.24;

          // Triângulo refrator externo
          ctx.fillStyle = pal.arenaBg;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          drawRegularPolygon(ctx, e.x, e.y + 2, e.r * 1.12, 3, -Math.PI / 2);
          ctx.fill();
          ctx.stroke();

          // Feixes internos de divisão (±35°)
          ctx.fillStyle = col;
          ctx.globalAlpha = active ? 0.18 : 0.05;
          drawRegularPolygon(ctx, e.x, e.y + 2, e.r * 0.72, 3, -Math.PI / 2);
          ctx.fill();

          ctx.globalAlpha = active ? 0.95 : 0.35;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y - 2);
          ctx.lineTo(e.x - e.r * 0.55, e.y + e.r * 0.45);
          ctx.moveTo(e.x, e.y - 2);
          ctx.lineTo(e.x + e.r * 0.55, e.y + e.r * 0.45);
          ctx.stroke();

          ctx.fillStyle = pal.ink;
          ctx.beginPath();
          ctx.arc(e.x, e.y - 2, 2.3, 0, Math.PI * 2);
          ctx.fill();

          // Pontos de carga restantes
          if ((e.maxCharges || 1) > 1 && active) {
            for (let c = 0; c < e.charges; c++) {
              const cx = e.x - ((e.charges - 1) * 4) + c * 8;
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.arc(cx, e.y + e.r + 4, 2.1, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        } else if (e.type === 'teleport') {
          const isA = e.slot === 'A';
          const col = isA ? (pal.teleportA || '#38BDF8') : (pal.teleportB || '#FF9F1C');
          const rot = this.clock * (isA ? 2.2 : -2.2);
          ctx.save();
          ctx.fillStyle = col;
          ctx.globalAlpha = 0.14;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, rot, rot + Math.PI * 1.45);
          ctx.stroke();

          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.7;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.62, -rot, -rot + Math.PI * 1.35);
          ctx.stroke();

          ctx.globalAlpha = 1;
          ctx.fillStyle = pal.ink;
          ctx.font = '900 10.5px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isA ? 'A' : 'B', e.x, e.y + 0.5);
          ctx.restore();
        } else if (e.type === 'boost' && e.alive !== false) {
          ctx.save();
          ctx.strokeStyle = pal.boost;
          ctx.fillStyle = pal.boost;
          ctx.lineWidth = 2;
          ctx.globalAlpha = 0.2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.95;
          ctx.stroke();
          ctx.font = '800 10.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = pal.ink;
          ctx.fillText('+1', e.x, e.y + 0.5);
          ctx.restore();
        } else if (e.type === 'hazard') {
          const col = pal.hazard || '#FF1744';
          ctx.save();
          // Anel dentado giratório ameaçador (Destruidor de Orbes!)
          ctx.fillStyle = '#09070C';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          drawStar(ctx, e.x, e.y, e.r * 1.12, e.r * 0.78, 10, -this.clock * 1.4);
          ctx.fill();
          ctx.stroke();

          // Cruz '✕' interna de alto contraste (leitura imediata inclusive p/ daltônicos)
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          const cr = e.r * 0.36;
          ctx.beginPath();
          ctx.moveTo(e.x - cr, e.y - cr);
          ctx.lineTo(e.x + cr, e.y + cr);
          ctx.moveTo(e.x + cr, e.y - cr);
          ctx.lineTo(e.x - cr, e.y + cr);
          ctx.stroke();
          ctx.restore();
        } else if (e.type === 'lightning' && e.alive !== false) {
          const col = pal.lightning || pal.accent;
          const dir = e.dir || 'h';
          ctx.save();
          ctx.strokeStyle = col;
          ctx.globalAlpha = pal.photophobia ? 0.14 : 0.22;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 6]);
          if (dir === 'h' || dir === 'x') {
            ctx.beginPath(); ctx.moveTo(8, e.y); ctx.lineTo(UTS.ARENA_W - 8, e.y); ctx.stroke();
          }
          if (dir === 'v' || dir === 'x') {
            ctx.beginPath(); ctx.moveTo(e.x, 8); ctx.lineTo(e.x, UTS.ARENA_H - 8); ctx.stroke();
          }
          ctx.setLineDash([]);

          ctx.globalAlpha = 1;
          ctx.fillStyle = pal.arenaBg;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          drawRegularPolygon(ctx, e.x, e.y, e.r, 4, 0);
          ctx.fill();
          ctx.stroke();

          // Raio vetorial poligonal próprio (zero emoji!)
          ctx.fillStyle = col;
          drawVectorBolt(ctx, e.x, e.y, e.r * 0.56);
          ctx.fill();
          ctx.restore();
        } else if (e.type === 'magnet' && e.alive !== false) {
          const col = pal.magnet || '#A78BFA';
          const pulse = 1 + Math.sin(this.clock * 5) * 0.06;
          ctx.save();
          ctx.fillStyle = pal.arenaBg;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * pulse, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Ícone geométrico de ímã (U) + polos
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(e.x, e.y + 1, 5.2, 0, Math.PI);
          ctx.moveTo(e.x - 5.2, e.y + 1);
          ctx.lineTo(e.x - 5.2, e.y - 5.2);
          ctx.moveTo(e.x + 5.2, e.y + 1);
          ctx.lineTo(e.x + 5.2, e.y - 5.2);
          ctx.stroke();

          ctx.fillStyle = pal.accent;
          ctx.fillRect(e.x - 6.6, e.y - 6.5, 2.8, 2.4);
          ctx.fillStyle = pal.accent2;
          ctx.fillRect(e.x + 3.8, e.y - 6.5, 2.8, 2.4);
          ctx.restore();
        } else if (e.type === 'boss' && e.alive !== false) {
          const col = pal.boss || pal.accent2;
          const maxHp = e.maxHp || e.hp || 8;
          const frac = Math.max(0, Math.min(1, e.hp / maxHp));
          ctx.save();

          ctx.strokeStyle = col;
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r + 7, 0, Math.PI * 2);
          ctx.stroke();

          // Arco de Escudo Rotativo sólido (deflete orbes; mire pela brecha!)
          const shA = typeof e.shieldAngle === 'number' ? e.shieldAngle : -Math.PI / 2;
          const shHalf = e.shieldHalfArc || 1.02;
          ctx.globalAlpha = 0.96;
          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 4.6;
          ctx.lineCap = 'round';
          if (!pal.photophobia) {
            ctx.shadowColor = pal.accent;
            ctx.shadowBlur = 8;
          }
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r + 7, shA - shHalf, shA + shHalf);
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.globalAlpha = pal.photophobia ? 0.85 : 0.94;
          ctx.fillStyle = col;
          drawRegularPolygon(ctx, e.x, e.y, e.r, 8, Math.PI / 8);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.fillStyle = pal.arenaBg;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.72, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = pal.accent;
          ctx.lineWidth = 3.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.72, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
          ctx.stroke();

          ctx.fillStyle = pal.ink;
          ctx.font = '900 13.5px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(e.hp), e.x, e.y + 5.5);

          // Coroa geométrica vetorial própria (zero emoji!)
          ctx.fillStyle = pal.accent;
          drawVectorCrown(ctx, e.x, e.y - 7.5, 13, 8.5);
          ctx.fill();

          // Rachaduras progressivas no Chefe conforme perde vida
          if (e.hp < maxHp) {
            const dmgFrac = 1 - frac;
            const cracks = Math.min(5, Math.ceil(dmgFrac * 5));
            ctx.strokeStyle = pal.arenaBg;
            ctx.lineWidth = 1.9;
            ctx.lineCap = 'round';
            for (let c = 0; c < cracks; c++) {
              const ang = -0.6 + c * 1.25;
              const r0 = e.r * 0.72;
              const r1 = e.r * 0.98;
              const mx = e.x + Math.cos(ang + 0.14) * ((r0 + r1) * 0.5);
              const my = e.y + Math.sin(ang + 0.14) * ((r0 + r1) * 0.5);
              ctx.beginPath();
              ctx.moveTo(e.x + Math.cos(ang) * r0, e.y + Math.sin(ang) * r0);
              ctx.lineTo(mx, my);
              ctx.lineTo(e.x + Math.cos(ang - 0.08) * r1, e.y + Math.sin(ang - 0.08) * r1);
              ctx.stroke();
            }
          }
          ctx.restore();
        } else if (e.type === 'magnet' && e.alive !== false) {
          ctx.save();
          ctx.strokeStyle = pal.magnet || pal.vortex;
          ctx.globalAlpha = pal.photophobia ? 0.14 : 0.22;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 6]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.pullR || 138, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (e.type === 'bomb' && e.alive !== false) {
          ctx.save();
          const pulse = 1 + Math.sin(this.clock * 6) * 0.05;
          ctx.fillStyle = pal.bomb;
          drawStar(ctx, e.x, e.y, e.r * pulse, e.r * 0.58 * pulse, 8, this.clock * 0.7);
          ctx.fill();

          ctx.fillStyle = pal.arenaBg;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 5.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = pal.bomb;
          ctx.beginPath();
          ctx.arc(e.x, e.y, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (e.type === 'crystal' && e.alive !== false) {
          const hp = e.hp || 1;
          const col = hp >= 3 ? pal.crystal3 : hp === 2 ? pal.crystal2 : pal.crystal1;
          ctx.save();

          // Forma geométrica distinta por nível de HP (acessibilidade universal + Modo Daltônico!)
          ctx.fillStyle = col;
          ctx.globalAlpha = pal.photophobia ? 0.85 : 0.92;
          if (hp === 1) {
            drawRegularPolygon(ctx, e.x, e.y, e.r, 8, Math.PI / 8);
          } else if (hp === 2) {
            drawRegularPolygon(ctx, e.x, e.y, e.r * 1.06, 4, 0); // Losango
          } else {
            drawRegularPolygon(ctx, e.x, e.y, e.r * 1.06, 6, Math.PI / 6); // Hexágono pesado
          }
          ctx.fill();

          // Faceta interna luminosa
          const isMicro = e.r <= 10.5;
          ctx.strokeStyle = pal.arenaBg;
          ctx.globalAlpha = isMicro ? 0.35 : 0.45;
          ctx.lineWidth = isMicro ? 1.1 : 1.6;
          if (hp === 1) {
            ctx.beginPath();
            ctx.arc(e.x, e.y, e.r * 0.52, 0, Math.PI * 2);
            ctx.stroke();
          } else {
            drawRegularPolygon(ctx, e.x, e.y, e.r * 0.64, hp === 2 ? 4 : 6, hp === 2 ? 0 : Math.PI / 6);
            ctx.stroke();
          }

          // Rachaduras progressivas quando cristal blindado (2-3 HP) já sofreu dano
          if ((e.maxHp || 1) > 1 && hp < e.maxHp && !isMicro) {
            const dmg = e.maxHp - hp;
            ctx.strokeStyle = pal.arenaBg;
            ctx.globalAlpha = 0.85;
            ctx.lineWidth = 1.7;
            ctx.lineCap = 'round';
            const crackAngles = dmg >= 2 ? [-0.9, 0.7, 2.3] : [-0.8, 1.9];
            for (const ang of crackAngles) {
              const rMid = e.r * 0.55;
              const rOut = e.r * 0.96;
              ctx.beginPath();
              ctx.moveTo(e.x + Math.cos(ang) * (e.r * 0.2), e.y + Math.sin(ang) * (e.r * 0.2));
              ctx.lineTo(e.x + Math.cos(ang + 0.22) * rMid, e.y + Math.sin(ang + 0.22) * rMid);
              ctx.lineTo(e.x + Math.cos(ang - 0.06) * rOut, e.y + Math.sin(ang - 0.06) * rOut);
              ctx.stroke();
            }
          }

          // Número de impactos restantes para HP >= 2 (ou todos se Modo Daltônico)
          if (hp >= 2 || (colorblind && !isMicro)) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = pal.dark ? '#0B0E1A' : '#FFFFFF';
            ctx.font = `800 ${isMicro ? '8.5px' : '11px'} system-ui, -apple-system, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(hp), e.x, e.y + 0.5);
          }
          ctx.restore();
        }
      }
    }

    drawGhostAim(ctx, pts, pal) {
      ctx.save();
      ctx.strokeStyle = pal.muted;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      const last = pts[pts.length - 1];
      if (last) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(last.x, last.y, 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawAimLaser(ctx, pts, pal, cancelling) {
      ctx.save();
      ctx.strokeStyle = cancelling ? pal.muted : pal.accent;
      ctx.globalAlpha = cancelling ? 0.25 : 0.78;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = -this.clock * 38;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();

      // Retícula no ponto final da mira
      const last = pts[pts.length - 1];
      if (!cancelling && last) {
        ctx.setLineDash([]);
        ctx.fillStyle = pal.accent;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(last.x, last.y, 4.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = pal.accent;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(last.x, last.y, 9 + Math.sin(this.clock * 8) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawLauncher(ctx, angle, pal, ready, orbRadius = 7.5, salvoCount = 1, lastAimAngle = null, activePower = null) {
      const x = UTS.LAUNCHER_X;
      const y = UTS.LAUNCHER_Y;
      const isMini = orbRadius < 5.5;
      const kick = this.recoil * 5.5;
      const glowOn = !pal.photophobia;
      const pulse = 0.78 + 0.22 * Math.sin(this.clock * 5.2);
      const powerDef = activePower && UTS.ORB_POWERS ? UTS.ORB_POWERS.find((p) => p.id === activePower) : null;
      const colA = powerDef ? powerDef.color : pal.accent;
      const colMid = powerDef ? pal.accent2 : (pal.portal3 || pal.vortex || pal.accent);
      const colB = powerDef ? powerDef.color : pal.accent2;
      ctx.save();

      // Trilho base neon equilibrado (ciano -> roxo -> magenta)
      const railGrad = ctx.createLinearGradient(64, y + 19, 296, y + 19);
      railGrad.addColorStop(0, 'rgba(0, 229, 255, 0)');
      railGrad.addColorStop(0.28, colA);
      railGrad.addColorStop(0.5, colMid);
      railGrad.addColorStop(0.72, colB);
      railGrad.addColorStop(1, 'rgba(255, 61, 139, 0)');
      ctx.strokeStyle = railGrad;
      ctx.globalAlpha = ready ? (glowOn ? 0.72 : 0.45) : 0.32;
      ctx.lineWidth = 2.1;
      if (glowOn && ready) {
        ctx.shadowColor = colA;
        ctx.shadowBlur = 5;
      }
      ctx.beginPath();
      ctx.moveTo(64, y + 19);
      ctx.lineTo(296, y + 19);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      // Marca sutil do ângulo da tentativa anterior (para correção cirúrgica!)
      if (ready && typeof lastAimAngle === 'number') {
        ctx.save();
        ctx.strokeStyle = pal.muted;
        ctx.globalAlpha = 0.42;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(lastAimAngle) * 22, y + Math.sin(lastAimAngle) * 22);
        ctx.lineTo(x + Math.cos(lastAimAngle) * 56, y + Math.sin(lastAimAngle) * 56);
        ctx.stroke();
        ctx.restore();
      }

      // Torre direcional neon equilibrada (nítida, sem excesso de brilho)
      ctx.translate(x, y);
      ctx.rotate(angle + Math.PI / 2);

      const bw = isMini ? 12.5 : 16.5;
      const bh = 28;
      const barrelGrad = ctx.createLinearGradient(0, kick, 0, -bh + kick);
      barrelGrad.addColorStop(0, colA);
      barrelGrad.addColorStop(0.55, colMid);
      barrelGrad.addColorStop(1, colB);

      if (glowOn) {
        ctx.shadowColor = ready ? colA : colMid;
        ctx.shadowBlur = ready ? 7.5 * pulse : 4;
      }
      ctx.fillStyle = barrelGrad;
      ctx.globalAlpha = ready ? (glowOn ? 0.86 : 0.72) : 0.5;
      ctx.beginPath();
      ctx.roundRect(-bw / 2, -bh + kick, bw, bh, 4.5);
      ctx.fill();

      // Contorno nítido do cano
      ctx.shadowBlur = 0;
      ctx.strokeStyle = colA;
      ctx.globalAlpha = ready ? 0.55 : 0.25;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Filete central suave de energia
      ctx.fillStyle = glowOn ? '#E8FCFF' : pal.ink;
      ctx.globalAlpha = ready ? 0.55 : 0.25;
      ctx.beginPath();
      ctx.roundRect(-1.5, -bh + 5 + kick, 3, bh - 11, 1.5);
      ctx.fill();

      // Boca do canhão com anel neon fino
      ctx.fillStyle = colA;
      ctx.globalAlpha = ready ? 0.92 : 0.4;
      ctx.beginPath();
      ctx.roundRect(-bw / 2 - 1.5, -bh - 1 + kick, bw + 3, 3.2, 1.6);
      ctx.fill();

      ctx.restore();

      // Base circular neon equilibrada + halo discreto + núcleo carregado
      ctx.save();
      const baseR = isMini ? 14 : 15.5;
      if (glowOn && ready) {
        ctx.strokeStyle = colA;
        ctx.globalAlpha = 0.20 * pulse;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(x, y, baseR + 4.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.shadowColor = colA;
        ctx.shadowBlur = 8 * pulse;
      }

      // Preenchimento interno discreto
      const bodyGrad = ctx.createRadialGradient(x, y, 3, x, y, baseR);
      bodyGrad.addColorStop(0, pal.arenaBg);
      bodyGrad.addColorStop(1, '#1A1F3C');
      ctx.fillStyle = glowOn ? bodyGrad : pal.arenaBg;

      // Anel externo em gradiente ciano -> magenta
      const ringGrad = ctx.createLinearGradient(x - baseR, y - baseR, x + baseR, y + baseR);
      ringGrad.addColorStop(0, colA);
      ringGrad.addColorStop(0.5, colMid);
      ringGrad.addColorStop(1, colB);
      ctx.strokeStyle = ready ? ringGrad : pal.muted;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(x, y, baseR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      if (ready) {
        if (glowOn) {
          ctx.shadowColor = pal.orbGlow || colA;
          ctx.shadowBlur = 6;
        }
        ctx.fillStyle = pal.orb;
        if (isMini && salvoCount > 1) {
          const miniPts = [[-3.4, -2.5], [3.4, -2.5], [-3.4, 3.2], [3.4, 3.2]];
          for (let i = 0; i < Math.min(salvoCount, miniPts.length); i++) {
            ctx.beginPath();
            ctx.arc(x + miniPts[i][0], y + miniPts[i][1], 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.beginPath();
          ctx.arc(x, y, Math.max(3.8, orbRadius * 0.86), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Leitura do ângulo exato ao lado do canhão (0.0° = reto, -esquerda, +direita)
        const relDeg = ((angle + Math.PI / 2) * 180) / Math.PI;
        const sign = relDeg > 0.05 ? '+' : '';
        ctx.fillStyle = colA;
        ctx.globalAlpha = 0.92;
        ctx.font = '800 10.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${sign}${relDeg.toFixed(1)}°`, x + 24, y + 2);
      }
      ctx.restore();
    }

    drawLightningBeam(ctx, bm) {
      ctx.save();
      const alpha = Math.max(0, bm.life);
      const drawBolt = (x1, y1, x2, y2) => {
        ctx.strokeStyle = bm.color;
        ctx.globalAlpha = alpha * (bm.photophobia ? 0.35 : 0.45);
        ctx.lineWidth = (bm.photophobia ? 8 : 14) * alpha;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = bm.photophobia ? bm.color : '#FFFFFF';
        ctx.globalAlpha = alpha * 0.95;
        ctx.lineWidth = 2.6 * alpha + 0.8;
        ctx.beginPath();
        const segs = 12;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          let px = x1 + (x2 - x1) * t;
          let py = y1 + (y2 - y1) * t;
          if (i > 0 && i < segs && !bm.photophobia) {
            const jitter = (Math.sin(i * 7.3 + this.clock * 45) * 5.5) * alpha;
            if (Math.abs(x2 - x1) > Math.abs(y2 - y1)) py += jitter;
            else px += jitter;
          }
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      };

      if (bm.dir === 'h' || bm.dir === 'x') drawBolt(4, bm.y, UTS.ARENA_W - 4, bm.y);
      if (bm.dir === 'v' || bm.dir === 'x') drawBolt(bm.x, 4, bm.x, UTS.ARENA_H - 4);
      ctx.restore();
    }

    drawOrbs(ctx, orbs, pal, skin = 'classic') {
      for (const orb of orbs) {
        if (!orb.alive) continue;

        if (orb.trail && orb.trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < orb.trail.length; i++) {
            const t = i / orb.trail.length;
            let trailCol = pal.orbGlow;
            if (skin === 'comet') trailCol = '#FFD166';
            else if (skin === 'supernova' && !pal.photophobia) trailCol = `hsl(${(this.clock * 220 + i * 20) % 360}, 95%, 65%)`;
            else if (skin === 'blade') trailCol = pal.accent2;
            else if (skin === 'plasma') trailCol = pal.lightning || pal.accent;

            ctx.strokeStyle = trailCol;
            ctx.globalAlpha = t * (pal.photophobia ? 0.28 : 0.52);
            ctx.lineWidth = orb.r * 1.45 * t;
            ctx.beginPath();
            ctx.moveTo(orb.trail[i - 1].x, orb.trail[i - 1].y);
            ctx.lineTo(orb.trail[i].x, orb.trail[i].y);
            ctx.stroke();

            if (skin === 'comet' && i % 3 === 0) {
              ctx.fillStyle = '#FFF5C2';
              ctx.globalAlpha = t * 0.7;
              ctx.beginPath();
              ctx.arc(orb.trail[i].x, orb.trail[i].y, Math.max(1.2, orb.r * 0.3), 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();
        }

        ctx.save();
        if (!pal.photophobia) {
          ctx.fillStyle = skin === 'comet' ? '#FFD166' : skin === 'blade' ? pal.accent2 : pal.orbGlow;
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r * 1.68, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        if (skin === 'blade') {
          ctx.fillStyle = pal.orb;
          drawStar(ctx, orb.x, orb.y, orb.r * 1.35, orb.r * 0.48, 4, this.clock * 14 + orb.id);
          ctx.fill();
        } else if (skin === 'comet') {
          ctx.fillStyle = '#FFF7D6';
          drawStar(ctx, orb.x, orb.y, orb.r * 1.28, orb.r * 0.58, 5, this.clock * 6);
          ctx.fill();
        } else if (skin === 'plasma') {
          ctx.fillStyle = pal.orb;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r * 0.88, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = pal.lightning || pal.accent;
          ctx.lineWidth = 1.6;
          const a = this.clock * 12 + orb.id;
          ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r * 1.25, a, a + 1.8); ctx.stroke();
          ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r * 1.25, a + Math.PI, a + Math.PI + 1.8); ctx.stroke();
        } else if (skin === 'supernova') {
          const haloCol = pal.photophobia ? '#D4A55B' : `hsl(${(this.clock * 260) % 360}, 95%, 68%)`;
          ctx.strokeStyle = haloCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r * 1.22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = pal.orb;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = pal.orb;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if ((orb.pierceLeft || 0) > 0) {
          ctx.strokeStyle = pal.pierce || '#FFE066';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r + 3.2, 0, Math.PI * 2);
          ctx.stroke();
        }
        if ((orb.explosiveLeft || 0) > 0) {
          ctx.strokeStyle = '#FF6B35';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r + 3.6, this.clock * 6, this.clock * 6 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if ((orb.damage || 1) >= 2) {
          ctx.strokeStyle = '#FF3D8B';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(orb.x, orb.y, orb.r + 2.8, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  UTS.ArenaRenderer = ArenaRenderer;
})();
