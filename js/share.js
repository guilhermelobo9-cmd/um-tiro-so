// Gerador de Card 1080x1920 p/ Stories + Texto Desafio Diário + Gravador de Replay REC (WebM) — Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  class ReplayRecorder {
    constructor(canvas) {
      this.canvas = canvas;
      this.mediaRecorder = null;
      this.chunks = [];
      this.recording = false;
      this.lastBlobUrl = null;
    }

    isSupported() {
      return typeof MediaRecorder !== 'undefined' && typeof this.canvas.captureStream === 'function';
    }

    start() {
      if (!this.isSupported() || this.recording) return false;
      try {
        const stream = this.canvas.captureStream(30);
        const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
          ? 'video/webm;codecs=vp9'
          : MediaRecorder.isTypeSupported('video/webm')
            ? 'video/webm'
            : '';
        this.chunks = [];
        this.mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        this.mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) this.chunks.push(e.data);
        };
        this.mediaRecorder.onstop = () => {
          const blob = new Blob(this.chunks, { type: 'video/webm' });
          if (this.lastBlobUrl) URL.revokeObjectURL(this.lastBlobUrl);
          this.lastBlobUrl = URL.createObjectURL(blob);
          this.downloadClip(blob);
        };
        this.mediaRecorder.start();
        this.recording = true;
        return true;
      } catch (_) {
        this.recording = false;
        return false;
      }
    }

    stop() {
      if (!this.recording || !this.mediaRecorder) return;
      this.recording = false;
      try {
        this.mediaRecorder.stop();
      } catch (_) {}
    }

    downloadClip(blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `um-tiro-so-replay-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  }

  // Renderiza um Card PNG 1080x1920 editorial para Instagram Stories / TikTok / WhatsApp Status
  function generateStoryCardBlob(data, palette) {
    return new Promise((resolve) => {
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1920;
      const ctx = c.getContext('2d');

      // Fundo gradiente do tema atual
      const bg = ctx.createLinearGradient(0, 0, 1080, 1920);
      bg.addColorStop(0, palette.bgTop);
      bg.addColorStop(1, palette.bgBottom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      // Ornamento geométrico de ondas de choque ao fundo
      ctx.save();
      ctx.strokeStyle = palette.accent;
      for (let i = 1; i <= 5; i++) {
        ctx.globalAlpha = 0.05 * (6 - i);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(540, 620, i * 115, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Cartão central
      ctx.save();
      ctx.fillStyle = palette.arenaBg;
      ctx.strokeStyle = palette.arenaBorder;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(84, 190, 912, 1520, 48);
      ctx.fill();
      ctx.stroke();

      // Tag superior
      ctx.fillStyle = palette.accent;
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(data.modeLabel || 'DESAFIO DE REAÇÃO EM CADEIA', 540, 290);

      // Título do Jogo
      ctx.fillStyle = palette.ink;
      ctx.font = '900 92px system-ui, -apple-system, sans-serif';
      ctx.fillText('UM TIRO SÓ', 540, 405);

      ctx.fillStyle = palette.muted;
      ctx.font = '600 34px system-ui, -apple-system, sans-serif';
      ctx.fillText('1 disparo. Portais ×3. Limpeza total.', 540, 468);

      // Emblema Central de Resultado
      ctx.strokeStyle = palette.accent2;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(540, 720, 170, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = palette.ink;
      ctx.font = '900 108px system-ui, -apple-system, sans-serif';
      ctx.fillText(data.headlineValue || '100%', 540, 735);

      ctx.fillStyle = palette.accent;
      ctx.font = '800 32px system-ui, -apple-system, sans-serif';
      ctx.fillText(data.headlineSub || 'LIMPEZA PERFEITA', 540, 805);

      // Grade de estatísticas
      const stats = [
        { label: 'PONTUAÇÃO', value: String(data.score || 0) },
        { label: 'COMBO MÁXIMO', value: `×${data.maxCombo || 0}` },
        { label: 'ARENA / SÉRIE', value: data.stageLabel || 'Arena 1' },
        { label: 'PATENTE', value: data.rankTitle || 'Aprendiz' }
      ];

      stats.forEach((st, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = 148 + col * 408;
        const by = 965 + row * 215;
        ctx.fillStyle = palette.bgTop;
        ctx.strokeStyle = palette.arenaBorder;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(bx, by, 376, 182, 28);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.muted;
        ctx.font = '700 24px system-ui, sans-serif';
        ctx.fillText(st.label, bx + 188, by + 62);

        ctx.fillStyle = palette.ink;
        ctx.font = '800 44px system-ui, sans-serif';
        ctx.fillText(st.value, bx + 188, by + 128);
      });

      // Linha de emojis do Diário ou Selos desbloqueados
      if (data.emojiRow) {
        ctx.font = '64px system-ui, sans-serif';
        ctx.fillText(data.emojiRow, 540, 1485);
      } else if (data.badgesLine) {
        ctx.fillStyle = palette.accent2;
        ctx.font = '800 30px system-ui, sans-serif';
        ctx.fillText(data.badgesLine, 540, 1485);
      }

      // Rodapé de convite + URL jogável
      ctx.fillStyle = palette.accent;
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.fillText('Consegue limpar tudo com 1 tiro só?', 540, 1595);

      ctx.fillStyle = palette.muted;
      ctx.font = '700 26px system-ui, sans-serif';
      ctx.fillText('guilhermelobo9-cmd.github.io/um-tiro-so', 540, 1652);

      ctx.restore();

      c.toBlob((blob) => resolve(blob), 'image/png');
    });
  }

  async function shareOrDownloadStoryCard(data, palette) {
    const blob = await generateStoryCardBlob(data, palette);
    if (!blob) return false;
    const file = new File([blob], 'um-tiro-so-story.png', { type: 'image/png' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          title: 'Um Tiro Só',
          text: data.shareText || 'Consegue limpar 100% da arena com 1 tiro só?',
          files: [file]
        });
        return 'shared';
      } catch (_) {}
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'um-tiro-so-story.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    return 'downloaded';
  }

  function buildDailyShareText(edition, results, totalScore, maxCombo) {
    const emojis = results.map((r) => (r.cleared ? '💎' : r.pct >= 85 ? '🔥' : '💥')).join('');
    const clears = results.filter((r) => r.cleared).length;
    return [
      `🎯 UM TIRO SÓ — Diário #${edition}`,
      `${emojis} (${clears}/${results.length} Limpezas 100%)`,
      `⚡ Combo Máx: ×${maxCombo} • ${totalScore} pts`,
      `Consegue limpar as 5 arenas com 1 tiro só?`,
      `https://guilhermelobo9-cmd.github.io/um-tiro-so/`
    ].join('\n');
  }

  UTS.Share = {
    ReplayRecorder,
    shareOrDownloadStoryCard,
    buildDailyShareText
  };
})();
