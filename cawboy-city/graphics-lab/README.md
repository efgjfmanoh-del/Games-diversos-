# EFG Graphics Lab & Visual Engine 1.0

Laboratório **experimental** do Cawboy City. O distrito se abre pela tela inicial, usa a mesma simulação e não grava na chave de save da cidade. Sair recarrega o jogo e restaura a tela de entrada. A representação normal continua disponível para comparação e preservação de Catarina.

## Produção

Requisitos de produção: Blender 4.x em modo headless, Python integrado ao Blender e Node.js 22. O navegador e o APK precisam apenas dos arquivos produzidos e dos decodificadores locais. A execução remota usa o GitHub Actions, com uma etapa de assets independente da verificação de assinatura.

```bash
npm ci
blender -b --threads 2 --python-exit-code 1 --python graphics-lab/produce.py -- --output graphics-lab/raw
node graphics-lab/optimize.mjs graphics-lab/raw graphics-lab/output
node graphics-lab/validate.cjs graphics-lab/output
npm run build
npx playwright install chromium
node tests/bake-catalogue.cjs
npm test
```

Use `--asset <id>` no Blender para regenerar um modelo e suas variantes. Para atualizar apenas um subconjunto, envie os novos GLBs a uma pasta temporária, otimize essa pasta na saída já existente e valide o conjunto completo antes do build. As alterações em ferramentas ou materiais compartilhados invalidam o cache do pacote. O workflow revalida o manifesto e o digest antes de consumir o checkpoint e confere os bytes empacotados no APK do mesmo SHA.

## Módulos

| Módulo | Implementação |
|---|---|
| Arquitetura e objetos | `produce.py` produz cabana, rancho, saloon, xerife, armazém, torre e feno. Pivô no centro do lote, Z vertical no Blender, geometria com acabamento e grupos por material. |
| Materiais e texturas | `textures.py` cria atlas de cor sRGB e normais tangentes lineares. Rugosidade e metalicidade seguem o modelo glTF; vidro tem emissivo, folhagem usa máscara de cobertura. |
| Vegetação | Algodoeiro com raízes, ramos orgânicos e cartões de folhas recortadas. Histerese para troca com o LOD, vento coerente com o clima e capim em thin instances. |
| Otimização | União das superfícies, variantes de baixo custo com menos geometria e texturas, weld, dedup, prune, quantização e Meshoptimizer. A descodificação usa um arquivo local. |
| Visual Engine | `visual-engine.js` importa e reaproveita a geometria, gerencia LODs e luz emissiva, gera relevo visual do solo e aplica normal de correnteza à água. A simulação mantém sua malha de lotes. |
| Animação, NPCs e animais | O laboratório usa moradores, equipamento industrial e carroça de frete funcionais da simulação 0.1.16. Novos rigs, clipes e modelos de animais ainda aguardam produção. |
| Miniaturas | `tests/bake-catalogue.cjs` captura o próprio Babylon.js e remove o fundo das miniaturas. As miniaturas experimentais têm namespace próprio. |
| Validação e benchmark | `validate.cjs` confere GLB, geometria, materiais, texturas embutidas, limite de peso e hashes. `tests/graphics.cjs` roda distrito, frete, seleção e isolamento de save, com capturas e comparação GLB/procedural. |

## Materiais e licenças

As fontes de geometria, nomes de placas e texturas incluídas são originais do projeto EFG. `library.json` declara a procedência. O manifesto gerado lista os materiais e imagens efetivamente usados por modelo, formatos, dimensões, triângulos, bytes e SHA-256. Madeira escura, envelhecida e pintada, telha de cedro, ferro oxidado, cobre, arenito, tijolo, vidro, palha, casca e folhagem integram esta rodada. Tecidos, couro, bronze, ferro fundido, feno adicional, terra molhada e grama PBR completa ainda não constam da biblioteca de GLBs; o distrito tem solo e capim produzidos pelo Visual Engine.

Babylon.js e o carregador glTF usam Apache 2.0. Meshoptimizer usa MIT. As licenças distribuídas acompanham o pacote em `graphics/THIRD_PARTY_NOTICES.txt`. Blender é uma ferramenta externa de produção, sob GPL; seu executável não integra o APK. Nenhuma textura de catálogo externo integra este pacote. Poly Haven e ambientCG são fontes a avaliar pela licença do item e pela procedência antes de importar. [Poly Haven](https://polyhaven.com/license) · [ambientCG](https://docs.ambientcg.com/license/)

Para normalizar um GLB externo (inclusive saída de Tripo), forneça um JSON de procedência com `author`, `source`, `license`, `sha256` e `approvedBy`. O importador verifica o digest, calcula escala e pivô e gera UVs ausentes. O resultado experimental é revisado antes de ser cadastrado no manifesto. Textura, autoria e nomes de marcas devem ser conferidos individualmente. Não há cadastro em serviços pagos nem transferência automática de arte entre projetos.

```bash
blender -b --python-exit-code 1 --python graphics-lab/import-external.py -- \
  --input original.glb --receipt origem.json --output lote.glb --width .92
```

## Limites desta rodada

KTX2/Basis, baking avançado de mapas, efeitos de lente, reflexos de cena, personagens articulados, animais GLB, controles granulares e biblioteca arquitetônica completa permanecem pendentes. Sombras, filtragem, resolução adaptativa, exposição, contraste e saturação reaproveitam as opções do jogo. Troca de LOD leva perfil e distância em conta. Os dados de Chromium com SwiftShader representam renderização por software e não qualificam metas de FPS ou RAM Android. A versão experimental aguarda aprovação visual e teste físico para entrar no RC.
