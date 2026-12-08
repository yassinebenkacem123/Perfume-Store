import axios from 'axios'

export interface AccountProfile {
  id: number
  name: string
  email: string
  admin: boolean
}

interface Credentials {
  email: string
  password: string
}

interface CsrfToken {
  headerName: string
  token: string
}

const api = axios.create({ baseURL: '/api/auth', timeout: 10_000 })

export async function csrfHeaders() {
  const { data: csrf } = await api.get<CsrfToken>('/csrf')
  return { [csrf.headerName]: csrf.token }
}

async function post<T>(path: string, data?: Credentials | (Credentials & { name: string })) {
  const response = await api.post<T>(path, data, { headers: await csrfHeaders() })
  return response.data
}

export const accountApi = {
  async session(signal: AbortSignal) {
    const response = await api.get<AccountProfile>('/session', {
      signal,
      validateStatus: (status) => status === 200 || status === 401,
    })
    return response.status === 401 ? null : response.data
  },
  login: (credentials: Credentials) => post<AccountProfile>('/login', credentials),
  register: (registration: Credentials & { name: string }) => post<AccountProfile>('/register', registration),
  logout: () => post<void>('/logout'),
}
