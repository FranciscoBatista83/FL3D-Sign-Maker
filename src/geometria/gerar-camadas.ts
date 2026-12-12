import type { Font } from 'opentype.js';
import { CONFIGURACAO_GEOMETRIA } from '../configuracao/valores-iniciais';
import type {
  CaixaDelimitadora2D,
  Camada2D,
  MensagemValidacao,
  NomeCamada,
  ParametrosLetreiro,
  PoligonoComFuros,
  Ponto2D,
  ResultadoLetreiro,
} from '../dominio/tipos';
import { validarParametros } from '../dominio/validar-parametros';
import { textoParaContornos, type ContornoGlifo } from '../fonte/texto-para-poligonos';
import { deslocarPoligonos, unirAneis, unirPoligonos } from './deslocar-poligonos';
import { extrudarCamada } from './extrudar-camada';

export function calcularCaixa2D(poligonos: readonly PoligonoComFuros[]): CaixaDelimitadora2D {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const poligono of poligonos) {
    for (const p of poligono.exterior) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, largura: 0, altura: 0 };
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    largura: maxX - minX,
    altura: maxY - minY,
  };
}

function escalarGlifos(glifos: readonly ContornoGlifo[], escala: number): Ponto2D[][][] {
  return glifos.map((glifo) =>
    glifo.aneis.map((anel) => anel.map((p) => ({ x: p.x * escala, y: p.y * escala }))),
  );
}

function transladarPoligonos(
  poligonos: readonly PoligonoComFuros[],
  dx: number,
  dy: number,
): PoligonoComFuros[] {
  return poligonos.map((poligono) => ({
    exterior: poligono.exterior.map((p) => ({ x: p.x + dx, y: p.y + dy })),
    furos: poligono.furos.map((furo) => furo.map((p) => ({ x: p.x + dx, y: p.y + dy }))),
  }));
}

function criarCamada2D(nome: NomeCamada, poligonos: PoligonoComFuros[]): Camada2D {
  return {
    nome,
    poligonos,
    caixa: calcularCaixa2D(poligonos),
    quantidadeIlhas: poligonos.length,
  };
}

/**
 * Gera contorno e base diretamente a partir dos polígonos da camada texto já em milímetros.
 * Útil tanto no fluxo principal quanto para testes isolados de deslocamento.
 */
export async function gerarContornoEBase(
  poligonosTexto: readonly PoligonoComFuros[],
  distanciaContornoMm: number,
  distanciaBaseMm: number,
): Promise<{
  contorno: PoligonoComFuros[];
  base: PoligonoComFuros[];
}> {
  const contorno = await deslocarPoligonos(poligonosTexto, distanciaContornoMm);
  const base = await deslocarPoligonos(contorno, distanciaBaseMm);
  return { contorno, base };
}

/**
 * Executa todo o pipeline geométrico 2,5D:
 * 1. Valida parâmetros
 * 2. Converte glifos em polígonos com furos e tolerância de curva controlada
 * 3. Ajusta escala uniforme para que a largura final da base atinja `larguraTotalMm`
 * 4. Centraliza X/Y na origem (0, 0) da base e empilha Z a partir de Z = 0
 * 5. Extruda as três camadas em malhas 3D fechadas
 */
export async function gerarLetreiro(
  fonte: Font,
  parametros: ParametrosLetreiro,
): Promise<ResultadoLetreiro> {
  const validacao = validarParametros(parametros);
  if (!validacao.valido) {
    throw new Error(validacao.erros[0]?.mensagem ?? 'Parâmetros inválidos para gerar o letreiro.');
  }

  const avisos: MensagemValidacao[] = [...validacao.avisos];
  const contornos = textoParaContornos(fonte, parametros.texto, parametros.espacamentoLetras);

  if (contornos.caixaBruta.largura <= 0) {
    throw new Error('Não foi possível calcular a largura do texto informado.');
  }

  let larguraTextoAlvo =
    parametros.larguraTotalMm - 2 * (parametros.distanciaContornoMm + parametros.distanciaBaseMm);

  let poligonosTexto: PoligonoComFuros[] = [];
  let poligonosContorno: PoligonoComFuros[] = [];
  let poligonosBase: PoligonoComFuros[] = [];

  for (let tentativa = 0; tentativa < CONFIGURACAO_GEOMETRIA.maximoIteracoesEscala; tentativa++) {
    const escala = larguraTextoAlvo / contornos.caixaBruta.largura;
    const glifosEscalados = escalarGlifos(contornos.glifos, escala);

    // Une cada glifo individualmente primeiro para normalizar furos e evitar cancelamento em sobreposições.
    const porGlifo: PoligonoComFuros[] = [];
    for (const aneisGlifo of glifosEscalados) {
      const resolvidos = await unirAneis(aneisGlifo);
      porGlifo.push(...resolvidos);
    }

    poligonosTexto = await unirPoligonos(porGlifo);
    const deslocados = await gerarContornoEBase(
      poligonosTexto,
      parametros.distanciaContornoMm,
      parametros.distanciaBaseMm,
    );
    poligonosContorno = deslocados.contorno;
    poligonosBase = deslocados.base;

    const caixaBase = calcularCaixa2D(poligonosBase);
    const erroLargura = parametros.larguraTotalMm - caixaBase.largura;

    if (Math.abs(erroLargura) <= CONFIGURACAO_GEOMETRIA.toleranciaLarguraFinalMm) {
      break;
    }
    larguraTextoAlvo = Math.max(1, larguraTextoAlvo + erroLargura);
  }

  if (poligonosTexto.length === 0 || poligonosContorno.length === 0 || poligonosBase.length === 0) {
    throw new Error('Não foi possível gerar geometria sólida para o texto informado.');
  }

  // Origem (0, 0) no centro XY da base e Z = 0 apoiado na mesa de impressão.
  const caixaBaseBruta = calcularCaixa2D(poligonosBase);
  const deslocX = -(caixaBaseBruta.minX + caixaBaseBruta.maxX) * 0.5;
  const deslocY = -(caixaBaseBruta.minY + caixaBaseBruta.maxY) * 0.5;

  const baseCentralizada = transladarPoligonos(poligonosBase, deslocX, deslocY);
  const contornoCentralizado = transladarPoligonos(poligonosContorno, deslocX, deslocY);
  const textoCentralizado = transladarPoligonos(poligonosTexto, deslocX, deslocY);

  const camadaBase = criarCamada2D('base', baseCentralizada);
  const camadaContorno = criarCamada2D('contorno', contornoCentralizado);
  const camadaTexto = criarCamada2D('texto', textoCentralizado);

  if (camadaBase.quantidadeIlhas > 1) {
    avisos.push({
      codigo: 'PARTES_DESCONECTADAS_NA_BASE',
      severidade: 'aviso',
      mensagem: `Atenção: a base ficou dividida em ${camadaBase.quantidadeIlhas} partes soltas (como pingo do "i", acento ou palavras separadas). Aumente a distância do contorno ou da base se quiser uma única peça.`,
    });
  }

  const zBaseInicio = 0;
  const zBaseFim = parametros.espessuraBaseMm;
  const zContornoInicio = zBaseFim;
  const zContornoFim = zContornoInicio + parametros.espessuraContornoMm;
  const zTextoInicio = zContornoFim;
  const zTextoFim = zTextoInicio + parametros.espessuraTextoMm;

  const malhaBase = extrudarCamada(camadaBase, zBaseInicio, zBaseFim);
  const malhaContorno = extrudarCamada(camadaContorno, zContornoInicio, zContornoFim);
  const malhaTexto = extrudarCamada(camadaTexto, zTextoInicio, zTextoFim);

  return {
    camadas2D: {
      base: camadaBase,
      contorno: camadaContorno,
      texto: camadaTexto,
    },
    malhas3D: {
      base: malhaBase,
      contorno: malhaContorno,
      texto: malhaTexto,
    },
    dimensoesFinais: {
      larguraMm: malhaBase.caixa.largura,
      alturaMm: malhaBase.caixa.altura,
      espessuraTotalMm: zTextoFim,
    },
    avisos,
  };
}
