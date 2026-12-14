
require('dotenv').config();
const connectDB = require('./config/db');
const createApp = require('./app');

const DEFAULT_PORT = Number(process.env.PORT) || 5000;
const MAX_PORT_ATTEMPTS = 20;

async function startServer() {
  try {
    // Connect to MongoDB
    await connectDB();
    console.log('Connected to MongoDB');

    // Create Express app only once
    const app = createApp();

    let currentPort = DEFAULT_PORT;

    function listen(port) {
      const server = app.listen(port);

      server.once('listening', () => {
        console.log('-----------------------------------');
        console.log('ShopEase Backend Started');
        console.log(`Server URL: http://localhost:${port}`);
        console.log('MongoDB: Connected');
        console.log('-----------------------------------');
      });

      server.once('error', (err) => {
        if (err.code === 'EADDRINUSE') {
          console.log(`Port ${port} is already occupied.`);

          currentPort++;

          if (currentPort > DEFAULT_PORT + MAX_PORT_ATTEMPTS) {
            console.error('No available port found.');
            process.exit(1);
            return;
          }

          console.log(`Trying port ${currentPort}...`);
          listen(currentPort);
        } else {
          console.error('Server startup error:', err.message);
          process.exit(1);
        }
      });
    }

    listen(currentPort);

  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
