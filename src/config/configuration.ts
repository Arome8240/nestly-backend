export default () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  mongodb: {
    uri: process.env.MONGODB_URI ?? 'mongodb://localhost:27017/nestly',
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'change-me-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'change-refresh-secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '30d',
  },
  stellar: {
    network: process.env.STELLAR_NETWORK ?? 'testnet',
    horizonUrl:
      process.env.STELLAR_HORIZON_URL ?? 'https://horizon-testnet.stellar.org',
    usdcIssuer:
      process.env.STELLAR_USDC_ISSUER ??
      'GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5',
    usdtIssuer:
      process.env.STELLAR_USDT_ISSUER ??
      'GCEZWKCA5VLDNRLN3RPRJMRZOX3Z6G5CHCGKZV4QAAKWUDHLGZ3FC4CA',
    pyusdIssuer:
      process.env.STELLAR_PYUSD_ISSUER ??
      'GAJDL6WNFANFGP4BKRXJ3MQKDTJ5T4G7XAHSF3KOFMHRKMNHAVHHPCA',
  },
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID ?? '',
    authToken: process.env.TWILIO_AUTH_TOKEN ?? '',
    phoneNumber: process.env.TWILIO_PHONE_NUMBER ?? '',
  },
});
