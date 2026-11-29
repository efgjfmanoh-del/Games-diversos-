# Guilda dos Heróis | EFG
Repositório compartilhado Games-diversos-, pacote exclusivo br.com.efg.guildadosherois. Nome provisório. Canal estável exclusivo guilda-stable.
## 0.2.0 RC
- Implementação Babylon 8.32.0 offline, com técnica poseSegment do Colheita Vitural (blob 7b6f15e07581b33ac7bd64c8cc76f57166632232, linha 1322). Rig segmentado, arma presa à mão, armadura, botas e amuleto visíveis; modelos procedurais provisórios.
- Cinco classes, sete inimigos, três pets, forja, raridades, XP e pontos de habilidade. Migração do mesmo localStorage do APK 0.1.0; saves de Chrome não migram automaticamente para Android. Equipamento melhorado automaticamente; inventário de peças independentes, animações avançadas, fidelidade artística e métricas físicas pendentes.
- Atualização nativa pelo canal guilda-stable: manifesto, DownloadManager, retomada gerenciada pelo Android, progresso, verificação SHA256/pacote/certificado/versão, instalação com confirmação Android. Sem release pública automática. Canal precisa de publicação autorizada de guilda.apk e update.json após gates. Notificação de download via Android; push independente ainda pendente.
- Certificado permanente validado no run 46263650283 tentativa 3; build 0.1.0 ainda em execução quando este lote foi preparado. Não declarar o APK 0.2.0 aprovado até regressão e build do SHA.
- CI Recovery: Ubuntu 24.04 corrige incompatibilidade Playwright; preparação SDK compartilhada corrige sdkmanager ausente; assinatura prévia e regressão independentes, checkpoint de assets por SHA e hash; APK só após os dois. Sem segredos em cache/artefatos.
- Pendências: teste nativo em dispositivo, atualização ponta a ponta com duas versões assinadas, verificação visual, FPS/RAM, integração Dev Center, autorização e publicação estável.
