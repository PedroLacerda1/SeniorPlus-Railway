import { render, screen, waitFor } from "@testing-library/react"
import { MedicationProvider, useMedication } from "./MedicationContext"
import { EventsProvider, useEvents } from "./EventsContext"
import { api } from "../../../tela-auth/src/services/api"

let mockAccount = { cpf: "11111111111", role: "caregiver" }
let mockResident = { cpf: "33333333333", name: "Idoso" }
const mockToast = { showSuccess: jest.fn(), showError: jest.fn(), showWarning: jest.fn(), showInfo: jest.fn() }
jest.mock("../../../tela-auth/src/contexts/AuthContext", () => ({
  useAuth: () => ({ currentUser: mockAccount }),
}))
jest.mock("./UserContext", () => ({ useUser: () => ({ elderlyData: mockResident }) }))
jest.mock("../../../contexts/ToastContext", () => ({ useToast: () => mockToast }))
jest.mock("../../../tela-auth/src/services/api", () => ({
  api: { listMedicamentos: jest.fn(), listEventos: jest.fn() },
}))

function Probe() {
  const { medications, medicationHistory } = useMedication()
  const { events } = useEvents()
  return <div>{[...medications.map((item) => item.name), ...events.map((item) => item.title), ...medicationHistory.map((item) => item.medicationName)].join(", ")}</div>
}

test("does not display another account's cached data or data for a revoked link", async () => {
  localStorage.clear()
  localStorage.setItem("seniorplus:medications:33333333333", JSON.stringify([{ name: "Remédio antigo" }]))
  localStorage.setItem("seniorplus:events:33333333333", JSON.stringify([{ title: "Evento antigo" }]))
  localStorage.setItem("seniorplus:medication-history:11111111111:33333333333", JSON.stringify([{ medicationName: "Histórico autorizado" }]))
  api.listMedicamentos.mockResolvedValue([{ id: 1, nomeMedicamento: "Remédio autorizado", dosagem: "1", dataInicio: "2026-01-01" }])
  api.listEventos.mockResolvedValue([{ id: 1, titulo: "Evento autorizado", data: "2026-01-01" }])
  const view = render(<EventsProvider><MedicationProvider><Probe /></MedicationProvider></EventsProvider>)
  await waitFor(() => expect(screen.getByText(/Histórico autorizado/)).not.toBeNull())
  expect(screen.queryByText(/antigo/)).toBeNull()

  mockAccount = { cpf: "22222222222", role: "caregiver" }
  api.listMedicamentos.mockRejectedValue(new Error("Acesso negado"))
  api.listEventos.mockRejectedValue(new Error("Acesso negado"))
  view.rerender(<EventsProvider><MedicationProvider><Probe /></MedicationProvider></EventsProvider>)
  await waitFor(() => expect(mockToast.showError).toHaveBeenCalled())
  expect(screen.queryByText(/autorizado/)).toBeNull()
  expect(screen.queryByText(/antigo/)).toBeNull()
})
