const { CosmosClient } = require('@azure/cosmos');

const client = new CosmosClient(process.env.COSMOS_CONNECTION_STRING);
const DATABASE = process.env.COSMOS_DATABASE || 'inventario';
const CONTAINER = process.env.COSMOS_CONTAINER || 'equipamentos';

let container;

// Cria o banco e o container se ainda não existirem (útil no emulador local).
// Na nuvem eles já são criados pelo Terraform, então isso só confirma que existem.
async function getContainer() {
  if (container) return container;
  const { database } = await client.databases.createIfNotExists({ id: DATABASE });
  const res = await database.containers.createIfNotExists({
    id: CONTAINER,
    partitionKey: { paths: ['/id'] },
  });
  container = res.container;
  return container;
}

module.exports = { getContainer };
