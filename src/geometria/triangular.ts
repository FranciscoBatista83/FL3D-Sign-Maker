import earcut from 'earcut';
import type { PoligonoComFuros, Ponto2D } from '../dominio/tipos';

export interface Triangulacao2D {
  /** Lista plana de pontos [x0, y0, x1, y1, ...]. */
  vertices: Ponto2D[];
  /** Índices em trios (i0, i1, i2) sempre em sentido anti-horário (+Z). */
  indices: number[];
}

/**
 * Triangula um polígono com furos usando Earcut e garante orientação anti-horária (CCW)
 * em todos os triângulos gerados.
 */
export function triangularPoligono(poligono: PoligonoComFuros): Triangulacao2D {
  const vertices: Ponto2D[] = [];
  const coordenadas: number[] = [];
  const indicesFuros: number[] = [];

  for (const p of poligono.exterior) {
    vertices.push(p);
    coordenadas.push(p.x, p.y);
  }

  for (const furo of poligono.furos) {
    if (furo.length < 3) continue;
    indicesFuros.push(vertices.length);
    for (const p of furo) {
      vertices.push(p);
      coordenadas.push(p.x, p.y);
    }
  }

  const indicesBrutos = earcut(coordenadas, indicesFuros.length > 0 ? indicesFuros : undefined, 2);

  const indices: number[] = [];
  for (let i = 0; i < indicesBrutos.length; i += 3) {
    const i0 = indicesBrutos[i]!;
    const i1 = indicesBrutos[i + 1]!;
    const i2 = indicesBrutos[i + 2]!;
    const a = vertices[i0]!;
    const b = vertices[i1]!;
    const c = vertices[i2]!;

    const produtoVetorial2D = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    if (Math.abs(produtoVetorial2D) <= 1e-10) {
      continue;
    }

    if (produtoVetorial2D > 0) {
      indices.push(i0, i1, i2);
    } else {
      indices.push(i0, i2, i1);
    }
  }

  return { vertices, indices };
}
