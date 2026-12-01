import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import Emergencia from "./Emergencia"
import EmergencyPopup from "../../../tela-idoso/src/components/EmergencyPopup"
import { formatPhoneForWhatsApp, unverifiedEmergencyMessage } from "../../../utils/emergency"

const mockElderlyData = { name: "Idoso teste" }
const mockCurrentUser = { id: 1, name: "Usuário teste" }
const mockToast = { showError: jest.fn(), showInfo: jest.fn(), showSuccess: jest.fn() }
const mockNotify = jest.fn()
const testPhone = process.env.QA_EMERGENCY_PHONE || "+55 (11) 98888-7777"
const testPhoneDigits = testPhone.replace(/\D/g, "")

jest.mock("../contexts/UserContext", () => ({ useUser: () => ({ elderlyData: mockElderlyData }) }))
jest.mock("../../../contexts/ToastContext", () => ({ useToast: () => mockToast }))
jest.mock("../../../contexts/NotificationContext", () => ({
  useNotification: () => ({ notifications: [], notifyEmergencyAction: mockNotify, markAsRead: jest.fn() }),
}))
jest.mock("../../../tela-auth/src/contexts/AuthContext", () => ({ useAuth: () => ({ currentUser: mockCurrentUser }) }))
jest.mock("../../../tela-auth/src/services/api", () => ({ api: { listEmergencyContacts: jest.fn() } }))
jest.mock("../../../tela-idoso/src/hooks/useResidentIdentity", () => () => ({}))
jest.mock("../../../components/BackButton", () => () => null)

beforeEach(() => {
  localStorage.clear()
  jest.clearAllMocks()
  delete mockElderlyData.emergencyContact
  delete mockElderlyData.emergencyContactName
  delete mockCurrentUser.emergencyContact
  delete mockCurrentUser.emergencyContactName
  delete mockCurrentUser.customEmergencyContacts
})

test("repeated caregiver renders do not create placeholder contacts", () => {
  render(<Emergencia />)
  expect(screen.getAllByLabelText(/^Ligar para /)).toHaveLength(3)
  for (let i = 0; i < 6; i++) {
    fireEvent.click(screen.getByRole("button", { name: /informações/i }))
  }
  expect(screen.getAllByLabelText(/^Ligar para /)).toHaveLength(3)
  expect(screen.queryByText("119XXXXXXXX")).toBeNull()
})

test("caregiver actions open valid destinations without claiming a call or message", () => {
  mockElderlyData.emergencyContact = testPhone
  mockElderlyData.emergencyContactName = "Contato teste"
  localStorage.setItem("emergencyCustomNumbers:account:1", JSON.stringify([
    { id: "custom_invalid", name: "Inválido", phone: "119XXXXXXXX" },
  ]))
  render(<Emergencia />)
  const call = screen.getByLabelText("Ligar para Contato teste")
  const sms = screen.getByLabelText("Abrir SMS para Contato teste")
  const whatsapp = screen.getByLabelText("Abrir WhatsApp para Contato teste")
  expect(call.getAttribute("href")).toBe(`tel:+${testPhoneDigits}`)
  expect(sms.getAttribute("href")).toBe(`sms:+${testPhoneDigits}`)
  expect(whatsapp.getAttribute("href").startsWith(`https://wa.me/${testPhoneDigits}?text=`)).toBe(true)
  for (const link of [call, sms, whatsapp]) {
    link.addEventListener("click", (event) => event.preventDefault())
    fireEvent.click(link)
  }
  expect(mockNotify).not.toHaveBeenCalled()
  expect(mockToast.showSuccess).not.toHaveBeenCalled()
  expect(screen.getByLabelText("Ligar para SAMU").getAttribute("href")).toBe("tel:192")
  expect(screen.getByLabelText("Abrir SMS para SAMU").hasAttribute("href")).toBe(false)
  expect(screen.getByLabelText("Abrir WhatsApp para SAMU").hasAttribute("href")).toBe(false)
  expect(screen.getAllByLabelText("Abrir WhatsApp para Inválido").every((link) => !link.hasAttribute("href"))).toBe(true)
  expect(screen.getByLabelText("Abrir SMS para Inválido").hasAttribute("href")).toBe(false)
})

test("elderly actions do not send automatically or enable invalid contacts", () => {
  mockCurrentUser.emergencyContact = testPhone
  mockCurrentUser.emergencyContactName = "Contato teste"
  mockCurrentUser.customEmergencyContacts = [{ id: "custom_invalid", name: "Inválido", phone: "119XXXXXXXX" }]
  render(<EmergencyPopup isOpen onClose={jest.fn()} />)
  const call = screen.getByLabelText("Ligar para Contato teste")
  const whatsapp = screen.getByLabelText("Abrir WhatsApp para Contato teste")
  expect(call.getAttribute("href")).toBe(`tel:+${testPhoneDigits}`)
  expect(whatsapp.getAttribute("href").startsWith(`https://wa.me/${testPhoneDigits}?text=`)).toBe(true)
  expect(screen.getByLabelText("Ligar para Inválido").hasAttribute("href")).toBe(false)
  expect(screen.getByLabelText("Abrir WhatsApp para Inválido").hasAttribute("href")).toBe(false)
  expect(screen.getByLabelText("Abrir WhatsApp para SAMU").hasAttribute("href")).toBe(false)
  expect(screen.getByRole("link", { name: "Ligar 192" }).getAttribute("href")).toBe("tel:192")
  for (const link of [call, whatsapp]) {
    link.addEventListener("click", (event) => event.preventDefault())
    fireEvent.click(link)
  }
  expect(mockNotify).not.toHaveBeenCalled()
  expect(mockToast.showSuccess).not.toHaveBeenCalled()
})

test("validates phone numbers and preserves explicitly international WhatsApp numbers", () => {
  expect(formatPhoneForWhatsApp("119XXXXXXXX")).toBeNull()
  expect(formatPhoneForWhatsApp("192")).toBeNull()
  expect(formatPhoneForWhatsApp("+1 (202) 555-0123")).toBe("12025550123")
  expect(formatPhoneForWhatsApp("(11) 98888-7777")).toBe("5511988887777")
  expect(unverifiedEmergencyMessage("whatsapp", "Contato")).toBe("Registro de WhatsApp para Contato; resultado não confirmado.")
})

test("location must be obtained before sharing and errors do not claim success", async () => {
  const getCurrentPosition = jest.fn((success) => success({ coords: { latitude: -23, longitude: -46 } }))
  const share = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition } })
  Object.defineProperty(navigator, "share", { configurable: true, value: share })
  render(<Emergencia />)
  fireEvent.click(screen.getByRole("button", { name: "Compartilhar localização deste dispositivo" }))
  expect(share).not.toHaveBeenCalled()
  expect(screen.getByRole("link", { name: "Abrir link da localização" }).getAttribute("href"))
    .toBe("https://www.google.com/maps?q=-23,-46")
  fireEvent.click(screen.getByRole("button", { name: "Compartilhar ou copiar link" }))
  expect(share).toHaveBeenCalledWith({ title: "Localização atual", url: "https://www.google.com/maps?q=-23,-46" })
  await waitFor(() => expect(mockToast.showInfo).toHaveBeenCalledWith("Confirme o envio no aplicativo escolhido."))
  expect(mockToast.showSuccess).not.toHaveBeenCalled()
  expect(mockNotify).not.toHaveBeenCalled()
  delete navigator.geolocation
  delete navigator.share
})

test("location permission failure is reported without creating a link", () => {
  const getCurrentPosition = jest.fn((success, error) => error())
  Object.defineProperty(navigator, "geolocation", { configurable: true, value: { getCurrentPosition } })
  render(<Emergencia />)
  fireEvent.click(screen.getByRole("button", { name: "Compartilhar localização deste dispositivo" }))
  expect(mockToast.showError).toHaveBeenCalledWith("Não foi possível obter a localização. Verifique a permissão do navegador.")
  expect(screen.queryByRole("link", { name: "Abrir link da localização" })).toBeNull()
  expect(mockNotify).not.toHaveBeenCalled()
  delete navigator.geolocation
})
