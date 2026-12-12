import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import { validarParametros } from '../src/dominio/validar-parametros';
import { carregarFonteDeBuffer } from '../src/fonte/carregar-fonte';
import { ErroCaractereNaoSuportado } from '../src/fonte/texto-para-poligonos';
import { gerarLetreiro } from '../src/geometria/gerar-camadas';

function carregarFonteTeste() {
  const caminho = resolve(process.cwd(), 'public/fontes/Poppins-Bold.ttf');
  const buffer = readFileSync(caminho);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  return carregarFonteDeBuffer(arrayBuffer, 'Poppins-Bold.ttf');
}

describe('Validação de parâmetros e caracteres', () => {
  it('aceita os valores iniciais sugeridos sem erros', () => {
    const resultado = validarParametros(VALORES_INICIAIS);
    expect(resultado.valido).toBe(true);
    expect(resultado.erros).toHaveLength(0);
    expect(resultado.avisos).toHaveLength(0);
  });

  it('rejeita texto vazio ou somente espaços com mensagem em português', () => {
    const resultado = validarParametros({ ...VALORES_INICIAIS, texto: '   ' });
    expect(resultado.valido).toBe(false);
    expect(resultado.erros[0]?.codigo).toBe('TEXTO_VAZIO');
    expect(resultado.erros[0]?.mensagem).toMatch(/texto/i);
  });

  it('rejeita largura ou espessura fora dos limites seguros', () => {
    const larguraBaixa = validarParametros({ ...VALORES_INICIAIS, larguraTotalMm: 10 });
    expect(larguraBaixa.valido).toBe(false);
    expect(larguraBaixa.erros[0]?.codigo).toBe('LARGURA_FORA_DO_LIMITE');

    const espessuraZero = validarParametros({ ...VALORES_INICIAIS, espessuraBaseMm: 0.1 });
    expect(espessuraZero.valido).toBe(false);
    expect(espessuraZero.erros[0]?.codigo).toBe('ESPESSURA_FORA_DO_LIMITE');
  });

  it('emite aviso quando a espessura é muito fina para impressão, sem bloquear', () => {
    const resultado = validarParametros({ ...VALORES_INICIAIS, espessuraContornoMm: 0.8 });
    expect(resultado.valido).toBe(true);
    expect(resultado.avisos.some((a) => a.codigo === 'ESPESSURA_FINA')).toBe(true);
  });

  it('informa exatamente qual caractere não é suportado pela fonte', async () => {
    const fonte = carregarFonteTeste();
    await expect(gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'Oi🚀' })).rejects.toThrowError(
      ErroCaractereNaoSuportado,
    );

    await expect(gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'Oi🚀' })).rejects.toThrow(
      /🚀/,
    );
  });
});
