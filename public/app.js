/* ===== State ===== */
let products = [];
let deleteTargetId = null;

/* ===== DOM refs ===== */
const productGrid   = document.getElementById('productGrid');
const emptyState    = document.getElementById('emptyState');
const searchInput   = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const categoryList  = document.getElementById('categoryList');
const toast         = document.getElementById('toast');
let toastTimer;

// Stats
const statTotal      = document.getElementById('statTotal');
const statUnits      = document.getElementById('statUnits');
const statLow        = document.getElementById('statLow');
const statCategories = document.getElementById('statCategories');

// Product modal
const productModal  = document.getElementById('productModal');
const modalTitle    = document.getElementById('modalTitle');
const productForm   = document.getElementById('productForm');
const editId        = document.getElementById('editId');
const fieldName     = document.getElementById('fieldName');
const fieldCategory = document.getElementById('fieldCategory');
const fieldQuantity = document.getElementById('fieldQuantity');
const fieldUnit     = document.getElementById('fieldUnit');
const fieldPrice    = document.getElementById('fieldPrice');
const fieldDesc     = document.getElementById('fieldDescription');

// Delete modal
const deleteModal   = document.getElementById('deleteModal');
const deleteMsg     = document.getElementById('deleteMsg');

/* ===== API helpers ===== */
async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

/* ===== Toast ===== */
function showToast(msg, type = 'success') {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = `toast ${type}`;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

/* ===== Render ===== */
function renderStats(list) {
  const total = list.length;
  const units = list.reduce((s, p) => s + p.quantity, 0);
  const low   = list.filter(p => p.quantity > 0 && p.quantity < 10).length;
  const cats  = new Set(list.map(p => p.category)).size;
  statTotal.textContent      = total;
  statUnits.textContent      = units.toLocaleString();
  statLow.textContent        = low;
  statCategories.textContent = cats;
}

function categoryColor(category) {
  const colors = {
    'Electronics': '#eef2ff',
    'Furniture':   '#f0fdf4',
    'Stationery':  '#fffbeb',
    'Hygiene':     '#fff1f2',
    'Kitchen':     '#fff7ed',
  };
  return colors[category] || '#f8fafc';
}

function renderProducts(list) {
  productGrid.innerHTML = '';
  renderStats(list);

  if (list.length === 0) {
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  list.forEach(p => {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.dataset.id = p.id;

    const outBadge = p.quantity === 0
      ? '<span class="qty-badge out">Out</span>'
      : p.quantity < 10
        ? '<span class="qty-badge low">Low</span>'
        : '';

    card.innerHTML = `
      <div class="card-header">
        <span class="card-title">${escHtml(p.name)}</span>
        <div class="card-actions">
          <button class="icon-btn" title="Edit" data-action="edit" data-id="${p.id}" aria-label="Edit ${escHtml(p.name)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="icon-btn danger" title="Delete" data-action="delete" data-id="${p.id}" aria-label="Delete ${escHtml(p.name)}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      </div>
      <span class="card-badge" style="background:${categoryColor(p.category)}">${escHtml(p.category)}</span>
      ${p.description ? `<p class="card-desc">${escHtml(p.description)}</p>` : ''}
      <div class="card-meta">
        <span class="card-price">€${parseFloat(p.price).toFixed(2)} <small style="font-weight:400;color:var(--text-muted);">/ ${escHtml(p.unit)}</small></span>
        <div class="qty-control">
          <button class="qty-btn" data-action="dec" data-id="${p.id}" aria-label="Decrease quantity" ${p.quantity === 0 ? 'disabled style="opacity:.4"' : ''}>−</button>
          <span class="qty-value">${p.quantity}${outBadge}</span>
          <button class="qty-btn" data-action="inc" data-id="${p.id}" aria-label="Increase quantity">+</button>
        </div>
      </div>
    `;
    productGrid.appendChild(card);
  });
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ===== Load & Filter ===== */
async function loadProducts() {
  const search   = searchInput.value.trim();
  const category = categoryFilter.value;
  const params   = new URLSearchParams();
  if (search) params.set('search', search);
  if (category) params.set('category', category);
  try {
    products = await apiFetch('/api/products?' + params.toString());
    renderProducts(products);
  } catch (e) {
    showToast('Failed to load products', 'error');
  }
}

async function loadCategories() {
  try {
    const cats = await apiFetch('/api/categories');
    // Filter dropdown
    categoryFilter.innerHTML = '<option value="">All Categories</option>';
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      categoryFilter.appendChild(opt);
    });
    // Datalist for form
    categoryList.innerHTML = '';
    cats.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      categoryList.appendChild(opt);
    });
  } catch (_) {}
}

/* ===== Event delegation: card actions ===== */
productGrid.addEventListener('click', async (e) => {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id     = parseInt(btn.dataset.id);
  const product = products.find(p => p.id === id);

  if (action === 'inc') {
    await updateQuantity(id, (product?.quantity ?? 0) + 1);
  } else if (action === 'dec') {
    const newQty = (product?.quantity ?? 1) - 1;
    if (newQty < 0) return;
    await updateQuantity(id, newQty);
  } else if (action === 'edit') {
    openEditModal(product);
  } else if (action === 'delete') {
    openDeleteModal(id, product?.name);
  }
});

async function updateQuantity(id, qty) {
  try {
    const updated = await apiFetch(`/api/products/${id}/quantity`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity: qty }),
    });
    const idx = products.findIndex(p => p.id === id);
    if (idx !== -1) products[idx] = updated;
    renderProducts(products);
  } catch (e) {
    showToast(e.message, 'error');
  }
}

/* ===== Add / Edit Modal ===== */
function openAddModal() {
  editId.value = '';
  productForm.reset();
  clearFormErrors();
  modalTitle.textContent = 'Add Product';
  fieldUnit.value = 'pcs';
  productModal.hidden = false;
  fieldName.focus();
}

function openEditModal(product) {
  if (!product) return;
  editId.value       = product.id;
  fieldName.value    = product.name;
  fieldCategory.value = product.category;
  fieldQuantity.value = product.quantity;
  fieldUnit.value    = product.unit;
  fieldPrice.value   = product.price;
  fieldDesc.value    = product.description || '';
  clearFormErrors();
  modalTitle.textContent = 'Edit Product';
  productModal.hidden = false;
  fieldName.focus();
}

function closeProductModal() {
  productModal.hidden = true;
  productForm.reset();
}

function clearFormErrors() {
  [fieldName, fieldCategory, fieldQuantity, fieldUnit, fieldPrice].forEach(el => el.classList.remove('error'));
}

function validateForm() {
  let valid = true;
  const fields = [
    { el: fieldName,     val: fieldName.value.trim() },
    { el: fieldCategory, val: fieldCategory.value.trim() },
    { el: fieldQuantity, val: fieldQuantity.value },
    { el: fieldUnit,     val: fieldUnit.value.trim() },
    { el: fieldPrice,    val: fieldPrice.value },
  ];
  fields.forEach(({ el, val }) => {
    if (!val && val !== 0) { el.classList.add('error'); valid = false; }
    else el.classList.remove('error');
  });
  return valid;
}

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  const payload = {
    name:        fieldName.value.trim(),
    category:    fieldCategory.value.trim(),
    quantity:    parseInt(fieldQuantity.value),
    unit:        fieldUnit.value.trim(),
    price:       parseFloat(fieldPrice.value),
    description: fieldDesc.value.trim(),
  };

  const id = editId.value;
  try {
    if (id) {
      await apiFetch(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      showToast('Product updated successfully');
    } else {
      await apiFetch('/api/products', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Product added successfully');
    }
    closeProductModal();
    await loadCategories();
    await loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

/* ===== Delete Modal ===== */
function openDeleteModal(id, name) {
  deleteTargetId = id;
  deleteMsg.textContent = `Are you sure you want to delete "${name}"? This action cannot be undone.`;
  deleteModal.hidden = false;
}
function closeDeleteModal() {
  deleteModal.hidden = true;
  deleteTargetId = null;
}

document.getElementById('confirmDelete').addEventListener('click', async () => {
  if (!deleteTargetId) return;
  try {
    await apiFetch(`/api/products/${deleteTargetId}`, { method: 'DELETE' });
    showToast('Product deleted');
    closeDeleteModal();
    await loadCategories();
    await loadProducts();
  } catch (err) {
    showToast(err.message, 'error');
  }
});

/* ===== Wire up buttons ===== */
document.getElementById('openAddModal').addEventListener('click', openAddModal);
document.getElementById('closeModal').addEventListener('click', closeProductModal);
document.getElementById('cancelModal').addEventListener('click', closeProductModal);
document.getElementById('closeDeleteModal').addEventListener('click', closeDeleteModal);
document.getElementById('cancelDelete').addEventListener('click', closeDeleteModal);

// Close modals on overlay click
productModal.addEventListener('click', (e) => { if (e.target === productModal) closeProductModal(); });
deleteModal.addEventListener('click',  (e) => { if (e.target === deleteModal)  closeDeleteModal();  });

// Close modals on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!productModal.hidden) closeProductModal();
    if (!deleteModal.hidden)  closeDeleteModal();
  }
});

// Search + filter
let searchDebounce;
searchInput.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(loadProducts, 250);
});
categoryFilter.addEventListener('change', loadProducts);

/* ===== Init ===== */
(async () => {
  await loadCategories();
  await loadProducts();
})();
