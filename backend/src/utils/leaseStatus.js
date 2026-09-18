function deriveLeaseStatus(lease) {
  /*
   * `terminated` is an explicit business decision
   * stored in the database.
   *
   * It must always take precedence over date-based
   * expiration.
   */
  if (lease.status === 'terminated') {
    return 'terminated'
  }

  /*
   * Expiration is derived from the end date.
   *
   * We deliberately do NOT update lease.status to
   * "expired" in the database.
   */
  if (
    lease.endDate &&
    new Date() > new Date(lease.endDate)
  ) {
    return 'expired'
  }

  /*
   * Whatever persisted status remains is the
   * effective status when no derived rule overrides it.
   */
  return lease.status
}

module.exports = {
  deriveLeaseStatus
}