
function getCurrentBillingPeriod() {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date())

  const year = parts.find(p => p.type === 'year').value
  const month = parts.find(p => p.type === 'month').value

  return `${year}-${month}`
}

function resolveBillingPeriod(billingPeriod) {
  const value = billingPeriod || getCurrentBillingPeriod()

  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    throw new Error('INVALID_BILLING_PERIOD')
  }

  const [year, month] = value.split('-').map(Number)

  return {
    billingPeriod: value,

    from: new Date(
      Date.UTC(year, month - 1, 1) - 3 * 60 * 60 * 1000
    ),

    toExclusive: new Date(
      Date.UTC(year, month, 1) - 3 * 60 * 60 * 1000
    ),
  }
}

module.exports = {
  resolveBillingPeriod,
}
