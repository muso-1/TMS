const {
  signAccessToken,
  signRefreshToken
} = require('../utils/jwt')

function generateAccessToken(user) {

  const payload = {
    userId: user.id,
    tokenVersion: user.tokenVersion
  }

  return signAccessToken(payload)
}


function generateRefreshToken(user) {

  const payload = {
    userId: user.id,
    tokenVersion: user.tokenVersion
  }

  return signRefreshToken(payload)
}


function generateTokens(user) {

  return {
    accessToken:
      generateAccessToken(user),

    refreshToken:
      generateRefreshToken(user)
  }

}


module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateTokens
}