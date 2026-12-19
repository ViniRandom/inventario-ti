const { app } = require('@azure/functions');
const { randomUUID } = require('crypto');
const { repo } = require('../lib/repo');
const { exigirAcesso } = require('../lib/auth');

const CAMPOS = ['nome', 'tipo', 'patrimonio', 'responsavel', 'status'];
const STATUS = ['Em uso', 'Estoque', 'Manutenção', 'Descartado'];

// Mantém só os campos permitidos e valida os obrigatórios
function validar(body) {
  const dados = {};
  for (const c of CAMPOS) {
    if (typeof body?.[c] === 'string') dados[c] = body[c].trim().slice(0, 200);
  }
  if (!dados.nome || !dados.tipo) return { erro: 'Nome e tipo são obrigatórios' };
  if (dados.status && !STATUS.includes(dados.status)) return { erro: 'Status inválido' };
  return { dados };
}

async function lerBody(request) {
  try { return await request.json(); } catch { return null; }
}

// GET /api/equipamentos  |  POST /api/equipamentos
app.http('equipamentos', {
  route: 'equipamentos',
  methods: ['GET', 'POST'],
  authLevel: 'anonymous', // a autenticação é feita pelo Static Web Apps
  handler: async (request, context) => {
    const { user, erro } = exigirAcesso(request);
    if (erro) return erro;

    try {
      if (request.method === 'GET') {
        return { jsonBody: await repo.listar() };
      }

      const { dados, erro: invalido } = validar(await lerBody(request));
      if (invalido) return { status: 400, jsonBody: { erro: invalido } };

      const item = {
        id: randomUUID(),
        ...dados,
        status: dados.status || 'Estoque',
        criadoPor: user.userDetails,
        criadoEm: new Date().toISOString(),
      };
      return { status: 201, jsonBody: await repo.criar(item) };
    } catch (e) {
      context.error(e);
      return { status: 500, jsonBody: { erro: 'Erro interno' } };
    }
  },
});

// GET / PUT / DELETE /api/equipamentos/{id}
app.http('equipamento', {
  route: 'equipamentos/{id}',
  methods: ['GET', 'PUT', 'DELETE'],
  authLevel: 'anonymous',
  handler: async (request, context) => {
    const { user, erro } = exigirAcesso(request);
    if (erro) return erro;

    const id = request.params.id;

    try {
      if (request.method === 'GET') {
        const item = await repo.obter(id);
        return item ? { jsonBody: item } : { status: 404 };
      }

      if (request.method === 'DELETE') {
        return (await repo.excluir(id)) ? { status: 204 } : { status: 404 };
      }

      // PUT
      const atual = await repo.obter(id);
      if (!atual) return { status: 404 };

      const { dados, erro: invalido } = validar(await lerBody(request));
      if (invalido) return { status: 400, jsonBody: { erro: invalido } };

      const atualizado = {
        ...atual,
        ...dados,
        alteradoPor: user.userDetails,
        alteradoEm: new Date().toISOString(),
      };
      return { jsonBody: await repo.atualizar(atualizado) };
    } catch (e) {
      context.error(e);
      return { status: 500, jsonBody: { erro: 'Erro interno' } };
    }
  },
});
