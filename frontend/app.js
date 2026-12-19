const API = '/api/equipamentos';
const campos = ['nome', 'tipo', 'patrimonio', 'responsavel', 'status'];
const $ = (id) => document.getElementById(id);

// Usuário logado (endpoint nativo do Static Web Apps)
async function carregarUsuario() {
  const res = await fetch('/.auth/me');
  const { clientPrincipal } = await res.json();
  $('usuario').textContent = clientPrincipal ? clientPrincipal.userDetails : '';
}

async function listar() {
  const res = await fetch(API);
  if (!res.ok) return alert('Erro ao carregar a lista');
  const itens = await res.json();

  const tbody = $('lista');
  tbody.replaceChildren();
  $('vazio').hidden = itens.length > 0;

  for (const item of itens) {
    const tr = document.createElement('tr');
    for (const c of campos) {
      const td = document.createElement('td');
      td.textContent = item[c] || '-'; // textContent evita XSS
      tr.appendChild(td);
    }
    const acoes = document.createElement('td');
    acoes.className = 'acoes-linha';

    const editar = document.createElement('button');
    editar.textContent = 'Editar';
    editar.className = 'secundario';
    editar.onclick = () => preencher(item);

    const excluir = document.createElement('button');
    excluir.textContent = 'Excluir';
    excluir.className = 'perigo';
    excluir.onclick = () => remover(item.id, item.nome);

    acoes.append(editar, ' ', excluir);
    tr.appendChild(acoes);
    tbody.appendChild(tr);
  }
}

function preencher(item) {
  $('id').value = item.id;
  campos.forEach((c) => ($(c).value = item[c] || ''));
  $('form-titulo').textContent = 'Editar equipamento';
  $('cancelar').hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limpar() {
  $('form').reset();
  $('id').value = '';
  $('form-titulo').textContent = 'Novo equipamento';
  $('cancelar').hidden = true;
}

async function salvar(e) {
  e.preventDefault();
  const id = $('id').value;
  const dados = Object.fromEntries(campos.map((c) => [c, $(c).value.trim()]));

  const res = await fetch(id ? `${API}/${id}` : API, {
    method: id ? 'PUT' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  if (!res.ok) return alert('Erro ao salvar');
  limpar();
  listar();
}

async function remover(id, nome) {
  if (!confirm(`Excluir "${nome}"?`)) return;
  const res = await fetch(`${API}/${id}`, { method: 'DELETE' });
  if (!res.ok) return alert('Erro ao excluir');
  listar();
}

$('form').addEventListener('submit', salvar);
$('cancelar').addEventListener('click', limpar);
carregarUsuario();
listar();
