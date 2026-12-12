# Arquitetura do FL3D Sign Maker

O sistema separa claramente interface, domínio/validação, leitura de fontes, geometria computacional 2,5D, prévia 3D e exportação STL. A prévia Three.js e a exportação STL consomem exatamente a mesma `Malha3D` gerada pelo motor geométrico, evitando qualquer divergência visual.

## Fluxo de processamento

```text
Texto + Fonte (.ttf/.otf)
  └─> src/fonte/texto-para-poligonos.ts (OpenType.js + achatamento Bézier)
        └─> src/geometria/gerar-camadas.ts
              ├─ união por glifo e do texto completo (Clipper2 WASM, NonZero)
              ├─ ajuste iterativo de escala uniforme até base.largura == larguraTotalMm
              ├─ deslocarPoligonos(texto, distanciaContornoMm) -> contorno
              ├─ deslocarPoligonos(contorno, distanciaBaseMm) -> base
              ├─ centralização XY na origem (0, 0) da base
              └─> src/geometria/extrudar-camada.ts + triangular.ts (Earcut)
                    ├─ base:     Z = [0, espessuraBaseMm]
                    ├─ contorno: Z = [espessuraBaseMm, +espessuraContornoMm]
                    └─ texto:    Z = [espessuraBaseMm+Contorno, +espessuraTextoMm]
                          ├─> src/previa/cena-3d.ts (Three.js BufferGeometry)
                          ├─> src/exportacao/exportar-stl.ts (STL binário em mm)
                          ├─> src/exportacao/exportar-3mf.ts (3MF com 3 objetos coloridos em mm)
                          └─> src/exportacao/exportar-zip.ts (ZIP com 3MF + 3 STLs + LEIA-ME.txt)
```

## Responsabilidades das pastas

- `public/fontes/`: arquivos `.ttf` livres e suas respectivas licenças (`OFL.txt`), servidos localmente sem internet.
- `src/configuracao/`: valores iniciais, lista de fontes embutidas, limites operacionais e tolerâncias geométricas (`valores-iniciais.ts`).
- `src/dominio/`: contratos de tipos (`tipos.ts`) e regras de validação em português (`validar-parametros.ts`).
- `src/fonte/`: carregamento offline de fontes locais/personalizadas (`carregar-fonte.ts`), validação de extensão/assinatura e caracteres (`validar-arquivo-fonte.ts`), persistência local no navegador via IndexedDB (`armazenamento-fontes.ts`), acesso opcional às fontes instaladas do PC com permissão (`fontes-pc.ts`) e conversão de glifos com kerning e achatamento de curvas Bézier em anéis 2D (`texto-para-poligonos.ts`).
- `src/geometria/`:
  - `clipper.ts`: inicialização única do WebAssembly `clipper2-wasm`, limpeza de vértices próximos e extração hierárquica de polígonos com furos via `PolyPathD`.
  - `deslocar-poligonos.ts`: união booleana e deslocamento externo arredondado (`JoinType.Round`).
  - `triangular.ts`: triangulação de polígonos com furos usando Earcut, garantindo sentido anti-horário.
  - `extrudar-camada.ts`: geração de tampo, fundo e paredes laterais fechadas em `Float32Array`.
  - `gerar-camadas.ts`: orquestração da escala exata, centralização na origem e empilhamento em Z.
- `src/exportacao/`: sanitização de nomes de arquivo (`nome-arquivo.ts`), gravação do formato STL binário little-endian (`exportar-stl.ts`), empacotamento `.3mf` (`exportar-3mf.ts`) e geração do pacote completo `.zip` via `JSZip` (`exportar-zip.ts`).
- `src/previa/`: cena Three.js isolada com `OrbitControls`, iluminação de estúdio e alternância de câmera (`cena-3d.ts`).
- `src/interface/` e `src/estilos/`: controles do formulário (`controles.ts`), painel de avisos/erros (`mensagens.ts`) e tema claro com destaque lilás (`principal.css`).
- `src/principal.ts`: coordenação de estado da interface com re-renderização e atualização automática.
- `scripts/` e `testes/`: gerador de amostras STL (`gerar-amostras.ts`) e suíte Vitest.
