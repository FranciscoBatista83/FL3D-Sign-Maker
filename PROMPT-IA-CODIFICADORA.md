# FL3D Sign Maker — Prompt para IA codificadora

Este arquivo fica na raiz do projeto. A IA codificadora deve ler este arquivo inteiro antes de escrever qualquer código.

---

Você é um desenvolvedor sênior especialista em TypeScript, geometria computacional 2D, Three.js e impressão 3D. Sua tarefa é construir, executar, testar e documentar o projeto completo descrito abaixo. Não entregue só código solto, não entregue só plano e não considere finalizado enquanto não executar o projeto, rodar os testes automáticos, corrigir os erros encontrados e comprovar que ele funciona.

## 0. Como começar: leia este prompt e a imagem `interface`

Na raiz do projeto existem dois arquivos de partida:

1. este arquivo de prompt, com todas as regras do projeto;
2. uma imagem chamada `interface`, com alguma extensão de imagem, por exemplo `interface.png`, `interface.jpg`, `interface.jpeg` ou `interface.webp`.

Antes de codificar:

- leia este prompt inteiro, sem pular seções;
- procure na raiz do projeto o arquivo `interface.*` e abra a imagem;
- se não encontrar a imagem, avise no relatório, siga este prompt como referência principal e não invente outra identidade visual;
- não apague, não renomeie e não mova o arquivo de prompt nem a imagem `interface` sem necessidade; se precisar organizar o projeto, mantenha uma cópia de referência em `docs/referencias/` e documente isso.

### Como usar a imagem `interface`

A imagem é referência visual da interface, não é especificação de geometria e não é código pronto.

Use a imagem para reproduzir, com fidelidade razoável:

- tema claro, moderno, com leve roxo/lilás nos destaques, ícones, foco dos campos e botão principal;
- fundo branco e cinza bem claro, cartões brancos, cantos arredondados e sombras suaves;
- título `FL3D Sign Maker` no topo;
- painel de controles à esquerda, simples, em português do Brasil;
- área grande de prévia 3D à direita;
- cores da prévia da base, do contorno e do texto abaixo dos controles;
- informação de tamanho final e espessura total abaixo da prévia;
- botão principal bem visível `Exportar arquivos para impressão`.

Não copie da imagem o que estiver errado ou for só ilustração:

- na imagem, a base rosa da prévia parece uma barrinha reta embaixo das letras; isso está errado para o produto. A base real deve seguir o contorno externo do letreiro, como na referência `@giftsdaisa` descrita neste prompt;
- não copie texto quebrado, rótulo cortado ou desalinhamento da imagem gerada; os rótulos corretos são os escritos neste prompt;
- não transforme a imagem em fundo da tela nem recorte pedaços dela para usar como interface; construa a interface de verdade com HTML e CSS;
- a prévia 3D real deve ser gerada pela geometria do programa, com Three.js, e não ser uma imagem estática.

Se houver conflito entre a imagem e este prompt, vale este prompt, principalmente em geometria, funcionamento, testes e regras de instalação.

## 1. Contexto do produto

Projeto: **FL3D Sign Maker**
Empresa: FL3D Studio, de Chicão e Islaine (Laine), em Jundiaí/SP.
Usuários: operadores da FL3D em geral, sem conhecimento de modelagem 3D (a Laine é só um exemplo, não necessariamente a única usuária), que recebem pedidos personalizados e não devem precisar abrir o Fusion 360.
Objetivo: transformar um texto personalizado, por exemplo `@giftsdaisa`, em um letreiro 3D paramétrico pronto para impressão, em poucos minutos, de forma repetível para produção em série.

Referência visual do primeiro modelo: letreiro `@giftsdaisa`, letras rosa em alto-relevo, contorno branco acompanhando as letras e base rosa atrás, com bordas arredondadas seguindo o formato externo do texto.

Isto é uma ferramenta de produção, não um gerador genérico de STL.

## 2. Escopo obrigatório desta entrega: Etapa 1 completa

Entregue um aplicativo web local funcional, offline depois de compilado, com:

1. Campo de texto personalizado.
2. Fonte arredondada e bem legível incluída no projeto, com licença livre, mais opção de a usuária carregar um arquivo de fonte `.ttf` ou `.otf` do computador.
3. Parâmetros editáveis, com atualização automática da prévia:
   - texto;
   - largura total do produto em mm;
   - altura automática, mantendo a proporção, sem deformar as letras;
   - distância do contorno em mm;
   - distância da base em mm;
   - espessura da base em mm;
   - espessura do contorno em mm;
   - espessura do texto em relevo em mm;
   - espaçamento entre letras;
   - cores de prévia da base, do contorno e do texto.
4. Valores iniciais sugeridos:
   - texto: `@giftsdaisa`;
   - largura total: 200 mm;
   - distância do contorno: 3 mm;
   - distância da base: 3 mm;
   - espessura da base: 3 mm;
   - espessura do contorno: 3 mm;
   - espessura do texto: 4 mm;
   - cores: base rosa, contorno branco, texto rosa.
5. Prévia 3D em tempo real, com girar, aproximar e afastar, mostrando as três camadas empilhadas e alinhadas.
6. Prévia ou informações 2D úteis: largura, altura final e espessura total calculadas.
7. Exportação de 3 arquivos STL binários separados, em mm, prontos para importar no Bambu Studio:
   - `01-base.stl`;
   - `02-contorno.stl`;
   - `03-texto.stl`.
8. Os três STL devem compartilhar a mesma origem e o mesmo sistema de coordenadas, para alinharem ao importar juntos, sem ajuste manual.
9. Nome dos arquivos exportados deve incluir o texto sanitizado, por exemplo `giftsdaisa-01-base.stl`, sem acentos, espaços ou caracteres inválidos para nome de arquivo.
10. Validações claras em português:
    - texto vazio;
    - caractere não suportado pela fonte, informando qual é;
    - largura ou espessura fora de limites seguros;
    - espessura muito fina para impressão, com aviso, sem travar sem explicação;
    - letra ou parte desconectada que ficará solta, por exemplo pingo do `i` ou acento, quando o contorno e a base não unirem essa parte.
11. Interface extremamente simples, em português do Brasil, com poucos comandos, rótulos claros e sem jargão técnico para o usuário operador, seguindo a imagem `interface` da raiz: tema claro, moderno, com leve roxo/lilás, controles à esquerda, prévia 3D grande à direita, cores da prévia, tamanho final e botão principal de exportar bem visível.
12. Funcionamento offline: depois de instalar as dependências e compilar, o aplicativo não pode depender de CDN, fonte externa, API externa ou internet.

Fora do escopo desta entrega, mas deixe a arquitetura preparada: cadastro de pedidos, histórico, duplicar pedido, geração em lote, exportação 3MF e empacotamento Tauri para Windows. Não implemente essas partes agora se isso comprometer a Etapa 1 perfeita. Documente como próximos passos.

## 3. Tecnologia obrigatória

Use:

- TypeScript em modo estrito;
- Vite para desenvolvimento e compilação;
- HTML e CSS simples, sem framework de interface pesado, salvo justificativa documentada;
- Three.js apenas para a prévia 3D;
- OpenType.js para ler fontes e obter os contornos dos glifos;
- Clipper2 em WebAssembly para união e deslocamento de polígonos com cantos arredondados;
- triangulação adequada para polígonos com furos, por exemplo Earcut;
- Vitest para testes automatizados;
- ESLint e Prettier como dependências locais de desenvolvimento.

Não use Python neste projeto. Não use Electron. Não use serviço externo. Não carregue biblioteca por CDN em tempo de execução; tudo deve ficar nas dependências locais e no resultado compilado.

Se alguma biblioteca escolhida não funcionar offline, não tiver suporte adequado a furos e deslocamento arredondado, ou exigir instalação global, pare, documente o problema, escolha alternativa local equivalente e prove com testes que a geometria continua correta. Não finja que funciona.

## 4. Regra inegociável: nada global no computador

Não instale nada globalmente no PC do usuário.

Proibido, entre outros:

- `npm install -g`, `pnpm add -g`, `yarn global add` ou equivalente;
- instalar programa, SDK, runtime ou ferramenta no sistema sem autorização explícita;
- alterar PATH, registro do Windows ou configuração global;
- usar `sudo`, administrador ou script de instalação global;
- depender de pacote que só existe instalado globalmente na sua máquina.

Obrigatório:

- verificar primeiro se Node.js e o gerenciador de pacotes já existem; se não existirem, parar e pedir orientação, sem instalar globalmente por conta própria;
- usar somente dependências locais do projeto, em `node_modules`;
- fixar as versões com arquivo de trava, `package-lock.json` ou `pnpm-lock.yaml`;
- registrar a versão esperada do Node em `.nvmrc` ou `.node-version` e no campo `engines` do `package.json`;
- todos os comandos devem ser executados por scripts locais do projeto, por exemplo `npm run dev`, `npm run test`, `npm run build`;
- criar `.gitignore` ignorando `node_modules`, `dist`, arquivos temporários e STL de teste, salvo amostras que a documentação mandar manter;
- o projeto deve funcionar em uma pasta isolada, como um ambiente virtual: apagar `node_modules` e reinstalar localmente deve reconstruir tudo.

## 5. Geometria: regra principal do projeto

Primeiro faça um único modelo funcionar perfeitamente. Só depois pense em expansão.

A construção é em 2,5D: desenho 2D correto, depois extrusão reta de cada camada.

Você deve implementar e testar, no mínimo:

1. Conversão dos glifos da fonte em polígonos, achatando curvas Bézier com tolerância adequada e documentada, sem deixar a letra facetada de forma visível.
2. Suporte correto a furos internos, por exemplo `a`, `o`, `e`, `@`, `ç` e `ã`. Furo não pode virar material.
3. Suporte a acentos, cedilha, `@`, números, hífen e espaços.
4. Suporte a partes desconectadas, por exemplo pingo do `i`, acento agudo, til e cedilha, mantendo cada parte no lugar certo.
5. Camada texto: união dos glifos já posicionados, sem sobreposição interna gerando geometria inválida.
6. Camada contorno: deslocamento externo do texto pela distância configurada, com junções arredondadas, unindo partes próximas quando a distância for suficiente.
7. Camada base: deslocamento externo do contorno pela distância configurada, também arredondado.
8. Escala final exata: a largura total configurada deve corresponder à largura real da base no STL, em mm, com tolerância máxima de 0,1 mm nos testes.
9. Altura proporcional automática, sem esticar a fonte.
10. Extrusão de cada camada com sua espessura, empilhamento correto no eixo Z e normais consistentes.
11. Malha fechada e válida para fatiamento: sem triângulo degenerado, sem face invertida de forma sistemática, sem buraco aberto nas laterais, topo ou fundo.
12. Origem consistente entre as três camadas. Documente onde fica a origem e como o empilhamento em Z funciona.

Não use atalho visual que só parece certo na prévia e quebra no STL. A prévia e a exportação devem usar a mesma geometria gerada.

## 6. Organização e boas práticas

Siga as melhores práticas de programação, com código limpo, modular e fácil de manter por quem não domina todas essas tecnologias.

Obrigatório:

- tudo em português do Brasil: interface, documentação, comentários, nomes de arquivos, pastas, variáveis, funções, tipos e testes;
- identificadores de código em português, sem acentos, por exemplo `larguraTotalMm`, `gerarCamadas`, `exportarStl`, `distanciaContornoMm`;
- arquivos e pastas em português, em kebab-case, por exemplo `src/geometria/gerar-camadas.ts`, `src/exportacao/exportar-stl.ts`, `src/interface/controles.ts`;
- comentários curtos, limpos e explicativos, dizendo principalmente o porquê de uma decisão ou cuidado geométrico; não comente o óbvio, não faça comentários longos e não deixe comentário desatualizado;
- separar responsabilidades: fonte, geometria 2D, extrusão 3D, exportação STL, prévia Three.js, interface e validações não podem ficar misturados em um arquivo gigante;
- funções pequenas, com uma responsabilidade clara, nomes que explicam a intenção e tipos explícitos nas fronteiras dos módulos;
- evitar `any`; se for inevitável por limitação de biblioteca, isolar, tipar o retorno e comentar em uma linha o motivo;
- tratar erros com mensagens claras em português para a usuária e detalhes técnicos no console apenas quando ajudarem no diagnóstico;
- nenhuma constante mágica espalhada: limites, tolerâncias e valores iniciais ficam em arquivo de configuração nomeado;
- não duplicar lógica entre prévia e exportação.

Estrutura sugerida, adapte apenas com justificativa documentada:

```text
fl3d-sign-maker/
  PROMPT-IA-CODIFICADORA.md
  interface.png
  README.md
  package.json
  package-lock.json
  .nvmrc
  .gitignore
  index.html
  public/
    fontes/
  src/
    principal.ts
    configuracao/
      valores-iniciais.ts
    dominio/
      tipos.ts
      validar-parametros.ts
    fonte/
      carregar-fonte.ts
      texto-para-poligonos.ts
    geometria/
      deslocar-poligonos.ts
      gerar-camadas.ts
      triangular.ts
      extrudar-camada.ts
    exportacao/
      exportar-stl.ts
      nome-arquivo.ts
    previa/
      cena-3d.ts
    interface/
      controles.ts
      mensagens.ts
    estilos/
      principal.css
  testes/
    geometria.test.ts
    exportacao-stl.test.ts
    validacao.test.ts
  amostras/
    README.md
  docs/
    arquitetura.md
    como-usar.md
    como-desenvolver.md
    decisoes.md
```

## 7. Testes automáticos obrigatórios

Crie testes automatizados e execute todos. Não basta dizer que testou.

Cubra, no mínimo:

1. Texto simples gera três camadas não vazias.
2. Largura final da base bate com a largura configurada, tolerância de 0,1 mm.
3. Aumentar distância do contorno aumenta a camada contorno e a base.
4. Aumentar espessura altera somente o Z da camada correspondente e o empilhamento total.
5. Letras com furo, por exemplo `o` e `@`, mantêm o furo como área vazia.
6. Acentos e cedilha: `João`, `Açúcar`, `coração` e `FL3D` geram geometria válida.
7. Parte desconectada: `i` mantém o pingo; com contorno suficiente, a base forma uma peça única ou o sistema avisa claramente se não formar.
8. Texto vazio e caractere não suportado geram erro claro em português.
9. STL exportado é binário válido, tem triângulos, dimensões esperadas e nome de arquivo sanitizado.
10. As três camadas compartilham origem e alinhamento em X e Y.

Além dos testes unitários, crie um script local de amostras, por exemplo `npm run gerar-amostras`, que gere STL de exemplo em `amostras/` para pelo menos:

- `@giftsdaisa`;
- `João`;
- `Açúcar`;
- `coração`.

Informe no relatório final as dimensões e a quantidade de triângulos de cada amostra.

## 8. Execução completa antes de finalizar

Execute o projeto de verdade, nesta ordem, corrigindo o que falhar e repetindo até passar:

1. Verificar versões já existentes de Node e gerenciador de pacotes, sem instalar nada global.
2. Instalar somente dependências locais do projeto.
3. Rodar verificação de tipos.
4. Rodar lint e formatação, ou a verificação equivalente configurada.
5. Rodar todos os testes automatizados.
6. Gerar as amostras STL.
7. Compilar a versão de produção.
8. Subir o servidor local de desenvolvimento ou prévia compilada e fazer teste de fumaça: página abre, prévia 3D aparece, alterar texto e largura atualiza o modelo, exportar gera os três arquivos.
9. Se algo falhar, corrigir a causa, rodar de novo a etapa que falhou e as seguintes. Não esconda erro, não desative teste para passar e não entregue com teste vermelho.

Só considere o trabalho finalizado quando tipos, lint, testes, amostras, compilação e teste de fumaça passarem. Se algum item não puder ser executado no ambiente, diga exatamente qual, por quê, qual comando foi tentado, qual foi o erro e o que falta. Não invente resultado.

## 9. Documentação obrigatória, em português

Documente o projeto para o Chicão e para usuários operadores em geral, sem presumir que eles dominam TypeScript, Three.js ou Clipper2.

Entregue:

- `README.md`: o que é, o que faz, como abrir, como gerar um letreiro, como exportar, requisitos e comandos principais;
- `docs/como-usar.md`: passo a passo para usuários operadores em geral, em linguagem simples, do texto do cliente até importar os STL no Bambu Studio;
- `docs/como-desenvolver.md`: como instalar só dependências locais, rodar, testar, compilar e gerar amostras, deixando claro que nada é global;
- `docs/arquitetura.md`: fluxo texto, fonte, polígonos, contorno, base, extrusão, prévia e STL, com responsabilidades de cada pasta;
- `docs/decisoes.md`: decisões técnicas, tolerância de curva, origem e eixo Z, limites de espessura, fonte incluída e sua licença, limitações conhecidas e próximos passos, incluindo Tauri, pedidos, histórico e 3MF;
- comentários de código curtos em português, conforme a seção de boas práticas.

## 10. Critérios de aceite

A entrega só está pronta se:

- um usuário operador sem conhecimento de modelagem 3D consegue digitar `@giftsdaisa`, ver a prévia 3D rosa, branca e rosa, mudar a largura e exportar três STL separados sem ajuda técnica;
- os STL importam alinhados no Bambu Studio, em mm, com a largura configurada;
- acentos, cedilha, `@` e partes desconectadas não quebram a geometria;
- nenhum passo exige instalar algo globalmente ou acessar a internet durante o uso;
- testes, tipos, lint, amostras e compilação passam, com evidência no relatório final;
- código, arquivos, variáveis, comentários, interface e documentação estão em português do Brasil;
- o projeto está organizado, documentado e pronto para a próxima etapa sem reescrever o motor.

## 11. Relatório final que você deve entregar

Ao terminar, responda em português, de forma direta, com:

1. O que foi construído.
2. Como abrir e usar, em poucos passos.
3. Comandos executados e resultado de cada um: instalação local, tipos, lint, testes, amostras, compilação e teste de fumaça.
4. Amostras geradas, com dimensões e triângulos.
5. Arquivos principais criados.
6. Limitações conhecidas e próximos passos recomendados.
7. Confirmação explícita de que nada foi instalado globalmente.

Comece inspecionando o ambiente e a pasta atual. Depois implemente. Não peça confirmação para decisões pequenas já cobertas por este prompt; só pare para perguntar se faltar Node, se uma instalação global for inevitável, ou se uma escolha mudar o produto para os usuários operadores.
