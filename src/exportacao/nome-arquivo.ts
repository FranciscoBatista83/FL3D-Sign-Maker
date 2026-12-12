import type { NomeCamada } from '../dominio/tipos';

const SUFIXOS_CAMADA: Record<NomeCamada, string> = {
  base: '01-base',
  contorno: '02-contorno',
  texto: '03-texto',
};

/**
 * Converte o texto do letreiro em um prefixo seguro para nomes de arquivos no Windows, macOS e Linux.
 * Exemplos: "@FL3DSignMaker" -> "fl3dsignmaker", "João" -> "joao", "Açúcar" -> "acucar".
 */
export function sanitizarTextoParaArquivo(texto: string): string {
  const semAcentos = texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const apenasPermitidos = semAcentos
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '');

  return apenasPermitidos.length > 0 ? apenasPermitidos : 'letreiro';
}

export function gerarNomeArquivoStl(texto: string, camada: NomeCamada): string {
  const prefixo = sanitizarTextoParaArquivo(texto);
  return `${prefixo}-${SUFIXOS_CAMADA[camada]}.stl`;
}

export function gerarNomeArquivo3mf(texto: string): string {
  const prefixo = sanitizarTextoParaArquivo(texto);
  return `${prefixo}.3mf`;
}

export function gerarNomeArquivoZip(texto: string): string {
  const prefixo = sanitizarTextoParaArquivo(texto);
  return `${prefixo}-pacote-completo.zip`;
}
