# FL3D Sign Maker

Ferramenta de produção da **FL3D Studio** para transformar um texto personalizado (como `@FL3DSignMaker`, `João`, `Açúcar` ou `coração`) em um letreiro 3D paramétrico com três camadas alinhadas, pronto para impressão colorida no **Bambu Studio**.

Funciona **100% offline** depois de instalar as dependências locais e compilar: não usa internet, fontes externas, CDNs ou modelagem manual em CAD.

## O que o aplicativo faz

- Recebe o texto do cliente e permite escolher uma fonte arredondada incluída (`Poppins` ou `Varela Round`), adicionar arquivos `.ttf`/`.otf` do computador (com salvamento local em IndexedDB) ou listar fontes instaladas no PC quando o navegador permitir (`window.queryLocalFonts`).
- Gera automaticamente três camadas 2,5D empilhadas:
  1. **Base** (`01-base.stl`): contorno arredondado externo que sustenta todo o letreiro como peça única.
  2. **Contorno** (`02-contorno.stl`): borda arredondada ao redor das letras.
  3. **Texto** (`03-texto.stl`): letras em alto-relevo com preservação correta de furos internos (`o`, `a`, `e`, `@`, `ç`, `ã`) e partes como o pingo do `i` e acentos.
- Mantém a largura total escolhida com precisão na base, calculando a altura proporcionalmente sem deformar a fonte.
- Exibe prévia 3D interativa (girar, aproximar, afastar e alternar entre modo `3D` e `Frontal`).
- Exporta de três formas, usando exatamente a mesma geometria:
  - **Pacote completo (`.zip`)**: 1 arquivo `.3mf` completo (com objetos `01-base`, `02-contorno`, `03-texto` e cores da prévia), os 3 arquivos `.stl` separados e `LEIA-ME.txt`.
  - **Arquivos `.stl` separados**: 3 arquivos binários em mm na mesma origem `(0, 0, 0)`.
  - **Somente `.3mf`**: 1 arquivo único colorido para abrir direto no Bambu Studio.

## Requisitos

- **Node.js** `24.x` (compatível com `>=22.0.0 <25.0.0`, conforme `.nvmrc` e `package.json`) e **npm** `>=10.0.0`.
- **Nenhuma instalação global** é necessária ou utilizada.

## Como abrir e usar

1. Instale as dependências locais na pasta do projeto:

```bash
npm install
```

2. Inicie o servidor local de desenvolvimento:

```bash
npm run dev
```

3. Abra o endereço exibido no terminal (por padrão `http://localhost:5173`).
4. Digite o texto do cliente, ajuste a largura total em milímetros e as espessuras se desejar.
5. Confira a prévia 3D e clique em **Exportar arquivos para impressão**.

Os arquivos baixados virão nomeados com o texto sanitizado, por exemplo para `@FL3DSignMaker`:

- Pacote completo: `fl3dsignmaker-pacote-completo.zip` (contendo `fl3dsignmaker.3mf`, `fl3dsignmaker-01-base.stl`, `fl3dsignmaker-02-contorno.stl`, `fl3dsignmaker-03-texto.stl` e `LEIA-ME.txt`)
- STL separados: `fl3dsignmaker-01-base.stl`, `fl3dsignmaker-02-contorno.stl` e `fl3dsignmaker-03-texto.stl`
- Somente 3MF: `fl3dsignmaker.3mf`

## Comandos principais

| Comando | Função |
| --- | --- |
| `npm run dev` | Sobe o aplicativo em modo de desenvolvimento local |
| `npm run build` | Verifica tipos e gera a versão offline em `dist/` |
| `npm run preview` | Serve a versão compilada de `dist/` localmente |
| `npm run test` | Executa todos os testes automatizados com Vitest |
| `npm run verificar-tipos` | Roda `tsc --noEmit` em modo estrito |
| `npm run lint` | Roda o ESLint no código-fonte |
| `npm run gerar-amostras` | Gera STL de exemplo em `amostras/` |

## Documentação adicional

- [Como usar (guia do operador)](docs/como-usar.md)
- [Como desenvolver e testar](docs/como-desenvolver.md)
- [Arquitetura do sistema](docs/arquitetura.md)
- [Decisões técnicas e próximos passos](docs/decisoes.md)
