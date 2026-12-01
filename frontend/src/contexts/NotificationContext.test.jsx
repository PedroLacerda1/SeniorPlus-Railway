import { fireEvent, render, screen } from "@testing-library/react"
import { NotificationProvider, useNotification } from "./NotificationContext"

const mockUser = { id: 1 }
jest.mock("../tela-auth/src/contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: mockUser }) }))
jest.mock("../tela-cuidador/src/contexts/UserContext", () => ({ useUser: () => ({ elderlyData: null }) }))
jest.mock("../tela-cuidador/src/contexts/MedicationContext", () => ({ useMedication: () => ({ medications: [] }) }))
jest.mock("../tela-cuidador/src/contexts/EventsContext", () => ({ useEvents: () => ({ events: [] }) }))
jest.mock("./ToastContext", () => ({ useToast: () => ({}) }))

function Notifications() {
  const { notifications, markAsRead } = useNotification()
  return notifications.map((item) => (
    <button key={item.id} onClick={() => markAsRead(item.id)}>{item.message}</button>
  ))
}

test("legacy emergency delivery claims are shown as unverified without deleting the original record", () => {
  const oldNotification = {
    id: "old",
    message: "WhatsApp enviado para Contato",
    data: { action: "whatsapp", contactName: "Contato" },
    read: false,
  }
  localStorage.setItem("notifications:1", JSON.stringify([oldNotification]))
  render(<NotificationProvider><Notifications /></NotificationProvider>)
  const record = screen.getByRole("button", { name: "Registro de WhatsApp para Contato; resultado não confirmado." })
  expect(screen.queryByText(oldNotification.message)).toBeNull()
  fireEvent.click(record)
  expect(JSON.parse(localStorage.getItem("notifications:1"))).toEqual([{ ...oldNotification, read: true }])
})
