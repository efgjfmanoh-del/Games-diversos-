# Guilda dos Heróis | EFG
Repositório compartilhado Games-diversos-, pacote exclusivo br.com.efg.guildadosherois. Nome provisório. Canal estável exclusivo guilda-stable.
## 0.2.0 RC
- Implementação Babylon 8.32.0 offline, com técnica poseSegment do Colheita Vitural (blob 7b6f15e07581b33ac7bd64c8cc76f57166632232, linha 1322). Rig segmentado, arma presa à mão, armadura, botas e amuleto visíveis; modelos procedurais provisórios.
- Cinco classes, sete inimigos, três pets, forja, raridades, XP e pontos de habilidade. Migração do mesmo localStorage do APK 0.1.0; saves de Chrome não migram automaticamente para Android. Equipamento melhorado automaticamente; inventário de peças independentes, animações avançadas, fidelidade artística e métricas físicas pendentes.
- Atualização nativa pelo canal guilda-stable: manifesto, DownloadManager, retomada gerenciada pelo Android, progresso, verificação SHA256/pacote/certificado/versão, instalação com confirmação Android. Sem release pública automática. Canal precisa de publicação autorizada de guilda.apk e update.json após gates. Notificação de download via Android; push independente ainda pendente.
- Certificado permanente validado no run 46263650283 tentativa 3; build 0.1.0 ainda em execução quando este lote foi preparado. Não declarar o APK 0.2.0 aprovado até regressão e build do SHA.
- CI Recovery: Ubuntu 24.04 corrige incompatibilidade Playwright; preparação SDK compartilhada corrige sdkmanager ausente; assinatura prévia e regressão independentes, checkpoint de assets por SHA e hash; APK só após os dois. Sem segredos em cache/artefatos.
- Pendências: teste nativo em dispositivo, atualização ponta a ponta com duas versões assinadas, verificação visual, FPS/RAM, integração Dev Center, autorização e publicação estável.

## Recuperação 0.2.0
Run 46264906252: assinatura aprovada, build JS e navegador preparados; regressão falhou no timeout de observação da magia. Conjuração agora enfileirada, impacto contabilizado quando o dano é aplicado (inclusive golpe final), projétil 3D visível durante o voo. Teste verifica evento de dano em vez de mensagem transitória. Novo SHA exige regressão completa. Build 0.1.0 anterior: run 46263650283 aprovado e artefato assinado 15311720346; não confundir com 0.2.0. Dev Center possui descoberta de repositórios da instalação; acesso ao Games-diversos- precisa estar concedido no app GitHub do Dev Center para aparecer.

## 0.3.0 RC — lote de acabamento
- Base 0.2.0 aa85fa4: assinatura e regressão integradas aprovadas no run 46265049838 antes deste lote; APK ainda em montagem no momento da consulta.
- Inventário individual por slot com níveis previamente forjados, equipar peças antigas, progressão da forja pelo maior nível adquirido, migração schema 3 sem alterar origem de save. Recrutamento e skills mantidos.
- Aproximação melee, recoil, queda, dano flutuante, atraso de transição para vitória/derrota, trilha procedural original não repetitiva (variação harmônica estocástica), ambiência e SFX WebAudio com volume independente, suspensão em background. UI temática e acessível. Sem alegação de colisão física de corpos: contato coreografado por distância e tempo de ataque.
- Regressão estendida: equipar/desquipar, impactos, volume salvo, áudio inicializado, FPS/meshes amostrados em Chromium software. Android físico (Poco X7 Pro), qualidade visual e auditiva, memória e update ponta a ponta ainda exigem evidências. Não publicar canal estável sem gates.

## 0.4.0 RC — campanha
- 100 fases, cada uma com 5 áreas de 6 inimigos e área 6 com 1 chefe: 3100 combates; 10 regiões com paleta própria. Inimigos reutilizam 7 arquétipos procedurais existentes; não são 3100 modelos únicos. Avanço após vitória, combate automático por encontro, jogador inicia próximo encontro; fim bloqueado e persistido. Dificuldade e loot escalonados por fase/área. Drops a cada terceiro/sexto inimigo e chefe garantido, duplicatas convertidas em ouro, inventário sem troca automática de loot; forja preservada. Migração mantém wave e demais dados existentes, interpretando wave como índice de combate na campanha.
- Run 46265423858 falhou no boot antes de testes; causa provável identificada no código: declaração global const top conflita com propriedade reservada window.top. Renomeado bestGear; teste reporta erro de boot; regressão integral obrigatória. Run 46265049838 (0.2.0) aprovado com APK assinado 15312065455. 0.3.0 não aprovado.
- Teste puro enumera 3100 encontros e recompensas; navegador valida transição para boss, próxima fase, loot e final persistido. Não afirma aprovação antes do run.

## Recuperação 0.4.0
Run 46265757982: assinatura e teste puro dos 3100 encontros aprovados; regressão falhou no timeout de magia após recrutar mago e equipar arma forte. A causa provável é golpe automático letal antes da conjuração na fila, favorecido pela HP inicial menor na campanha. Corrigido: preparação inicial de 0,55s; conjuração substitui ataque próprio ainda sem impacto; teste usa interação direta sem espera redundante. Novo SHA requer regressão integral. Não liberar APK 0.4.0 antes de aprovação.
