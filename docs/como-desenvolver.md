# Como desenvolver

Este projeto foi configurado para rodar de forma **totalmente isolada na pasta local**, sem instalar pacotes ou ferramentas globais no computador.

## Pré-requisitos no sistema

- **Node.js** `24.18.0` (ou qualquer versão `>=22.0.0 <25.0.0`, registrada em `.nvmrc` e `package.json`).
- **npm** `>=10.0.0`.

## Instalação local

Na raiz do projeto, execute apenas:

```bash
npm install
```

Todas as bibliotecas (incluindo TypeScript, Vite, Vitest, ESLint, Prettier, Three.js, OpenType.js, Clipper2 WASM e Earcut) ficam apenas dentro de `node_modules/`. Se você apagar `node_modules/` e rodar `npm install` novamente, todo o ambiente é reconstruído pelo `package-lock.json`.

## Scripts disponíveis

| Comando | Descrição |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento do Vite com recarga rápida |
| `npm run verificar-tipos` | Executa `tsc --noEmit` com `strict: true` |
| `npm run lint` | Executa `eslint .` (incluindo proibição de `any`) |
| `npm run formatar` | Formata código e HTML/CSS com Prettier |
| `npm run verificar-formatacao` | Apenas verifica se há arquivos fora do padrão do Prettier |
| `npm run test` | Executa a suíte de testes automatizados com Vitest |
| `npm run gerar-amostras` | Gera arquivos STL de amostra em `amostras/` via `tsx` |
| `npm run build` | Valida tipos e gera a build de produção offline em `dist/` |
| `npm run preview` | Sobe um servidor local servindo o conteúdo compilado de `dist/` |

## Fluxo recomendado antes de fechar uma alteração

1. `npm run verificar-tipos`
2. `npm run lint`
3. `npm run test`
4. `npm run gerar-amostras`
5. `npm run build`

## Estrutura de testes

Os testes automatizados ficam em `testes/`:

- `testes/validacao.test.ts`: texto vazio, limites numéricos, aviso de espessura fina e caractere não suportado.
- `testes/geometria.test.ts`: geração das três camadas, precisão de largura (tolerância `<= 0,1 mm`), crescimento de contorno/base, empilhamento em Z, preservação de furos (`o`, `@`), acentuação e cedilha (`João`, `Açúcar`, `coração`), partes desconectadas (`i`) e verificação topológica de malha fechada (2-manifold e volume positivo).
- `testes/exportacao-stl.test.ts`: sanitização de nomes de arquivo e validação byte a byte do STL binário exportado.
- `testes/exportacao-zip-3mf.test.ts`: abertura e integridade do pacote `.zip`, validação dos objetos `01-base`, `02-contorno` e `03-texto` no `.3mf`, dimensões dos `.stl` internos e `LEIA-ME.txt`.
- `testes/fontes-adicionais.test.ts`: validação de `.ttf` e `.otf` (assinatura binária e leitura OpenType), recusa de arquivos inválidos/caracteres faltantes, persistência/remoção em IndexedDB (`fake-indexeddb`) e tratamento da Local Font Access API (`window.queryLocalFonts`).
