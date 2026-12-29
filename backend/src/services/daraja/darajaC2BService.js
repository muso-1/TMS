const axios = require('axios') 

const { 
    getAccessToken, 
    getDarajaBaseUrl 
} = require('./darajaAuthService') 

async function registerC2BUrls() { 
    const accessToken = await getAccessToken() 
    
    const response = await axios.post( 
        `${getDarajaBaseUrl()}/mpesa/c2b/v1/registerurl`, 
        { 
            ShortCode: process.env.DARAJA_SHORTCODE, 
            ResponseType: 'Completed', 
            ConfirmationURL: process.env.DARAJA_C2B_CONFIRMATION_URL, 
            ValidationURL: process.env.DARAJA_C2B_VALIDATION_URL 
        }, 
        { 
            headers: { 
                Authorization: `Bearer ${accessToken}`, 
                'Content-Type': 'application/json' 
            } 
        } 
    ) 
    
    return response.data 
} 

module.exports = { registerC2BUrls }