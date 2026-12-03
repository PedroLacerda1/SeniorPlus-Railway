# Senior+ · API

API REST do Senior+ para gestão de idosos e cuidadores: contas e vínculos, medicamentos com lembretes por WhatsApp, eventos, mensagens, contatos de emergência, anexos, fotos de perfil e administração.

Stack: Java 21, Spring Boot, Spring Security + JWT, Spring Data JPA, Flyway, MySQL, Azure Blob/Queue Storage, Spring Mail + Thymeleaf. Visão geral do sistema, CI/CD e deploy: [README da raiz](../README.md).

## Executar

Pré-requisito: JDK 21. Use o Maven Wrapper deste diretório.

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:mysql://localhost:3306/seniorplus"
$env:SPRING_DATASOURCE_USERNAME = "usuario"
$env:SPRING_DATASOURCE_PASSWORD = "senha"
$env:JWT_SECRET = "um-segredo-longo-e-aleatorio"
.\mvnw.cmd spring-boot:run
```

No Linux/macOS: `export` no lugar de `$env:` e `./mvnw spring-boot:run`. A API sobe na porta 8080 (`PORT`). As migrações em `src/main/resources/db/migration` rodam automaticamente no início.

Nunca grave credenciais em arquivos versionados.

## Testes

```powershell
.\mvnw.cmd verify
```

Os testes usam H2 em memória (`src/test/resources/application.properties`) e simulam Azure Blob/Queue, e-mail e WhatsApp; não acessam serviços reais. O CI executa `mvn -pl backend -am verify`.

## Configuração

| Variável | Descrição |
|---|---|
| `SPRING_DATASOURCE_URL`, `_USERNAME`, `_PASSWORD` | Banco MySQL |
| `JWT_SECRET`, `JWT_EXPIRATION_MINUTES` | Assinatura e validade do token |
| `APP_FRONTEND_URL` | URL do frontend nos links de e-mail |
| `APP_TIME_ZONE` | Fuso dos lembretes (padrão `America/Sao_Paulo`) |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | E-mail de redefinição de senha |
| `AZURE_STORAGE_CONNECTION_STRING` | Habilita Blob e Queue Storage |
| `AZURE_STORAGE_CONTAINER_NAME` | Contêiner de anexos (padrão `anexos-seniorplus`) |
| `AZURE_STORAGE_QUEUE_NAME` | Fila de lembretes (padrão `lembretes-medicacao`) |
| `AZURE_STORAGE_FAILED_QUEUE_NAME` | Fila de falhas (padrão `lembretes-medicacao-failed`); diferente da principal |
| `ZAP_WHATSAPP_APIKEY`, `ZAP_WHATSAPP_TELEFONE` | Chave CallMeBot e o telefone a que pertence |
| `APP_REMINDERS_RABBITMQ_ENABLED`, `SPRING_RABBITMQ_*` | Fila RabbitMQ opcional (desligada por padrão) |
| `ADMIN_BOOTSTRAP_PASSWORD`, `_EMAIL`, `_NAME` | Primeiro administrador; remova a senha após o primeiro boot |

## Endpoints

Todos usam JWT (`Authorization: Bearer <token>`), exceto `/api/v1/auth/**`, `/api/v1/public/**`, `/api/v1/reset-senha/**`, a documentação Swagger/OpenAPI, `/health` e `/actuator/**` (o `application.properties` expõe apenas `health` e `info`).

| Prefixo | Assunto |
|---|---|
| `/api/v1/auth` | Cadastro (com aceite dos termos), login e conta atual |
| `/api/v1/reset-senha` | Solicitar e confirmar redefinição de senha |
| `/api/v1/idoso`, `/api/v1/cuidador` | Dados do idoso e do cuidador |
| `/api/v1/caregiver-profile` | Perfil do cuidador |
| `/api/v1/vinculos` | Solicitações e vínculos idoso–cuidador |
| `/api/v1` (medicamentos, eventos) | Medicamentos e agenda por idoso |
| `/api/v1/consulta`, `/api/v1/exame` | Consultas e exames |
| `/api/v1/mensagens` | Chat |
| `/api/v1/idosos/{cpf}/contatos-emergencia` | Contatos de emergência |
| `/api/v1/idosos/{cpf}/anexos` | Anexos no Blob Storage |
| `/api/v1/profile-images` | Fotos de perfil privadas |
| `/api/v1/admin` | Contas, vínculos e fila de lembretes (somente `ROLE_ADMIN`) |
| `/api/whatsapp` | Envio por CallMeBot |

A documentação interativa (Swagger UI) está em `/swagger-ui/index.html` (o atalho `/swagger-ui.html` redireciona para ela) e o JSON OpenAPI em `/v3/api-docs`. Em produção: https://app-seniorplus-api-adh9g3ehane3gucn.eastus-01.azurewebsites.net/swagger-ui/index.html. Para testar rotas protegidas, faça login em `/api/v1/auth/login` e informe o token no botão **Authorize**. O acesso aos dados de um idoso é limitado ao próprio idoso e aos cuidadores vinculados.

## Lembretes de medicação

1. A cada minuto, o agendador verifica os medicamentos ativos com notificação ligada e, no horário previsto, publica o lembrete na fila Azure `lembretes-medicacao`.
2. O consumidor lê a fila a cada 10 segundos (`app.reminders.azure.poll-delay-ms`) e envia o WhatsApp ao idoso via CallMeBot.
3. Se falhar, a mensagem reaparece após 5 minutos. Na terceira falha vai para `lembretes-medicacao-failed` (criada se necessário); se a transferência falhar, a original permanece. Lembretes com mais de 6 minutos de atraso não são enviados.
4. A tabela `medication_reminder_deliveries` registra o que já foi entregue e evita reenvio.

`ZAP_WHATSAPP_APIKEY` só é usada quando o telefone do idoso é igual a `ZAP_WHATSAPP_TELEFONE`. Sem essa correspondência, o código tenta uma chave legada guardada no cadastro do idoso e falha se ela não existir. A consulta de filas no painel admin mostra contagens aproximadas, não confirmação de envio.

Sem `AZURE_STORAGE_CONNECTION_STRING`, o envio é direto, sem fila. Com `APP_REMINDERS_RABBITMQ_ENABLED=true`, usa RabbitMQ (o `docker-compose.yml` da raiz sobe esse cenário local).

## Estrutura

```
src/main/java/org/example/seniorplus/
  controller/  endpoints REST
  service/     regras de negócio, e-mail, Azure e lembretes
  security/    JWT e autorização
  repository/  Spring Data JPA
  domain/ model/ dto/  entidades e contratos
src/main/resources/
  db/migration/  migrações Flyway
  templates/     e-mail de redefinição de senha
```
