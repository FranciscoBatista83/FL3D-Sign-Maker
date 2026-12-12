import type { MensagemValidacao, SeveridadeMensagem } from '../dominio/tipos';

const ROTULOS_SEVERIDADE: Record<SeveridadeMensagem, string> = {
  erro: 'Erro',
  aviso: 'Atenção',
  info: 'Informação',
};

/**
 * Renderiza mensagens de validação, avisos de impressão ou confirmação de exportação
 * no painel de mensagens da interface.
 */
export function renderizarMensagens(
  container: HTMLElement,
  mensagens: readonly MensagemValidacao[],
): void {
  container.innerHTML = '';
  if (mensagens.length === 0) {
    container.hidden = true;
    return;
  }

  container.hidden = false;
  for (const item of mensagens) {
    const cartao = document.createElement('div');
    cartao.className = `mensagem-item mensagem-${item.severidade}`;
    cartao.setAttribute('role', item.severidade === 'erro' ? 'alert' : 'status');

    const titulo = document.createElement('strong');
    titulo.textContent = `${ROTULOS_SEVERIDADE[item.severidade]}: `;

    const texto = document.createElement('span');
    texto.textContent = item.mensagem;

    cartao.appendChild(titulo);
    cartao.appendChild(texto);
    container.appendChild(cartao);
  }
}
