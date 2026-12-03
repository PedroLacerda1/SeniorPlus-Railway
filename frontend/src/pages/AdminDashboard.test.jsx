import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import "@testing-library/jest-dom"
import AdminDashboard from "./AdminDashboard"
import { api } from "../tela-auth/src/services/api"

const mockLogout = jest.fn()
const mockNavigate = jest.fn()
jest.mock("react-router-dom", () => ({
  useNavigate: () => mockNavigate,
}), { virtual: true })
jest.mock("../tela-auth/src/contexts/AuthContext", () => ({
  useAuth: () => ({ currentUser: { name: "Admin", role: "admin" }, logout: mockLogout }),
}))
jest.mock("../tela-auth/src/services/api", () => ({
  api: { listAdminUsers: jest.fn(), listAdminLinks: jest.fn(), getAdminReminderQueue: jest.fn() },
}))

const renderAdmin = () => render(<AdminDashboard />)

test("logs out and returns to the login screen", async () => {
  api.listAdminUsers.mockResolvedValue([])
  api.listAdminLinks.mockResolvedValue([])
  renderAdmin()
  fireEvent.click(screen.getByRole("button", { name: "Sair" }))
  await waitFor(() => expect(mockLogout).toHaveBeenCalled())
  await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith("/login", { replace: true }))
})

test("shows both approximate queue counts after an administrator checks them", async () => {
  api.listAdminUsers.mockResolvedValue([])
  api.listAdminLinks.mockResolvedValue([])
  api.getAdminReminderQueue.mockResolvedValue({
    nome: "lembretes-medicacao", quantidadeAproximada: 2,
    filaFalhas: "lembretes-medicacao-failed", falhasAproximadas: 1,
  })
  renderAdmin()
  fireEvent.click(screen.getByRole("button", { name: "Consultar fila" }))
  expect(await screen.findByText(/Fila de falhas: lembretes-medicacao-failed/)).toBeInTheDocument()
  expect(screen.getByText(/Fila: lembretes-medicacao · Mensagens aproximadas: 2/)).toBeInTheDocument()
})
