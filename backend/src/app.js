const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const { AppError } = require('./utils/errors');
const { OrderRepository } = require('./repositories/orderRepository');
const { OrderService } = require('./services/orderService');
const { createOrderRouter } = require('./routes/orderRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp({ database, corsOrigin = env.corsOrigin } = {}) {
  const app = express();
  const allowedOrigins = corsOrigin.split(',').map((o) => o.trim()).filter(Boolean);

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(403, 'CORS_BLOCKED', `Origin ${origin} is not allowed by CORS`));
      },
      methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sudu-ai-erp-backend', timestamp: new Date().toISOString() });
  });

  const orderRepository = new OrderRepository(database);
  const orderService = new OrderService(orderRepository);
  app.use('/api/orders', createOrderRouter(orderService));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };