import { useCallback, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { AuthContext } from '@/lib/auth-context'
import {
  getMe,
  login as loginRequest,
  logout as logoutRequest,
} from '@/lib/api'

const AUTH_QUERY_KEY = ['auth', 'me'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()

  const meQuery = useQuery({
    queryKey: AUTH_QUERY_KEY,
    queryFn: getMe,
    retry: false,
    staleTime: 60_000,
  })

  const loginMutation = useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      loginRequest(email, password),
    onSuccess: (user) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, user)
      void queryClient.invalidateQueries({ queryKey: ['users'] })
    },
  })

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['users'] })
      queryClient.setQueryData(AUTH_QUERY_KEY, null)
    },
  })

  const login = useCallback(
    (email: string, password: string) => loginMutation.mutateAsync({ email, password }),
    [loginMutation],
  )

  const logout = useCallback(() => logoutMutation.mutateAsync(), [logoutMutation])

  return (
    <AuthContext.Provider
      value={{
        user: meQuery.data ?? null,
        isLoading: meQuery.isPending,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
