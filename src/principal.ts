import './estilos/principal.css';
import type { Font } from 'opentype.js';
import { VALORES_INICIAIS } from './configuracao/valores-iniciais';
import type { MensagemValidacao, ParametrosLetreiro, ResultadoLetreiro } from './dominio/tipos';
import { validarParametros } from './dominio/validar-parametros';
import { baixarArquivo3mf } from './exportacao/exportar-3mf';
import { baixarArquivosStl } from './exportacao/exportar-stl';
import { baixarPacoteZip } from './exportacao/exportar-zip';
import {
  limparFontesSalvas,
  listarFontesSalvas,
  obterUltimaFonteSelecionada,
  removerFonteSalva,
  salvarFonteLocal,
  salvarUltimaFonteSelecionada,
} from './fonte/armazenamento-fontes';
import { buscarFonteEmbutida, carregarFonteEmbutida } from './fonte/carregar-fonte';
import {
  carregarDadosFonteInstalada,
  type DadosFonteLocal,
  listarFontesInstaladasNoPc,
  MENSAGEM_FONTES_PC_INDISPONIVEL,
  suportaFontesInstaladasNoPc,
} from './fonte/fontes-pc';
import { ErroCaractereNaoSuportado } from './fonte/texto-para-poligonos';
import {
  validarECarregarFonte,
  verificarCaracteresFaltantesNaFonte,
} from './fonte/validar-arquivo-fonte';
import { gerarLetreiro } from './geometria/gerar-camadas';
import { inicializarControles } from './interface/controles';
import { renderizarMensagens } from './interface/mensagens';
import { CenaPrevia3D } from './previa/cena-3d';

const fontesPersonalizadas = new Map<string, Font>();
let ultimoResultado: ResultadoLetreiro | null = null;
let ultimosParametros: ParametrosLetreiro = { ...VALORES_INICIAIS };
let sequenciaGeracao = 0;

function formatarMedida(valor: number): string {
  const arredondado = Math.round(valor * 10) / 10;
  return Number.isInteger(arredondado) ? String(arredondado) : arredondado.toFixed(1);
}

async function obterFonteSelecionada(fonteId: string): Promise<Font> {
  const personalizada = fontesPersonalizadas.get(fonteId);
  if (personalizada) {
    return personalizada;
  }
  return carregarFonteEmbutida(fonteId);
}

function inicializarModalAjuda(): void {
  const botaoAjuda = document.getElementById('botao-ajuda');
  const modal = document.getElementById('modal-ajuda');
  const botaoFechar = document.getElementById('fechar-ajuda');

  if (!botaoAjuda || !modal || !botaoFechar) return;

  botaoAjuda.addEventListener('click', () => {
    modal.hidden = false;
  });

  botaoFechar.addEventListener('click', () => {
    modal.hidden = true;
  });

  modal.addEventListener('click', (evento) => {
    if (evento.target === modal) {
      modal.hidden = true;
    }
  });
}

function iniciarAplicacao(): void {
  const containerPrevia = document.getElementById('area-previa-3d');
  const areaMensagens = document.getElementById('area-mensagens');
  const resumoDimensoes = document.getElementById('resumo-dimensoes');
  const botaoExportar = document.getElementById('botao-exportar') as HTMLButtonElement | null;
  const botaoExportarZip = document.getElementById(
    'botao-exportar-zip',
  ) as HTMLButtonElement | null;
  const botaoExportar3mf = document.getElementById(
    'botao-exportar-3mf',
  ) as HTMLButtonElement | null;
  const botaoReiniciar = document.getElementById('botao-reiniciar-camera');
  const botaoModo = document.getElementById('botao-modo-camera');

  const modalFontesPc = document.getElementById('modal-fontes-pc');
  const botaoFecharFontesPc = document.getElementById('fechar-fontes-pc');
  const campoBuscaFontePc = document.getElementById('busca-fonte-pc') as HTMLInputElement | null;
  const contadorFontesPc = document.getElementById('contador-fontes-pc');
  const listaFontesPc = document.getElementById('lista-fontes-pc');

  if (!containerPrevia || !areaMensagens || !resumoDimensoes || !botaoExportar) {
    return;
  }

  inicializarModalAjuda();

  const definirBotoesExportacao = (desabilitado: boolean) => {
    botaoExportar.disabled = desabilitado;
    if (botaoExportarZip) botaoExportarZip.disabled = desabilitado;
    if (botaoExportar3mf) botaoExportar3mf.disabled = desabilitado;
  };

  const cena3d = new CenaPrevia3D(containerPrevia, {
    base: VALORES_INICIAIS.corBase,
    contorno: VALORES_INICIAIS.corContorno,
    texto: VALORES_INICIAIS.corTexto,
  });

  botaoReiniciar?.addEventListener('click', () => cena3d.reiniciarCamera());
  botaoModo?.addEventListener('click', () => {
    const modo = cena3d.alternarModoCamera();
    botaoModo.textContent = modo === '3d' ? 'Modo: 3D' : 'Modo: Frontal';
  });

  const atualizarLetreiro = async (
    parametros: ParametrosLetreiro,
    reposicionarCamera = false,
    avisosExtras: MensagemValidacao[] = [],
  ): Promise<void> => {
    ultimosParametros = parametros;
    cena3d.atualizarCores({
      base: parametros.corBase,
      contorno: parametros.corContorno,
      texto: parametros.corTexto,
    });

    const validacao = validarParametros(parametros);
    if (!validacao.valido) {
      controles.definirCampoComErro(validacao.erros[0]?.campo);
      renderizarMensagens(areaMensagens, [...avisosExtras, ...validacao.erros]);
      definirBotoesExportacao(true);
      ultimoResultado = null;
      return;
    }

    controles.definirCampoComErro(undefined);
    const idAtual = ++sequenciaGeracao;

    try {
      const fonte = await obterFonteSelecionada(parametros.fonteId);
      const resultado = await gerarLetreiro(fonte, parametros);

      if (idAtual !== sequenciaGeracao) {
        return;
      }

      ultimoResultado = resultado;
      cena3d.atualizarModelo(resultado, reposicionarCamera);
      renderizarMensagens(areaMensagens, [...avisosExtras, ...resultado.avisos]);
      definirBotoesExportacao(false);

      resumoDimensoes.textContent =
        `Tamanho final: ${formatarMedida(resultado.dimensoesFinais.larguraMm)} × ` +
        `${formatarMedida(resultado.dimensoesFinais.alturaMm)} mm • ` +
        `Espessura total: ${formatarMedida(resultado.dimensoesFinais.espessuraTotalMm)} mm`;
    } catch (erro) {
      if (idAtual !== sequenciaGeracao) {
        return;
      }
      ultimoResultado = null;
      definirBotoesExportacao(true);

      if (erro instanceof ErroCaractereNaoSuportado) {
        controles.definirCampoComErro('texto');
      }

      const mensagemErro: MensagemValidacao = {
        codigo: 'ERRO_GERACAO',
        severidade: 'erro',
        mensagem:
          erro instanceof Error ? erro.message : 'Ocorreu um erro inesperado ao gerar o letreiro.',
      };
      renderizarMensagens(areaMensagens, [...avisosExtras, mensagemErro]);
      console.error('Erro ao gerar letreiro:', erro);
    }
  };

  const registrarFonteAdicionada = async (
    fonte: Font,
    nomeReal: string,
    buffer: ArrayBuffer,
    origem: 'arquivo' | 'pc',
  ): Promise<void> => {
    const idPersonalizado = `custom-${origem}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    fontesPersonalizadas.set(idPersonalizado, fonte);

    try {
      await salvarFonteLocal({
        id: idPersonalizado,
        nome: nomeReal,
        origem,
        tamanhoBytes: buffer.byteLength,
        buffer: buffer.slice(0),
        adicionadaEm: Date.now(),
      });
      await salvarUltimaFonteSelecionada(idPersonalizado);
    } catch (erro) {
      console.warn('Não foi possível salvar a fonte no IndexedDB:', erro);
    }

    controles.adicionarFontePersonalizadaOpcao(idPersonalizado, nomeReal, true);

    const parametrosAtuais = controles.obterParametros();
    const faltantes = verificarCaracteresFaltantesNaFonte(fonte, parametrosAtuais.texto);
    if (faltantes.length > 0) {
      // Atualiza deixando o fluxo padrão exibir exatamente qual caractere falta, sem gerar geometria quebrada.
      await atualizarLetreiro(parametrosAtuais, false);
      return;
    }

    await atualizarLetreiro(parametrosAtuais, false, [
      {
        codigo: 'FONTE_ADICIONADA',
        severidade: 'info',
        mensagem: `Fonte "${nomeReal}" adicionada e aplicada ao letreiro.`,
      },
    ]);
  };

  let fontesPcEmMemoria: DadosFonteLocal[] = [];

  const renderizarListaFontesPc = (filtro: string) => {
    if (!listaFontesPc) return;
    listaFontesPc.innerHTML = '';
    const termo = filtro.trim().toLowerCase();
    const filtradas = fontesPcEmMemoria.filter((f) =>
      `${f.family} ${f.fullName} ${f.style}`.toLowerCase().includes(termo),
    );

    if (contadorFontesPc) {
      contadorFontesPc.textContent = termo
        ? `${filtradas.length} de ${fontesPcEmMemoria.length} fontes encontradas`
        : `${fontesPcEmMemoria.length} fontes instaladas encontradas`;
    }

    if (filtradas.length === 0) {
      const vazio = document.createElement('div');
      vazio.className = 'texto-apoio-fonte';
      vazio.textContent = 'Nenhuma fonte instalada encontrada para essa busca.';
      listaFontesPc.appendChild(vazio);
      return;
    }

    const fragmento = document.createDocumentFragment();
    for (const item of filtradas) {
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'item-fonte-pc';

      const nomeSpan = document.createElement('span');
      nomeSpan.textContent = item.fullName || item.family;

      const estiloSpan = document.createElement('span');
      estiloSpan.className = 'item-fonte-pc-estilo';
      estiloSpan.textContent = item.style || '';

      botao.appendChild(nomeSpan);
      botao.appendChild(estiloSpan);
      botao.addEventListener('click', async () => {
        try {
          const { buffer, fonte, nomeReal } = await carregarDadosFonteInstalada(item);
          if (modalFontesPc) modalFontesPc.hidden = true;
          await registrarFonteAdicionada(fonte, nomeReal, buffer, 'pc');
        } catch (erro) {
          if (modalFontesPc) modalFontesPc.hidden = true;
          renderizarMensagens(areaMensagens, [
            {
              codigo: 'ERRO_FONTE_PC',
              severidade: 'erro',
              mensagem:
                erro instanceof Error
                  ? erro.message
                  : 'Não foi possível ler os dados dessa fonte instalada.',
            },
          ]);
        }
      });

      fragmento.appendChild(botao);
    }
    listaFontesPc.appendChild(fragmento);
  };

  botaoFecharFontesPc?.addEventListener('click', () => {
    if (modalFontesPc) modalFontesPc.hidden = true;
  });
  modalFontesPc?.addEventListener('click', (evento) => {
    if (evento.target === modalFontesPc && modalFontesPc) {
      modalFontesPc.hidden = true;
    }
  });
  campoBuscaFontePc?.addEventListener('input', () => {
    renderizarListaFontesPc(campoBuscaFontePc.value);
  });

  const controles = inicializarControles(VALORES_INICIAIS, {
    aoAlterarParametros: (parametros) => {
      if (parametros.fonteId !== ultimosParametros.fonteId) {
        void salvarUltimaFonteSelecionada(parametros.fonteId).catch((erro) =>
          console.warn('Não foi possível salvar a preferência de fonte:', erro),
        );
      }

      const mudouApenasCores =
        ultimoResultado !== null &&
        parametros.texto === ultimosParametros.texto &&
        parametros.fonteId === ultimosParametros.fonteId &&
        parametros.larguraTotalMm === ultimosParametros.larguraTotalMm &&
        parametros.distanciaContornoMm === ultimosParametros.distanciaContornoMm &&
        parametros.distanciaBaseMm === ultimosParametros.distanciaBaseMm &&
        parametros.espessuraBaseMm === ultimosParametros.espessuraBaseMm &&
        parametros.espessuraContornoMm === ultimosParametros.espessuraContornoMm &&
        parametros.espessuraTextoMm === ultimosParametros.espessuraTextoMm &&
        parametros.espacamentoLetras === ultimosParametros.espacamentoLetras;

      if (mudouApenasCores) {
        ultimosParametros = parametros;
        cena3d.atualizarCores({
          base: parametros.corBase,
          contorno: parametros.corContorno,
          texto: parametros.corTexto,
        });
        return;
      }

      void atualizarLetreiro(parametros, false);
    },
    aoCarregarFontePersonalizada: async (arquivo) => {
      try {
        const buffer = await arquivo.arrayBuffer();
        const { fonte, nomeReal } = validarECarregarFonte(buffer, arquivo.name, true);
        await registrarFonteAdicionada(fonte, nomeReal, buffer, 'arquivo');
      } catch (erro) {
        renderizarMensagens(areaMensagens, [
          {
            codigo: 'ERRO_FONTE_PERSONALIZADA',
            severidade: 'erro',
            mensagem:
              erro instanceof Error
                ? erro.message
                : 'Não foi possível carregar o arquivo de fonte.',
          },
        ]);
      }
    },
    aoSolicitarFontesPc: async () => {
      try {
        fontesPcEmMemoria = await listarFontesInstaladasNoPc();
        if (campoBuscaFontePc) campoBuscaFontePc.value = '';
        renderizarListaFontesPc('');
        if (modalFontesPc) modalFontesPc.hidden = false;
      } catch (erro) {
        renderizarMensagens(areaMensagens, [
          {
            codigo: 'FONTES_PC_INDISPONIVEL',
            severidade: 'aviso',
            mensagem: erro instanceof Error ? erro.message : MENSAGEM_FONTES_PC_INDISPONIVEL,
          },
        ]);
      }
    },
    aoRemoverFontePersonalizada: async (fonteId) => {
      fontesPersonalizadas.delete(fonteId);
      controles.removerOpcaoFonte(fonteId);
      try {
        await removerFonteSalva(fonteId);
        await salvarUltimaFonteSelecionada(controles.obterParametros().fonteId);
      } catch (erro) {
        console.warn('Não foi possível remover a fonte do IndexedDB:', erro);
      }
      await atualizarLetreiro(controles.obterParametros(), false, [
        {
          codigo: 'FONTE_REMOVIDA',
          severidade: 'info',
          mensagem: 'Fonte removida com sucesso.',
        },
      ]);
    },
    aoLimparFontesPersonalizadas: async () => {
      const confirmou = window.confirm(
        'Deseja apagar todas as fontes adicionadas do armazenamento local deste navegador?',
      );
      if (!confirmou) return;

      fontesPersonalizadas.clear();
      controles.limparOpcoesFontesPersonalizadas();
      try {
        await limparFontesSalvas();
      } catch (erro) {
        console.warn('Não foi possível limpar fontes no IndexedDB:', erro);
      }
      await atualizarLetreiro(controles.obterParametros(), false, [
        {
          codigo: 'FONTES_LIMPAS',
          severidade: 'info',
          mensagem: 'Todas as fontes adicionadas foram removidas.',
        },
      ]);
    },
  });

  controles.definirDisponibilidadeFontesPc(suportaFontesInstaladasNoPc());

  botaoExportar.addEventListener('click', async () => {
    if (!ultimoResultado) return;
    definirBotoesExportacao(true);
    try {
      const arquivos = await baixarArquivosStl(ultimoResultado, ultimosParametros.texto);
      renderizarMensagens(areaMensagens, [
        ...ultimoResultado.avisos,
        {
          codigo: 'EXPORTACAO_CONCLUIDA',
          severidade: 'info',
          mensagem: `Arquivos STL exportados com sucesso: ${arquivos.join(', ')}.`,
        },
      ]);
    } catch (erro) {
      renderizarMensagens(areaMensagens, [
        {
          codigo: 'ERRO_EXPORTACAO',
          severidade: 'erro',
          mensagem: 'Não foi possível exportar os arquivos STL. Tente novamente.',
        },
      ]);
      console.error('Erro na exportação STL:', erro);
    } finally {
      definirBotoesExportacao(ultimoResultado === null);
    }
  });

  botaoExportar3mf?.addEventListener('click', async () => {
    if (!ultimoResultado) return;
    definirBotoesExportacao(true);
    try {
      const nomeArquivo = await baixarArquivo3mf(ultimoResultado, ultimosParametros);
      renderizarMensagens(areaMensagens, [
        ...ultimoResultado.avisos,
        {
          codigo: 'EXPORTACAO_3MF_CONCLUIDA',
          severidade: 'info',
          mensagem: `Arquivo 3MF completo exportado com sucesso: ${nomeArquivo}.`,
        },
      ]);
    } catch (erro) {
      renderizarMensagens(areaMensagens, [
        {
          codigo: 'ERRO_EXPORTACAO_3MF',
          severidade: 'erro',
          mensagem:
            erro instanceof Error
              ? erro.message
              : 'Não foi possível gerar o arquivo 3MF. Tente novamente.',
        },
      ]);
      console.error('Erro na exportação 3MF:', erro);
    } finally {
      definirBotoesExportacao(ultimoResultado === null);
    }
  });

  botaoExportarZip?.addEventListener('click', async () => {
    if (!ultimoResultado) return;
    definirBotoesExportacao(true);
    try {
      const { nomeArquivo, arquivosIncluidos } = await baixarPacoteZip({
        resultado: ultimoResultado,
        parametros: ultimosParametros,
        nomeFonte: controles.obterNomeFonteAtual(),
      });
      renderizarMensagens(areaMensagens, [
        ...ultimoResultado.avisos,
        {
          codigo: 'EXPORTACAO_ZIP_CONCLUIDA',
          severidade: 'info',
          mensagem: `Pacote ZIP "${nomeArquivo}" exportado com ${arquivosIncluidos.length} arquivos: ${arquivosIncluidos.join(', ')}.`,
        },
      ]);
    } catch (erro) {
      renderizarMensagens(areaMensagens, [
        {
          codigo: 'ERRO_EXPORTACAO_ZIP',
          severidade: 'erro',
          mensagem:
            erro instanceof Error
              ? erro.message
              : 'Não foi possível gerar o pacote ZIP completo. Nenhum arquivo incompleto foi baixado.',
        },
      ]);
      console.error('Erro ao exportar pacote ZIP:', erro);
    } finally {
      definirBotoesExportacao(ultimoResultado === null);
    }
  });

  const restaurarFontesEIniciar = async () => {
    const avisosIniciais: MensagemValidacao[] = [];

    try {
      const salvas = await listarFontesSalvas();
      for (const registro of salvas) {
        try {
          const { fonte, nomeReal } = validarECarregarFonte(registro.buffer, registro.nome, false);
          fontesPersonalizadas.set(registro.id, fonte);
          controles.adicionarFontePersonalizadaOpcao(registro.id, nomeReal, false);
        } catch (erro) {
          console.warn(`Fonte salva "${registro.nome}" corrompida, ignorando:`, erro);
          await removerFonteSalva(registro.id).catch(() => undefined);
          avisosIniciais.push({
            codigo: 'FONTE_SALVA_CORROMPIDA',
            severidade: 'aviso',
            mensagem: `A fonte salva "${registro.nome}" estava corrompida e foi ignorada. Voltando para a fonte padrão.`,
          });
        }
      }

      const ultimaFonte = await obterUltimaFonteSelecionada();
      if (
        ultimaFonte &&
        (buscarFonteEmbutida(ultimaFonte) || fontesPersonalizadas.has(ultimaFonte))
      ) {
        controles.selecionarFonte(ultimaFonte);
      } else {
        controles.selecionarFonte(VALORES_INICIAIS.fonteId);
      }
    } catch (erro) {
      console.warn('Não foi possível restaurar fontes locais do navegador:', erro);
    }

    await atualizarLetreiro(controles.obterParametros(), true, avisosIniciais);
  };

  void restaurarFontesEIniciar();
}

document.addEventListener('DOMContentLoaded', iniciarAplicacao);
