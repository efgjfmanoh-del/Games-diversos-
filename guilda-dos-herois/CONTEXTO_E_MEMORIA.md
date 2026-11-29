# Guilda dos Heróis | EFG
Nome provisório. Games-diversos- é repositório compartilhado; o jogo ocupa sua pasta própria.
## 0.1.0 — Android de teste
Base: protótipo HTML f2e215923fe1768affb07ffc1ff0a5c6f12c0088.
- WebView offline, pacote br.com.efg.guildadosherois, armazenamento DOM, origem HTTPS local estável.
- CI: regressão Chromium antes da montagem Android; verificação de pacote, versão e assinatura debug.
- APK debug para teste inicial, chave gerada pelo runner e não persistente: não é distribuição oficial; assinatura de atualização futura ainda precisa ser definida.
- Pendências: teste físico, qualidade artística, assinatura persistente, atualização interna e sincronização Dev Center. Não declarar produção.

## Recuperação CI
Run 46262318287: instalação do Chromium falhou antes dos testes, Playwright 1.51.1 incompatível com ubuntu-latest (26.04). Fixado runner ubuntu-24.04 nos dois jobs; regressão integral obrigatória no novo SHA. Removido bloqueio de carregamento do WebView que poderia impedir interceptação local; sem permissão INTERNET e todas as rotas interceptadas.

## Assinatura compartilhada EFG Games
Run 46262394028: regressão aprovada; montagem falhou por sdkmanager ausente. Adotada preparação do SDK reaproveitada do Colheita e pré-validação de assinatura; APK release assinado e certificado fixado em 306e38ae5212036d3617e473a36f8a66562acb185cc33b7d89955f95fbfced10. Aguardando cadastro de Secrets pelo proprietário. Não há APK definitivo validado nem atualização interna implementada. Não publicar automaticamente.
