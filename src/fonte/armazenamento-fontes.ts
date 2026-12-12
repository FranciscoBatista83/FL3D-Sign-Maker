export type OrigemFonteSalva = 'arquivo' | 'pc';

export interface FonteSalvaRegistro {
  id: string;
  nome: string;
  origem: OrigemFonteSalva;
  tamanhoBytes: number;
  buffer: ArrayBuffer;
  adicionadaEm: number;
}

const NOME_BANCO = 'fl3d-sign-maker-fontes';
const VERSAO_BANCO = 1;
const STORE_FONTES = 'fontes';
const STORE_PREFERENCIAS = 'preferencias';
const CHAVE_ULTIMA_FONTE = 'ultimaFonteId';

function obterIndexedDb(idbFactory?: IDBFactory): IDBFactory | null {
  if (idbFactory) {
    return idbFactory;
  }
  return typeof globalThis !== 'undefined' && 'indexedDB' in globalThis
    ? globalThis.indexedDB
    : null;
}

function abrirBanco(idbFactory?: IDBFactory): Promise<IDBDatabase | null> {
  const idb = obterIndexedDb(idbFactory);
  if (!idb) {
    return Promise.resolve(null);
  }

  return new Promise((resolver, rejeitar) => {
    const requisicao = idb.open(NOME_BANCO, VERSAO_BANCO);

    requisicao.onupgradeneeded = () => {
      const db = requisicao.result;
      if (!db.objectStoreNames.contains(STORE_FONTES)) {
        db.createObjectStore(STORE_FONTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFERENCIAS)) {
        db.createObjectStore(STORE_PREFERENCIAS, { keyPath: 'chave' });
      }
    };

    requisicao.onsuccess = () => resolver(requisicao.result);
    requisicao.onerror = () => rejeitar(requisicao.error ?? new Error('Erro ao abrir IndexedDB.'));
  });
}

function executarTransacao<T>(
  db: IDBDatabase,
  nomeStore: string,
  modo: IDBTransactionMode,
  acao: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolver, rejeitar) => {
    const tx = db.transaction(nomeStore, modo);
    const store = tx.objectStore(nomeStore);
    const req = acao(store);
    req.onsuccess = () => resolver(req.result);
    req.onerror = () => rejeitar(req.error ?? new Error('Erro na operação do IndexedDB.'));
  });
}

export async function salvarFonteLocal(
  registro: FonteSalvaRegistro,
  idbFactory?: IDBFactory,
): Promise<void> {
  const db = await abrirBanco(idbFactory);
  if (!db) return;
  try {
    await executarTransacao(db, STORE_FONTES, 'readwrite', (store) => store.put(registro));
  } finally {
    db.close();
  }
}

export async function listarFontesSalvas(idbFactory?: IDBFactory): Promise<FonteSalvaRegistro[]> {
  const db = await abrirBanco(idbFactory);
  if (!db) return [];
  try {
    const lista = await executarTransacao(db, STORE_FONTES, 'readonly', (store) => store.getAll());
    return (lista as FonteSalvaRegistro[]).sort((a, b) => a.adicionadaEm - b.adicionadaEm);
  } finally {
    db.close();
  }
}

export async function removerFonteSalva(id: string, idbFactory?: IDBFactory): Promise<void> {
  const db = await abrirBanco(idbFactory);
  if (!db) return;
  try {
    await executarTransacao(db, STORE_FONTES, 'readwrite', (store) => store.delete(id));
  } finally {
    db.close();
  }
}

export async function limparFontesSalvas(idbFactory?: IDBFactory): Promise<void> {
  const db = await abrirBanco(idbFactory);
  if (!db) return;
  try {
    await executarTransacao(db, STORE_FONTES, 'readwrite', (store) => store.clear());
    await executarTransacao(db, STORE_PREFERENCIAS, 'readwrite', (store) =>
      store.delete(CHAVE_ULTIMA_FONTE),
    );
  } finally {
    db.close();
  }
}

export async function salvarUltimaFonteSelecionada(
  fonteId: string,
  idbFactory?: IDBFactory,
): Promise<void> {
  const db = await abrirBanco(idbFactory);
  if (!db) return;
  try {
    await executarTransacao(db, STORE_PREFERENCIAS, 'readwrite', (store) =>
      store.put({ chave: CHAVE_ULTIMA_FONTE, valor: fonteId }),
    );
  } finally {
    db.close();
  }
}

export async function obterUltimaFonteSelecionada(idbFactory?: IDBFactory): Promise<string | null> {
  const db = await abrirBanco(idbFactory);
  if (!db) return null;
  try {
    const item = (await executarTransacao(db, STORE_PREFERENCIAS, 'readonly', (store) =>
      store.get(CHAVE_ULTIMA_FONTE),
    )) as { chave: string; valor: string } | undefined;
    return item?.valor ?? null;
  } finally {
    db.close();
  }
}
