import { CONFIGURACAO_GEOMETRIA } from '../configuracao/valores-iniciais';
import type { PoligonoComFuros, Ponto2D } from '../dominio/tipos';
import { criarPathsD, obterClipper, poligonosParaPathsD, resolverPoligonos } from './clipper';

/**
 * Une múltiplos anéis 2D (inclusive furos e sobreposições) em polígonos limpos com furos.
 */
export async function unirAneis(aneis: readonly Ponto2D[][]): Promise<PoligonoComFuros[]> {
  if (aneis.length === 0) {
    return [];
  }
  const clipper = await obterClipper();
  const paths = criarPathsD(clipper, aneis);
  try {
    return resolverPoligonos(clipper, paths);
  } finally {
    paths.delete();
  }
}

/**
 * Une conjuntos de polígonos já normalizados em uma única camada sem sobreposições internas.
 */
export async function unirPoligonos(
  poligonos: readonly PoligonoComFuros[],
): Promise<PoligonoComFuros[]> {
  if (poligonos.length === 0) {
    return [];
  }
  const clipper = await obterClipper();
  const paths = poligonosParaPathsD(clipper, poligonos);
  try {
    return resolverPoligonos(clipper, paths);
  } finally {
    paths.delete();
  }
}

/**
 * Aplica deslocamento externo arredondado (JoinType.Round) em mm sobre uma camada de polígonos.
 * Partes próximas são fundidas automaticamente pelo Clipper2.
 */
export async function deslocarPoligonos(
  poligonos: readonly PoligonoComFuros[],
  distanciaMm: number,
): Promise<PoligonoComFuros[]> {
  if (poligonos.length === 0) {
    return [];
  }
  if (Math.abs(distanciaMm) < 1e-6) {
    return unirPoligonos(poligonos);
  }

  const clipper = await obterClipper();
  const entrada = poligonosParaPathsD(clipper, poligonos);
  const deslocados = clipper.InflatePathsD(
    entrada,
    distanciaMm,
    clipper.JoinType.Round,
    clipper.EndType.Polygon,
    CONFIGURACAO_GEOMETRIA.limiteMiterClipper,
    CONFIGURACAO_GEOMETRIA.precisaoClipperDecimais,
    CONFIGURACAO_GEOMETRIA.toleranciaArcoOffsetMm,
  );

  try {
    return resolverPoligonos(clipper, deslocados);
  } finally {
    entrada.delete();
    deslocados.delete();
  }
}
