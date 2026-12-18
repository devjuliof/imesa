module.exports = ({ config }) => {
  if (process.env.EAS_BUILD_PROFILE !== 'staging') return config
  return {
    ...config,
    name: 'iMesa Staging',
    android: { ...config.android, package: 'com.itotem.imesa.staging' },
    updates: { enabled: false },
  }
}
