import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import AtualizarDados from "./AtualizarDados"
import { api } from "../../../tela-auth/src/services/api"

const mockClear = jest.fn()
const mockUpdate = jest.fn()
const mockToast = { showError: jest.fn(), showSuccess: jest.fn() }
jest.mock("../../../tela-auth/src/services/api", () => ({ api: { get: jest.fn(), delete: jest.fn() } }))
jest.mock("../../../tela-auth/src/contexts/AuthContext", () => ({
  useAuth: () => ({ currentUser: { cpf: "11111111111" } }),
}))
jest.mock("../../../contexts/ToastContext", () => ({ useToast: () => mockToast }))
jest.mock("../contexts/UserContext", () => ({
  useUser: () => ({ updateElderlyData: mockUpdate, clearElderlyData: mockClear }),
}))
jest.mock("../contexts/CaregiverProfileContext", () => ({ useCaregiverProfile: () => ({ caregiverProfile: {} }) }))
jest.mock("../../../components/BackButton", () => () => null)
jest.mock("../../../components/ProfileImage", () => () => null)

test("clears the active resident after unlinking the last linked resident", async () => {
  const resident = { cpf: "33333333333", nome: "Idoso teste" }
  api.get.mockImplementation((path) => path.includes("/cuidador/") ? Promise.resolve([resident]) : Promise.resolve(resident))
  api.delete.mockImplementation(async () => {
    api.get.mockResolvedValue([])
  })
  render(<AtualizarDados />)
  await waitFor(() => expect(mockUpdate).toHaveBeenCalled())
  fireEvent.click(screen.getByRole("button", { name: "Desvincular" }))
  await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/api/v1/idoso/33333333333/cuidador"))
  await waitFor(() => expect(screen.getByLabelText("Idoso vinculado").value).toBe(""))
  expect(mockClear).toHaveBeenCalled()
})
