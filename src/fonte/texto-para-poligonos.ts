import type { Font, Glyph } from 'opentype.js';
import { CONFIGURACAO_GEOMETRIA } from '../configuracao/valores-iniciais';
import type { CaixaDelimitadora2D, Ponto2D } from '../dominio/tipos';

export class ErroCaractereNaoSuportado extends Error {
  readonly caracteresNaoSuportados: string[];

  constructor(caracteres: string[]) {
    const lista = caracteres.map((c) => `"${c}"`).join(', ');
    const mensagem =
      caracteres.length === 1
        ? `A fonte selecionada não suporta o caractere ${lista}.`
        : `A fonte selecionada não suporta os caracteres: ${lista}.`;
    super(mensagem);
    this.name = 'ErroCaractereNaoSuportado';
    this.caracteresNaoSuportados = caracteres;
  }
}

export interface ContornoGlifo {
  caractere: string;
  aneis: Ponto2D[][];
}

export interface ResultadoContornosTexto {
  glifos: ContornoGlifo[];
  unidadesPorEm: number;
  caixaBruta: CaixaDelimitadora2D;
}

function distanciaPontoSegmento(p: Ponto2D, a: Ponto2D, b: Ponto2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-12) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

function pontoMedio(a: Ponto2D, b: Ponto2D): Ponto2D {
  return { x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 };
}

function adicionarPontoSeDistinto(anel: Ponto2D[], ponto: Ponto2D): void {
  const ultimo = anel[anel.length - 1];
  if (!ultimo || Math.hypot(ponto.x - ultimo.x, ponto.y - ultimo.y) > 1e-6) {
    anel.push(ponto);
  }
}

function achatarQuadratica(
  p0: Ponto2D,
  p1: Ponto2D,
  p2: Ponto2D,
  tolerancia: number,
  profundidade: number,
  destino: Ponto2D[],
): void {
  if (
    profundidade >= CONFIGURACAO_GEOMETRIA.profundidadeMaximaCurva ||
    distanciaPontoSegmento(p1, p0, p2) <= tolerancia
  ) {
    adicionarPontoSeDistinto(destino, p2);
    return;
  }
  const q0 = pontoMedio(p0, p1);
  const q1 = pontoMedio(p1, p2);
  const r = pontoMedio(q0, q1);
  achatarQuadratica(p0, q0, r, tolerancia, profundidade + 1, destino);
  achatarQuadratica(r, q1, p2, tolerancia, profundidade + 1, destino);
}

function achatarCubica(
  p0: Ponto2D,
  p1: Ponto2D,
  p2: Ponto2D,
  p3: Ponto2D,
  tolerancia: number,
  profundidade: number,
  destino: Ponto2D[],
): void {
  const d1 = distanciaPontoSegmento(p1, p0, p3);
  const d2 = distanciaPontoSegmento(p2, p0, p3);
  if (
    profundidade >= CONFIGURACAO_GEOMETRIA.profundidadeMaximaCurva ||
    Math.max(d1, d2) <= tolerancia
  ) {
    adicionarPontoSeDistinto(destino, p3);
    return;
  }
  const p01 = pontoMedio(p0, p1);
  const p12 = pontoMedio(p1, p2);
  const p23 = pontoMedio(p2, p3);
  const p012 = pontoMedio(p01, p12);
  const p123 = pontoMedio(p12, p23);
  const p0123 = pontoMedio(p012, p123);

  achatarCubica(p0, p01, p012, p0123, tolerancia, profundidade + 1, destino);
  achatarCubica(p0123, p123, p23, p3, tolerancia, profundidade + 1, destino);
}

function fecharAnelSeValido(anel: Ponto2D[], destino: Ponto2D[][]): void {
  if (anel.length < 3) {
    return;
  }
  const primeiro = anel[0];
  const ultimo = anel[anel.length - 1];
  if (primeiro && ultimo && Math.hypot(primeiro.x - ultimo.x, primeiro.y - ultimo.y) <= 1e-6) {
    anel.pop();
  }
  if (anel.length >= 3) {
    destino.push(anel);
  }
}

function extrairAneisDoGlifo(
  glifo: Glyph,
  cursorX: number,
  unidadesPorEm: number,
  tolerancia: number,
): Ponto2D[][] {
  // OpenType.js gera Y apontando para baixo no canvas; invertemos Y para o plano cartesiano Y-up.
  const caminho = glifo.getPath(cursorX, 0, unidadesPorEm);
  const aneis: Ponto2D[][] = [];
  let anelAtual: Ponto2D[] = [];
  let pontoAtual: Ponto2D = { x: cursorX, y: 0 };

  for (const comando of caminho.commands) {
    if (comando.type === 'M') {
      fecharAnelSeValido(anelAtual, aneis);
      pontoAtual = { x: comando.x, y: -comando.y };
      anelAtual = [pontoAtual];
    } else if (comando.type === 'L') {
      pontoAtual = { x: comando.x, y: -comando.y };
      adicionarPontoSeDistinto(anelAtual, pontoAtual);
    } else if (comando.type === 'Q') {
      const p1: Ponto2D = { x: comando.x1, y: -comando.y1 };
      const p2: Ponto2D = { x: comando.x, y: -comando.y };
      achatarQuadratica(pontoAtual, p1, p2, tolerancia, 0, anelAtual);
      pontoAtual = p2;
    } else if (comando.type === 'C') {
      const p1: Ponto2D = { x: comando.x1, y: -comando.y1 };
      const p2: Ponto2D = { x: comando.x2, y: -comando.y2 };
      const p3: Ponto2D = { x: comando.x, y: -comando.y };
      achatarCubica(pontoAtual, p1, p2, p3, tolerancia, 0, anelAtual);
      pontoAtual = p3;
    } else if (comando.type === 'Z') {
      fecharAnelSeValido(anelAtual, aneis);
      anelAtual = [];
    }
  }
  fecharAnelSeValido(anelAtual, aneis);
  return aneis;
}

/**
 * Verifica caracteres não suportados na fonte e converte o texto em contornos 2D
 * na escala nativa da fonte (unidades por EM), mantendo kerning e espaçamento.
 */
export function textoParaContornos(
  fonte: Font,
  textoBruto: string,
  espacamentoLetras: number,
): ResultadoContornosTexto {
  const texto = textoBruto.normalize('NFC').trim();
  const caracteres = [...texto];

  const naoSuportados: string[] = [];
  for (const caractere of caracteres) {
    if (caractere === '\n' || caractere === '\r' || caractere === '\t') {
      if (!naoSuportados.includes(caractere)) {
        naoSuportados.push(caractere === '\n' ? 'quebra de linha' : 'tabulação');
      }
      continue;
    }
    if (fonte.charToGlyphIndex(caractere) === 0) {
      if (!naoSuportados.includes(caractere)) {
        naoSuportados.push(caractere);
      }
    }
  }

  if (naoSuportados.length > 0) {
    throw new ErroCaractereNaoSuportado(naoSuportados);
  }

  const unidadesPorEm = fonte.unitsPerEm || 1000;
  const tolerancia = CONFIGURACAO_GEOMETRIA.toleranciaCurvaPorEm * unidadesPorEm;
  const ajusteTracking =
    (espacamentoLetras - 1.0) * unidadesPorEm * CONFIGURACAO_GEOMETRIA.fatorEspacamentoExtra;

  const glifos: ContornoGlifo[] = [];
  let cursorX = 0;
  let glifoAnterior: Glyph | null = null;

  for (let i = 0; i < caracteres.length; i++) {
    const caractere = caracteres[i]!;
    const glifo = fonte.charToGlyph(caractere);

    if (glifoAnterior) {
      cursorX += fonte.getKerningValue(glifoAnterior, glifo);
    }

    const aneis = extrairAneisDoGlifo(glifo, cursorX, unidadesPorEm, tolerancia);
    if (aneis.length > 0) {
      glifos.push({ caractere, aneis });
    }

    const avancoBase = glifo.advanceWidth ?? unidadesPorEm * 0.5;
    const avancoComEspacamento = Math.max(avancoBase * 0.2, avancoBase + ajusteTracking);
    cursorX += avancoComEspacamento;
    glifoAnterior = glifo;
  }

  if (glifos.length === 0) {
    throw new Error('O texto informado não possui desenhos visíveis para gerar o letreiro.');
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const g of glifos) {
    for (const anel of g.aneis) {
      for (const p of anel) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
    }
  }

  return {
    glifos,
    unidadesPorEm,
    caixaBruta: {
      minX,
      minY,
      maxX,
      maxY,
      largura: maxX - minX,
      altura: maxY - minY,
    },
  };
}
