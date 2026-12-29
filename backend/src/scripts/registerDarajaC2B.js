require('dotenv').config() 

const { registerC2BUrls } = require('../services/daraja/darajaC2BService') 

async function main() { 
    try { 
        const result = await registerC2BUrls() 
        
        console.log( 'Daraja C2B registration:', result ) 
    } catch (error) { 
        console.error( 'Daraja C2B registration failed:', error.response?.data || error.message ) 
        
        process.exit(1) 
    } 
} 

main()