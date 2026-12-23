const { z } = require('zod');
const { ValidationError } = require('../utils/errors');
const { getLocalIsoDate } = require('../db/database');

const ORDER_STATUSES = ['Pending', 'In Progress', 'Completed'];
const SORT_FIELDS = ['createdAt', 'dueDate', 'quantity', 'orderId'];
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function isRealCalendarDate(dateStr) {
  if (!ISO_DATE_REGEX.test(dateStr)) return false;
  const [year, month, day] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function isNotPastDate(dateStr) {
  return dateStr >= getLocalIsoDate(0);
}

const createOrderSchema = z.object({
  productName: z
    .string({ required_error: 'Product name is required' })
    .trim()
    .min(2, 'Product name must be at least 2 characters')
    .max(120, 'Product name must not exceed 120 characters'),
  quantity: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() !== '' ? Number(val) : val),
    z
      .number({
        required_error: 'Quantity is required',
        invalid_type_error: 'Quantity must be a valid number',
      })
      .int('Quantity must be a whole number')
      .min(1, 'Quantity must be greater than zero')
      .max(1000000, 'Quantity must not exceed 1,000,000')
  ),
  dueDate: z
    .string({ required_error: 'Due date is required' })
    .trim()
    .refine(isRealCalendarDate, 'Due date must be a valid date in YYYY-MM-DD format')
    .refine(isNotPastDate, 'Due date cannot be in the past'),
});

const updateStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: `Status must be one of: ${ORDER_STATUSES.join(', ')}` }),
  }),
});

const listQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().trim().max(120).optional(),
  sortBy: z.enum(SORT_FIELDS).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

function parseOrThrow(schema, payload, message) {
  const result = schema.safeParse(payload);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw new ValidationError(message, details);
  }
  return result.data;
}

module.exports = {
  ORDER_STATUSES,
  validateCreateOrder: (body) => parseOrThrow(createOrderSchema, body, 'Order validation failed'),
  validateUpdateStatus: (body) => parseOrThrow(updateStatusSchema, body, 'Status validation failed'),
  validateListQuery: (query) => {
    const normalized = { ...query };
    if (normalized.status === '' || normalized.status === 'All') delete normalized.status;
    if (normalized.search === '') delete normalized.search;
    return parseOrThrow(listQuerySchema, normalized, 'Invalid query parameters');
  },
};