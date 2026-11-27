import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import { emptyState } from './defaults'
import { reducer, type Action } from './reducer'
import type { AppState } from './types'

const STORAGE_KEY = 'paycheck-split:v1'

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return emptyState()
    const data = JSON.parse(raw) as AppState
    return data.version === 1 ? { ...emptyState(), ...data } : emptyState()
  } catch {
    return emptyState()
  }
}

const StateContext = createContext<AppState | null>(null)
const DispatchContext = createContext<Dispatch<Action> | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      return
    }
  }, [state])

  return (
    <StateContext.Provider value={state}>
      <DispatchContext.Provider value={dispatch}>{children}</DispatchContext.Provider>
    </StateContext.Provider>
  )
}

export function useAppState(): AppState {
  const s = useContext(StateContext)
  if (!s) throw new Error('useAppState must be used inside StoreProvider')
  return s
}

export function useDispatch(): Dispatch<Action> {
  const d = useContext(DispatchContext)
  if (!d) throw new Error('useDispatch must be used inside StoreProvider')
  return d
}
