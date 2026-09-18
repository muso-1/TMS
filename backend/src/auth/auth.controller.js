const authService =
  require('./auth.service')


async function login(req, res) {

  try {

    const {
      email,
      password
    } = req.body


    const tokens =
      await authService.login(
        email,
        password
      )


    res.cookie(
      'refreshToken',
      tokens.refreshToken,
      {
        httpOnly: true,

        secure:
          process.env.NODE_ENV ===
          'production',

        sameSite: 'strict',

        maxAge:
          7 * 24 * 60 * 60 * 1000,

        path: '/auth'
      }
    )


    return res.status(200).json({

      accessToken:
        tokens.accessToken

    })

  } catch (error) {

    return res.status(401).json({
      message: error.message
    })

  }

}

async function refresh(req, res) {

  try {

    const refreshToken =
      req.cookies.refreshToken


    if (!refreshToken) {

      return res.status(401).json({
        message:
          'Refresh token required'
      })

    }


    const result =
      await authService.refreshAccessToken(
        refreshToken
      )


    return res.status(200).json(
      result
    )

  } catch (error) {

    return res.status(401).json({
      message: error.message
    })

  }

}

async function logout(req, res) { 
  try { 
    res.clearCookie( 
      'refreshToken', 
      { 
        httpOnly: true, 
        secure: process.env.NODE_ENV === 'production', 
        sameSite: 'strict', 
        path: '/auth' 
      } 
    ) 
    
    return res.status(204).send() 
  } catch (error) { 
    return res.status(500).json({ 
      message: error.message 
    }) 
  } 
} 

module.exports = { 
  login, 
  refresh, 
  logout 
}