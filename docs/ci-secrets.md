# Secrets do GitHub Actions

Configure em `Settings` ▶ `Secrets and variables` ▶ `Actions` do repositório. Todos são opcionais: sem o secret, o passo correspondente é informado como ignorado e o pipeline segue.

| Secret | Usado por | Descrição | Exemplo |
| --- | --- | --- | --- |
| `BACKEND_BASE_URL` | k6 e health check (workflow `ci-cd.yml`) | URL base da API, sem barra final. | `https://app-seniorplus-api-adh9g3ehane3gucn.eastus-01.azurewebsites.net` |
| `FRONTEND_BASE_URL` | Monitoramento (somente em `main`) | URL pública do frontend; são verificadas `/` e `/login`. | `https://icy-rock-0cc47c010.5.azurestaticapps.net` |
| `TEST_JWT` | Validação de JWT | Token de teste cuja estrutura e expiração são validadas por `tests/security/jwt-validate.js`. Use um token de conta de teste e com validade curta. | `eyJ...` |
| `NVD_API_KEY` | Scan OWASP (`security-scan.yml`) | Chave da base NVD, que acelera o download das vulnerabilidades. | — |

O health check do backend consulta `<BACKEND_BASE_URL>/actuator/health`.

O CI não faz deploy e, portanto, não precisa de credenciais da Azure. O envio do frontend e da API é feito fora do workflow.
