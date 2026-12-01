import { createContext, useState, useContext, useEffect, useCallback, useRef } from "react"
import { useAuth } from "../../../tela-auth/src/contexts/AuthContext"
import { api } from "../../../tela-auth/src/services/api"

const UserContext = createContext()

export const useUser = () => useContext(UserContext)

export const UserProvider = ({ children }) => {
  const { currentUser } = useAuth()
  const accountKey = currentUser?.cpf || currentUser?.id || currentUser?.email || currentUser?.username || null
  const storageKey = accountKey ? `seniorplus:elderly-data:${accountKey}` : null

  const [elderlyState, setElderlyState] = useState({ accountKey: null, data: null })
  const updateVersion = useRef(0)
  const elderlyData = elderlyState.accountKey === accountKey ? elderlyState.data : null

  const isCareGiver = useCallback(() => {
    if (!currentUser) return false
    return currentUser.role === "caregiver"
  }, [currentUser])

  // Atualiza elderlyData quando currentUser mudar
  useEffect(() => {
    let cancelled = false
    const version = updateVersion.current
    if (!accountKey || !storageKey) {
      setElderlyState({ accountKey: null, data: null })
      return
    }

    try {
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const data = JSON.parse(raw)
        if (isCareGiver() && data?.cpf) {
          api.get(`/api/v1/idoso/${encodeURIComponent(data.cpf)}`).then(() => {
            if (!cancelled && updateVersion.current === version) setElderlyState({ accountKey, data })
          }).catch((error) => {
            if (!cancelled) console.warn("Não foi possível validar o vínculo do idoso armazenado.", error)
          })
          return () => { cancelled = true }
        }
        if (!isCareGiver()) {
          setElderlyState({ accountKey, data })
          return
        }
      }
    } catch (error) {
      console.warn("Falha ao carregar dados do idoso da conta atual", error)
    }

    const emptyData = isCareGiver() ? {
      name: "",
      id: "",
      age: "",
      cpf: "",
      bloodType: "",
      maritalStatus: "",
      gender: "",
      allergies: [],
      address: "",
      phone: "",
      email: "",
      emergencyContact: "",
      emergencyContactName: "",
      medicalConditions: [],
      medications: [],
    } : null
    setElderlyState({ accountKey, data: emptyData })
    return () => { cancelled = true }
  }, [accountKey, isCareGiver, storageKey])

  // Persist only data owned by the currently authenticated account.
  useEffect(() => {
    if (!storageKey || elderlyState.accountKey !== accountKey || !elderlyState.data) {
      return
    }
    localStorage.setItem(storageKey, JSON.stringify(elderlyState.data))
  }, [accountKey, elderlyState, storageKey])

  const setElderlyData = useCallback((update) => {
    if (!accountKey) return
    updateVersion.current += 1
    setElderlyState((previous) => {
      const previousData = previous.accountKey === accountKey ? previous.data : null
      const data = typeof update === "function" ? update(previousData) : update
      return { accountKey, data }
    })
  }, [accountKey])

  const clearElderlyData = useCallback(() => {
    if (storageKey) localStorage.removeItem(storageKey)
    setElderlyData(null)
  }, [setElderlyData, storageKey])

  // Atualiza dados do idoso de forma merge
  const updateElderlyData = useCallback((data) => {
    setElderlyData((prev) => {
      const changedResident = data?.cpf && prev?.cpf && data.cpf.replace(/\D/g, "") !== prev.cpf.replace(/\D/g, "")
      const updatedData = { ...(changedResident ? null : prev), ...data }
      return updatedData
    })
  }, [setElderlyData])

  // Função para verificar se o usuário atual é idoso
  const isElderly = () => {
    if (!currentUser) return false
    return currentUser.role === "elderly"
  }

  return (
    <UserContext.Provider
      value={{
        elderlyData,
        updateElderlyData,
        clearElderlyData,
        user: elderlyData, // para compatibilidade com código existente
        isCareGiver,
        isElderly,
      }}
    >
      {children}
    </UserContext.Provider>
  )
}

export default UserProvider
