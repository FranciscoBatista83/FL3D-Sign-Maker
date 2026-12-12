import type { Malha3D, NomeCamada, ResultadoLetreiro } from '../dominio/tipos';
import { gerarNomeArquivoStl } from './nome-arquivo';

const TAMANHO_CABECALHO_STL = 80;
const BYTES_POR_TRIANGULO = 50;

/**
 * Serializa uma Malha3D no formato STL binário (little-endian, em milímetros).
 * Estrutura padrão: 80 bytes de cabeçalho + uint32 contagem + N * 50 bytes por triângulo.
 */
export function gerarStlBinario(malha: Malha3D): Uint8Array {
  const quantidade = malha.quantidadeTriangulos;
  const tamanhoTotal = TAMANHO_CABECALHO_STL + 4 + quantidade * BYTES_POR_TRIANGULO;
  const buffer = new ArrayBuffer(tamanhoTotal);
  const visao = new DataView(buffer);
  const bytes = new Uint8Array(buffer);

  const cabecalhoTexto = `FL3D Sign Maker | camada=${malha.nome} | unidade=mm`;
  for (let i = 0; i < cabecalhoTexto.length && i < TAMANHO_CABECALHO_STL; i++) {
    bytes[i] = cabecalhoTexto.charCodeAt(i) & 0x7f;
  }

  visao.setUint32(TAMANHO_CABECALHO_STL, quantidade, true);

  let deslocamento = TAMANHO_CABECALHO_STL + 4;
  const { posicoes, normais } = malha;

  for (let t = 0; t < quantidade; t++) {
    const baseIndice = t * 9;

    // Normal do triângulo (todos os 3 vértices compartilham a normal da face).
    visao.setFloat32(deslocamento, normais[baseIndice]!, true);
    visao.setFloat32(deslocamento + 4, normais[baseIndice + 1]!, true);
    visao.setFloat32(deslocamento + 8, normais[baseIndice + 2]!, true);

    // Vértice 1, 2 e 3.
    for (let v = 0; v < 9; v++) {
      visao.setFloat32(deslocamento + 12 + v * 4, posicoes[baseIndice + v]!, true);
    }

    visao.setUint16(deslocamento + 48, 0, true);
    deslocamento += BYTES_POR_TRIANGULO;
  }

  return bytes;
}

export interface ArquivoStlExportado {
  camada: NomeCamada;
  nomeArquivo: string;
  conteudo: Uint8Array;
}

export function exportarTresCamadasStl(
  resultado: ResultadoLetreiro,
  texto: string,
): ArquivoStlExportado[] {
  const ordem: NomeCamada[] = ['base', 'contorno', 'texto'];
  return ordem.map((camada) => {
    const malha = resultado.malhas3D[camada];
    return {
      camada,
      nomeArquivo: gerarNomeArquivoStl(texto, camada),
      conteudo: gerarStlBinario(malha),
    };
  });
}

function dispararDownload(nomeArquivo: string, conteudo: Uint8Array): void {
  const copia = new Uint8Array(conteudo.byteLength);
  copia.set(conteudo);
  const blob = new Blob([copia.buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Gera os três arquivos STL binários e inicia o download no navegador com pequeno intervalo
 * para evitar bloqueio de múltiplos downloads simultâneos.
 */
export async function baixarArquivosStl(
  resultado: ResultadoLetreiro,
  texto: string,
): Promise<string[]> {
  const arquivos = exportarTresCamadasStl(resultado, texto);
  const nomes: string[] = [];

  for (let i = 0; i < arquivos.length; i++) {
    const arquivo = arquivos[i]!;
    nomes.push(arquivo.nomeArquivo);
    dispararDownload(arquivo.nomeArquivo, arquivo.conteudo);
    if (i < arquivos.length - 1) {
      await new Promise((resolver) => window.setTimeout(resolver, 140));
    }
  }

  return nomes;
}
