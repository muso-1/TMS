const prisma = require('../lib/prisma')

const { comparePassword } = require('../utils/password')

const { 
  generateAccessToken,
  generateTokens 
} = require('./auth.tokens')

const { verifyRefreshToken } = require('../utils/jwt')

async function login(email, password) {

  const user = await prisma.user.findUnique({
    where: {
      email
    }
  })

  if (!user) {
    throw new Error('Invalid credentials')
  }

  if (!user.isActive) {
    throw new Error('Account disabled')
  }

  const passwordValid =
    await comparePassword(
      password,
      user.passwordHash
    )

  if (!passwordValid) {
    throw new Error('Invalid credentials')
  }

  return generateTokens(user)
}

async function refreshAccessToken( refreshToken ) { 
  let payload 
  
  try { 
    payload = verifyRefreshToken(refreshToken) 
  } catch (error) { 
    throw new Error( 
      'Invalid or expired refresh token' 
    ) 
  } 
  
  const user = await prisma.user.findUnique({ 
    where: { 
      id: payload.userId 
    } 
  }) 
  
  if (!user) { 
    throw new Error( 
      'Invalid refresh token' 
    ) 
  } 
  
  if (!user.isActive) { 
    throw new Error( 
      'Account disabled' 
    ) 
  } 
  
  if ( payload.tokenVersion !== user.tokenVersion ) { 
    throw new Error( 
      'Refresh token is no longer valid' 
    ) 
  } 
  
  const accessToken = generateAccessToken(user) 
  
  return { accessToken } 
} 

module.exports = { login, refreshAccessToken }