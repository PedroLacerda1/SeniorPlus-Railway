import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CalendarioAgenda from './CalendarioAgenda';
import { MedicationProvider, useMedication } from '../../../tela-cuidador/src/contexts/MedicationContext';
import { api } from '../../../tela-auth/src/services/api';

const mockCurrentUser = { id: 1, role: 'elderly', cpf: '12345678901', name: 'Idoso' };
const mockElderlyData = { cpf: '12345678901', name: 'Idoso' };
const mockToast = { showError: jest.fn(), showSuccess: jest.fn(), showWarning: jest.fn() };

jest.mock('../../../tela-auth/src/contexts/AuthContext', () => ({ useAuth: () => ({ currentUser: mockCurrentUser }) }));
jest.mock('../../../tela-cuidador/src/contexts/UserContext', () => ({ useUser: () => ({ elderlyData: mockElderlyData }) }));
jest.mock('../../../tela-cuidador/src/contexts/EventsContext', () => ({ useEvents: () => ({ events: [] }) }));
jest.mock('date-fns/locale', () => ({ ptBR: undefined }));
jest.mock('../../../contexts/ToastContext', () => ({ useToast: () => mockToast }));
jest.mock('../../../tela-auth/src/services/api', () => ({
  api: { listMedicamentos: jest.fn(), listEventosDeHoje: jest.fn(), deleteMedicamento: jest.fn() },
}));

const medication = (id, name, overrides = {}) => ({
  id, nomeMedicamento: name, dosagem: '12ml', horarios: ['18:00:00'],
  dataInicio: '2020-01-01', status: 'active', ...overrides,
});

function RemoveMedication() {
  const { deleteMedication } = useMedication();
  return <button onClick={() => deleteMedication(1)}>Remover teste</button>;
}

beforeEach(() => {
  localStorage.clear();
  jest.clearAllMocks();
  api.listEventosDeHoje.mockResolvedValue([]);
  api.deleteMedicamento.mockResolvedValue({});
});

test('agenda displays the shared active medications once and reflects updates', async () => {
  api.listMedicamentos.mockResolvedValue([
    medication(1, 'Teste'),
    medication(2, 'Teste 2', { dosagem: '30 gotas', horarios: ['15:00:00'] }),
    medication(3, 'Inativo', { status: 'inactive' }),
    medication(4, 'Encerrado', { dataFim: '2020-01-02' }),
    medication(5, 'Futuro', { dataInicio: '2099-01-01' }),
  ]);
  render(<MedicationProvider><RemoveMedication /><CalendarioAgenda /></MedicationProvider>);

  expect(await screen.findByRole('heading', { name: 'Medicamentos de hoje (2)' })).not.toBeNull();
  expect(screen.getAllByLabelText('Medicamento Teste')).toHaveLength(1);
  expect(screen.getAllByLabelText('Medicamento Teste 2')).toHaveLength(1);
  expect(screen.getByText('Horários: 18:00')).not.toBeNull();
  expect(screen.getByText('Horários: 15:00')).not.toBeNull();
  expect(screen.queryByText('Medicamento 3')).toBeNull();
  expect(api.listMedicamentos).toHaveBeenCalledTimes(1);

  fireEvent.click(screen.getByRole('button', { name: 'Mostrar ou ocultar filtros' }));
  expect(screen.getByRole('heading', { name: 'Medicamentos de hoje (2)' })).not.toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Remover teste' }));
  expect(await screen.findByRole('heading', { name: 'Medicamentos de hoje (1)' })).not.toBeNull();
  expect(screen.queryByLabelText('Medicamento Teste')).toBeNull();
  expect(screen.getByLabelText('Medicamento Teste 2')).not.toBeNull();
});

test('distinct prescriptions with the same name remain visible', async () => {
  api.listMedicamentos.mockResolvedValue([medication(1, 'Mesmo nome'), medication(2, 'Mesmo nome')]);
  render(<MedicationProvider><CalendarioAgenda /></MedicationProvider>);
  expect(await screen.findByRole('heading', { name: 'Medicamentos de hoje (2)' })).not.toBeNull();
  expect(screen.getAllByLabelText('Medicamento Mesmo nome')).toHaveLength(2);
});

test('shows an empty state when no prescriptions apply today', async () => {
  api.listMedicamentos.mockResolvedValue([medication(1, 'Encerrado', { dataFim: '2020-01-02' })]);
  render(<MedicationProvider><CalendarioAgenda /></MedicationProvider>);
  await waitFor(() => expect(api.listMedicamentos).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('heading', { name: 'Medicamentos de hoje (0)' })).not.toBeNull();
  expect(screen.getByText('Nenhum medicamento para hoje.')).not.toBeNull();
});
