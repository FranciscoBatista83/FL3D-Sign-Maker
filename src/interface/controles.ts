import { FONTES_EMBUTIDAS, LIMITES_PARAMETROS } from '../configuracao/valores-iniciais';
import type { ParametrosLetreiro } from '../dominio/tipos';

export interface EventosControles {
  aoAlterarParametros: (parametros: ParametrosLetreiro) => void;
  aoCarregarFontePersonalizada: (arquivo: File) => void;
  aoSolicitarFontesPc?: () => void;
  aoRemoverFontePersonalizada?: (fonteId: string) => void;
  aoLimparFontesPersonalizadas?: () => void;
}

export interface ReferenciasControles {
  obterParametros: () => ParametrosLetreiro;
  obterNomeFonteAtual: () => string;
  adicionarFontePersonalizadaOpcao: (id: string, nome: string, selecionar?: boolean) => void;
  selecionarFonte: (fonteId: string) => void;
  removerOpcaoFonte: (fonteId: string) => void;
  limparOpcoesFontesPersonalizadas: () => void;
  definirDisponibilidadeFontesPc: (suportado: boolean) => void;
  definirCampoComErro: (campo?: keyof ParametrosLetreiro) => void;
}

const NOMES_CORES_CONHECIDAS: Record<string, string> = {
  '#f8b4d1': 'Rosa',
  '#ffffff': 'Branco',
  '#000000': 'Preto',
  '#7c5dfa': 'Lilás',
};

function formatarDescricaoCor(hex: string): string {
  const normalizado = hex.toLowerCase();
  const nome = NOMES_CORES_CONHECIDAS[normalizado];
  const hexMaiusculo = hex.toUpperCase();
  return nome ? `${nome} ${hexMaiusculo}` : hexMaiusculo;
}

function lerNumeroInput(input: HTMLInputElement, padrao: number): number {
  const valor = Number.parseFloat(input.value.replace(',', '.'));
  return Number.isFinite(valor) ? valor : padrao;
}

/**
 * Inicializa os eventos de entrada do painel esquerdo e sincroniza os valores com o estado.
 */
export function inicializarControles(
  valoresIniciais: ParametrosLetreiro,
  eventos: EventosControles,
): ReferenciasControles {
  const campoTexto = document.getElementById('campo-texto') as HTMLInputElement;
  const campoFonte = document.getElementById('campo-fonte') as HTMLSelectElement;
  const botaoCarregarFonte = document.getElementById('botao-carregar-fonte') as HTMLButtonElement;
  const botaoFontesPc = document.getElementById('botao-fontes-pc') as HTMLButtonElement | null;
  const avisoFontesPcIndisponivel = document.getElementById('aviso-fontes-pc-indisponivel');
  const zonaSoltarFonte = document.getElementById('zona-soltar-fonte');
  const acoesFontesSalvas = document.getElementById('acoes-fontes-salvas');
  const botaoRemoverFonte = document.getElementById(
    'botao-remover-fonte',
  ) as HTMLButtonElement | null;
  const botaoLimparFontes = document.getElementById(
    'botao-limpar-fontes',
  ) as HTMLButtonElement | null;
  const inputArquivoFonte = document.getElementById('input-arquivo-fonte') as HTMLInputElement;

  const campoLargura = document.getElementById('campo-largura') as HTMLInputElement;
  const campoDistContorno = document.getElementById('campo-distancia-contorno') as HTMLInputElement;
  const campoDistBase = document.getElementById('campo-distancia-base') as HTMLInputElement;
  const campoEspBase = document.getElementById('campo-espessura-base') as HTMLInputElement;
  const campoEspContorno = document.getElementById('campo-espessura-contorno') as HTMLInputElement;
  const campoEspTexto = document.getElementById('campo-espessura-texto') as HTMLInputElement;
  const campoEspacamento = document.getElementById('campo-espacamento') as HTMLInputElement;
  const valorEspacamento = document.getElementById('valor-espacamento') as HTMLElement;

  const corBase = document.getElementById('cor-base') as HTMLInputElement;
  const corContorno = document.getElementById('cor-contorno') as HTMLInputElement;
  const corTexto = document.getElementById('cor-texto') as HTMLInputElement;
  const textoCorBase = document.getElementById('texto-cor-base') as HTMLElement;
  const textoCorContorno = document.getElementById('texto-cor-contorno') as HTMLElement;
  const textoCorTexto = document.getElementById('texto-cor-texto') as HTMLElement;

  // Popula as fontes locais embutidas.
  campoFonte.innerHTML = '';
  for (const fonte of FONTES_EMBUTIDAS) {
    const opcao = document.createElement('option');
    opcao.value = fonte.id;
    opcao.textContent = fonte.nome;
    campoFonte.appendChild(opcao);
  }

  // Aplica valores e limites iniciais vindos da configuração central.
  campoTexto.value = valoresIniciais.texto;
  campoTexto.maxLength = LIMITES_PARAMETROS.textoMaximoCaracteres;
  campoFonte.value = valoresIniciais.fonteId;
  campoLargura.value = String(valoresIniciais.larguraTotalMm);
  campoDistContorno.value = String(valoresIniciais.distanciaContornoMm);
  campoDistBase.value = String(valoresIniciais.distanciaBaseMm);
  campoEspBase.value = String(valoresIniciais.espessuraBaseMm);
  campoEspContorno.value = String(valoresIniciais.espessuraContornoMm);
  campoEspTexto.value = String(valoresIniciais.espessuraTextoMm);

  campoEspacamento.min = String(LIMITES_PARAMETROS.espacamentoMinimo);
  campoEspacamento.max = String(LIMITES_PARAMETROS.espacamentoMaximo);
  campoEspacamento.step = '0.05';
  campoEspacamento.value = String(valoresIniciais.espacamentoLetras);
  valorEspacamento.textContent = valoresIniciais.espacamentoLetras.toFixed(1);

  corBase.value = valoresIniciais.corBase;
  corContorno.value = valoresIniciais.corContorno;
  corTexto.value = valoresIniciais.corTexto;
  textoCorBase.textContent = formatarDescricaoCor(valoresIniciais.corBase);
  textoCorContorno.textContent = formatarDescricaoCor(valoresIniciais.corContorno);
  textoCorTexto.textContent = formatarDescricaoCor(valoresIniciais.corTexto);

  const obterParametros = (): ParametrosLetreiro => ({
    texto: campoTexto.value,
    fonteId: campoFonte.value,
    larguraTotalMm: lerNumeroInput(campoLargura, NaN),
    distanciaContornoMm: lerNumeroInput(campoDistContorno, NaN),
    distanciaBaseMm: lerNumeroInput(campoDistBase, NaN),
    espessuraBaseMm: lerNumeroInput(campoEspBase, NaN),
    espessuraContornoMm: lerNumeroInput(campoEspContorno, NaN),
    espessuraTextoMm: lerNumeroInput(campoEspTexto, NaN),
    espacamentoLetras: lerNumeroInput(campoEspacamento, valoresIniciais.espacamentoLetras),
    corBase: corBase.value,
    corContorno: corContorno.value,
    corTexto: corTexto.value,
  });

  let temporizador: number | null = null;
  const notificarComDebounce = (atrasoMs: number) => {
    if (temporizador !== null) {
      window.clearTimeout(temporizador);
    }
    temporizador = window.setTimeout(() => {
      eventos.aoAlterarParametros(obterParametros());
    }, atrasoMs);
  };

  const idsEmbutidos = new Set<string>(FONTES_EMBUTIDAS.map((f) => f.id));
  const atualizarBotoesFontesSalvas = () => {
    const opcoesPersonalizadas = Array.from(campoFonte.options).filter(
      (opt) => !idsEmbutidos.has(opt.value),
    );
    if (acoesFontesSalvas) {
      acoesFontesSalvas.hidden = opcoesPersonalizadas.length === 0;
    }
    if (botaoRemoverFonte) {
      botaoRemoverFonte.disabled = idsEmbutidos.has(campoFonte.value);
    }
  };

  campoTexto.addEventListener('input', () => notificarComDebounce(140));
  campoFonte.addEventListener('change', () => {
    atualizarBotoesFontesSalvas();
    eventos.aoAlterarParametros(obterParametros());
  });

  for (const campoNumerico of [
    campoLargura,
    campoDistContorno,
    campoDistBase,
    campoEspBase,
    campoEspContorno,
    campoEspTexto,
  ]) {
    campoNumerico.addEventListener('input', () => notificarComDebounce(180));
  }

  campoEspacamento.addEventListener('input', () => {
    const v = lerNumeroInput(campoEspacamento, 1.0);
    valorEspacamento.textContent = v.toFixed(v % 0.1 === 0 ? 1 : 2);
    notificarComDebounce(90);
  });

  const atualizarCor = (input: HTMLInputElement, label: HTMLElement) => {
    label.textContent = formatarDescricaoCor(input.value);
    eventos.aoAlterarParametros(obterParametros());
  };

  corBase.addEventListener('input', () => atualizarCor(corBase, textoCorBase));
  corContorno.addEventListener('input', () => atualizarCor(corContorno, textoCorContorno));
  corTexto.addEventListener('input', () => atualizarCor(corTexto, textoCorTexto));

  botaoCarregarFonte.addEventListener('click', () => {
    inputArquivoFonte.click();
  });

  inputArquivoFonte.addEventListener('change', () => {
    const arquivo = inputArquivoFonte.files?.[0];
    if (arquivo) {
      eventos.aoCarregarFontePersonalizada(arquivo);
      inputArquivoFonte.value = '';
    }
  });

  botaoFontesPc?.addEventListener('click', () => {
    eventos.aoSolicitarFontesPc?.();
  });

  botaoRemoverFonte?.addEventListener('click', () => {
    if (!idsEmbutidos.has(campoFonte.value)) {
      eventos.aoRemoverFontePersonalizada?.(campoFonte.value);
    }
  });

  botaoLimparFontes?.addEventListener('click', () => {
    eventos.aoLimparFontesPersonalizadas?.();
  });

  if (zonaSoltarFonte) {
    zonaSoltarFonte.addEventListener('dragover', (evento) => {
      evento.preventDefault();
      zonaSoltarFonte.classList.add('zona-soltar-fonte-ativa');
    });
    zonaSoltarFonte.addEventListener('dragleave', () => {
      zonaSoltarFonte.classList.remove('zona-soltar-fonte-ativa');
    });
    zonaSoltarFonte.addEventListener('drop', (evento) => {
      evento.preventDefault();
      zonaSoltarFonte.classList.remove('zona-soltar-fonte-ativa');
      const arquivo = evento.dataTransfer?.files?.[0];
      if (arquivo) {
        eventos.aoCarregarFontePersonalizada(arquivo);
      }
    });
  }

  atualizarBotoesFontesSalvas();

  const mapaCampos: Partial<Record<keyof ParametrosLetreiro, HTMLElement>> = {
    texto: campoTexto,
    larguraTotalMm: campoLargura,
    distanciaContornoMm: campoDistContorno,
    distanciaBaseMm: campoDistBase,
    espessuraBaseMm: campoEspBase,
    espessuraContornoMm: campoEspContorno,
    espessuraTextoMm: campoEspTexto,
    espacamentoLetras: campoEspacamento,
  };

  return {
    obterParametros,
    obterNomeFonteAtual: () => {
      const selecionada = campoFonte.selectedOptions[0];
      return selecionada?.textContent ?? campoFonte.value;
    },
    adicionarFontePersonalizadaOpcao: (id: string, nome: string, selecionar = true) => {
      const existente = Array.from(campoFonte.options).find((o) => o.value === id);
      if (!existente) {
        const opcao = document.createElement('option');
        opcao.value = id;
        opcao.textContent = `${nome} (adicionada)`;
        campoFonte.appendChild(opcao);
      }
      if (selecionar) {
        campoFonte.value = id;
      }
      atualizarBotoesFontesSalvas();
    },
    selecionarFonte: (fonteId: string) => {
      const existe = Array.from(campoFonte.options).some((o) => o.value === fonteId);
      if (existe) {
        campoFonte.value = fonteId;
        atualizarBotoesFontesSalvas();
      }
    },
    removerOpcaoFonte: (fonteId: string) => {
      if (idsEmbutidos.has(fonteId)) return;
      const opcao = Array.from(campoFonte.options).find((o) => o.value === fonteId);
      if (opcao) {
        opcao.remove();
      }
      if (!campoFonte.value || campoFonte.selectedIndex === -1) {
        campoFonte.value = valoresIniciais.fonteId;
      }
      atualizarBotoesFontesSalvas();
    },
    limparOpcoesFontesPersonalizadas: () => {
      for (const opt of Array.from(campoFonte.options)) {
        if (!idsEmbutidos.has(opt.value)) {
          opt.remove();
        }
      }
      campoFonte.value = valoresIniciais.fonteId;
      atualizarBotoesFontesSalvas();
    },
    definirDisponibilidadeFontesPc: (suportado: boolean) => {
      if (botaoFontesPc) {
        botaoFontesPc.hidden = !suportado;
      }
      if (avisoFontesPcIndisponivel) {
        avisoFontesPcIndisponivel.hidden = suportado;
      }
    },
    definirCampoComErro: (campo?: keyof ParametrosLetreiro) => {
      for (const el of Object.values(mapaCampos)) {
        el?.classList.remove('campo-invalido');
      }
      if (campo && mapaCampos[campo]) {
        mapaCampos[campo]?.classList.add('campo-invalido');
      }
    },
  };
}
