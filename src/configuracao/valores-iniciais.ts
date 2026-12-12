import type { FonteEmbutida, ParametrosLetreiro } from '../dominio/tipos';

export const FONTES_EMBUTIDAS: readonly FonteEmbutida[] = [
  {
    id: 'poppins-bold',
    nome: 'Poppins',
    arquivo: '/fontes/Poppins-Bold.ttf',
    licenca: 'SIL Open Font License 1.1',
  },
  {
    id: 'varela-round',
    nome: 'Varela Round',
    arquivo: '/fontes/VarelaRound-Regular.ttf',
    licenca: 'SIL Open Font License 1.1',
  },
] as const;

export const VALORES_INICIAIS: ParametrosLetreiro = {
  texto: '@FL3DSignMaker',
  fonteId: 'poppins-bold',
  larguraTotalMm: 200,
  distanciaContornoMm: 3,
  distanciaBaseMm: 3,
  espessuraBaseMm: 3,
  espessuraContornoMm: 3,
  espessuraTextoMm: 4,
  espacamentoLetras: 1.0,
  corBase: '#F8B4D1',
  corContorno: '#FFFFFF',
  corTexto: '#F8B4D1',
};

export const LIMITES_PARAMETROS = {
  textoMaximoCaracteres: 80,
  larguraMinimaMm: 30,
  larguraMaximaMm: 1000,
  larguraMinimaTextoMm: 10,
  distanciaMinimaMm: 0.5,
  distanciaMaximaMm: 30,
  espessuraMinimaMm: 0.4,
  espessuraMaximaMm: 50,
  espessuraAvisoFinaMm: 1.2,
  espacamentoMinimo: 0.7,
  espacamentoMaximo: 1.6,
} as const;

/** Constantes de precisão geométrica em mm e em fração de unidades por EM. */
export const CONFIGURACAO_GEOMETRIA = {
  toleranciaCurvaPorEm: 0.0002,
  profundidadeMaximaCurva: 10,
  toleranciaArcoOffsetMm: 0.02,
  distanciaMinimaVerticeMm: 0.002,
  precisaoClipperDecimais: 4,
  limiteMiterClipper: 2,
  fatorEspacamentoExtra: 0.35,
  areaMinimaPoligonoMm2: 0.0001,
  toleranciaLarguraFinalMm: 0.01,
  maximoIteracoesEscala: 3,
} as const;
