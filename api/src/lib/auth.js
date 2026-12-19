// O Static Web Apps envia o usuário logado no header x-ms-client-principal (base64)
const ROLE = 'inventario';

function getUser(request) {
  const header = request.headers.get('x-ms-client-principal');
  if (!header) return null;
  return JSON.parse(Buffer.from(header, 'base64').toString('utf8'));
}

// Defesa em profundidade: as rotas já exigem a role, mas a API confere de novo
function exigirAcesso(request) {
  const user = getUser(request);
  if (!user || !user.userRoles?.includes(ROLE)) {
    return { erro: { status: 403, jsonBody: { erro: 'Acesso negado' } } };
  }
  return { user };
}

module.exports = { exigirAcesso };
