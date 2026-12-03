describe("Senior+ - navegação e validações", () => {
  const caregiver = { id: 2, nome: "Cuidador teste", role: "ROLE_CUIDADOR" }

  beforeEach(() => {
    cy.intercept("**/api/**", { statusCode: 503, body: { message: "Requisição não simulada no teste" } })
  })

  const fillRegisterForm = (overrides = {}) => {
    const data = { password: "senha-teste", confirm: "senha-teste", ...overrides }
    cy.get("#name").type("Usuário teste")
    cy.get("#cpf").type("11111111111")
    cy.get("#email").type("teste@example.invalid")
    cy.get("#role").select("ROLE_IDOSO")
    cy.get("#password").type(data.password)
    cy.get("#confirm-password").type(data.confirm)
    cy.get("#accept-terms").check()
  }

  it("carrega a página inicial e leva ao login", () => {
    cy.visit("/")
    cy.location("pathname").should("eq", "/")
    cy.get("body").should("not.be.empty")
    cy.visit("/login")
    cy.get("#email").should("be.visible")
    cy.get("#password").should("be.visible")
    cy.contains("a", "Voltar para a página inicial").click()
    cy.location("pathname").should("eq", "/")
  })

  it("redireciona rotas inexistentes para a página inicial", () => {
    cy.visit("/rota-que-nao-existe")
    cy.location("pathname").should("eq", "/")
  })

  it("bloqueia rotas protegidas para visitantes sem sessão", () => {
    ;["/tela-cuidador", "/medicamentos", "/emergencia", "/admin", "/tela-idoso"].forEach((path) => {
      cy.visit(path)
      cy.location("pathname").should("not.eq", path)
    })
  })

  it("impede cuidador de acessar a área do administrador", () => {
    cy.intercept("GET", "**/api/v1/caregiver-profile", { body: {} })
    cy.visit("/admin", {
      onBeforeLoad(win) {
        win.localStorage.setItem("currentUser", JSON.stringify(caregiver))
        win.localStorage.setItem("isLoggedIn", "true")
        win.localStorage.setItem("authToken", "token-teste")
      },
    })
    cy.location("pathname").should("not.eq", "/admin")
  })

  it("não envia o login com campos vazios", () => {
    cy.intercept("POST", "**/api/v1/auth/login", { statusCode: 500, body: {} }).as("login")
    cy.visit("/login")
    cy.contains("button", "Entrar").click()
    cy.get("@login.all").should("have.length", 0)
    cy.location("pathname").should("eq", "/login")
  })

  it("rejeita cadastro com senhas diferentes", () => {
    cy.intercept("POST", "**/api/v1/auth/register", { statusCode: 500, body: {} }).as("register")
    cy.visit("/registrar")
    fillRegisterForm({ confirm: "senha-diferente" })
    cy.contains("button", "Registrar").click()
    cy.contains("As senhas precisam ser iguais.").should("be.visible")
    cy.get("@register.all").should("have.length", 0)
  })

  it("rejeita cadastro com senha curta", () => {
    cy.intercept("POST", "**/api/v1/auth/register", { statusCode: 500, body: {} }).as("register")
    cy.visit("/registrar")
    fillRegisterForm({ password: "123", confirm: "123" })
    cy.contains("button", "Registrar").click()
    cy.contains("A senha deve ter pelo menos 6 caracteres.").should("be.visible")
    cy.get("@register.all").should("have.length", 0)
  })

  it("informa e-mail já cadastrado", () => {
    cy.intercept("POST", "**/api/v1/auth/register", {
      statusCode: 409,
      body: { message: "Conflito", details: { email: "já cadastrado" } },
    }).as("register")
    cy.visit("/registrar")
    fillRegisterForm()
    cy.contains("button", "Registrar").click()
    cy.wait("@register")
    cy.location("pathname").should("eq", "/registrar")
    cy.contains("já está cadastrado").should("be.visible")
  })

  it("não solicita redefinição sem e-mail", () => {
    cy.intercept("POST", "**/api/v1/reset-senha/solicitar", { statusCode: 200, body: {} }).as("requestReset")
    cy.visit("/esqueci")
    cy.contains("button", "Enviar instruções").click()
    cy.get("@requestReset.all").should("have.length", 0)
  })
})
