# Decisões técnicas, limitações e próximos passos

## 1. Sistema de coordenadas, origem e empilhamento em Z

- **Unidade**: milímetros (`mm`), tanto internamente quanto nos três arquivos STL binários exportados.
- **Origem `(0, 0, 0)`**: fica no **centro horizontal (X) e vertical (Y) da caixa delimitadora da camada base**, com **`Z = 0` na face inferior da base** (apoiada na mesa da impressora).
- **Empilhamento em Z**:
  - `01-base.stl`: de `Z = 0` até `espessuraBaseMm` (padrão `0..3 mm`)
  - `02-contorno.stl`: de `espessuraBaseMm` até `espessuraBaseMm + espessuraContornoMm` (padrão `3..6 mm`)
  - `03-texto.stl`: de `espessuraBaseMm + espessuraContornoMm` até a soma total (padrão `6..10 mm`)
- Como as três camadas sofrem exatamente o mesmo deslocamento `(dx, dy)` na centralização da base, ao importar os três STL juntos no Bambu Studio como objeto composto, eles alinham perfeitamente sem ajuste manual.

## 2. Escala exata pela largura final da base

- A largura configurada pela usuária (`larguraTotalMm`) representa a **largura real da peça final (camada base)**.
- Para não distorcer as letras nem alterar os deslocamentos em milímetros (`distanciaContornoMm` e `distanciaBaseMm`), o motor calcula a escala uniforme do texto descontando `2 * (distanciaContornoMm + distanciaBaseMm)` e executa até 3 iterações de ajuste fino caso o arredondamento dos cantos altere a largura em mais de `0,01 mm`.
- A altura é sempre consequência proporcional do desenho da fonte e dos deslocamentos.

## 3. Tolerâncias geométricas e malha fechada

- **Achatamento de curvas Bézier**: subdivisão adaptativa de De Casteljau para curvas quadráticas (`.ttf`) e cúbicas (`.otf`) com tolerância de `0,0002 * unitsPerEm` (máximo de 10 níveis), mantendo contornos suaves sem facetamento visível.
- **Tolerância de arcos no Clipper2**: `0,02 mm` em `InflatePathsD` com `JoinType.Round` e precisão de `4` casas decimais.
- **Prevenção de triângulos degenerados no STL**: como STL binário usa `Float32`, vértices consecutivos mais próximos que `0,002 mm` são limpos antes da triangulação com Earcut.
- **Normalização de orientação com `PolyPathD`**: cada glifo é unido primeiro com `FillRule.NonZero`, eliminando diferenças de sentido entre fontes TrueType e OpenType/CFF e preservando furos internos e ilhas aninhadas.

## 4. Fontes incluídas e licenças

Foram incluídas duas fontes locais em `public/fontes/`, ambas sob **SIL Open Font License 1.1** (textos integrais em `Poppins-OFL.txt` e `VarelaRound-OFL.txt`):

- **Poppins** (`Poppins-Bold.ttf`): fonte padrão escolhida pela geometria arredondada, ótima espessura de haste para impressão FDM e suporte completo ao português brasileiro (`@`, números, acentos e cedilha).
- **Varela Round** (`VarelaRound-Regular.ttf`): alternativa com cantos ainda mais arredondados.

## 5. Limites operacionais configurados

- **Texto**: 1 a 80 caracteres (sem quebras de linha).
- **Largura total**: `30 mm` a `1000 mm` (garantindo pelo menos `10 mm` livres para o texto após descontar contorno e base).
- **Distância de contorno e base**: `0,5 mm` a `30 mm`.
- **Espessuras**: `0,4 mm` a `50 mm`, com **aviso amarelo** (sem bloquear) abaixo de `1,2 mm` para alertar sobre fragilidade na impressão.
- **Espaçamento entre letras**: fator de `0,7` a `1,6` (`1,0` = espaçamento natural da fonte com kerning).

## 6. Limitações conhecidas da Etapa 1

- **Texto em linha única**: quebras de linha ainda não são suportadas nesta etapa.
- **Base segmentada em palavras com espaço**: quando o texto tem espaços grandes ou ilhas distantes (como o pingo do `i` com contorno/base pequenos), a base pode ficar em mais de uma peça; o aplicativo avisa claramente na tela para aumentar o contorno/base.
- **Arquivos STL separados sem metadados de cor**: o formato STL binário não carrega cor; as cores devem ser atribuídas no Bambu Studio (a prévia serve para visualização).

## 7. Próximos passos recomendados (Etapa 2+)

A arquitetura atual já isola `ParametrosLetreiro`, `gerarLetreiro`, `exportarTresCamadasStl` e `gerar3mf` da interface web, facilitando evoluções futuras sem reescrever o motor geométrico:

1. **Cadastro e histórico de pedidos**: salvar parâmetros em armazenamento local (`IndexedDB`/SQLite), duplicar pedidos e registrar cliente/data.
2. **Geração em lote**: processar uma lista de nomes de clientes e exportar todos os pacotes organizados por pasta.
3. **Suporte a múltiplas linhas e ícones**: permitir segunda linha de texto e combinação com ícones vetoriais SVG simples.
4. **Empacotamento Tauri para Windows**: transformar a build em aplicativo desktop nativo instalável (`.exe`/`.msi`) mantendo todo o motor TypeScript + WebAssembly atual.

## 8. Exportação 3MF, pacote ZIP e fontes locais adicionais

- **Pacote ZIP offline (`JSZip`)**: combina no mesmo download 1 arquivo `.3mf`, os 3 `.stl` separados e um `LEIA-ME.txt` gerado na hora, sempre reutilizando exatamente a mesma `ResultadoLetreiro` da prévia. Se qualquer peça falhar, o ZIP não é baixado.
- **Formato 3MF**: gera `[Content_Types].xml`, `_rels/.rels` e `3D/3dmodel.model` com `unit="millimeter"`, `<basematerials>` com as cores da prévia e 3 objetos separados (`01-base`, `02-contorno`, `03-texto`) alinhados na mesma origem.
- **Fontes baixadas (`.ttf`/`.otf`)**: validadas por extensão, tamanho (`128 B` a `25 MB`), assinatura binária (`00010000`, `true`, `typ1`, `OTTO`) e leitura real no OpenType.js antes de aplicar.
- **Armazenamento local (IndexedDB)**: as fontes adicionadas ficam gravadas apenas no banco `fl3d-sign-maker-fontes` do navegador do operador (nunca enviadas para servidor externo), com restauração automática da lista e da última fonte escolhida, além de remoção individual ou limpeza completa.
- **Fontes instaladas no PC (`window.queryLocalFonts`)**: utilizada apenas quando o navegador disponibiliza a API (navegadores Chromium em contexto seguro como `localhost`) e após clique e permissão da pessoa usuária. Em navegadores sem suporte (como Firefox/Safari) ou se a permissão for negada, o sistema exibe mensagem clara mantendo a adição por arquivo `.ttf`/`.otf`.
