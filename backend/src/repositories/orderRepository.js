const SORT_COLUMNS = {
  createdAt: 'created_at',
  dueDate: 'due_date',
  quantity: 'quantity',
  orderId: 'order_id',
};

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    orderId: row.order_id,
    productName: row.product_name,
    quantity: row.quantity,
    status: row.status,
    dueDate: row.due_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

class OrderRepository {
  constructor(database) {
    this.db = database;
  }

  findAll({ status, search, sortBy = 'createdAt', sortOrder = 'desc', page = 1, limit = 50 }) {
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (search) {
      const term = `%${search.toLowerCase()}%`;
      conditions.push('(LOWER(order_id) LIKE ? OR LOWER(product_name) LIKE ?)');
      params.push(term, term);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const orderColumn = SORT_COLUMNS[sortBy] || 'created_at';
    const orderDirection = sortOrder === 'asc' ? 'ASC' : 'DESC';
    const offset = (page - 1) * limit;

    const totalRow = this.db.get(
      `SELECT COUNT(*) AS total FROM production_orders ${whereClause}`,
      params
    );

    const rows = this.db.all(
      `SELECT *
       FROM production_orders
       ${whereClause}
       ORDER BY ${orderColumn} ${orderDirection}, id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return {
      items: rows.map(mapRow),
      total: totalRow ? totalRow.total : 0,
    };
  }

  getSummary() {
    const row = this.db.get(`
      SELECT
        COUNT(*) AS total,
        COALESCE(SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END), 0) AS pending,
        COALESCE(SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END), 0) AS inProgress,
        COALESCE(SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END), 0) AS completed
      FROM production_orders
    `);

    return {
      total: row?.total || 0,
      pending: row?.pending || 0,
      inProgress: row?.inProgress || 0,
      completed: row?.completed || 0,
    };
  }

  findByIdentifier(identifier) {
    const isNumericId = /^\d+$/.test(String(identifier));
    const row = isNumericId
      ? this.db.get('SELECT * FROM production_orders WHERE id = ?', [Number(identifier)])
      : this.db.get('SELECT * FROM production_orders WHERE order_id = ?', [String(identifier)]);
    return mapRow(row);
  }

  getNextSequenceNumber(year) {
    const prefix = `PO-${year}-`;
    const row = this.db.get(
      `SELECT MAX(CAST(SUBSTR(order_id, ?) AS INTEGER)) AS max_seq
       FROM production_orders
       WHERE order_id LIKE ?`,
      [prefix.length + 1, `${prefix}%`]
    );
    return (row && row.max_seq ? row.max_seq : 1000) + 1;
  }

  create({ orderId, productName, quantity, status, dueDate, createdAt, updatedAt }) {
    this.db.run(
      `INSERT INTO production_orders (
        order_id, product_name, quantity, status, due_date, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [orderId, productName, quantity, status, dueDate, createdAt, updatedAt]
    );
    this.db.persist();
    return this.findByIdentifier(orderId);
  }

  updateStatus(id, status, updatedAt) {
    this.db.run(
      `UPDATE production_orders
       SET status = ?, updated_at = ?
       WHERE id = ?`,
      [status, updatedAt, id]
    );
    this.db.persist();
    return this.findByIdentifier(String(id));
  }
}

module.exports = { OrderRepository };