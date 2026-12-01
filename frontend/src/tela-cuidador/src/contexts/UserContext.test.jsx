import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { UserProvider, useUser } from "./UserContext"
import { api } from "../../../tela-auth/src/services/api"

const mockUser = { cpf: "11111111111", role: "caregiver" }
jest.mock("../../../tela-auth/src/contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: mockUser }) }))
jest.mock("../../../tela-auth/src/services/api", () => ({ api: { get: jest.fn() } }))

function Probe() {
  const { elderlyData, updateElderlyData, clearElderlyData } = useUser()
  return (
    <>
      <div>{elderlyData?.name || "Nenhum idoso"}</div>
      <div>{elderlyData?.phone || "Sem telefone"}</div>
      <button onClick={() => updateElderlyData({ cpf: "44444444444", name: "Outro idoso" })}>Trocar</button>
      <button onClick={clearElderlyData}>Limpar</button>
    </>
  )
}

beforeEach(() => {
  localStorage.clear()
  jest.resetAllMocks()
})

test("does not restore a saved resident until the server confirms access", async () => {
  localStorage.setItem("seniorplus:elderly-data:11111111111", JSON.stringify({ cpf: "33333333333", name: "Idoso antigo" }))
  api.get.mockRejectedValue(new Error("Acesso negado"))
  render(<UserProvider><Probe /></UserProvider>)
  await waitFor(() => expect(api.get).toHaveBeenCalled())
  expect(screen.queryByText("Idoso antigo")).toBeNull()
})

test("changes resident without carrying over fields and clears the selection", async () => {
  localStorage.setItem("seniorplus:elderly-data:11111111111", JSON.stringify({ cpf: "33333333333", name: "Idoso", phone: "123" }))
  api.get.mockResolvedValue({})
  render(<UserProvider><Probe /></UserProvider>)
  await screen.findByText("Idoso")
  fireEvent.click(screen.getByText("Trocar"))
  expect(screen.getByText("Outro idoso")).not.toBeNull()
  expect(screen.getByText("Sem telefone")).not.toBeNull()
  fireEvent.click(screen.getByText("Limpar"))
  expect(screen.getByText("Nenhum idoso")).not.toBeNull()
  expect(localStorage.getItem("seniorplus:elderly-data:11111111111")).toBeNull()
})
