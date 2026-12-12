import Clipper2Z, { type MainModule, type PathD, type PathsD, type PolyPathD } from 'clipper2-wasm';
import { CONFIGURACAO_GEOMETRIA } from '../configuracao/valores-iniciais';
import type { PoligonoComFuros, Ponto2D } from '../dominio/tipos';

export type ModuloClipper = MainModule;

let promessaModulo: Promise<ModuloClipper> | null = null;

/**
 * Inicializa e reutiliza o módulo WebAssembly do Clipper2 em ambiente browser ou Node.
 */
export async function obterClipper(): Promise<ModuloClipper> {
  if (!promessaModulo) {
    promessaModulo = Clipper2Z();
  }
  return promessaModulo;
}

/**
 * Remove vértices consecutivos muito próximos para evitar triângulos degenerados
 * quando as coordenadas forem convertidas para Float32 no STL binário.
 */
export function limparAnel(
  pontos: readonly Ponto2D[],
  distanciaMinima = CONFIGURACAO_GEOMETRIA.distanciaMinimaVerticeMm,
): Ponto2D[] {
  if (pontos.length < 3) {
    return [];
  }

  const limpos: Ponto2D[] = [];
  for (const ponto of pontos) {
    const ultimo = limpos[limpos.length - 1];
    if (!ultimo || Math.hypot(ponto.x - ultimo.x, ponto.y - ultimo.y) >= distanciaMinima) {
      limpos.push({ x: ponto.x, y: ponto.y });
    }
  }

  while (limpos.length >= 3) {
    const primeiro = limpos[0]!;
    const ultimo = limpos[limpos.length - 1]!;
    if (Math.hypot(primeiro.x - ultimo.x, primeiro.y - ultimo.y) < distanciaMinima) {
      limpos.pop();
    } else {
      break;
    }
  }

  return limpos.length >= 3 ? limpos : [];
}

export function criarPathsD(clipper: ModuloClipper, aneis: readonly Ponto2D[][]): PathsD {
  const paths = new clipper.PathsD();
  for (const anel of aneis) {
    if (anel.length < 3) continue;
    const coordenadas: number[] = new Array(anel.length * 2);
    for (let i = 0; i < anel.length; i++) {
      const p = anel[i]!;
      coordenadas[i * 2] = p.x;
      coordenadas[i * 2 + 1] = p.y;
    }
    const path = clipper.MakePathD(coordenadas);
    paths.push_back(path);
    path.delete();
  }
  return paths;
}

export function poligonosParaPathsD(
  clipper: ModuloClipper,
  poligonos: readonly PoligonoComFuros[],
): PathsD {
  const aneis: Ponto2D[][] = [];
  for (const poligono of poligonos) {
    aneis.push(poligono.exterior);
    for (const furo of poligono.furos) {
      aneis.push(furo);
    }
  }
  return criarPathsD(clipper, aneis);
}

function areaAssinadaAnel(pontos: readonly Ponto2D[]): number {
  let soma = 0;
  for (let i = 0; i < pontos.length; i++) {
    const a = pontos[i]!;
    const b = pontos[(i + 1) % pontos.length]!;
    soma += a.x * b.y - b.x * a.y;
  }
  return soma * 0.5;
}

function pathDParaPontos(path: PathD): Ponto2D[] {
  // O layout de PathD.view() em clipper2z possui passo 3: [x, y, z, ...].
  const dados = path.view();
  const pontos: Ponto2D[] = [];
  for (let i = 0; i < dados.length; i += 3) {
    pontos.push({ x: dados[i]!, y: dados[i + 1]! });
  }
  return limparAnel(pontos);
}

function coletarArvorePoligonos(no: PolyPathD, destino: PoligonoComFuros[]): void {
  const quantidadeFilhos = no.count();
  for (let i = 0; i < quantidadeFilhos; i++) {
    const filho = no.child(i);
    if (!filho.isHole()) {
      // child() e polygon() retornam ponteiros emprestados pertencentes à árvore raiz; não devem usar .delete().
      const pontosExterior = pathDParaPontos(filho.polygon());

      if (
        pontosExterior.length >= 3 &&
        Math.abs(areaAssinadaAnel(pontosExterior)) >= CONFIGURACAO_GEOMETRIA.areaMinimaPoligonoMm2
      ) {
        if (areaAssinadaAnel(pontosExterior) < 0) {
          pontosExterior.reverse();
        }

        const furos: Ponto2D[][] = [];
        const qtdNetos = filho.count();
        for (let j = 0; j < qtdNetos; j++) {
          const furoNo = filho.child(j);
          const pontosFuro = pathDParaPontos(furoNo.polygon());

          if (
            pontosFuro.length >= 3 &&
            Math.abs(areaAssinadaAnel(pontosFuro)) >= CONFIGURACAO_GEOMETRIA.areaMinimaPoligonoMm2
          ) {
            if (areaAssinadaAnel(pontosFuro) > 0) {
              pontosFuro.reverse();
            }
            furos.push(pontosFuro);
          }

          // Caso exista alguma ilha sólida dentro de um furo, ela vira outro polígono.
          if (furoNo.count() > 0) {
            coletarArvorePoligonos(furoNo, destino);
          }
        }

        destino.push({ exterior: pontosExterior, furos });
      }
    } else {
      coletarArvorePoligonos(filho, destino);
    }
  }
}

/**
 * Converte um conjunto de caminhos Clipper2 em polígonos estruturados (exterior CCW + furos CW),
 * resolvendo auto-interseções e hierarquia de furos com FillRule.NonZero.
 */
export function resolverPoligonos(clipper: ModuloClipper, paths: PathsD): PoligonoComFuros[] {
  const simplificados = clipper.SimplifyPathsD(
    paths,
    CONFIGURACAO_GEOMETRIA.distanciaMinimaVerticeMm,
    true,
  );
  const vazios = new clipper.PathsD();
  const arvore = new clipper.PolyPathD();

  try {
    clipper.BooleanOpOutD(
      clipper.ClipType.Union,
      clipper.FillRule.NonZero,
      simplificados,
      vazios,
      arvore,
      CONFIGURACAO_GEOMETRIA.precisaoClipperDecimais,
    );
    const resultado: PoligonoComFuros[] = [];
    coletarArvorePoligonos(arvore, resultado);
    return resultado;
  } finally {
    simplificados.delete();
    vazios.delete();
    arvore.delete();
  }
}
