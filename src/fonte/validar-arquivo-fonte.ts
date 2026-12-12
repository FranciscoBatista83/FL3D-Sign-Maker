import type { Font } from 'opentype.js';
import { carregarFonteDeBuffer, ErroCarregamentoFonte } from './carregar-fonte';

const TAMANHO_MINIMO_FONTE_BYTES = 128;
const TAMANHO_MAXIMO_FONTE_BYTES = 25 * 1024 * 1024;

export interface FonteValidada {
  fonte: Font;
  nomeReal: string;
}

/**
 * Garante que apenas arquivos .ttf ou .otf sejam aceitos no envio de fonte baixada.
 */
export function validarExtensaoFonte(nomeArquivo: string): void {
  if (!/\.(ttf|otf)$/i.test(nomeArquivo.trim())) {
    throw new ErroCarregamentoFonte(
      `Formato não suportado para "${nomeArquivo}". Use apenas arquivos de fonte .ttf ou .otf.`,
    );
  }
}

/**
 * Verifica tamanho razoável e assinatura binária SFNT/TTF/OTF antes de passar ao OpenType.js.
 */
export function validarAssinaturaFonte(buffer: ArrayBuffer, nomeOrigem: string): void {
  if (buffer.byteLength < TAMANHO_MINIMO_FONTE_BYTES) {
    throw new ErroCarregamentoFonte(
      `O arquivo "${nomeOrigem}" está vazio ou pequeno demais para ser uma fonte válida.`,
    );
  }
  if (buffer.byteLength > TAMANHO_MAXIMO_FONTE_BYTES) {
    throw new ErroCarregamentoFonte(
      `O arquivo "${nomeOrigem}" ultrapassa o limite de 25 MB para fontes.`,
    );
  }

  const bytes = new Uint8Array(buffer, 0, 4);
  const assinaturaHex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  const assinaturaAscii = String.fromCharCode(bytes[0]!, bytes[1]!, bytes[2]!, bytes[3]!);

  const ehTtfPadrao = assinaturaHex === '00010000';
  const ehTtfApple = assinaturaAscii === 'true' || assinaturaAscii === 'typ1';
  const ehOtf = assinaturaAscii === 'OTTO';

  if (!ehTtfPadrao && !ehTtfApple && !ehOtf) {
    throw new ErroCarregamentoFonte(
      `O arquivo "${nomeOrigem}" não é uma fonte TTF ou OTF válida (assinatura inválida ou arquivo renomeado).`,
    );
  }
}

function extrairNomeRealFonte(fonte: Font, fallback: string): string {
  const familia =
    fonte.names.fontFamily?.en || fonte.names.fullName?.en || fallback.replace(/\.(ttf|otf)$/i, '');
  const subfamilia = fonte.names.fontSubfamily?.en;

  if (subfamilia && subfamilia.toLowerCase() !== 'regular' && !familia.includes(subfamilia)) {
    return `${familia} (${subfamilia})`;
  }
  return familia;
}

/**
 * Valida extensão (quando aplicável), assinatura binária e leitura real com OpenType.js.
 */
export function validarECarregarFonte(
  buffer: ArrayBuffer,
  nomeOrigem: string,
  exigirExtensao = true,
): FonteValidada {
  if (exigirExtensao) {
    validarExtensaoFonte(nomeOrigem);
  }
  validarAssinaturaFonte(buffer, nomeOrigem);

  const fonte = carregarFonteDeBuffer(buffer, nomeOrigem);
  if (!fonte.numGlyphs || fonte.numGlyphs <= 0) {
    throw new ErroCarregamentoFonte(`A fonte "${nomeOrigem}" não contém glifos utilizáveis.`);
  }

  return {
    fonte,
    nomeReal: extrairNomeRealFonte(fonte, nomeOrigem),
  };
}

/**
 * Retorna os caracteres do texto atual que não existem na fonte informada.
 */
export function verificarCaracteresFaltantesNaFonte(fonte: Font, texto: string): string[] {
  const faltantes: string[] = [];
  const normalizado = texto.normalize('NFC').trim();
  for (const caractere of [...normalizado]) {
    if (caractere === '\n' || caractere === '\r' || caractere === '\t') {
      continue;
    }
    if (fonte.charToGlyphIndex(caractere) === 0 && !faltantes.includes(caractere)) {
      faltantes.push(caractere);
    }
  }
  return faltantes;
}
