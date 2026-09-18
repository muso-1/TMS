import {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react'


import {
  setAccessToken,
  clearAccessToken,
  getAccessToken,
} from './auth.storage'


import {
  loginUser,
  getCurrentUser,
  refreshAccessToken,
  logoutUser,
} from './auth.api'


const AuthContext =
  createContext(null)


export function AuthProvider({
  children,
}) {

  const [
    accessToken,
    setAccessTokenState
  ] =
    useState(
      getAccessToken()
    )


  const [user, setUser] =
    useState(null)


  const [loading, setLoading] =
    useState(true)


  useEffect(() => {

    async function loadUser() {

      try {

        let token =
          getAccessToken()

        if (!token) {


          const result =
            await refreshAccessToken()

          token =
            result.accessToken

          setAccessToken(
            token
          )

          setAccessTokenState(
            token
          )

        }

        const currentUser =
          await getCurrentUser()

        setUser(
          currentUser
        )

      } catch (error) {

        if (
          error.response?.status === 401
        ) {

          console.log(
            'No existing authentication session'
          )

        } else {

          console.error(
            'Failed to restore authentication:',
            error
          )

        }

        clearAccessToken()

        setAccessTokenState(
          null
        )

        setUser(
          null
        )

      } finally {

        setLoading(
          false
        )
      }
    }

    loadUser()

  }, [])


  async function login(
    email,
    password
  ) {

    const data =
      await loginUser({
        email,
        password,
      })


    setAccessToken(
      data.accessToken
    )


    setAccessTokenState(
      data.accessToken
    )


    const currentUser =
      await getCurrentUser()

    setUser(
      currentUser
    )


    return currentUser
  }


  async function logout() {

    try {

      await logoutUser()

    } catch (error) {

      console.error(
        'Logout failed:',
        error
      )

    } finally {

      clearAccessToken()


      setAccessTokenState(
        null
      )


      setUser(
        null
      )
    }
  }

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        user,
        login,
        logout,
        isAuthenticated:
          Boolean(user),
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}


export function useAuth() {

  return useContext(
    AuthContext
  )
}
