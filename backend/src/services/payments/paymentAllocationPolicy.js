async function getPolicy(tx) {

  return tx.paymentPolicy.findUnique({
    where: {
      key: 'default'
    },

    include: {
      priorities: {
        orderBy: {
          priority: 'asc'
        }
      }
    }
  })
}

function getBillPriority({
  type,
  waterServiceStatus,
  priorities
}) {
  const matchingPriority =
    priorities.find((item) => {

      if (type === 'rent') {
        return item.billType === 'rent'
      }

      if (type === 'water') {
        return (
          item.billType === 'water' &&
          item.waterState === waterServiceStatus
        )
      }

      return false
    })

  if (!matchingPriority) {

    if (type === 'water') {
      throw new Error(
        `Automatic payment allocation is not configured for water bills with service status "${waterServiceStatus}".`
      )
    }

    throw new Error(
      `Automatic payment allocation is not configured for bill type "${type}".`
    )
  }

  return matchingPriority.priority
}

module.exports = {
  getPolicy,
  getBillPriority
}