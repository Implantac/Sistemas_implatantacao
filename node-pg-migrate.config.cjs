require('dotenv').config();

module.exports = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5440),
  database: process.env.DB_NAME || 'implantacao',
  user: process.env.DB_USER || 'implantacao',
  password: process.env.DB_PASSWORD
};
