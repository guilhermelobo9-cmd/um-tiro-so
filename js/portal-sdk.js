// Ponte unificada de SDKs para Poki (v2), CrazyGames (v3) e Capacitor AdMob — One Shot - Um Tiro Só
(() => {
  const UTS = (window.UmTiroSo = window.UmTiroSo || {});

  class PortalBridge {
    constructor() {
      this.platform = 'web'; // 'poki' | 'crazygames' | 'capacitor' | 'web'
      this.ready = false;
      this.gameplayActive = false;
      this.adInProgress = false;
      this.roundsSinceCommercial = 0;
    }

    async init() {
      if (this.ready) return this.platform;

      if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
        this.platform = 'poki';
        try {
          await window.PokiSDK.init();
          window.PokiSDK.gameLoadingFinished();
        } catch (_) {}
      } else if (window.CrazyGames && window.CrazyGames.SDK) {
        this.platform = 'crazygames';
        try {
          if (typeof window.CrazyGames.SDK.init === 'function') {
            await window.CrazyGames.SDK.init();
          }
          if (window.CrazyGames.SDK.game && window.CrazyGames.SDK.game.loadingStop) {
            window.CrazyGames.SDK.game.loadingStop();
          }
        } catch (_) {}
      } else if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
        this.platform = 'capacitor';
      } else {
        this.platform = 'web';
      }

      this.ready = true;
      return this.platform;
    }

    isPortalIframe() {
      return this.platform === 'poki' || this.platform === 'crazygames';
    }

    gameplayStart() {
      if (this.gameplayActive) return;
      this.gameplayActive = true;
      try {
        if (this.platform === 'poki' && window.PokiSDK && window.PokiSDK.gameplayStart) {
          window.PokiSDK.gameplayStart();
        } else if (this.platform === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.game) {
          window.CrazyGames.SDK.game.gameplayStart();
        }
      } catch (_) {}
    }

    gameplayStop() {
      if (!this.gameplayActive) return;
      this.gameplayActive = false;
      try {
        if (this.platform === 'poki' && window.PokiSDK && window.PokiSDK.gameplayStop) {
          window.PokiSDK.gameplayStop();
        } else if (this.platform === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.game) {
          window.CrazyGames.SDK.game.gameplayStop();
        }
      } catch (_) {}
    }

    happyTime() {
      try {
        if (this.platform === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.game && window.CrazyGames.SDK.game.happytime) {
          window.CrazyGames.SDK.game.happytime();
        }
      } catch (_) {}
    }

    // Silencia áudio durante anúncios (obrigatório no Poki e CrazyGames!)
    _pauseAudio() {
      this._prevMuted = UTS.audio ? UTS.audio.muted : false;
      if (UTS.audio) UTS.audio.muted = true;
      this.adInProgress = true;
    }

    _resumeAudio() {
      if (UTS.audio) UTS.audio.muted = !!this._prevMuted;
      this.adInProgress = false;
    }

    // Anúncio intersticial natural entre fases (a cada 3 rodadas em portais web)
    async maybeCommercialBreak() {
      if (!this.isPortalIframe() || this.adInProgress) return;
      this.roundsSinceCommercial++;
      if (this.roundsSinceCommercial < 3) return;
      this.roundsSinceCommercial = 0;

      this.gameplayStop();
      this._pauseAudio();
      try {
        if (this.platform === 'poki' && window.PokiSDK && window.PokiSDK.commercialBreak) {
          await window.PokiSDK.commercialBreak();
        } else if (this.platform === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) {
          await new Promise((resolve) => {
            window.CrazyGames.SDK.ad.requestAd('midgame', {
              adStarted: () => {},
              adFinished: () => resolve(),
              adError: () => resolve()
            });
          });
        }
      } catch (_) {} finally {
        this._resumeAudio();
      }
    }

    // Anúncio premiado para Ressuscitar (+1 Vida Extra) ou Zona de Dica
    async showRewardedAd(placement = 'revive') {
      if (this.adInProgress) return false;

      // 1. Poki SDK v2
      if (this.platform === 'poki' && window.PokiSDK && window.PokiSDK.rewardedBreak) {
        this.gameplayStop();
        this._pauseAudio();
        try {
          const granted = await window.PokiSDK.rewardedBreak();
          return !!granted;
        } catch (_) {
          return false;
        } finally {
          this._resumeAudio();
        }
      }

      // 2. CrazyGames SDK v3
      if (this.platform === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK && window.CrazyGames.SDK.ad) {
        this.gameplayStop();
        this._pauseAudio();
        try {
          return await new Promise((resolve) => {
            window.CrazyGames.SDK.ad.requestAd('rewarded', {
              adStarted: () => {},
              adFinished: () => resolve(true),
              adError: () => resolve(false)
            });
          });
        } catch (_) {
          return false;
        } finally {
          this._resumeAudio();
        }
      }

      // 3. Android Capacitor (AdMob) é tratado no app.js quando platform === 'capacitor'
      return null;
    }
  }

  UTS.Portal = new PortalBridge();
})();
