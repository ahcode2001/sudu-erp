import { defineStore } from 'pinia';
import { ref, computed } from 'vue';

export const ORDER_STATUSES = ['Pending', 'In Progress', 'Completed'];

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

function getLocalIsoDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10);
}

export const useOrdersStore = defineStore('orders', () => {
  const orders = ref([]);
  const summary = ref({ total: 0, pending: 0, inProgress: 0, completed: 0 });
  const statusFilter = ref('All');
  const searchQuery = ref('');
  const loading = ref(false);
  const error = ref('');
  const lastAnnouncement = ref('');

  const todayIso = computed(() => getLocalIsoDate(0));

  const filteredOrders = computed(() => {
    const query = searchQuery.value.trim().toLowerCase();
    return orders.value.filter((order) => {
      const matchesStatus =
        statusFilter.value === 'All' || order.status === statusFilter.value;
      const matchesSearch =
        !query ||
        order.orderId.toLowerCase().includes(query) ||
        order.productName.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  });

  async function fetchOrders() {
    loading.value = true;
    error.value = '';
    try {
      const res = await fetch(`${API_BASE}/api/orders?limit=100`);
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || 'Failed to load orders.');
      orders.value = json.data;
      summary.value = json.summary;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  async function createOrder(payload) {
    error.value = '';
    try {
      const res = await fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        const msg = json?.error?.details?.[0]?.message || json?.error?.message || 'Could not create order.';
        throw new Error(msg);
      }
      lastAnnouncement.value = `Created production order ${json.data.orderId} for ${json.data.productName}.`;
      await fetchOrders();
      return { ok: true, order: json.data };
    } catch (err) {
      error.value = err.message;
      return { ok: false, message: err.message };
    }
  }

  async function updateOrderStatus(orderId, nextStatus) {
    error.value = '';
    try {
      const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message || 'Could not update order status.');
      lastAnnouncement.value = `Updated ${orderId} status to ${nextStatus}.`;
      await fetchOrders();
      return { ok: true, order: json.data };
    } catch (err) {
      error.value = err.message;
      return { ok: false, message: err.message };
    }
  }

  return {
    orders,
    summary,
    statusFilter,
    searchQuery,
    loading,
    error,
    lastAnnouncement,
    todayIso,
    filteredOrders,
    fetchOrders,
    createOrder,
    updateOrderStatus,
  };
});