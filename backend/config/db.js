const mongoose = require('mongoose');
const dns = require('dns');

// Prioritize IPv4 resolver and set reliable public DNS servers to resolve MongoDB Atlas SRV records
dns.setServers(['1.1.1.1', '8.8.8.8']);
if (dns.setDefaultResultOrder) {
  dns.setDefaultResultOrder('ipv4first');
}


const connectDB = async () => {
  try {
    const connString = process.env.MONGODB_URI;
    if (!connString) {
      console.error('Error: MONGODB_URI environment variable is missing.');
      process.exit(1);
    }
    
    const conn = await mongoose.connect(connString);
    console.log(`MongoDB Connected successfully to host: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;

