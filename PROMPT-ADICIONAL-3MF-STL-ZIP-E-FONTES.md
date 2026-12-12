# Prompt adicional — FL3D Sign Maker: pacote ZIP com 3MF e STL + adicionar fontes

Copie tudo abaixo e envie para a IA codificadora que já está trabalhando no projeto.

---

Você já está trabalhando no projeto FL3D Sign Maker, seguindo o arquivo de prompt na raiz do projeto e a imagem `interface`. Agora implemente este acréscimo completo, sem quebrar o que já funciona. Não entregue só plano e não considere finalizado enquanto não executar o projeto, rodar os testes automáticos, corrigir os erros e comprovar que as duas novidades funcionam.

## Regra inegociável: não mude nada que já foi criado e está funcionando

Este acréscimo é somente adição de duas funcionalidades: baixar o pacote ZIP com 3MF e STL juntos, e adicionar fontes do computador ou baixadas em `.ttf` e `.otf`.

Você não tem autorização para refazer, redesenhar, refatorar ou “melhorar” o que já existe e está funcionando.

Proibido, salvo se for estritamente indispensável para ligar uma das duas novidades e você justificar no relatório final:

- mudar a geometria, o cálculo de contorno, base, texto, escala, origem, eixo Z ou espessuras que já funcionam;
- mudar valores iniciais, parâmetros, nomes de campos ou comportamento atual da interface;
- mudar o tema claro com leve roxo, o layout, a posição dos controles, a prévia 3D ou os botões que já existem;
- renomear arquivos, pastas, variáveis, funções ou componentes já criados;
- trocar biblioteca, estrutura do projeto ou forma de exportar 3MF e STL que já funciona;
- apagar, desativar ou enfraquecer teste existente para fazer o novo passar;
- alterar documentação existente além de acrescentar as partes novas.

Obrigatório:

- antes de mexer, rode os testes e a compilação do projeto como ele está e registre que estava passando;
- faça a menor alteração possível, somente nos pontos necessários para adicionar o ZIP e as fontes;
- reutilize a geometria, a exportação 3MF, a exportação STL, a leitura de fonte e os componentes de interface que já existem, em vez de criar caminhos paralelos;
- depois da alteração, rode de novo todos os testes antigos e os novos, a compilação e o teste de fumaça;
- se alguma coisa que funcionava quebrar, reverta a sua alteração naquele ponto e corrija pelo caminho aditivo, sem mudar o comportamento anterior;
- no relatório final, liste exatamente quais arquivos foram criados e quais arquivos existentes foram tocados, e por que cada toque foi indispensável.

Se você achar que precisa mudar algo já funcionando para implementar este acréscimo, pare antes de mudar, explique o motivo, o impacto e a alternativa sem mudança, e aguarde autorização. Sem autorização, não mude.

Tudo continua valendo: nada instalado globalmente no PC, somente dependências locais do projeto, tudo em português do Brasil em interface, documentação, comentários curtos, arquivos, variáveis e funções, boas práticas, funcionamento offline depois de compilado e tema claro moderno com leve roxo/lilás, seguindo a imagem `interface`.

## Acréscimo 1: baixar 3MF e STL juntos, compactados em ZIP

Crie uma opção clara para a pessoa usuária baixar tudo de uma vez e depois escolher qual arquivo usar na produção.

### Interface

- Mantenha o botão principal `Exportar arquivos para impressão` ou ajuste o texto para deixar claro o que ele faz, sem poluir a tela.
- Adicione um botão bem visível, no mesmo padrão visual roxo claro da interface: `Baixar pacote completo (.zip)`.
- Se já existirem botões individuais para 3MF e STL, mantenha-os como opção secundária. O ZIP é um acréscimo, não uma substituição que tire escolha da pessoa usuária.
- Antes de baixar, a interface deve mostrar, de forma simples, o que vai dentro do pacote: 1 arquivo 3MF completo e 3 arquivos STL separados.

### Conteúdo obrigatório do ZIP

Para o texto de exemplo `@FL3DSignMaker`, o pacote deve se chamar, por exemplo, `fl3dsignmaker-pacote-completo.zip` e conter, na raiz do ZIP ou em uma pasta com o nome sanitizado do texto:

- `fl3dsignmaker.3mf` — arquivo completo, com as três camadas como objetos ou componentes separados e selecionáveis, nomeados `01-base`, `02-contorno` e `03-texto`, alinhados, em mm;
- `fl3dsignmaker-01-base.stl`;
- `fl3dsignmaker-02-contorno.stl`;
- `fl3dsignmaker-03-texto.stl`;
- `LEIA-ME.txt` em português, explicando em linguagem simples: use o `.3mf` para abrir tudo junto e alinhado no Bambu Studio, ou use os `.stl` separados se preferir montar ou imprimir camada por camada; informe texto, largura, altura, espessuras, cores da prévia e data de geração.

Regras:

- O 3MF e os STL do ZIP devem vir exatamente da mesma geometria da prévia e dos botões individuais. Nada de gerar uma versão diferente dentro do ZIP.
- Mesma origem, mesmo alinhamento em X e Y, mesmo empilhamento em Z e mesma largura final em mm, com tolerância máxima de 0,1 mm nos testes.
- Nome de arquivo sanitizado, sem acentos, espaços ou caracteres inválidos.
- Use biblioteca local para gerar ZIP no navegador, por exemplo JSZip como dependência local do projeto, ou solução equivalente offline. Nada de CDN e nada global.
- Se a geração de qualquer arquivo falhar, não baixe ZIP incompleto fingindo que está certo. Mostre erro claro em português e registre detalhe técnico no console.
- O download deve funcionar offline, sem enviar texto, fonte ou modelo para servidor externo.

## Acréscimo 2: adicionar fontes do computador e fontes baixadas em TTF e OTF

Crie uma forma simples de a pessoa usuária usar outras fontes além da fonte incluída no projeto, sem precisar de conhecimento técnico.

### Interface

Perto do campo `Fonte`, adicione botões claros, no tema claro com leve roxo:

- `Adicionar fonte do computador`;
- quando o navegador oferecer acesso às fontes instaladas, `Usar fontes instaladas no PC`.

A tela deve permitir:

- escolher um arquivo de fonte baixado, nos formatos `.ttf` e `.otf`;
- arrastar e soltar o arquivo de fonte na área indicada, se isso não complicar a interface;
- ver a fonte adicionada na lista de fontes, com o nome real da fonte quando ele puder ser lido do arquivo;
- selecionar a fonte adicionada e ver a prévia 3D atualizar na hora;
- remover uma fonte adicionada pela pessoa usuária, sem apagar a fonte incluída no projeto;
- entender, em português simples, se um arquivo não for fonte válida ou se a fonte não tiver algum caractere do texto, por exemplo acento, cedilha ou `@`.

### Fontes já existentes no PC

Implemente com cuidado, porque navegador não pode listar todas as fontes do sistema sem permissão:

- Use a Local Font Access API, `window.queryLocalFonts`, somente quando ela existir no navegador e somente depois de a pessoa usuária clicar no botão e conceder permissão.
- Depois da permissão, mostre busca e lista das fontes instaladas encontradas, permita escolher uma, leia os dados da fonte escolhida e use essa fonte na geração do letreiro.
- Se a API não existir, se a permissão for negada ou se o ambiente não permitir, mostre mensagem clara em português, por exemplo: `Este navegador não permitiu listar as fontes instaladas. Você ainda pode adicionar um arquivo .ttf ou .otf baixado.` E mantenha o caminho de adicionar arquivo funcionando.
- Não tente contornar permissão do navegador, não leia pasta de fontes do sistema por fora e não instale nada global para isso.

### Fontes baixadas em TTF e OTF

- Aceite somente `.ttf` e `.otf` neste botão. Se a pessoa escolher outro formato, explique em português quais formatos são aceitos.
- Valide o arquivo antes de usar: tamanho razoável, assinatura e leitura real da fonte com OpenType.js ou biblioteca local equivalente. Arquivo renomeado que não é fonte deve ser recusado com mensagem clara.
- Ao adicionar, confira se a fonte tem os caracteres do texto atual. Se faltar caractere, avise qual falta, sem gerar geometria quebrada.
- Guarde as fontes adicionadas somente no computador da pessoa usuária, por exemplo em IndexedDB, para elas continuarem disponíveis ao fechar e abrir o programa de novo. Não envie fonte para servidor externo.
- Ao reabrir, restaure a lista de fontes adicionadas e a última fonte escolhida, se ela ainda existir. Se a fonte salva estiver corrompida, ignore essa fonte, avise em português e volte para a fonte incluída.
- Permita remover fonte adicionada e limpar esse armazenamento local pela interface, com confirmação simples.
- Mostre um aviso curto e discreto de que a pessoa usuária é responsável por usar fontes com licença adequada para o produto que vai vender. Não transforme isso em texto jurídico longo na tela.
- Fonte adicionada não pode quebrar acentos, cedilha, `@`, furos internos nem partes desconectadas. A geometria continua seguindo todas as regras do prompt principal.

## Testes automáticos obrigatórios deste acréscimo

Adicione e execute testes que comprovem, no mínimo:

1. O ZIP gerado abre, contém o `.3mf`, os três `.stl` e o `LEIA-ME.txt`, com nomes sanitizados.
2. Os arquivos dentro do ZIP têm as dimensões esperadas e a mesma largura configurada, tolerância de 0,1 mm.
3. O 3MF dentro do ZIP contém três objetos ou componentes separados e nomeados `01-base`, `02-contorno` e `03-texto`.
4. Baixar ZIP não altera a prévia nem os parâmetros escolhidos.
5. Adicionar uma fonte `.ttf` válida de teste coloca a fonte na lista, seleciona e atualiza a geometria.
6. Adicionar uma fonte `.otf` válida de teste, ou um substituto de teste equivalente documentado, funciona pelo mesmo caminho.
7. Arquivo inválido, arquivo com extensão errada e fonte sem um caractere do texto geram erro claro em português, sem quebrar o programa.
8. Fonte adicionada é restaurada depois de recarregar o armazenamento local e pode ser removida.
9. Quando `window.queryLocalFonts` não existe ou a permissão é negada, a interface mostra o caminho alternativo de adicionar `.ttf` ou `.otf` e continua funcionando.
10. Nenhum teste depende de internet, CDN ou instalação global.

Use fontes de teste com licença livre já incluídas no projeto ou geradas para teste. Não baixe fonte de site externo durante o teste automatizado.

## Execução e documentação

Depois de implementar:

1. Instale somente dependências locais novas, se forem necessárias, atualizando o arquivo de trava do projeto.
2. Rode verificação de tipos, lint, todos os testes antigos e os novos, geração de amostras, compilação de produção e teste de fumaça abrindo o programa.
3. No teste de fumaça, baixe o pacote ZIP, abra o ZIP, confira o 3MF e os STL, adicione uma fonte `.ttf` ou `.otf`, troque a fonte do letreiro, recarregue a página e confirme que a fonte adicionada continua disponível.
4. Corrija o que falhar e rode de novo. Não desative teste para passar e não entregue com teste vermelho.
5. Atualize `README.md`, `docs/como-usar.md`, `docs/como-desenvolver.md`, `docs/arquitetura.md` e `docs/decisoes.md`, em português, explicando o pacote ZIP, a diferença entre usar 3MF ou STL, como adicionar fonte instalada ou baixada, onde as fontes adicionadas ficam guardadas no computador e como remover.
6. No relatório final, em português, informe o que foi criado, comandos executados e resultados, como testar o ZIP e as fontes, limitações da Local Font Access API e confirmação explícita de que nada foi instalado globalmente.

Só considere este acréscimo finalizado quando o pacote ZIP completo baixar e abrir corretamente, os botões de adicionar fonte funcionarem para `.ttf` e `.otf`, o caminho das fontes instaladas tiver permissão e alternativa clara quando não for possível, e todos os testes passarem.

## Troca autorizada de exemplo: remover `@giftsdaisa`

Esta é a única troca autorizada em algo já criado, além das duas funcionalidades novas. Fora isso, continua valendo a regra de não mudar nada que já está funcionando.

Remova `@giftsdaisa` e qualquer outro exemplo já pronto que apareça para a pessoa usuária no programa, deixando como único exemplo o `@` seguido do nome da ferramenta:

`@FL3DSignMaker`

Aplique essa troca em:

- texto inicial exibido ao abrir o programa;
- campo de texto, prévia 3D e qualquer texto de exemplo na interface;
- nomes de arquivos de exemplo, amostras geradas, `LEIA-ME.txt` de exemplo, README, documentação e capturas ou descrições de uso;
- valores padrão, presets de exemplo e textos de ajuda que hoje mostrem `@giftsdaisa` ou outro nome pronto de cliente.

Regras:

- A imagem `interface` continua sendo só referência de layout, tema claro e leve roxo. Não copie o texto `@giftsdaisa` da imagem para dentro do programa.
- Não deixe `@giftsdaisa` escondido em comentário, teste visível, amostra ou documentação do projeto entregue. Se um teste interno usava esse texto só como texto qualquer, troque por `@FL3DSignMaker`.
- Textos usados somente dentro de testes automatizados para provar acento, cedilha e caracteres especiais, como `João`, `Açúcar` e `coração`, podem continuar nos testes, porque são casos de teste, não exemplo pronto na interface. Eles não devem aparecer como exemplo para a pessoa usuária.
- Essa troca é só do exemplo exibido. Não mude geometria, parâmetros, espessuras, cores padrão, layout, tema, exportação 3MF, STL, ZIP ou fontes por causa dela.
- Depois da troca, rode de novo todos os testes antigos e novos, a compilação e o teste de fumaça, e confira abrindo o programa que o exemplo inicial é `@FL3DSignMaker` e que não restou `@giftsdaisa` na interface nem na documentação entregue.
