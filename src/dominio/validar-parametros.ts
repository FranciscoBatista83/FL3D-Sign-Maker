import { LIMITES_PARAMETROS } from '../configuracao/valores-iniciais';
import type { MensagemValidacao, ParametrosLetreiro, ResultadoValidacao } from './tipos';

function numeroValido(valor: number): boolean {
  return typeof valor === 'number' && Number.isFinite(valor);
}

/**
 * Valida os parâmetros numéricos e de texto antes de gerar a geometria.
 * Erros impedem a geração; avisos alertam a usuária sem bloquear a prévia.
 */
export function validarParametros(parametros: ParametrosLetreiro): ResultadoValidacao {
  const erros: MensagemValidacao[] = [];
  const avisos: MensagemValidacao[] = [];

  const textoLimpo = parametros.texto.trim();
  if (textoLimpo.length === 0) {
    erros.push({
      codigo: 'TEXTO_VAZIO',
      severidade: 'erro',
      campo: 'texto',
      mensagem: 'Digite o texto do letreiro antes de gerar ou exportar.',
    });
  } else if ([...textoLimpo].length > LIMITES_PARAMETROS.textoMaximoCaracteres) {
    erros.push({
      codigo: 'TEXTO_MUITO_LONGO',
      severidade: 'erro',
      campo: 'texto',
      mensagem: `O texto deve ter no máximo ${LIMITES_PARAMETROS.textoMaximoCaracteres} caracteres.`,
    });
  }

  if (
    !numeroValido(parametros.larguraTotalMm) ||
    parametros.larguraTotalMm < LIMITES_PARAMETROS.larguraMinimaMm ||
    parametros.larguraTotalMm > LIMITES_PARAMETROS.larguraMaximaMm
  ) {
    erros.push({
      codigo: 'LARGURA_FORA_DO_LIMITE',
      severidade: 'erro',
      campo: 'larguraTotalMm',
      mensagem: `A largura total deve ficar entre ${LIMITES_PARAMETROS.larguraMinimaMm} mm e ${LIMITES_PARAMETROS.larguraMaximaMm} mm.`,
    });
  }

  if (
    !numeroValido(parametros.distanciaContornoMm) ||
    parametros.distanciaContornoMm < LIMITES_PARAMETROS.distanciaMinimaMm ||
    parametros.distanciaContornoMm > LIMITES_PARAMETROS.distanciaMaximaMm
  ) {
    erros.push({
      codigo: 'DISTANCIA_CONTORNO_INVALIDA',
      severidade: 'erro',
      campo: 'distanciaContornoMm',
      mensagem: `A distância do contorno deve ficar entre ${LIMITES_PARAMETROS.distanciaMinimaMm} mm e ${LIMITES_PARAMETROS.distanciaMaximaMm} mm.`,
    });
  }

  if (
    !numeroValido(parametros.distanciaBaseMm) ||
    parametros.distanciaBaseMm < LIMITES_PARAMETROS.distanciaMinimaMm ||
    parametros.distanciaBaseMm > LIMITES_PARAMETROS.distanciaMaximaMm
  ) {
    erros.push({
      codigo: 'DISTANCIA_BASE_INVALIDA',
      severidade: 'erro',
      campo: 'distanciaBaseMm',
      mensagem: `A distância da base deve ficar entre ${LIMITES_PARAMETROS.distanciaMinimaMm} mm e ${LIMITES_PARAMETROS.distanciaMaximaMm} mm.`,
    });
  }

  if (
    numeroValido(parametros.larguraTotalMm) &&
    numeroValido(parametros.distanciaContornoMm) &&
    numeroValido(parametros.distanciaBaseMm)
  ) {
    const larguraLivreParaTexto =
      parametros.larguraTotalMm - 2 * (parametros.distanciaContornoMm + parametros.distanciaBaseMm);
    if (larguraLivreParaTexto < LIMITES_PARAMETROS.larguraMinimaTextoMm) {
      erros.push({
        codigo: 'MARGENS_MAIORES_QUE_LARGURA',
        severidade: 'erro',
        campo: 'larguraTotalMm',
        mensagem:
          'A largura total é pequena demais para as distâncias de contorno e base escolhidas. Aumente a largura ou reduza as bordas.',
      });
    }
  }

  const espessuras: Array<{
    campo: 'espessuraBaseMm' | 'espessuraContornoMm' | 'espessuraTextoMm';
    nome: string;
    valor: number;
  }> = [
    { campo: 'espessuraBaseMm', nome: 'da base', valor: parametros.espessuraBaseMm },
    { campo: 'espessuraContornoMm', nome: 'do contorno', valor: parametros.espessuraContornoMm },
    { campo: 'espessuraTextoMm', nome: 'do texto', valor: parametros.espessuraTextoMm },
  ];

  for (const item of espessuras) {
    if (
      !numeroValido(item.valor) ||
      item.valor < LIMITES_PARAMETROS.espessuraMinimaMm ||
      item.valor > LIMITES_PARAMETROS.espessuraMaximaMm
    ) {
      erros.push({
        codigo: 'ESPESSURA_FORA_DO_LIMITE',
        severidade: 'erro',
        campo: item.campo,
        mensagem: `A espessura ${item.nome} deve ficar entre ${LIMITES_PARAMETROS.espessuraMinimaMm} mm e ${LIMITES_PARAMETROS.espessuraMaximaMm} mm.`,
      });
    } else if (item.valor < LIMITES_PARAMETROS.espessuraAvisoFinaMm) {
      avisos.push({
        codigo: 'ESPESSURA_FINA',
        severidade: 'aviso',
        campo: item.campo,
        mensagem: `A espessura ${item.nome} (${item.valor.toFixed(1)} mm) está muito fina para impressão 3D e pode ficar frágil.`,
      });
    }
  }

  if (
    !numeroValido(parametros.espacamentoLetras) ||
    parametros.espacamentoLetras < LIMITES_PARAMETROS.espacamentoMinimo ||
    parametros.espacamentoLetras > LIMITES_PARAMETROS.espacamentoMaximo
  ) {
    erros.push({
      codigo: 'ESPACAMENTO_FORA_DO_LIMITE',
      severidade: 'erro',
      campo: 'espacamentoLetras',
      mensagem: `O espaçamento entre letras deve ficar entre ${LIMITES_PARAMETROS.espacamentoMinimo} e ${LIMITES_PARAMETROS.espacamentoMaximo}.`,
    });
  }

  return {
    valido: erros.length === 0,
    erros,
    avisos,
  };
}
