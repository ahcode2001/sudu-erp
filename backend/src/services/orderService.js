const { NotFoundError, ConflictError } = require('../utils/errors');

const ALLOWED_TRANSITIONS = {
  Pending: ['In Progress'],
  'In Progress': ['Pending', 'Completed'],
  Completed: ['Pending'],
};

class OrderService {
  constructor(orderRepository) {
    this.orderRepository = orderRepository;
  }

  listOrders(filters) {
    const { items, total } = this.orderRepository.findAll(filters);
    const summary = this.orderRepository.getSummary();
    const totalPages = Math.max(1, Math.ceil(total / filters.limit));

    return {
      data: items,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages,
      },
      summary,
    };
  }

  createOrder({ productName, quantity, dueDate }) {
    const year = new Date().getFullYear();
    const nextSeq = this.orderRepository.getNextSequenceNumber(year);
    const now = new Date().toISOString();

    return this.orderRepository.create({
      orderId: `PO-${year}-${nextSeq}`,
      productName,
      quantity,
      status: 'Pending',
      dueDate,
      createdAt: now,
      updatedAt: now,
    });
  }

  updateOrderStatus(identifier, nextStatus) {
    const existing = this.orderRepository.findByIdentifier(identifier);
    if (!existing) {
      throw new NotFoundError(`Production order '${identifier}' not found`);
    }

    if (existing.status === nextStatus) {
      return existing;
    }

    const allowed = ALLOWED_TRANSITIONS[existing.status] || [];
    if (!allowed.includes(nextStatus)) {
      throw new ConflictError(
        `Cannot move order ${existing.orderId} from '${existing.status}' to '${nextStatus}'. Allowed: ${allowed.join(', ')}`
      );
    }

    return this.orderRepository.updateStatus(existing.id, nextStatus, new Date().toISOString());
  }
}

module.exports = { OrderService, ALLOWED_TRANSITIONS };