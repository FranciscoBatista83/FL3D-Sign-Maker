import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { IDBFactory } from 'fake-indexeddb';
import opentype from 'opentype.js';
import { describe, expect, it } from 'vitest';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import {
  limparFontesSalvas,
  listarFontesSalvas,
  obterUltimaFonteSelecionada,
  removerFonteSalva,
  salvarFonteLocal,
  salvarUltimaFonteSelecionada,
} from '../src/fonte/armazenamento-fontes';
import {
  carregarDadosFonteInstalada,
  ErroAcessoFontesPc,
  listarFontesInstaladasNoPc,
  MENSAGEM_FONTES_PC_INDISPONIVEL,
  suportaFontesInstaladasNoPc,
} from '../src/fonte/fontes-pc';
import { ErroCaractereNaoSuportado } from '../src/fonte/texto-para-poligonos';
import {
  validarECarregarFonte,
  verificarCaracteresFaltantesNaFonte,
} from '../src/fonte/validar-arquivo-fonte';
import { gerarLetreiro } from '../src/geometria/gerar-camadas';

function lerFonteArquivoLocal(caminhoRelativo: string): ArrayBuffer {
  const buf = readFileSync(resolve(process.cwd(), caminhoRelativo));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}

function criarFonteOtfSinteticaParaTeste(): ArrayBuffer {
  const notdef = new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: 500,
    path: new opentype.Path(),
  });

  const caminhoA = new opentype.Path();
  caminhoA.moveTo(40, 0);
  caminhoA.lineTo(250, 700);
  caminhoA.lineTo(460, 0);
  caminhoA.lineTo(360, 0);
  caminhoA.lineTo(250, 380);
  caminhoA.lineTo(140, 0);
  caminhoA.close();

  const caminhoO = new opentype.Path();
  caminhoO.moveTo(50, 0);
  caminhoO.lineTo(450, 0);
  caminhoO.lineTo(450, 700);
  caminhoO.lineTo(50, 700);
  caminhoO.close();
  caminhoO.moveTo(150, 150);
  caminhoO.lineTo(150, 550);
  caminhoO.lineTo(350, 550);
  caminhoO.lineTo(350, 150);
  caminhoO.close();

  const glifoA = new opentype.Glyph({
    name: 'A',
    unicode: 65,
    advanceWidth: 520,
    path: caminhoA,
  });

  const glifoO = new opentype.Glyph({
    name: 'O',
    unicode: 79,
    advanceWidth: 520,
    path: caminhoO,
  });

  const fonte = new opentype.Font({
    familyName: 'FonteTesteOTF',
    styleName: 'Regular',
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    glyphs: [notdef, glifoA, glifoO],
  });

  return fonte.toArrayBuffer();
}

describe('Fontes adicionais (.ttf, .otf, PC e IndexedDB)', () => {
  it('valida, carrega e gera geometria com uma fonte .ttf adicionada', async () => {
    const bufferTtf = lerFonteArquivoLocal('public/fontes/VarelaRound-Regular.ttf');
    const { fonte, nomeReal } = validarECarregarFonte(bufferTtf, 'VarelaRound-Regular.ttf', true);

    expect(nomeReal).toContain('Varela Round');
    const resultado = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: '@FL3DSignMaker',
    });
    expect(resultado.malhas3D.base.quantidadeTriangulos).toBeGreaterThan(0);
    expect(Math.abs(resultado.dimensoesFinais.larguraMm - 200)).toBeLessThanOrEqual(0.1);
  });

  it('valida, carrega e gera geometria com uma fonte .otf válida (assinatura OTTO)', async () => {
    const bufferOtf = criarFonteOtfSinteticaParaTeste();
    const { fonte, nomeReal } = validarECarregarFonte(bufferOtf, 'FonteTeste.otf', true);

    expect(nomeReal).toBe('FonteTesteOTF');
    const resultado = await gerarLetreiro(fonte, {
      ...VALORES_INICIAIS,
      texto: 'AO',
      larguraTotalMm: 100,
    });
    expect(resultado.malhas3D.texto.quantidadeTriangulos).toBeGreaterThan(0);
    expect(resultado.camadas2D.texto.poligonos.some((p) => p.furos.length === 1)).toBe(true);
  });

  it('rejeita extensão errada, arquivo inválido renomeado e fonte sem caractere do texto', async () => {
    const bufferTtf = lerFonteArquivoLocal('public/fontes/Poppins-Bold.ttf');
    expect(() => validarECarregarFonte(bufferTtf, 'fonte.woff2', true)).toThrow(
      /Formato não suportado/i,
    );

    const textoPequeno = new TextEncoder().encode('curto');
    expect(() => validarECarregarFonte(textoPequeno.buffer, 'vazia.ttf', true)).toThrow(
      /vazio ou pequeno demais/i,
    );

    const textoFalso = new TextEncoder().encode(
      'Isto é um texto qualquer renomeado para parecer uma fonte TTF válida no sistema. '.repeat(3),
    );
    expect(() => validarECarregarFonte(textoFalso.buffer, 'falsa.ttf', true)).toThrow(
      /não é uma fonte TTF ou OTF válida/i,
    );

    const bufferOtf = criarFonteOtfSinteticaParaTeste();
    const { fonte } = validarECarregarFonte(bufferOtf, 'FonteTeste.otf', true);
    expect(verificarCaracteresFaltantesNaFonte(fonte, 'A@ç')).toEqual(['@', 'ç']);

    await expect(gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto: 'A@ç' })).rejects.toThrowError(
      ErroCaractereNaoSuportado,
    );
  });

  it('persiste, restaura, remove e limpa fontes salvas em IndexedDB local', async () => {
    const idb = new IDBFactory();
    const bufferTtf = lerFonteArquivoLocal('public/fontes/VarelaRound-Regular.ttf');

    await salvarFonteLocal(
      {
        id: 'custom-1',
        nome: 'Varela Round',
        origem: 'arquivo',
        tamanhoBytes: bufferTtf.byteLength,
        buffer: bufferTtf,
        adicionadaEm: 1000,
      },
      idb,
    );
    await salvarUltimaFonteSelecionada('custom-1', idb);

    const restauradas = await listarFontesSalvas(idb);
    expect(restauradas).toHaveLength(1);
    expect(restauradas[0]?.nome).toBe('Varela Round');
    expect(await obterUltimaFonteSelecionada(idb)).toBe('custom-1');

    const { fonte } = validarECarregarFonte(restauradas[0]!.buffer, restauradas[0]!.nome, false);
    expect(fonte.unitsPerEm).toBeGreaterThan(0);

    await removerFonteSalva('custom-1', idb);
    expect(await listarFontesSalvas(idb)).toHaveLength(0);

    await salvarFonteLocal(
      {
        id: 'custom-2',
        nome: 'Varela Round',
        origem: 'pc',
        tamanhoBytes: bufferTtf.byteLength,
        buffer: bufferTtf,
        adicionadaEm: 2000,
      },
      idb,
    );
    await limparFontesSalvas(idb);
    expect(await listarFontesSalvas(idb)).toHaveLength(0);
    expect(await obterUltimaFonteSelecionada(idb)).toBeNull();
  });

  it('trata ausência ou negação da Local Font Access API e carrega fonte do PC quando permitida', async () => {
    expect(suportaFontesInstaladasNoPc({})).toBe(false);
    await expect(listarFontesInstaladasNoPc({})).rejects.toThrowError(ErroAcessoFontesPc);
    await expect(listarFontesInstaladasNoPc({})).rejects.toThrow(MENSAGEM_FONTES_PC_INDISPONIVEL);

    const navegadorNegado = {
      queryLocalFonts: async () => {
        throw new Error('NotAllowedError');
      },
    };
    expect(suportaFontesInstaladasNoPc(navegadorNegado)).toBe(true);
    await expect(listarFontesInstaladasNoPc(navegadorNegado)).rejects.toThrow(
      MENSAGEM_FONTES_PC_INDISPONIVEL,
    );

    const bufferTtf = lerFonteArquivoLocal('public/fontes/VarelaRound-Regular.ttf');
    const navegadorPermitido = {
      queryLocalFonts: async () => [
        {
          family: 'Varela Round',
          fullName: 'Varela Round Regular',
          postscriptName: 'VarelaRound-Regular',
          style: 'Regular',
          blob: async () => new Blob([bufferTtf]),
        },
      ],
    };

    const lista = await listarFontesInstaladasNoPc(navegadorPermitido);
    expect(lista).toHaveLength(1);
    const carregada = await carregarDadosFonteInstalada(lista[0]!);
    expect(carregada.nomeReal).toBe('Varela Round');
    expect(carregada.fonte.numGlyphs).toBeGreaterThan(0);

    const muitasFontes = Array.from({ length: 250 }, (_, idx) => ({
      family: `Fonte ${String(idx).padStart(3, '0')}`,
      fullName: `Fonte ${String(idx).padStart(3, '0')} Regular`,
      postscriptName: `Fonte${idx}`,
      style: 'Regular',
      blob: async () => new Blob([bufferTtf]),
    }));
    const listaCompleta = await listarFontesInstaladasNoPc({
      queryLocalFonts: async () => muitasFontes,
    });
    expect(listaCompleta).toHaveLength(250);
  });
});
