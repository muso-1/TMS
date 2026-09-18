const CONFIG_DEFINITIONS = {

  WATER_DEFAULT_RATE: {
    validate(value) {
      const rate = Number(value)

      if (!Number.isFinite(rate) || rate < 0) {
        return 'Water default rate must be a valid non-negative number'
      }

      return null
    }
  }

}


function getConfigDefinition(key) {
  return CONFIG_DEFINITIONS[key]
}


function isSupportedConfigKey(key) {
  return Boolean(CONFIG_DEFINITIONS[key])
}


module.exports = {
  CONFIG_DEFINITIONS,
  getConfigDefinition
}