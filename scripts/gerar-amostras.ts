import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { VALORES_INICIAIS } from '../src/configuracao/valores-iniciais';
import { exportarTresCamadasStl } from '../src/exportacao/exportar-stl';
import { carregarFonteDeBuffer } from '../src/fonte/carregar-fonte';
import { gerarLetreiro } from '../src/geometria/gerar-camadas';

const TEXTOS_AMOSTRA = ['@FL3DSignMaker', 'João', 'Açúcar', 'coração'];

async function executar(): Promise<void> {
  const caminhoFonte = resolve(process.cwd(), 'public/fontes/Poppins-Bold.ttf');
  const pastaAmostras = resolve(process.cwd(), 'amostras');
  mkdirSync(pastaAmostras, { recursive: true });

  const buffer = readFileSync(caminhoFonte);
  const arrayBuffer = buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength);
  const fonte = carregarFonteDeBuffer(arrayBuffer, 'Poppins-Bold.ttf');

  console.log('Gerando amostras STL em:', pastaAmostras);
  console.log('--------------------------------------------------------------------------');

  for (const texto of TEXTOS_AMOSTRA) {
    const resultado = await gerarLetreiro(fonte, { ...VALORES_INICIAIS, texto });
    const arquivos = exportarTresCamadasStl(resultado, texto);

    for (const arquivo of arquivos) {
      writeFileSync(resolve(pastaAmostras, arquivo.nomeArquivo), arquivo.conteudo);
    }

    const { larguraMm, alturaMm, espessuraTotalMm } = resultado.dimensoesFinais;
    const triBase = resultado.malhas3D.base.quantidadeTriangulos;
    const triContorno = resultado.malhas3D.contorno.quantidadeTriangulos;
    const triTexto = resultado.malhas3D.texto.quantidadeTriangulos;

    console.log(
      `Texto: "${texto}" | Dimensões: ${larguraMm.toFixed(2)} x ${alturaMm.toFixed(2)} x ${espessuraTotalMm.toFixed(2)} mm | Triângulos -> base: ${triBase}, contorno: ${triContorno}, texto: ${triTexto}`,
    );
    for (const arquivo of arquivos) {
      console.log(`  - ${arquivo.nomeArquivo} (${arquivo.conteudo.byteLength} bytes)`);
    }
  }
}

executar().catch((erro) => {
  console.error('Falha ao gerar amostras STL:', erro);
  process.exit(1);
});
