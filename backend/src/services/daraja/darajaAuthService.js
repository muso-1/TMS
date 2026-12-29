const axios = require('axios') 

function getDarajaBaseUrl() { 
    if (process.env.DARAJA_ENV === 'production') { 
        return 'https://api.safaricom.co.ke' 
    } 
    
    return 'https://sandbox.safaricom.co.ke' 
} 

async function getAccessToken() { 
    const credentials = Buffer .from( 
        `${process.env.DARAJA_CONSUMER_KEY}:${process.env.DARAJA_CONSUMER_SECRET}` 
    ) .toString('base64') 
    
    const response = await axios.get( 
        `${getDarajaBaseUrl()}/oauth/v1/generate?grant_type=client_credentials`, 
        { 
            headers: { 
                Authorization: `Basic ${credentials}` 
            } 
        } 
    ) 
    
    return response.data.access_token 
} 

module.exports = { 
    getAccessToken, 
    getDarajaBaseUrl 
}