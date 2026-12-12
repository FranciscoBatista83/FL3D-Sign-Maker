import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import { gerarPacoteZip } from '../src/exportacao/exportar-zip';
import { carregarFonteDeBuffer } from '../src/fonte/carregar-fonte';
import { gerarLetreiro } from '../src/geometria/gerar-camadas';

function carregarFonteTeste() {
  const caminho = resolve(process.cwd(), 'public/fontes/Poppins-Bold.ttf');
  const buffer = readFileSync(caminho);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return carregarFonteDeBuffer(arrayBuffer, 'Poppins-Bold.ttf');
}

function medirLarguraEIntervaloZStl(bytes: Uint8Array): {
  larguraMm: number;
  minZ: number;
  maxZ: number;
  triangulos: number;
} {
  const visao = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const triangulos = visao.getUint32(80, true);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let t = 0; t < triangulos; t++) {
    const offset = 84 + t * 50;
    for (let v = 0; v < 3; v++) {
      const x = visao.getFloat32(offset + 12 + v * 12, true);
      const z = visao.getFloat32(offset + 12 + v * 12 + 8, true);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
    }
  }

  return { larguraMm: maxX - minX, minZ, maxZ, triangulos };
}

describe('Exportação 3MF e pacote ZIP completo', () => {
  const fonte = carregarFonteTeste();

  it('gera ZIP válido contendo 3MF, 3 STLs e LEIA-ME.txt com nomes sanitizados', async () => {
    const parametros = { ...VALORES_INICIAIS, texto: '@FL3DSignMaker' };
    const resultado = await gerarLetreiro(fonte, parametros);

    const pacote = await gerarPacoteZip({
      resultado,
      parametros,
      nomeFonte: 'Poppins',
      dataGeracao: new Date('2026-12-12T12:00:00Z'),
    });

    expect(pacote.nomeArquivo).toBe('fl3dsignmaker-pacote-completo.zip');

    const zip = await JSZip.loadAsync(pacote.conteudo);
    const nomesNoZip = Object.keys(zip.files).sort();

    expect(nomesNoZip).toEqual([
      'LEIA-ME.txt',
      'fl3dsignmaker-01-base.stl',
      'fl3dsignmaker-02-contorno.stl',
      'fl3dsignmaker-03-texto.stl',
      'fl3dsignmaker.3mf',
    ]);

    const leiaMe = await zip.file('LEIA-ME.txt')!.async('string');
    expect(leiaMe).toContain('@FL3DSignMaker');
    expect(leiaMe).toContain('Bambu Studio');
    expect(leiaMe).toContain('200 mm');
    expect(leiaMe).toContain('#F8B4D1');
  });

  it('mantém as dimensões esperadas, largura exata e 3 objetos nomeados dentro do 3MF no ZIP', async () => {
    const parametros = { ...VALORES_INICIAIS, texto: '@FL3DSignMaker', larguraTotalMm: 180 };
    const resultado = await gerarLetreiro(fonte, parametros);
    const pacote = await gerarPacoteZip({
      resultado,
      parametros,
      nomeFonte: 'Poppins',
    });

    const zip = await JSZip.loadAsync(pacote.conteudo);
    const stlBase = await zip.file('fl3dsignmaker-01-base.stl')!.async('uint8array');
    const stlContorno = await zip.file('fl3dsignmaker-02-contorno.stl')!.async('uint8array');
    const stlTexto = await zip.file('fl3dsignmaker-03-texto.stl')!.async('uint8array');

    const infoBase = medirLarguraEIntervaloZStl(stlBase);
    const infoContorno = medirLarguraEIntervaloZStl(stlContorno);
    const infoTexto = medirLarguraEIntervaloZStl(stlTexto);

    expect(Math.abs(infoBase.larguraMm - 180)).toBeLessThanOrEqual(0.1);
    expect(infoBase.minZ).toBeCloseTo(0, 3);
    expect(infoBase.maxZ).toBeCloseTo(3, 3);
    expect(infoContorno.minZ).toBeCloseTo(3, 3);
    expect(infoContorno.maxZ).toBeCloseTo(6, 3);
    expect(infoTexto.minZ).toBeCloseTo(6, 3);
    expect(infoTexto.maxZ).toBeCloseTo(10, 3);

    const bytes3mf = await zip.file('fl3dsignmaker.3mf')!.async('uint8array');
    const zip3mf = await JSZip.loadAsync(bytes3mf);

    expect(zip3mf.file('[Content_Types].xml')).toBeTruthy();
    expect(zip3mf.file('_rels/.rels')).toBeTruthy();
    const modeloXml = await zip3mf.file('3D/3dmodel.model')!.async('string');

    expect(modeloXml).toContain('unit="millimeter"');
    expect(modeloXml).toContain('name="01-base"');
    expect(modeloXml).toContain('name="02-contorno"');
    expect(modeloXml).toContain('name="03-texto"');
    expect(modeloXml).toContain('<item objectid="2" />');
    expect(modeloXml).toContain('<item objectid="3" />');
    expect(modeloXml).toContain('<item objectid="4" />');
  });

  it('gerar o pacote ZIP não altera os parâmetros nem a geometria da prévia', async () => {
    const parametros = { ...VALORES_INICIAIS, texto: '@FL3DSignMaker' };
    const copiaParametros = structuredClone(parametros);
    const resultado = await gerarLetreiro(fonte, parametros);

    const larguraAntes = resultado.dimensoesFinais.larguraMm;
    const triangulosAntes = resultado.malhas3D.base.quantidadeTriangulos;

    await gerarPacoteZip({
      resultado,
      parametros,
      nomeFonte: 'Poppins',
    });

    expect(parametros).toEqual(copiaParametros);
    expect(resultado.dimensoesFinais.larguraMm).toBe(larguraAntes);
    expect(resultado.malhas3D.base.quantidadeTriangulos).toBe(triangulosAntes);
  });
});
