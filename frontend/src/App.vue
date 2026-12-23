<script setup>
import { nextTick, onMounted, ref } from 'vue';
import { useOrdersStore, ORDER_STATUSES } from './stores/orderStore';
import OrderForm from './components/OrderForm.vue';
import OrderTable from './components/OrderTable.vue';

const store = useOrdersStore();
const filterOptions = ['All', ...ORDER_STATUSES];
const isOrderModalOpen = ref(false);
const isCreating = ref(false);
const modalError = ref('');
const addOrderBtnRef = ref(null);

onMounted(() => {
  store.fetchOrders();
});

function openOrderModal() {
  modalError.value = '';
  store.error = '';
  isOrderModalOpen.value = true;
}

async function closeOrderModal({ clearError = true } = {}) {
  isOrderModalOpen.value = false;
  modalError.value = '';
  if (clearError) {
    store.error = '';
  }
  await nextTick();
  addOrderBtnRef.value?.focus();
}

async function handleCreate(payload) {
  if (isCreating.value) return;
  isCreating.value = true;
  modalError.value = '';
  try {
    const result = await store.createOrder(payload);
    if (result?.ok) {
      await closeOrderModal({ clearError: false });
    } else {
      modalError.value = result?.message || 'Could not create order.';
    }
  } finally {
    isCreating.value = false;
  }
}

async function handleStatusUpdate(orderId, nextStatus) {
  await store.updateOrderStatus(orderId, nextStatus);
}
</script>

<template>
  <div class="app-shell">
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {{ store.lastAnnouncement }}
    </div>

    <header class="topbar">
      <div class="topbar__inner">
        <div class="topbar__brand">
          <h1 class="topbar__title">
            <img
              src="/sudu-logo.png"
              alt="SuDu AI ERP"
              class="topbar__logo"
            />
          </h1>
          <p class="topbar__subtitle">Production Order Dashboard</p>
        </div>
        <span class="mode-pill">API Connected (SQLite)</span>
      </div>
    </header>

    <main id="main-content" class="container">
      <section class="kpi-grid" aria-label="Order summary metrics">
        <article class="kpi-card">
          <p class="kpi-label">Total Orders</p>
          <p class="kpi-value">{{ store.summary.total }}</p>
        </article>
        <article class="kpi-card kpi-card--pending">
          <p class="kpi-label">Pending</p>
          <p class="kpi-value">{{ store.summary.pending }}</p>
        </article>
        <article class="kpi-card kpi-card--progress">
          <p class="kpi-label">In Progress</p>
          <p class="kpi-value">{{ store.summary.inProgress }}</p>
        </article>
        <article class="kpi-card kpi-card--completed">
          <p class="kpi-label">Completed</p>
          <p class="kpi-value">{{ store.summary.completed }}</p>
        </article>
      </section>

      <section class="panel" aria-labelledby="orders-heading">
        <div class="panel__header panel__header--wrap">
          <div>
            <h2 id="orders-heading" class="panel__title">Production Queue</h2>
            <p class="panel__subtitle">
              Showing {{ store.filteredOrders.length }} of {{ store.summary.total }} orders
            </p>
          </div>

          <div class="panel__controls">
            <div class="search-wrap">
              <label for="order-search" class="sr-only">Search by order ID or product name</label>
              <input
                id="order-search"
                v-model="store.searchQuery"
                type="search"
                placeholder="Search PO or product..."
              />
            </div>

            <button
              ref="addOrderBtnRef"
              type="button"
              class="btn btn--primary"
              @click="openOrderModal"
            >
              + Add Order
            </button>
          </div>
        </div>

        <div class="filter-tabs" role="group" aria-label="Filter orders by status">
          <button
            v-for="status in filterOptions"
            :key="status"
            type="button"
            class="filter-chip"
            :class="{ 'is-active': store.statusFilter === status }"
            :aria-pressed="store.statusFilter === status"
            @click="store.statusFilter = status"
          >
            {{ status }}
          </button>
        </div>

        <p
          v-if="store.error && !isOrderModalOpen"
          role="alert"
          style="color: #b91c1c; font-size: 0.88rem; margin: 0 0 12px;"
        >
          {{ store.error }}
        </p>

        <p v-if="store.loading && store.orders.length === 0" class="empty-state" role="status">
          Loading production orders...
        </p>

        <OrderTable
          v-else
          :orders="store.filteredOrders"
          :today="store.todayIso"
          @update-status="handleStatusUpdate"
        />
      </section>

      <OrderForm
        :open="isOrderModalOpen"
        :min-date="store.todayIso"
        :submitting="isCreating"
        :server-error="modalError"
        @create="handleCreate"
        @close="closeOrderModal"
      />
    </main>
  </div>
</template>