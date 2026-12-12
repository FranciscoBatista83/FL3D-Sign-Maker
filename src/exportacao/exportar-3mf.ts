import JSZip from 'jszip';
import type { Malha3D, NomeCamada, ParametrosLetreiro, ResultadoLetreiro } from '../dominio/tipos';
import { gerarNomeArquivo3mf } from './nome-arquivo';

const NOMES_OBJETOS_3MF: Record<NomeCamada, string> = {
  base: '01-base',
  contorno: '02-contorno',
  texto: '03-texto',
};

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizarCor3mf(corHex: string): string {
  const limpa = corHex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(limpa)) {
    return `#${limpa.toUpperCase()}FF`;
  }
  return '#FFFFFFFF';
}

function serializarMalhaParaObjetoXml(
  malha: Malha3D,
  objectId: number,
  nomeObjeto: string,
  materialIndex: number,
): string {
  if (malha.quantidadeTriangulos <= 0 || malha.posicoes.length < 9) {
    throw new Error(`A camada "${nomeObjeto}" está vazia e não pode ser exportada para 3MF.`);
  }

  const mapaVertices = new Map<string, number>();
  const linhasVertices: string[] = [];
  const linhasTriangulos: string[] = [];

  const obterIndiceVertice = (x: number, y: number, z: number): number => {
    const xf = x.toFixed(4);
    const yf = y.toFixed(4);
    const zf = z.toFixed(4);
    const chave = `${xf},${yf},${zf}`;
    const existente = mapaVertices.get(chave);
    if (existente !== undefined) {
      return existente;
    }
    const novoIndice = linhasVertices.length;
    mapaVertices.set(chave, novoIndice);
    linhasVertices.push(`<vertex x="${xf}" y="${yf}" z="${zf}" />`);
    return novoIndice;
  };

  const { posicoes, quantidadeTriangulos } = malha;
  for (let t = 0; t < quantidadeTriangulos; t++) {
    const base = t * 9;
    const v1 = obterIndiceVertice(posicoes[base]!, posicoes[base + 1]!, posicoes[base + 2]!);
    const v2 = obterIndiceVertice(posicoes[base + 3]!, posicoes[base + 4]!, posicoes[base + 5]!);
    const v3 = obterIndiceVertice(posicoes[base + 6]!, posicoes[base + 7]!, posicoes[base + 8]!);
    linhasTriangulos.push(`<triangle v1="${v1}" v2="${v2}" v3="${v3}" />`);
  }

  return [
    `    <object id="${objectId}" name="${escaparXml(nomeObjeto)}" type="model" pid="1" pindex="${materialIndex}">`,
    '      <mesh>',
    '        <vertices>',
    ...linhasVertices.map((l) => `          ${l}`),
    '        </vertices>',
    '        <triangles>',
    ...linhasTriangulos.map((l) => `          ${l}`),
    '        </triangles>',
    '      </mesh>',
    '    </object>',
  ].join('\n');
}

/**
 * Gera um arquivo .3mf em milímetros contendo as três camadas como objetos separados,
 * nomeados (01-base, 02-contorno, 03-texto), alinhados na mesma origem e com as cores da prévia.
 */
export async function gerar3mf(
  resultado: ResultadoLetreiro,
  parametros: ParametrosLetreiro,
): Promise<Uint8Array> {
  const contentTypesXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />',
    '  <Default Extension="model" ContentType="application/vnd.ms-package.3dmodeling+xml" />',
    '</Types>',
  ].join('\n');

  const relsXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />',
    '</Relationships>',
  ].join('\n');

  const objetoBase = serializarMalhaParaObjetoXml(
    resultado.malhas3D.base,
    2,
    NOMES_OBJETOS_3MF.base,
    0,
  );
  const objetoContorno = serializarMalhaParaObjetoXml(
    resultado.malhas3D.contorno,
    3,
    NOMES_OBJETOS_3MF.contorno,
    1,
  );
  const objetoTexto = serializarMalhaParaObjetoXml(
    resultado.malhas3D.texto,
    4,
    NOMES_OBJETOS_3MF.texto,
    2,
  );

  const modeloXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">',
    `  <metadata name="Title">${escaparXml(parametros.texto)}</metadata>`,
    '  <metadata name="Application">FL3D Sign Maker</metadata>',
    '  <resources>',
    '    <basematerials id="1">',
    `      <base name="01-base" displaycolor="${normalizarCor3mf(parametros.corBase)}" />`,
    `      <base name="02-contorno" displaycolor="${normalizarCor3mf(parametros.corContorno)}" />`,
    `      <base name="03-texto" displaycolor="${normalizarCor3mf(parametros.corTexto)}" />`,
    '    </basematerials>',
    objetoBase,
    objetoContorno,
    objetoTexto,
    '  </resources>',
    '  <build>',
    '    <item objectid="2" />',
    '    <item objectid="3" />',
    '    <item objectid="4" />',
    '  </build>',
    '</model>',
  ].join('\n');

  const zip = new JSZip();
  zip.file('[Content_Types].xml', contentTypesXml);
  zip.file('_rels/.rels', relsXml);
  zip.file('3D/3dmodel.model', modeloXml);

  const conteudo = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  if (conteudo.byteLength === 0) {
    throw new Error('Falha ao compactar o arquivo 3MF.');
  }

  return conteudo;
}

export function dispararDownloadArquivo(
  nomeArquivo: string,
  conteudo: Uint8Array,
  tipoMime = 'application/octet-stream',
): void {
  const copia = new Uint8Array(conteudo.byteLength);
  copia.set(conteudo);
  const blob = new Blob([copia.buffer], { type: tipoMime });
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

export async function baixarArquivo3mf(
  resultado: ResultadoLetreiro,
  parametros: ParametrosLetreiro,
): Promise<string> {
  const nomeArquivo = gerarNomeArquivo3mf(parametros.texto);
  const conteudo = await gerar3mf(resultado, parametros);
  dispararDownloadArquivo(nomeArquivo, conteudo, 'model/3mf');
  return nomeArquivo;
}
