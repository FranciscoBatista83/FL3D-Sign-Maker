import opentype, { type Font } from 'opentype.js';
import { FONTES_EMBUTIDAS } from '../configuracao/valores-iniciais';
import type { FonteEmbutida } from '../dominio/tipos';

const cacheFontes = new Map<string, Font>();

export class ErroCarregamentoFonte extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = 'ErroCarregamentoFonte';
  }
}

export function buscarFonteEmbutida(fonteId: string): FonteEmbutida | undefined {
  return FONTES_EMBUTIDAS.find((fonte) => fonte.id === fonteId);
}

/**
 * Converte um ArrayBuffer de arquivo .ttf ou .otf em uma instância Font do OpenType.js.
 */
export function carregarFonteDeBuffer(buffer: ArrayBuffer, nomeOrigem = 'arquivo'): Font {
  try {
    const fonte = opentype.parse(buffer);
    if (!fonte || !fonte.unitsPerEm) {
      throw new ErroCarregamentoFonte(
        `O arquivo "${nomeOrigem}" não é uma fonte TTF ou OTF válida.`,
      );
    }
    return fonte;
  } catch (erro) {
    if (erro instanceof ErroCarregamentoFonte) {
      throw erro;
    }
    throw new ErroCarregamentoFonte(
      `Não foi possível ler a fonte "${nomeOrigem}". Verifique se é um arquivo .ttf ou .otf válido.`,
    );
  }
}

/**
 * Carrega uma das fontes locais incluídas no aplicativo (sem acesso externo à internet).
 */
export async function carregarFonteEmbutida(fonteId: string): Promise<Font> {
  const emCache = cacheFontes.get(fonteId);
  if (emCache) {
    return emCache;
  }

  const metadados = buscarFonteEmbutida(fonteId);
  if (!metadados) {
    throw new ErroCarregamentoFonte(`Fonte "${fonteId}" não encontrada no projeto.`);
  }

  const resposta = await fetch(metadados.arquivo);
  if (!resposta.ok) {
    throw new ErroCarregamentoFonte(
      `Falha ao carregar o arquivo local da fonte "${metadados.nome}" (${resposta.status}).`,
    );
  }

  const buffer = await resposta.arrayBuffer();
  const fonte = carregarFonteDeBuffer(buffer, metadados.nome);
  cacheFontes.set(fonteId, fonte);
  return fonte;
}
