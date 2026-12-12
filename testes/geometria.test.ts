import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import type { Malha3D, Ponto2D } from '../src/dominio/tipos';
import { carregarFonteDeBuffer } from '../src/fonte/carregar-fonte';
import { gerarContornoEBase, gerarLetreiro } from '../src/geometria/gerar-camadas';

function carregarFonteTeste() {
  const caminho = resolve(process.cwd(), 'public/fontes/Poppins-Bold.ttf');
  const buffer = readFileSync(caminho);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return carregarFonteDeBuffer(arrayBuffer, 'Poppins-Bold.ttf');
}

function pontoEstaNoAnel(ponto: Ponto2D, anel: readonly Ponto2D[]): boolean {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const xi = anel[i]!.x;
    const yi = anel[i]!.y;
    const xj = anel[j]!.x;
    const yj = anel[j]!.y;

    const cruza =
      yi > ponto.y !== yj > ponto.y && ponto.x < ((xj - xi) * (ponto.y - yi)) / (yj - yi) + xi;
    if (cruza) dentro = !dentro;
  }
  return dentro;
}

function verificarMalhaFechadaEValida(malha: Malha3D): void {
  expect(malha.quantidadeTriangulos).toBeGreaterThan(0);

  const { posicoes, quantidadeTriangulos } = malha;
  const contagemArestasDirecionadas = new Map<string, number>();
  let volumeAssinado6x = 0;

  const chaveVertice = (x: number, y: number, z: number): string =>
    `${x.toFixed(3)},${y.toFixed(3)},${z.toFixed(3)}`;

  for (let t = 0; t < quantidadeTriangulos; t++) {
    const i = t * 9;
    const ax = posicoes[i]!;
    const ay = posicoes[i + 1]!;
    const az = posicoes[i + 2]!;
    const bx = posicoes[i + 3]!;
    const by = posicoes[i + 4]!;
    const bz = posicoes[i + 5]!;
    const cx = posicoes[i + 6]!;
    const cy = posicoes[i + 7]!;
    const cz = posicoes[i + 8]!;

    // Verifica que não existe triângulo degenerado (área > 0).
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;
    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const dobroArea = Math.hypot(nx, ny, nz);
    expect(dobroArea).toBeGreaterThan(1e-7);

    // Soma volume assinado (6x) para comprovar normais apontando para fora.
    volumeAssinado6x +=
      ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);

    const va = chaveVertice(ax, ay, az);
    const vb = chaveVertice(bx, by, bz);
    const vc = chaveVertice(cx, cy, cz);

    for (const [u, v] of [
      [va, vb],
      [vb, vc],
      [vc, va],
    ] as const) {
      const chave = `${u}->${v}`;
      contagemArestasDirecionadas.set(chave, (contagemArestasDirecionadas.get(chave) ?? 0) + 1);
    }
  }

  expect(volumeAssinado6x).toBeGreaterThan(0);

  // Em uma malha fechada e orientada (2-manifold), toda aresta u->v possui exatamente uma gêmea v->u.
  for (const [chave, qtd] of contagemArestasDirecionadas) {
    expect(qtd).toBe(1);
    const [u, v] = chave.split('->');
    expect(contagemArestasDirecionadas.get(`${v}->${u}`)).toBe(1);
  }
}

describe('Motor de geometria 2,5D', () => {
  const fonte = carregarFonteTeste();

  it('gera três camadas não vazias e fechadas para texto simples', async () => {
    const resultado = await gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'FL3D' });

    expect(resultado.camadas2D.base.poligonos.length).toBeGreaterThan(0);
    expect(resultado.camadas2D.contorno.poligonos.length).toBeGreaterThan(0);
    expect(resultado.camadas2D.texto.poligonos.length).toBeGreaterThan(0);

    verificarMalhaFechadaEValida(resultado.malhas3D.base);
    verificarMalhaFechadaEValida(resultado.malhas3D.contorno);
    verificarMalhaFechadaEValida(resultado.malhas3D.texto);
  });

  it('mantém a largura final da base igual à configurada dentro de 0,1 mm', async () => {
    for (const larguraAlvo of [120, 200, 320]) {
      const resultado = await gerarLetreiro(fonte, {
        ...VALORES_INICIAIS,
        larguraTotalMm: larguraAlvo,
      });
      expect(Math.abs(resultado.malhas3D.base.caixa.largura - larguraAlvo)).toBeLessThanOrEqual(
        0.1,
      );
      expect(Math.abs(resultado.dimensoesFinais.larguraMm - larguraAlvo)).toBeLessThanOrEqual(0.1);
    }
  });

  it('aumentar a distância do contorno aumenta a camada contorno e a base', async () => {
    const baseTexto = await gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'FL3D' });
    const poligonosTexto = baseTexto.camadas2D.texto.poligonos;

    const menor = await gerarContornoEBase(poligonosTexto, 2, 3);
    const maior = await gerarContornoEBase(poligonosTexto, 6, 3);

    const larguraPoligonos = (pols: typeof menor.contorno) => {
      let minX = Infinity;
      let maxX = -Infinity;
      for (const p of pols) {
        for (const pt of p.exterior) {
          if (pt.x < minX) minX = pt.x;
          if (pt.x > maxX) maxX = pt.x;
        }
      }
      return maxX - minX;
    };

    expect(larguraPoligonos(maior.contorno)).toBeGreaterThan(larguraPoligonos(menor.contorno));
    expect(larguraPoligonos(maior.base)).toBeGreaterThan(larguraPoligonos(menor.base));
  });

  it('aumentar espessura altera somente o Z da camada correspondente e o empilhamento total', async () => {
    const padrao = await gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'FL3D' });
    const textoMaisAlto = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: 'FL3D',
      espessuraTextoMm: 9,
    });

    expect(textoMaisAlto.malhas3D.base.caixa.largura).toBeCloseTo(
      padrao.malhas3D.base.caixa.largura,
      4,
    );
    expect(textoMaisAlto.malhas3D.base.caixa.maxZ).toBeCloseTo(padrao.malhas3D.base.caixa.maxZ, 4);
    expect(textoMaisAlto.malhas3D.contorno.caixa.maxZ).toBeCloseTo(
      padrao.malhas3D.contorno.caixa.maxZ,
      4,
    );
    expect(textoMaisAlto.malhas3D.texto.caixa.minZ).toBeCloseTo(
      padrao.malhas3D.texto.caixa.minZ,
      4,
    );
    expect(textoMaisAlto.malhas3D.texto.caixa.maxZ).toBeCloseTo(3 + 3 + 9, 4);
    expect(textoMaisAlto.dimensoesFinais.espessuraTotalMm).toBeCloseTo(15, 4);
  });

  it('mantém os furos internos de "o" e "@" como áreas vazias', async () => {
    const resO = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: 'o',
      larguraTotalMm: 80,
    });
    const polO = resO.camadas2D.texto.poligonos[0]!;
    expect(polO.furos.length).toBe(1);

    const furoO = polO.furos[0]!;
    const centroFuroO = furoO.reduce(
      (acc, p) => ({ x: acc.x + p.x / furoO.length, y: acc.y + p.y / furoO.length }),
      { x: 0, y: 0 },
    );
    expect(pontoEstaNoAnel(centroFuroO, furoO)).toBe(true);

    // Nenhum triângulo do tampo da camada texto pode cobrir o centro do furo.
    const pos = resO.malhas3D.texto.posicoes;
    const zTopo = resO.malhas3D.texto.caixa.maxZ;
    for (let t = 0; t < resO.malhas3D.texto.quantidadeTriangulos; t++) {
      const i = t * 9;
      if (
        Math.abs(pos[i + 2]! - zTopo) < 1e-3 &&
        Math.abs(pos[i + 5]! - zTopo) < 1e-3 &&
        Math.abs(pos[i + 8]! - zTopo) < 1e-3
      ) {
        const tri = [
          { x: pos[i]!, y: pos[i + 1]! },
          { x: pos[i + 3]!, y: pos[i + 4]! },
          { x: pos[i + 6]!, y: pos[i + 7]! },
        ];
        expect(pontoEstaNoAnel(centroFuroO, tri)).toBe(false);
      }
    }

    const resArroba = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: '@',
      larguraTotalMm: 100,
    });
    expect(resArroba.camadas2D.texto.poligonos[0]!.furos.length).toBeGreaterThanOrEqual(1);
    verificarMalhaFechadaEValida(resArroba.malhas3D.texto);
  });

  it('gera geometria válida para acentos, cedilha e texto misto', async () => {
    for (const texto of ['João', 'Açúcar', 'coração', 'FL3D', '@FL3DSignMaker']) {
      const resultado = await gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto });
      verificarMalhaFechadaEValida(resultado.malhas3D.base);
      verificarMalhaFechadaEValida(resultado.malhas3D.contorno);
      verificarMalhaFechadaEValida(resultado.malhas3D.texto);
    }
  });

  it('preserva o pingo do "i", une com contorno suficiente e avisa se a base ficar dividida', async () => {
    const letraIUnida = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: 'oi',
      larguraTotalMm: 120,
      distanciaContornoMm: 4,
      distanciaBaseMm: 4,
    });
    expect(letraIUnida.camadas2D.texto.quantidadeIlhas).toBe(3); // 'o', haste do 'i', pingo do 'i'
    expect(letraIUnida.camadas2D.base.quantidadeIlhas).toBe(1);
    expect(letraIUnida.avisos.some((a) => a.codigo === 'PARTES_DESCONECTADAS_NA_BASE')).toBe(false);

    const separado = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: 'i',
      larguraTotalMm: 60,
      distanciaContornoMm: 1,
      distanciaBaseMm: 1,
    });
    expect(separado.camadas2D.texto.quantidadeIlhas).toBe(2);
    expect(separado.camadas2D.base.quantidadeIlhas).toBe(2);
    expect(separado.avisos.some((a) => a.codigo === 'PARTES_DESCONECTADAS_NA_BASE')).toBe(true);
  });

  it('mantém a mesma origem (0, 0) e alinhamento X/Y entre base, contorno e texto', async () => {
    const resultado = await gerarLetreiro(fonte, VALORES_INICIAIS);
    const { base, contorno, texto } = resultado.malhas3D;

    const centroBaseX = (base.caixa.minX + base.caixa.maxX) * 0.5;
    const centroBaseY = (base.caixa.minY + base.caixa.maxY) * 0.5;
    expect(Math.abs(centroBaseX)).toBeLessThan(0.01);
    expect(Math.abs(centroBaseY)).toBeLessThan(0.01);

    expect(contorno.caixa.minX).toBeGreaterThan(base.caixa.minX);
    expect(contorno.caixa.maxX).toBeLessThan(base.caixa.maxX);
    expect(texto.caixa.minX).toBeGreaterThan(contorno.caixa.minX);
    expect(texto.caixa.maxX).toBeLessThan(contorno.caixa.maxX);

    expect(base.caixa.minZ).toBeCloseTo(0, 4);
    expect(contorno.caixa.minZ).toBeCloseTo(base.caixa.maxZ, 4);
    expect(texto.caixa.minZ).toBeCloseTo(contorno.caixa.maxZ, 4);
  });
});
