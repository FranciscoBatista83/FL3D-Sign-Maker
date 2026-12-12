import type { CaixaDelimitadora3D, Camada2D, Malha3D, Ponto2D } from '../dominio/tipos';
import { triangularPoligono } from './triangular';

function empurrarTriangulo(
  posicoes: number[],
  normais: number[],
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  cx: number,
  cy: number,
  cz: number,
): void {
  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;

  let nx = aby * acz - abz * acy;
  let ny = abz * acx - abx * acz;
  let nz = abx * acy - aby * acx;
  const comp = Math.hypot(nx, ny, nz);
  if (comp <= 1e-12) {
    return;
  }
  nx /= comp;
  ny /= comp;
  nz /= comp;

  posicoes.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  normais.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
}

function extrudarParedesAnel(
  anel: readonly Ponto2D[],
  zInicio: number,
  zFim: number,
  posicoes: number[],
  normais: number[],
): void {
  const n = anel.length;
  for (let i = 0; i < n; i++) {
    const a = anel[i]!;
    const b = anel[(i + 1) % n]!;

    // Para contorno externo CCW e furos CW, (A0, B0, B1) e (A0, B1, A1) produzem normal para fora do sólido.
    empurrarTriangulo(posicoes, normais, a.x, a.y, zInicio, b.x, b.y, zInicio, b.x, b.y, zFim);
    empurrarTriangulo(posicoes, normais, a.x, a.y, zInicio, b.x, b.y, zFim, a.x, a.y, zFim);
  }
}

/**
 * Extruda uma camada 2D fechada ao longo do eixo Z, gerando tampo, fundo e paredes laterais
 * com normais consistentes apontando para fora do sólido.
 */
export function extrudarCamada(camada: Camada2D, zInicio: number, zFim: number): Malha3D {
  if (zFim <= zInicio) {
    throw new Error(`Intervalo Z inválido ao extrudar a camada "${camada.nome}".`);
  }

  const posicoes: number[] = [];
  const normais: number[] = [];

  for (const poligono of camada.poligonos) {
    const { vertices, indices } = triangularPoligono(poligono);

    // Tampo superior (zFim, normal +Z) e fundo inferior (zInicio, normal -Z).
    for (let i = 0; i < indices.length; i += 3) {
      const a = vertices[indices[i]!]!;
      const b = vertices[indices[i + 1]!]!;
      const c = vertices[indices[i + 2]!]!;

      empurrarTriangulo(posicoes, normais, a.x, a.y, zFim, b.x, b.y, zFim, c.x, c.y, zFim);
      empurrarTriangulo(posicoes, normais, a.x, a.y, zInicio, c.x, c.y, zInicio, b.x, b.y, zInicio);
    }

    extrudarParedesAnel(poligono.exterior, zInicio, zFim, posicoes, normais);
    for (const furo of poligono.furos) {
      extrudarParedesAnel(furo, zInicio, zFim, posicoes, normais);
    }
  }

  const posicoesFloat = new Float32Array(posicoes);
  const normaisFloat = new Float32Array(normais);

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < posicoesFloat.length; i += 3) {
    const x = posicoesFloat[i]!;
    const y = posicoesFloat[i + 1]!;
    const z = posicoesFloat[i + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const caixa: CaixaDelimitadora3D =
    posicoesFloat.length > 0
      ? {
          minX,
          minY,
          minZ,
          maxX,
          maxY,
          maxZ,
          largura: maxX - minX,
          altura: maxY - minY,
          espessura: maxZ - minZ,
        }
      : {
          minX: 0,
          minY: 0,
          minZ: zInicio,
          maxX: 0,
          maxY: 0,
          maxZ: zFim,
          largura: 0,
          altura: 0,
          espessura: zFim - zInicio,
        };

  return {
    nome: camada.nome,
    posicoes: posicoesFloat,
    normais: normaisFloat,
    quantidadeTriangulos: posicoesFloat.length / 9,
    caixa,
  };
}
