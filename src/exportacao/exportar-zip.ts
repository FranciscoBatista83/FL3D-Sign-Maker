import JSZip from 'jszip';
import type { ParametrosLetreiro, ResultadoLetreiro } from '../dominio/tipos';
import { dispararDownloadArquivo, gerar3mf } from './exportar-3mf';
import { exportarTresCamadasStl } from './exportar-stl';
import { gerarNomeArquivo3mf, gerarNomeArquivoZip } from './nome-arquivo';

export interface OpcoesPacoteZip {
  resultado: ResultadoLetreiro;
  parametros: ParametrosLetreiro;
  nomeFonte: string;
  dataGeracao?: Date;
}

export interface PacoteZipGerado {
  nomeArquivo: string;
  conteudo: Uint8Array;
  arquivosIncluidos: string[];
}

function formatarNumero(valor: number): string {
  return (Math.round(valor * 100) / 100).toFixed(2).replace(/\.00$/, '');
}

/**
 * Gera o texto explicativo LEIA-ME.txt em português simples para acompanhar os arquivos no ZIP.
 */
export function gerarTextoLeiaMe(opcoes: OpcoesPacoteZip): string {
  const { resultado, parametros, nomeFonte } = opcoes;
  const data = opcoes.dataGeracao ?? new Date();
  const dataFormatada = data.toLocaleString('pt-BR');
  const nome3mf = gerarNomeArquivo3mf(parametros.texto);
  const stls = exportarTresCamadasStl(resultado, parametros.texto).map((a) => a.nomeArquivo);

  return [
    'FL3D Sign Maker - Pacote completo de impressão 3D',
    '================================================',
    '',
    'Como usar estes arquivos no Bambu Studio:',
    '- Opção recomendada (.3mf): abra o arquivo "' +
      nome3mf +
      '" para carregar todas as camadas juntas, já alinhadas, em milímetros e com as cores da prévia.',
    '- Opção por camadas (.stl): se preferir montar manualmente ou imprimir camada por camada, arraste os 3 arquivos .stl juntos para a mesa e confirme "Sim" ao perguntar se formam um único objeto com múltiplas partes.',
    '',
    'Arquivos incluídos neste pacote:',
    `- ${nome3mf} (3MF completo com 01-base, 02-contorno e 03-texto)`,
    ...stls.map((nome) => `- ${nome}`),
    '- LEIA-ME.txt',
    '',
    'Resumo do letreiro:',
    `- Texto: ${parametros.texto}`,
    `- Fonte: ${nomeFonte}`,
    `- Largura final: ${formatarNumero(resultado.dimensoesFinais.larguraMm)} mm`,
    `- Altura final: ${formatarNumero(resultado.dimensoesFinais.alturaMm)} mm`,
    `- Espessura da base: ${formatarNumero(parametros.espessuraBaseMm)} mm`,
    `- Espessura do contorno: ${formatarNumero(parametros.espessuraContornoMm)} mm`,
    `- Espessura do texto: ${formatarNumero(parametros.espessuraTextoMm)} mm`,
    `- Espessura total: ${formatarNumero(resultado.dimensoesFinais.espessuraTotalMm)} mm`,
    `- Cores da prévia -> Base: ${parametros.corBase.toUpperCase()} | Contorno: ${parametros.corContorno.toUpperCase()} | Texto: ${parametros.corTexto.toUpperCase()}`,
    `- Gerado em: ${dataFormatada}`,
    '',
  ].join('\n');
}

/**
 * Empacota 1 arquivo .3mf completo, 3 arquivos .stl separados e LEIA-ME.txt em um único .zip.
 * Reutiliza exatamente a mesma geometria da prévia e dos botões individuais.
 */
export async function gerarPacoteZip(opcoes: OpcoesPacoteZip): Promise<PacoteZipGerado> {
  try {
    const { resultado, parametros } = opcoes;
    const nomeZip = gerarNomeArquivoZip(parametros.texto);
    const nome3mf = gerarNomeArquivo3mf(parametros.texto);

    const conteudo3mf = await gerar3mf(resultado, parametros);
    if (conteudo3mf.byteLength === 0) {
      throw new Error('O arquivo 3MF gerado ficou vazio.');
    }

    const arquivosStl = exportarTresCamadasStl(resultado, parametros.texto);
    if (arquivosStl.length !== 3) {
      throw new Error('Quantidade inesperada de arquivos STL gerados.');
    }
    for (const stl of arquivosStl) {
      if (stl.conteudo.byteLength <= 84) {
        throw new Error(`O arquivo STL "${stl.nomeArquivo}" foi gerado sem triângulos.`);
      }
    }

    const textoLeiaMe = gerarTextoLeiaMe(opcoes);

    const zip = new JSZip();
    zip.file(nome3mf, conteudo3mf);
    for (const stl of arquivosStl) {
      zip.file(stl.nomeArquivo, stl.conteudo);
    }
    zip.file('LEIA-ME.txt', textoLeiaMe);

    const conteudoZip = await zip.generateAsync({
      type: 'uint8array',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });

    if (conteudoZip.byteLength === 0) {
      throw new Error('O arquivo ZIP compactado ficou vazio.');
    }

    const arquivosIncluidos = [nome3mf, ...arquivosStl.map((a) => a.nomeArquivo), 'LEIA-ME.txt'];

    return {
      nomeArquivo: nomeZip,
      conteudo: conteudoZip,
      arquivosIncluidos,
    };
  } catch (erro) {
    console.error('Erro ao montar pacote ZIP completo:', erro);
    throw new Error(
      'Não foi possível gerar o pacote ZIP completo com 3MF e STL. Nenhum arquivo incompleto foi baixado.',
    );
  }
}

export async function baixarPacoteZip(
  opcoes: OpcoesPacoteZip,
): Promise<{ nomeArquivo: string; arquivosIncluidos: string[] }> {
  const pacote = await gerarPacoteZip(opcoes);
  dispararDownloadArquivo(pacote.nomeArquivo, pacote.conteudo, 'application/zip');
  return {
    nomeArquivo: pacote.nomeArquivo,
    arquivosIncluidos: pacote.arquivosIncluidos,
  };
}
