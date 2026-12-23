<script setup>
const props = defineProps({
  orders: {
    type: Array,
    required: true,
  },
  today: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['update-status']);

function statusBadgeClass(status) {
  if (status === 'In Progress') return 'badge--progress';
  if (status === 'Completed') return 'badge--completed';
  return 'badge--pending';
}

function isOverdue(order) {
  return order.status !== 'Completed' && order.dueDate < props.today;
}

function actionsFor(status) {
  if (status === 'Pending') {
    return [{ label: 'Start', nextStatus: 'In Progress', variant: 'btn--secondary' }];
  }
  if (status === 'In Progress') {
    return [
      { label: 'Pause', nextStatus: 'Pending', variant: 'btn--ghost' },
      { label: 'Complete', nextStatus: 'Completed', variant: 'btn--success' },
    ];
  }
  return [{ label: 'Reopen', nextStatus: 'Pending', variant: 'btn--ghost' }];
}
</script>

<template>
  <div v-if="orders.length === 0" class="empty-state" role="status">
    No production orders match your current filter.
  </div>

  <div v-else class="table-wrap">
    <table class="orders-table" aria-label="Production orders">
      <caption class="sr-only">
        List of production orders with status controls to start, pause, complete, or reopen each order.
      </caption>
      <thead>
        <tr>
          <th scope="col">Order ID</th>
          <th scope="col">Product Name</th>
          <th scope="col" class="text-right">Quantity</th>
          <th scope="col">Status</th>
          <th scope="col">Due Date</th>
          <th scope="col" class="text-right">Action</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in orders" :key="order.orderId">
          <td data-label="Order ID" class="mono order-id">{{ order.orderId }}</td>
          <td data-label="Product Name" class="product-name">{{ order.productName }}</td>
          <td data-label="Quantity" class="text-right tabular">
            {{ order.quantity.toLocaleString() }}
          </td>
          <td data-label="Status">
            <span class="badge" :class="statusBadgeClass(order.status)">
              {{ order.status }}
            </span>
          </td>
          <td data-label="Due Date" class="tabular">
            <span>{{ order.dueDate }}</span>
            <span v-if="isOverdue(order)" class="overdue-tag">Overdue</span>
          </td>
          <td data-label="Action" class="actions-cell">
            <div class="row-actions">
              <button
                v-for="action in actionsFor(order.status)"
                :key="action.nextStatus"
                type="button"
                class="btn btn--sm"
                :class="action.variant"
                :aria-label="`${action.label} order ${order.orderId} (change status to ${action.nextStatus})`"
                @click="emit('update-status', order.orderId, action.nextStatus)"
              >
                {{ action.label }}
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>