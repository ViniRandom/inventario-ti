# Inventário de TI na nuvem (Azure)

CRUD de equipamentos de TI com login corporativo pelo **Microsoft Entra ID**, API serverless e banco NoSQL. A infraestrutura é criada com **Terraform** e o deploy é automático com **GitHub Actions**. Projetado para rodar em planos gratuitos do Azure.

> **Status:** testado localmente com o emulador do Static Web Apps (login e roles) e o emulador do Cosmos DB. Deploy no Azure em andamento.

## Telas

| Login (Entra ID simulado) | Sistema |
|---|---|
| ![Login](docs/login.png) | ![Sistema](docs/sistema.png) |

| Dado gravado no Cosmos DB | Log da API |
|---|---|
| ![Cosmos DB](docs/cosmos-db.png) | ![Log da API](docs/log-api.png) |

## Arquitetura

```mermaid
flowchart LR
    U[Usuário] -->|HTTPS| SWA
    subgraph Azure
      subgraph SWA[Static Web Apps - Free]
        FE[Front-end<br/>HTML/JS]
        API[API CRUD<br/>Azure Functions]
      end
      ENTRA[Microsoft Entra ID]
      DB[(Cosmos DB<br/>free tier)]
    end
    GH[GitHub Actions] -->|deploy| SWA
    SWA -->|login| ENTRA
    API --> DB
```

## Stack

| Camada | Serviço |
|---|---|
| Login | Microsoft Entra ID (provedor do Static Web Apps) |
| Front-end | HTML, CSS e JavaScript puro |
| API | Azure Functions (Node.js 20) |
| Banco | Azure Cosmos DB (NoSQL, free tier) |
| Infra | Terraform |
| CI/CD | GitHub Actions |

## Segurança

- Login só pelo Entra ID; o login pelo GitHub fica bloqueado.
- Só usuários **convidados** com a role `inventario` acessam o site e a API.
- Quem entra sem convite vê a página de acesso negado.
- A API confere a role de novo (defesa em profundidade) e valida os campos recebidos.
- Nenhum segredo no código: a conexão do banco fica nas configurações do app.

## Estrutura

```
inventario-ti/
├── frontend/                 # Site estático
│   ├── index.html
│   ├── app.js
│   ├── style.css
│   ├── acesso-negado.html
│   └── staticwebapp.config.json   # Rotas, login e permissões
├── api/                      # Azure Functions (CRUD)
│   ├── src/functions/equipamentos.js
│   ├── src/lib/auth.js
│   ├── src/lib/cosmos.js
│   ├── host.json
│   └── package.json
├── infra/                    # Terraform
│   ├── main.tf
│   ├── variables.tf
│   ├── outputs.tf
│   └── providers.tf
└── .github/workflows/deploy.yml
```

## API

| Método | Rota | Ação |
|---|---|---|
| GET | `/api/equipamentos` | Lista todos |
| POST | `/api/equipamentos` | Cria |
| GET | `/api/equipamentos/{id}` | Detalhe |
| PUT | `/api/equipamentos/{id}` | Atualiza |
| DELETE | `/api/equipamentos/{id}` | Exclui |

## Como subir

```bash
# 1. Criar a infraestrutura
az login
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)
cd infra
terraform init
terraform apply

# 2. Dar ao GitHub o token de deploy
gh secret set AZURE_STATIC_WEB_APPS_API_TOKEN --body "$(terraform output -raw deployment_token)"

# 3. Publicar
git push origin main
```

### 4. Liberar acesso

No portal do Azure: **Static Web App → Role management → Invite**

- Provedor: **Microsoft Entra ID**
- E-mail do usuário
- Role: `inventario`

Mande o link do convite para a pessoa. Depois de aceitar, ela entra no sistema.

## Rodar localmente (sem conta no Azure)

Tudo roda no PC: o SWA CLI simula o Static Web Apps e o login. Sem `COSMOS_CONNECTION_STRING`, a API salva os dados no arquivo `api/dados-local.json` em vez do Cosmos DB.

```powershell
# 1. Ferramentas (uma vez só, PowerShell como administrador)
winget install CoreyButler.NVMforWindows
nvm install 22
nvm use 22
npm install -g @azure/static-web-apps-cli azure-functions-core-tools@4

# 2. Rodar o projeto
cd api
copy local.settings.example.json local.settings.json
npm install
cd ..
swa start frontend --api-location api
```

Acesse **http://localhost:4280**. Na tela de login simulada, preencha um usuário qualquer e, em **User's roles**, coloque `inventario`.

> A camada de dados (`api/src/lib/repo.js`) escolhe sozinha: arquivo local no PC, Cosmos DB na nuvem.

## Custo

Zero dentro das cotas grátis: Static Web Apps no plano Free, Functions gerenciadas e Cosmos DB com free tier.
Para apagar tudo: `terraform destroy`.

## Limitação do plano Free

O provedor Entra ID do plano Free aceita qualquer conta Microsoft. Por isso o controle de quem entra é feito por **convite + role**.
Para aceitar só contas do seu tenant, seria preciso o plano Standard (pago), com registro próprio do app no Entra ID.

## Próximos passos

- [ ] Busca e filtro por status
- [ ] Histórico de alterações por equipamento
- [ ] Monitoramento com Application Insights
- [ ] State do Terraform em um Storage Account
