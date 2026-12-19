// Camada de dados com duas opções:
// - Com COSMOS_CONNECTION_STRING: usa o Cosmos DB (nuvem)
// - Sem ela: salva num arquivo JSON local (para rodar no PC sem emulador)
const fs = require('fs/promises');
const path = require('path');

function repoCosmos() {
  const { getContainer } = require('./cosmos');
  return {
    async listar() {
      const c = await getContainer();
      const { resources } = await c.items.query('SELECT * FROM c ORDER BY c.criadoEm DESC').fetchAll();
      return resources;
    },
    async obter(id) {
      const c = await getContainer();
      try {
        const { resource } = await c.item(id, id).read();
        return resource || null;
      } catch (e) {
        if (e.code === 404) return null;
        throw e;
      }
    },
    async criar(item) {
      const c = await getContainer();
      const { resource } = await c.items.create(item);
      return resource;
    },
    async atualizar(item) {
      const c = await getContainer();
      const { resource } = await c.item(item.id, item.id).replace(item);
      return resource;
    },
    async excluir(id) {
      const c = await getContainer();
      try {
        await c.item(id, id).delete();
        return true;
      } catch (e) {
        if (e.code === 404) return false;
        throw e;
      }
    },
  };
}

function repoArquivo() {
  const arquivo = process.env.LOCAL_DB_FILE || path.join(__dirname, '..', '..', 'dados-local.json');

  async function ler() {
    try {
      return JSON.parse(await fs.readFile(arquivo, 'utf8'));
    } catch {
      return [];
    }
  }
  const gravar = (dados) => fs.writeFile(arquivo, JSON.stringify(dados, null, 2));

  return {
    async listar() {
      const dados = await ler();
      return dados.sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
    },
    async obter(id) {
      return (await ler()).find((i) => i.id === id) || null;
    },
    async criar(item) {
      const dados = await ler();
      dados.push(item);
      await gravar(dados);
      return item;
    },
    async atualizar(item) {
      const dados = await ler();
      const i = dados.findIndex((d) => d.id === item.id);
      if (i === -1) return null;
      dados[i] = item;
      await gravar(dados);
      return item;
    },
    async excluir(id) {
      const dados = await ler();
      const resto = dados.filter((d) => d.id !== id);
      if (resto.length === dados.length) return false;
      await gravar(resto);
      return true;
    },
  };
}

const repo = process.env.COSMOS_CONNECTION_STRING ? repoCosmos() : repoArquivo();

module.exports = { repo };
