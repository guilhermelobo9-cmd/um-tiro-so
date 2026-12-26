# Guia Rápido de Publicação — Um Tiro Só (GitHub Pages + Google Play Store)

1. **Ajustar dados finais antes de publicar:**
   - Em `capacitor.config.json`, confirme o `appId` único (`com.guilhermelobo.umtiroso`).
   - Em `privacy.html`, substitua `seu-email@exemplo.com` pelo seu e-mail real de suporte.
   - Em `js/config.js`, ao criar os blocos premiados no AdMob, cole seu `REWARDED_EXTRA_LIFE_ID` e mude `IS_TESTING: false` para a build de produção.

2. **Exportar Ícone (`512×512`) e Banner (`1024×500`):**
   - Abra `store-assets/export-pngs.html` no navegador e clique nos dois botões para baixar `playstore-icon-512.png` e `feature-graphic-1024x500.png`.

3. **Gerar o `.aab` assinado via GitHub Actions:**
   - Suba este projeto para um repositório GitHub e configure os secrets `ADMOB_APP_ID`, `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` e `ANDROID_KEY_PASSWORD`.
   - Execute o workflow **Gerar AAB Play Store (Um Tiro Só)** (`.github/workflows/build-aab.yml`) e baixe o artefato `um-tiro-so-playstore-aab` contendo o `app-release.aab`.
