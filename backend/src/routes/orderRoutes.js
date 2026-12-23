const express = require('express');
const {
  validateCreateOrder,
  validateUpdateStatus,
  validateListQuery,
} = require('../validators/orderValidator');

function createOrderRouter(orderService) {
  const router = express.Router();

  // GET /api/orders?status=&search=&sortBy=&sortOrder=&page=&limit=
  router.get('/', (req, res, next) => {
    try {
      const filters = validateListQuery(req.query);
      const result = orderService.listOrders(filters);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  // POST /api/orders
  router.post('/', (req, res, next) => {
    try {
      const payload = validateCreateOrder(req.body);
      const created = orderService.createOrder(payload);
      res.status(201).json({ data: created });
    } catch (err) {
      next(err);
    }
  });

  // PATCH /api/orders/:id  (accepts either numeric id or orderId like PO-2026-1001)
  router.patch('/:id', (req, res, next) => {
    try {
      const { status } = validateUpdateStatus(req.body);
      const updated = orderService.updateOrderStatus(req.params.id, status);
      res.json({ data: updated });
    } catch (err) {
      next(err);
    }
  });

  return router;
}

module.exports = { createOrderRouter };