const prisma = require('../lib/prisma')
const {
    processC2BPayment
} = require('../services/daraja/darajaPaymentService')


/*
|--------------------------------------------------------------------------
| C2B VALIDATION
|--------------------------------------------------------------------------
*/

async function validation(req, res) {

    console.log('\n==================================================')
    console.log('DARaja C2B VALIDATION REQUEST RECEIVED')
    console.log('==================================================')

    console.log('Time:', new Date().toISOString())
    console.log('Method:', req.method)
    console.log('Path:', req.originalUrl)
    console.log('IP:', req.ip)
    console.log('Headers:', req.headers)
    console.log('Body:', JSON.stringify(req.body, null, 2))

    try {

        console.log('Validation: extracting BillRefNumber...')

        const { BillRefNumber } = req.body

        console.log(
            'Validation: BillRefNumber =',
            BillRefNumber
        )

        /*
        |--------------------------------------------------------------------------
        | Missing account reference
        |--------------------------------------------------------------------------
        */

        if (!BillRefNumber) {

            console.warn(
                'Validation rejected: BillRefNumber is missing'
            )

            const response = {
                ResultCode: 1,
                ResultDesc: 'Account reference is required'
            }

            console.log(
                'Validation response:',
                response
            )

            return res.json(response)
        }

        /*
        |--------------------------------------------------------------------------
        | Look up tenant
        |--------------------------------------------------------------------------
        */

        console.log(
            'Validation: looking up tenant using paymentReference:',
            BillRefNumber
        )

        const tenant = await prisma.tenant.findUnique({
            where: {
                paymentReference: BillRefNumber
            },
            select: {
                id: true
            }
        })

        console.log(
            'Validation: tenant lookup result:',
            tenant
        )

        /*
        |--------------------------------------------------------------------------
        | Tenant does not exist
        |--------------------------------------------------------------------------
        */

        if (!tenant) {

            console.warn(
                'Validation rejected: invalid account reference:',
                BillRefNumber
            )

            const response = {
                ResultCode: 1,
                ResultDesc: 'Invalid account reference'
            }

            console.log(
                'Validation response:',
                response
            )

            return res.json(response)
        }

        /*
        |--------------------------------------------------------------------------
        | Validation successful
        |--------------------------------------------------------------------------
        */

        const response = {
            ResultCode: 0,
            ResultDesc: 'Accepted'
        }

        console.log(
            'Validation successful for tenant:',
            tenant.id
        )

        console.log(
            'Validation response:',
            response
        )

        return res.json(response)

    } catch (error) {

        console.error(
            'DARaja validation error:'
        )

        console.error(
            'Error message:',
            error.message
        )

        console.error(
            'Error stack:',
            error.stack
        )

        const response = {
            ResultCode: 1,
            ResultDesc: 'Validation failed'
        }

        console.log(
            'Validation error response:',
            response
        )

        return res.json(response)
    }
}


/*
|--------------------------------------------------------------------------
| C2B CONFIRMATION
|--------------------------------------------------------------------------
*/

async function confirmation(req, res) {

    console.log('\n==================================================')
    console.log('DARaja C2B CONFIRMATION REQUEST RECEIVED')
    console.log('==================================================')

    console.log('Time:', new Date().toISOString())
    console.log('Method:', req.method)
    console.log('Path:', req.originalUrl)
    console.log('IP:', req.ip)
    console.log('Headers:', req.headers)

    console.log(
        'Confirmation body:',
        JSON.stringify(req.body, null, 2)
    )

    try {

        console.log(
            'Confirmation: calling processC2BPayment...'
        )

        const result = await processC2BPayment({
            payload: req.body,
            ipAddress: req.ip
        })

        console.log(
            'Confirmation: processC2BPayment completed successfully'
        )

        console.log(
            'Daraja C2B processing result:',
            result
        )

        const response = {
            ResultCode: 0,
            ResultDesc: 'Accepted'
        }

        console.log(
            'Confirmation response:',
            response
        )

        return res.json(response)

    } catch (error) {

        console.error(
            'DARaja confirmation error:'
        )

        console.error(
            'Error message:',
            error.message
        )

        console.error(
            'Error stack:',
            error.stack
        )

        const response = {
            ResultCode: 1,
            ResultDesc: 'Payment processing failed'
        }

        console.log(
            'Confirmation error response:',
            response
        )

        return res.json(response)
    }
}


module.exports = {
    validation,
    confirmation
}