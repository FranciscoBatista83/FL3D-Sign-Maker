export interface FonteEmbutida {
  id: string;
  nome: string;
  arquivo: string;
  licenca: string;
}

export interface ParametrosLetreiro {
  texto: string;
  fonteId: string;
  larguraTotalMm: number;
  distanciaContornoMm: number;
  distanciaBaseMm: number;
  espessuraBaseMm: number;
  espessuraContornoMm: number;
  espessuraTextoMm: number;
  espacamentoLetras: number;
  corBase: string;
  corContorno: string;
  corTexto: string;
}

export interface Ponto2D {
  x: number;
  y: number;
}

export interface PoligonoComFuros {
  exterior: Ponto2D[];
  furos: Ponto2D[][];
}

export interface CaixaDelimitadora2D {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  largura: number;
  altura: number;
}

export interface CaixaDelimitadora3D extends CaixaDelimitadora2D {
  minZ: number;
  maxZ: number;
  espessura: number;
}

export type NomeCamada = 'base' | 'contorno' | 'texto';

export interface Camada2D {
  nome: NomeCamada;
  poligonos: PoligonoComFuros[];
  caixa: CaixaDelimitadora2D;
  quantidadeIlhas: number;
}

export interface Malha3D {
  nome: NomeCamada;
  /** Lista plana [x0, y0, z0, x1, y1, z1, ...] com 3 vértices por triângulo. */
  posicoes: Float32Array;
  /** Normais planas correspondentes por vértice. */
  normais: Float32Array;
  quantidadeTriangulos: number;
  caixa: CaixaDelimitadora3D;
}

export interface ResultadoLetreiro {
  camadas2D: {
    base: Camada2D;
    contorno: Camada2D;
    texto: Camada2D;
  };
  malhas3D: {
    base: Malha3D;
    contorno: Malha3D;
    texto: Malha3D;
  };
  dimensoesFinais: {
    larguraMm: number;
    alturaMm: number;
    espessuraTotalMm: number;
  };
  avisos: MensagemValidacao[];
}

export type SeveridadeMensagem = 'erro' | 'aviso' | 'info';

export interface MensagemValidacao {
  codigo: string;
  severidade: SeveridadeMensagem;
  mensagem: string;
  campo?: keyof ParametrosLetreiro;
}

export interface ResultadoValidacao {
  valido: boolean;
  erros: MensagemValidacao[];
  avisos: MensagemValidacao[];
}
