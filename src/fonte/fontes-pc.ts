import type { Font } from 'opentype.js';
import { validarECarregarFonte } from './validar-arquivo-fonte';

export interface DadosFonteLocal {
  family: string;
  fullName: string;
  postscriptName: string;
  style: string;
  blob: () => Promise<Blob>;
}

export interface NavegadorComFontesLocais {
  queryLocalFonts?: () => Promise<DadosFonteLocal[]>;
}

export const MENSAGEM_FONTES_PC_INDISPONIVEL =
  'Este navegador não permitiu listar as fontes instaladas. Você ainda pode adicionar um arquivo .ttf ou .otf baixado.';

export class ErroAcessoFontesPc extends Error {
  constructor(mensagem = MENSAGEM_FONTES_PC_INDISPONIVEL) {
    super(mensagem);
    this.name = 'ErroAcessoFontesPc';
  }
}

export function suportaFontesInstaladasNoPc(alvo?: NavegadorComFontesLocais): boolean {
  const janela =
    alvo ??
    (typeof window !== 'undefined' ? (window as unknown as NavegadorComFontesLocais) : undefined);
  return typeof janela?.queryLocalFonts === 'function';
}

/**
 * Solicita permissão à Local Font Access API somente após ação explícita da pessoa usuária.
 */
export async function listarFontesInstaladasNoPc(
  alvo?: NavegadorComFontesLocais,
): Promise<DadosFonteLocal[]> {
  const janela =
    alvo ??
    (typeof window !== 'undefined' ? (window as unknown as NavegadorComFontesLocais) : undefined);

  if (typeof janela?.queryLocalFonts !== 'function') {
    throw new ErroAcessoFontesPc(MENSAGEM_FONTES_PC_INDISPONIVEL);
  }

  try {
    const lista = await janela.queryLocalFonts();
    if (!Array.isArray(lista) || lista.length === 0) {
      throw new ErroAcessoFontesPc(MENSAGEM_FONTES_PC_INDISPONIVEL);
    }
    return [...lista].sort((a, b) =>
      `${a.fullName || a.family} ${a.style}`.localeCompare(
        `${b.fullName || b.family} ${b.style}`,
        'pt-BR',
      ),
    );
  } catch (erro) {
    if (erro instanceof ErroAcessoFontesPc) {
      throw erro;
    }
    console.warn('Falha ou permissão negada ao consultar window.queryLocalFonts:', erro);
    throw new ErroAcessoFontesPc(MENSAGEM_FONTES_PC_INDISPONIVEL);
  }
}

export async function carregarDadosFonteInstalada(dadosFonte: DadosFonteLocal): Promise<{
  buffer: ArrayBuffer;
  fonte: Font;
  nomeReal: string;
}> {
  const blob = await dadosFonte.blob();
  const buffer = await blob.arrayBuffer();
  const nomeOrigem = dadosFonte.fullName || dadosFonte.family || 'fonte-pc';
  const { fonte, nomeReal } = validarECarregarFonte(buffer, nomeOrigem, false);
  return { buffer, fonte, nomeReal };
}
