# Senior+

Plataforma web para cuidadores e idosos: medicamentos com lembretes por WhatsApp, agenda e eventos, chat, contatos de emergência, relatórios, perfis com foto e painel administrativo.

## Sumário
- [Arquitetura](#arquitetura)
- [Como executar localmente](#como-executar-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Testes](#testes)
- [CI/CD](#cicd)
- [Lembretes de medicação](#lembretes-de-medicação)
- [Área administrativa](#área-administrativa)
- [Deploy](#deploy)
- [Estrutura do repositório](#estrutura-do-repositório)

## Arquitetura

| Parte | Tecnologia |
|---|---|
| Frontend | React 19, React Router 7, Create React App (`react-scripts`) |
| Backend | Java 21, Spring Boot, Spring Security + JWT, Spring Data JPA, Flyway |
| Banco | MySQL (H2 nos testes do backend) |
| Armazenamento | Azure Blob Storage (fotos e anexos) e Azure Queue Storage (lembretes) |
| Integrações | WhatsApp via CallMeBot, e-mail (redefinição de senha) |
| Testes | Jest + Testing Library, Cypress, JUnit + Spring Test, k6 |

O frontend estático e a API são publicados na Azure (Static Web Apps e serviço de API). Os arquivos `railway.json`, `nixpacks.toml`, `Procfile` e `docker-compose.yml` são do ambiente anterior e do uso local com RabbitMQ; o CI não usa Docker.

## Como executar localmente

Pré-requisitos: Node 20 ou superior e JDK 21. O Maven Wrapper acompanha o projeto.

**Backend** (porta 8080), em `backend`:

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:mysql://localhost:3306/seniorplus"
$env:SPRING_DATASOURCE_USERNAME = "usuario"
$env:SPRING_DATASOURCE_PASSWORD = "senha"
$env:JWT_SECRET = "um-segredo-longo-e-aleatorio"
.\mvnw.cmd spring-boot:run
```

No Linux/macOS use `./mvnw spring-boot:run` e `export` no lugar de `$env:`. As migrações Flyway (`backend/src/main/resources/db/migration`) rodam na inicialização.

**Frontend** (porta 3000), em `frontend`:

```powershell
npm ci
$env:REACT_APP_API_URL = "http://localhost:8080"
npm start
```

## Variáveis de ambiente

Nunca grave valores reais no Git; use variáveis do serviço (Azure, GitHub Secrets) ou um `.env` local ignorado.

| Variável | Uso |
|---|---|
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Conexão com o MySQL |
| `JWT_SECRET`, `JWT_EXPIRATION_MINUTES` | Assinatura e validade do token |
| `APP_FRONTEND_URL` | URL do frontend usada nos links dos e-mails |
| `APP_TIME_ZONE` | Fuso dos lembretes (padrão `America/Sao_Paulo`) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Envio de e-mail de redefinição de senha |
| `AZURE_STORAGE_CONNECTION_STRING` | Habilita Blob e Queue Storage |
| `AZURE_STORAGE_CONTAINER_NAME` | Contêiner de anexos (padrão `anexos-seniorplus`) |
| `AZURE_STORAGE_QUEUE_NAME` | Fila de lembretes (padrão `lembretes-medicacao`) |
| `AZURE_STORAGE_FAILED_QUEUE_NAME` | Fila de falhas (padrão `lembretes-medicacao-failed`); deve ser diferente da principal |
| `ZAP_WHATSAPP_APIKEY`, `ZAP_WHATSAPP_TELEFONE` | Chave CallMeBot e o telefone ao qual ela pertence |
| `ADMIN_BOOTSTRAP_PASSWORD`, `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_NAME` | Primeiro administrador (ver [Área administrativa](#área-administrativa)) |
| `REACT_APP_API_URL` | URL da API usada pelo frontend (definida no build) |

## Testes

Todos os comandos de frontend rodam em `frontend` e os de backend em `backend`.

| Suíte | Comando |
|---|---|
| Lint | `npm run lint` |
| Jest | `npm test -- --watch=false` |
| Cypress (headless) | `npm run cypress:run` |
| Cypress (interface) | `npm run cypress:open` |
| Backend | `.\mvnw.cmd verify` (`./mvnw verify` no Linux/macOS) |

### Cypress

Os testes ficam em `frontend/cypress/e2e` e cobrem login, cadastro com aceite dos termos, redefinição de senha, rotas protegidas, validações de formulário, agenda do idoso, painel de notificações em tela pequena e contatos de emergência.

O Cypress **intercepta toda chamada à API** com respostas fictícias; qualquer requisição não prevista recebe HTTP 503. Por isso os testes não gravam dados, não enviam e-mail, SMS ou WhatsApp e não acessam a Azure. Eles também não comprovam a integração real com o backend.

Para rodar localmente, sirva o frontend na porta 3000 e execute o Cypress em outro terminal:

```powershell
npm ci
npm start                 # terminal 1
npm run cypress:run       # terminal 2
```

Opcionalmente, teste o build de produção, como o CI faz: `npm run build` seguido de `npx serve@14 -s build -l 3000`.

### Performance e segurança

- `tests/perf/login-smoke.js`: smoke test k6 de login (`BACKEND_BASE_URL`).
- `tests/security/jwt-validate.js`: valida estrutura e expiração de um JWT (`TEST_JWT`).
- `tests/security/filter-audit.js` e `tests/security/dependency-scan.sh`: auditoria de filtros e de dependências.

Detalhes em [docs/security-scans.md](docs/security-scans.md) e [docs/ci-secrets.md](docs/ci-secrets.md).

## CI/CD

O workflow [ci-cd.yml](.github/workflows/ci-cd.yml) roda em push e pull request para `main`:

1. **Backend**: `mvn verify` (testes unitários e de integração e build).
2. **Frontend**: lint, Jest, build de produção e Cypress; screenshots são anexados se o Cypress falhar.
3. **Segurança**: `npm audit` (apenas avisa) e validação do JWT quando `TEST_JWT` existe.
4. **Performance**: k6, quando `BACKEND_BASE_URL` existe.
5. **Monitoramento** (somente em `main`): health checks de backend e frontend, quando as URLs existem.

Os passos que dependem de secrets (`BACKEND_BASE_URL`, `FRONTEND_BASE_URL`, `TEST_JWT`) são informados como ignorados se o secret não estiver configurado. O workflow [security-scan.yml](.github/workflows/security-scan.yml) executa o scan OWASP completo toda segunda-feira e sob demanda. O CI não faz deploy: o envio para a Azure é feito à parte.

## Lembretes de medicação

1. A cada minuto, o backend verifica os medicamentos ativos e, no horário previsto, publica o lembrete na fila Azure `lembretes-medicacao`. Lembretes não são criados no cadastro do medicamento.
2. Um consumidor lê a fila a cada 10 segundos e envia o WhatsApp ao idoso via CallMeBot.
3. A cada falha o lembrete volta à fila. Após três tentativas, ele é movido para `lembretes-medicacao-failed` (criada se necessário). Lembretes com mais de 6 minutos de atraso não são enviados.
4. A tabela `medication_reminder_deliveries` impede reenvio de um lembrete já entregue.

O envio usa `ZAP_WHATSAPP_APIKEY` somente quando o telefone do idoso é igual a `ZAP_WHATSAPP_TELEFONE`. Sem essa correspondência, o backend tenta a chave legada guardada no cadastro do idoso e falha se ela não existir; esse é o motivo mais comum de mensagens na fila de falhas.

Sem `AZURE_STORAGE_CONNECTION_STRING`, o backend envia direto, sem fila. Com `APP_REMINDERS_RABBITMQ_ENABLED=true` (e `SPRING_RABBITMQ_*`), usa RabbitMQ; o `docker-compose.yml` sobe esse cenário localmente.

## Área administrativa

- Acesse `/admin` com uma conta `ROLE_ADMIN`. A API também protege `/api/v1/admin/**`; esconder a rota na interface não é a barreira de segurança.
- O painel lista e gerencia contas e vínculos, e consulta as contagens aproximadas das filas de lembretes e de falhas (não confirmam entrega). Há botão **Sair** no cabeçalho.
- Para criar o primeiro administrador, defina `ADMIN_BOOTSTRAP_PASSWORD` (mínimo de 12 caracteres, como segredo) antes do primeiro boot. O e-mail padrão é `adm@seniorplus.com`; mude com `ADMIN_BOOTSTRAP_EMAIL`. O bootstrap só age se ainda não existir administrador e nunca altera contas existentes.
- Depois do primeiro acesso, remova `ADMIN_BOOTSTRAP_PASSWORD` do ambiente.
- Contas desativadas pelo painel não autenticam, mas seus dados e vínculos são preservados.

## Deploy

- **Frontend**: Azure Static Web Apps. `REACT_APP_API_URL` precisa apontar para a API no momento do build.
- **API**: Azure App Service (`https://app-seniorplus-api-adh9g3ehane3gucn.eastus-01.azurewebsites.net`), com as variáveis da tabela acima. O Swagger UI fica em `/swagger-ui/index.html` nesse mesmo endereço; o health check em `/actuator/health`.
- **Banco**: o schema evolui pelas migrações Flyway; faça deploy do backend antes (ou junto) do frontend quando houver migração nova.
- Fotos de perfil são guardadas de forma privada no Blob Storage e servidas pela API.

## Estrutura do repositório

```
frontend/   React: tela-auth, tela-cuidador, tela-idoso, tela-landing, pages (admin), contexts
  cypress/  testes end-to-end
backend/    API Spring Boot (controller, service, security, dto) e migrações Flyway
tests/      k6, validação de JWT e auditorias de segurança
docs/       notas de scans de segurança e secrets do CI
.github/    workflows de CI/CD e scan de segurança
```

Dúvidas, sugestões ou correções: abra uma **issue** ou um **PR**.
