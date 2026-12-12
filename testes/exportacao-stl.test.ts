import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import { exportarTresCamadasStl } from '../src/exportacao/exportar-stl';
import { gerarNomeArquivoStl, sanitizarTextoParaArquivo } from '../src/exportacao/nome-arquivo';
import { carregarFonteDeBuffer } from '../src/fonte/carregar-fonte';
import { gerarLetreiro } from '../src/geometria/gerar-camadas';

function carregarFonteTeste() {
  const caminho = resolve(process.cwd(), 'public/fontes/Poppins-Bold.ttf');
  const buffer = readFileSync(caminho);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return carregarFonteDeBuffer(arrayBuffer, 'Poppins-Bold.ttf');
}

describe('Exportação STL binária e nomes de arquivo', () => {
  it('sanitiza textos com arroba, acentos, cedilha e espaços', () => {
    expect(sanitizarTextoParaArquivo('@FL3DSignMaker')).toBe('fl3dsignmaker');
    expect(sanitizarTextoParaArquivo('João')).toBe('joao');
    expect(sanitizarTextoParaArquivo('Açúcar')).toBe('acucar');
    expect(sanitizarTextoParaArquivo('coração')).toBe('coracao');
    expect(gerarNomeArquivoStl('@FL3DSignMaker', 'base')).toBe('fl3dsignmaker-01-base.stl');
    expect(gerarNomeArquivoStl('@FL3DSignMaker', 'contorno')).toBe('fl3dsignmaker-02-contorno.stl');
    expect(gerarNomeArquivoStl('@FL3DSignMaker', 'texto')).toBe('fl3dsignmaker-03-texto.stl');
  });

  it('gera 3 arquivos STL binários válidos com contagem exata de triângulos e dimensões esperadas', async () => {
    const fonte = carregarFonteTeste();
    const resultado = await gerarLetreiro(fonte, VALORES_INICIAIS);
    const arquivos = exportarTresCamadasStl(resultado, VALORES_INICIAIS.texto);

    expect(arquivos).toHaveLength(3);
    expect(arquivos.map((a) => a.nomeArquivo)).toEqual([
      'fl3dsignmaker-01-base.stl',
      'fl3dsignmaker-02-contorno.stl',
      'fl3dsignmaker-03-texto.stl',
    ]);

    for (const arquivo of arquivos) {
      const visao = new DataView(
        arquivo.conteudo.buffer,
        arquivo.conteudo.byteOffset,
        arquivo.conteudo.byteLength,
      );
      const triangulosNoStl = visao.getUint32(80, true);
      expect(triangulosNoStl).toBeGreaterThan(0);
      expect(arquivo.conteudo.byteLength).toBe(84 + triangulosNoStl * 50);

      let minX = Infinity;
      let maxX = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;

      for (let t = 0; t < triangulosNoStl; t++) {
        const offset = 84 + t * 50;
        for (let v = 0; v < 3; v++) {
          const vx = visao.getFloat32(offset + 12 + v * 12, true);
          const vy = visao.getFloat32(offset + 12 + v * 12 + 4, true);
          const vz = visao.getFloat32(offset + 12 + v * 12 + 8, true);
          expect(Number.isFinite(vx)).toBe(true);
          expect(Number.isFinite(vy)).toBe(true);
          expect(Number.isFinite(vz)).toBe(true);
          if (vx < minX) minX = vx;
          if (vx > maxX) maxX = vx;
          if (vz < minZ) minZ = vz;
          if (vz > maxZ) maxZ = vz;
        }
      }

      if (arquivo.camada === 'base') {
        expect(Math.abs(maxX - minX - 200)).toBeLessThanOrEqual(0.1);
        expect(minZ).toBeCloseTo(0, 3);
        expect(maxZ).toBeCloseTo(3, 3);
      } else if (arquivo.camada === 'contorno') {
        expect(minZ).toBeCloseTo(3, 3);
        expect(maxZ).toBeCloseTo(6, 3);
      } else {
        expect(minZ).toBeCloseTo(6, 3);
        expect(maxZ).toBeCloseTo(10, 3);
      }
    }
  });
});
