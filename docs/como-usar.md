# Como usar o FL3D Sign Maker

Este guia foi escrito para a operação do dia a dia na **FL3D Studio**, sem necessidade de conhecimento em modelagem 3D ou CAD.

## Passo 1: Abrir o aplicativo

No computador com o projeto já instalado, abra o terminal na pasta do projeto e execute:

```bash
npm run dev
```

Ou, se a versão compilada já estiver pronta, execute `npm run preview`. Depois, abra o endereço mostrado (como `http://localhost:5173`) no navegador.

## Passo 2: Preencher o pedido do cliente

No painel **Controles do Letreiro**, à esquerda:

1. **Texto do letreiro**: digite exatamente o que o cliente pediu (por exemplo `@FL3DSignMaker`).
2. **Fonte**: escolha entre **Poppins** (padrão) e **Varela Round**, clique em **Adicionar fonte do computador** (ou arraste um `.ttf`/`.otf` na área pontilhada), ou clique em **Usar fontes instaladas no PC** quando o navegador oferecer essa opção.
   - As fontes adicionadas ficam salvas localmente no próprio navegador (IndexedDB) para reaparecerem ao reabrir o programa.
   - Você pode remover a fonte selecionada em **Remover fonte** ou apagar todas em **Limpar fontes salvas** (as fontes padrão do projeto nunca são apagadas).
3. **Largura total (mm)**: informe o tamanho horizontal final desejado para a peça (por padrão `200` mm). A altura é calculada automaticamente para não esticar nem achatar as letras.
4. **Distância do contorno (mm)** e **Distância da base (mm)**: controlam a largura da borda branca e da borda traseira ao redor das letras (padrão `3` mm cada).
5. **Espessuras (mm)**: definem a altura de cada camada no eixo Z (padrão: base `3` mm, contorno `3` mm, texto `4` mm, somando `10` mm no total).
6. **Espaçamento entre letras**: ajuste fino para aproximar ou afastar as letras (`1.0` é o espaçamento natural da fonte).
7. **Cores da prévia**: altere as cores apenas para visualizar melhor como ficará o resultado com os filamentos escolhidos (não muda o STL, que não guarda cor).

## Passo 3: Conferir avisos e prévia 3D

- Arraste com o botão esquerdo do mouse na **Prévia 3D** para girar a peça e use a roda do mouse para aproximar ou afastar.
- Use **Modo: 3D** / **Modo: Frontal** para conferir a vista de frente e **Reiniciar câmera** para voltar ao enquadramento inicial.
- Fique atento a avisos abaixo da prévia:
  - **Partes soltas na base**: se aparecer um aviso dizendo que a base ficou dividida (por exemplo por causa de espaço entre palavras ou um pingo do `i` distante), aumente um pouco a **Distância do contorno** ou a **Distância da base** até o aviso sumir.
  - **Espessura fina**: valores abaixo de `1,2 mm` exibem um alerta de fragilidade.
  - **Caractere não suportado**: se a fonte não tiver algum símbolo digitado, o sistema informa exatamente qual caractere precisa ser trocado ou exige outra fonte.

## Passo 4: Exportar (pacote ZIP, 3MF ou STL)

1. Confira na barra inferior o resumo **Tamanho final** e **Espessura total**.
2. Escolha o formato desejado:
   - **Baixar pacote completo (.zip)** *(recomendado para produção)*: baixa um arquivo único `<nome>-pacote-completo.zip` contendo:
     - `1` arquivo `.3mf` completo (com `01-base`, `02-contorno`, `03-texto` já nomeados e com as cores da prévia);
     - `3` arquivos `.stl` separados (`01-base`, `02-contorno`, `03-texto`);
     - `LEIA-ME.txt` com as medidas, cores e data da geração.
   - **Exportar arquivos para impressão**: baixa apenas os 3 arquivos `.stl` separados.
   - **Baixar só .3MF**: baixa apenas o arquivo `<nome>.3mf` completo.

## Passo 5: Diferença entre `.3mf` e `.stl` no Bambu Studio

- **Usando `.3mf`**: abra diretamente o arquivo `.3mf`. Ele carrega as três camadas juntas, alinhadas em milímetros, nomeadas e com as cores da prévia já aplicadas.
- **Usando `.stl` separados**: arraste os **3 arquivos STL juntos** para a mesa do Bambu Studio e, quando perguntar se deseja carregar como **um único objeto com múltiplas partes**, clique em **Sim**. Como compartilham a origem `(0, 0, 0)` e o empilhamento em `Z`, tudo entra encaixado sem ajuste manual.
