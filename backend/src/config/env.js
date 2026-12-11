import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/ksc_cricket',
  jwtSecret: process.env.JWT_SECRET || 'dev_ksc_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  commonPlayerPassword: process.env.COMMON_PLAYER_PASSWORD || 'KSC01',
  adminAuthConfiguration: process.env.ADMIN_AUTH_CONFIGURATION || '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'https://cricket-app-bwwm.onrender.com,http://localhost:5173',
  allowedOrigins: (
    process.env.FRONTEND_ORIGIN || 'https://cricket-app-bwwm.onrender.com,http://localhost:5173'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
};
