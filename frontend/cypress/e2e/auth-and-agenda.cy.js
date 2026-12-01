describe("Senior+ - fluxos principais", () => {
  const account = { id: 1, cpf: "11111111111", nome: "Idoso teste", role: "ROLE_IDOSO" }

  beforeEach(() => {
    cy.intercept("**/api/**", { statusCode: 503, body: { message: "Requisição não simulada no teste" } })
  })

  it("apresenta erro para credenciais inválidas", () => {
    cy.intercept("POST", "**/api/v1/auth/login", { statusCode: 401, body: { message: "Credenciais inválidas" } }).as("login")
    cy.visit("/login")
    cy.get("#email").type("teste@example.invalid")
    cy.get("#password").type("senha-invalida")
    cy.contains("button", "Entrar").click()
    cy.wait("@login").its("response.statusCode").should("eq", 401)
    cy.get('[role="alert"]').should("contain", "Usuário ou senha inválidos")
    cy.location("pathname").should("eq", "/login")
  })

  it("exige aceite dos termos antes de cadastrar", () => {
    cy.intercept("POST", "**/api/v1/auth/register", { body: { token: "token-teste" } }).as("register")
    cy.intercept("GET", "**/api/v1/auth/conta", { body: account })
    cy.visit("/registrar")
    cy.get("#name").type("Usuário teste")
    cy.get("#cpf").type("11111111111")
    cy.get("#email").type("teste@example.invalid")
    cy.get("#role").select("ROLE_IDOSO")
    cy.get("#password").type("senha-teste")
    cy.get("#confirm-password").type("senha-teste")
    cy.contains("button", "Registrar").click()
    cy.get("#accept-terms").should("match", ":invalid")
    cy.get("@register.all").should("have.length", 0)
    cy.contains("button", "Ler termos de uso").click()
    cy.get("dialog").should("be.visible").and("contain", "Não substitui profissionais de saúde")
    cy.contains("button", "Voltar ao cadastro").click()
    cy.get("#accept-terms").should("not.be.checked").check()
    cy.contains("button", "Registrar").click()
    cy.wait("@register").its("request.body").should("include", {
      aceitaTermos: true, versaoTermos: "1.0-minuta", tipoUsuario: "Idoso",
    })
    cy.location("pathname").should("eq", "/login")
  })

  it("solicita e confirma redefinição de senha sem enviar e-mail real", () => {
    cy.intercept("POST", "**/api/v1/reset-senha/solicitar", { statusCode: 200, body: {} }).as("requestReset")
    cy.intercept("POST", "**/api/v1/reset-senha/resetar", { statusCode: 200, body: {} }).as("confirmReset")
    cy.visit("/esqueci")
    cy.get("#email").type("teste@example.invalid")
    cy.contains("button", "Enviar instruções").click()
    cy.wait("@requestReset").its("request.body.email").should("eq", "teste@example.invalid")
    cy.contains("Se o e-mail existir em nossa base").should("be.visible")

    cy.visit("/resetar-senha?oobCode=token-teste")
    cy.get("#password").type("nova-senha")
    cy.get("#confirm-password").type("outra-senha")
    cy.contains("button", "Redefinir senha").click()
    cy.contains("As senhas não coincidem.").should("be.visible")
    cy.get("@confirmReset.all").should("have.length", 0)
    cy.get("#confirm-password").clear().type("nova-senha")
    cy.contains("button", "Redefinir senha").click()
    cy.wait("@confirmReset").its("request.body").should("deep.equal", { token: "token-teste", novaSenha: "nova-senha" })
    cy.location("pathname").should("eq", "/login")
  })

  it("após login, exibe medicamentos uma vez e mantém notificações dentro da tela", () => {
    cy.viewport(320, 700)
    cy.intercept("POST", "**/api/v1/auth/login", { body: { token: "token-teste" } }).as("login")
    cy.intercept("GET", "**/api/v1/auth/conta", { body: account })
    cy.intercept("GET", "**/api/v1/idoso/informacoesIdoso", { body: account })
    cy.intercept("GET", "**/api/v1/idosos/*/medicamentos", {
      body: [
        { id: 1, nomeMedicamento: "Teste", dosagem: "12ml", horarios: ["18:00:00"], dataInicio: "2020-01-01", status: "active" },
        { id: 2, nomeMedicamento: "Teste 2", dosagem: "30 gotas", horarios: ["15:00:00"], dataInicio: "2020-01-01", status: "active" },
      ],
    }).as("medications")
    cy.intercept("GET", "**/api/v1/idosos/*/eventos*", { body: [] })
    cy.intercept("GET", "**/api/v1/vinculos/solicitacoes", { body: [] })
    cy.visit("/login")
    cy.get("#email").type("teste@example.invalid")
    cy.get("#password").type("senha-teste")
    cy.contains("button", "Entrar").click()
    cy.wait("@login")
    cy.wait("@medications")
    cy.location("pathname").should("match", /^\/tela-idoso/)
    cy.contains("h4", "Medicamentos de hoje").should("contain", "(2)")
    cy.get('[aria-label="Medicamento Teste"]').should("have.length", 1)
    cy.get('[aria-label="Medicamento Teste 2"]').should("have.length", 1)
    cy.get('[aria-label="Notificações"]').click()
    cy.get(".notification-panel").should("be.visible").then(($panel) => {
      const bounds = $panel[0].getBoundingClientRect()
      expect(bounds.left).to.be.at.least(0)
      expect(bounds.right).to.be.at.most(320)
    })
  })

  it("exibe os contatos do cuidador sem duplicação e prepara links sem enviar mensagens", () => {
    cy.intercept("GET", "**/api/v1/caregiver-profile", { body: {} })
    cy.visit("/emergencia", {
      onBeforeLoad(win) {
        win.localStorage.setItem("currentUser", JSON.stringify({ id: 2, nome: "Cuidador teste", role: "ROLE_CUIDADOR" }))
        win.localStorage.setItem("isLoggedIn", "true")
        win.localStorage.setItem("authToken", "token-teste")
        win.localStorage.setItem("emergencyCustomNumbers:account:2", JSON.stringify([
          { id: "custom_1", name: "Contato teste", phone: "(11) 98888-7777" },
        ]))
      },
    })
    cy.get(".emergency-contact-card").should("have.length", 4)
    cy.get('[aria-label="Ligar para Contato teste"]').should("have.attr", "href", "tel:11988887777")
    cy.get('[aria-label="Abrir SMS para Contato teste"]').should("have.attr", "href", "sms:11988887777")
    cy.get(".emergency-contact-card").find('[aria-label="Abrir WhatsApp para Contato teste"]')
      .should("have.attr", "href").and("include", "https://wa.me/5511988887777?text=")
    cy.get('[aria-label="Abrir SMS para SAMU"]').should("not.have.attr", "href")
    cy.contains("button", "Mostrar Informações").click()
    cy.contains("button", "Ocultar Informações").click()
    cy.get(".emergency-contact-card").should("have.length", 4)
  })
})
