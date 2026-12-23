<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue';

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  minDate: {
    type: String,
    required: true,
  },
  submitting: {
    type: Boolean,
    default: false,
  },
  serverError: {
    type: String,
    default: '',
  },
});

const emit = defineEmits(['create', 'close']);

const productName = ref('');
const quantity = ref('');
const dueDate = ref('');
const fieldErrors = ref({});
const productNameInput = ref(null);
const dueDateInput = ref(null);

function resetForm() {
  productName.value = '';
  quantity.value = '';
  dueDate.value = '';
  fieldErrors.value = {};
}

function validate() {
  const errors = {};
  const trimmedName = productName.value.trim();
  const rawQty = String(quantity.value ?? '').trim();
  const numericQty = Number(rawQty);

  if (trimmedName.length < 2) {
    errors.productName = 'Enter at least 2 characters for the product name.';
  } else if (trimmedName.length > 120) {
    errors.productName = 'Product name must not exceed 120 characters.';
  }
  if (rawQty === '' || !Number.isInteger(numericQty) || numericQty < 1) {
    errors.quantity = 'Enter a whole number greater than 0.';
  } else if (numericQty > 1000000) {
    errors.quantity = 'Quantity must not exceed 1,000,000.';
  }
  if (!dueDate.value) {
    errors.dueDate = 'Choose a due date.';
  } else if (dueDate.value < props.minDate) {
    errors.dueDate = 'Due date cannot be in the past.';
  }

  fieldErrors.value = errors;
  return Object.keys(errors).length === 0;
}

function requestClose() {
  if (!props.submitting) {
    emit('close');
  }
}

function onKeydown(event) {
  if (event.key === 'Escape') {
    requestClose();
  }
}

function openDatePicker() {
  try {
    dueDateInput.value?.showPicker?.();
  } catch {
    dueDateInput.value?.focus();
  }
}

function handleSubmit() {
  if (props.submitting || !validate()) return;

  emit('create', {
    productName: productName.value.trim(),
    quantity: Number(quantity.value),
    dueDate: dueDate.value,
  });
}

watch(
  () => props.open,
  async (isOpen) => {
    window.removeEventListener('keydown', onKeydown);
    if (isOpen) {
      resetForm();
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', onKeydown);
      await nextTick();
      productNameInput.value?.focus();
    } else {
      document.body.style.overflow = '';
    }
  },
  { immediate: true }
);

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown);
  document.body.style.overflow = '';
});
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="open"
        class="modal-backdrop"
        @click.self="requestClose"
      >
        <div
          class="modal-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-order-heading"
        >
          <div class="modal-header">
            <div>
              <h2 id="create-order-heading" class="panel__title">Create Production Order</h2>
              <p class="panel__subtitle">New orders start as Pending and appear at the top of the queue.</p>
            </div>
            <button
              type="button"
              class="modal-close"
              aria-label="Close modal"
              :disabled="submitting"
              @click="requestClose"
            >
              ×
            </button>
          </div>

          <form class="modal-form" novalidate @submit.prevent="handleSubmit">
            <div class="field modal-form__full">
              <label for="product-name">Product name</label>
              <input
                ref="productNameInput"
                id="product-name"
                v-model="productName"
                type="text"
                maxlength="120"
                placeholder="e.g. Hydraulic Pump HP-200"
                :aria-invalid="Boolean(fieldErrors.productName)"
                :aria-describedby="fieldErrors.productName ? 'err-product-name' : undefined"
                required
              />
              <span v-if="fieldErrors.productName" id="err-product-name" class="field-error" role="alert">
                {{ fieldErrors.productName }}
              </span>
            </div>

            <div class="field">
              <label for="order-quantity">Quantity</label>
              <input
                id="order-quantity"
                v-model="quantity"
                type="number"
                min="1"
                max="1000000"
                step="1"
                inputmode="numeric"
                placeholder="0"
                :aria-invalid="Boolean(fieldErrors.quantity)"
                :aria-describedby="fieldErrors.quantity ? 'err-quantity' : undefined"
                required
              />
              <span v-if="fieldErrors.quantity" id="err-quantity" class="field-error" role="alert">
                {{ fieldErrors.quantity }}
              </span>
            </div>

            <div class="field">
              <label for="due-date">Due date</label>
              <div
                class="date-field"
                :class="{ 'date-field--empty': !dueDate }"
                @click="openDatePicker"
              >
                <svg
                  class="date-field__icon"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <input
                  ref="dueDateInput"
                  id="due-date"
                  v-model="dueDate"
                  type="date"
                  :min="minDate"
                  :aria-invalid="Boolean(fieldErrors.dueDate)"
                  :aria-describedby="fieldErrors.dueDate ? 'err-due-date' : undefined"
                  required
                />
                <span v-if="!dueDate" class="date-field__placeholder" aria-hidden="true">
                  Pick a due date
                </span>
              </div>
              <span v-if="fieldErrors.dueDate" id="err-due-date" class="field-error" role="alert">
                {{ fieldErrors.dueDate }}
              </span>
            </div>

            <p v-if="serverError" class="modal-error" role="alert">
              {{ serverError }}
            </p>

            <div class="modal-footer modal-form__full">
              <button
                type="button"
                class="btn btn--ghost"
                :disabled="submitting"
                @click="requestClose"
              >
                Cancel
              </button>
              <button
                type="submit"
                class="btn btn--primary"
                :disabled="submitting"
              >
                {{ submitting ? 'Creating...' : 'Create order' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>