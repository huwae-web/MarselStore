const LS_KEY = 'marselstore_products';

// DOM Elements
const productsEl = document.getElementById('products');
const form = document.getElementById('productForm');
const titleIn = document.getElementById('title');
const priceIn = document.getElementById('price');
const imageIn = document.getElementById('image');
const descIn = document.getElementById('description');
const productIdIn = document.getElementById('productId');
const formMsg = document.getElementById('formMsg');
const searchIn = document.getElementById('search');
const sortIn = document.getElementById('sort');
const clearStorageBtn = document.getElementById('clearStorage');
const resetFormBtn = document.getElementById('resetForm');
const btnSample = document.getElementById('btn-sample');

// Helpers
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const currency = (v) => 'Rp ' + Number(v).toLocaleString('id-ID', { maximumFractionDigits: 0 });

/**
 * Load products from localStorage
 * @returns {Array} Array of products
 */
function loadProducts() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('loadProducts', e);
    return [];
  }
}

/**
 * Save products to localStorage
 * @param {Array} list - Array of products to save
 */
function saveProducts(list) {
  localStorage.setItem(LS_KEY, JSON.stringify(list));
}

/**
 * Show message to user
 * @param {string} msg - Message to display
 * @param {boolean} isError - Whether this is an error message
 */
function showMessage(msg, isError = false) {
  formMsg.textContent = msg;
  formMsg.style.display = 'block';
  formMsg.style.background = isError ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)';
  formMsg.style.color = isError ? '#ef4444' : '#10b981';
  formMsg.style.borderColor = isError ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)';
  setTimeout(() => {
    formMsg.style.display = 'none';
  }, 3000);
}

/**
 * Render products to the page
 */
function render() {
  const q = (searchIn.value || '').toLowerCase().trim();
  const sort = sortIn.value;
  let list = loadProducts();

  // Filter products based on search query
  if (q) {
    list = list.filter(p =>
      p.title.toLowerCase().includes(q) ||
      (p.description || '').toLowerCase().includes(q)
    );
  }

  // Sort products
  if (sort === 'price-asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    list.sort((a, b) => b.price - a.price);
  } else {
    list.sort((a, b) => b.createdAt - a.createdAt);
  }

  productsEl.innerHTML = '';

  // Show empty state if no products
  if (list.length === 0) {
    productsEl.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-state-icon">📭</div>
        <div style="font-size:16px;margin-bottom:8px">Belum ada produk</div>
        <div style="font-size:13px">Tambahkan produk pertama Anda atau klik "Isi Contoh"</div>
      </div>`;
    return;
  }

  // Render each product
  for (const p of list) {
    const el = document.createElement('div');
    el.className = 'product';
    el.innerHTML = `
      <div class="product-image">
        <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" 
             onerror="this.src='https://via.placeholder.com/400x300/1e293b/7c3aed?text=No+Image'" />
      </div>
      <div class="product-body">
        <h3>${escapeHtml(p.title)}</h3>
        <div class="product-desc">${escapeHtml(p.description || 'Tidak ada deskripsi')}</div>
        <div class="product-price">${currency(p.price)}</div>
        <div class="product-actions">
          <button class="btn btn-edit" data-id="${p.id}">✏️ Ubah</button>
          <button class="btn btn-delete" data-id="${p.id}">🗑️ Hapus</button>
        </div>
      </div>`;
    productsEl.appendChild(el);
  }

  // Attach event listeners to edit and delete buttons
  document.querySelectorAll('.btn-edit').forEach(b =>
    b.onclick = () => startEdit(b.dataset.id)
  );
  document.querySelectorAll('.btn-delete').forEach(b =>
    b.onclick = () => removeProduct(b.dataset.id)
  );
}

/**
 * Escape HTML to prevent XSS
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, s =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s]
  );
}

/**
 * Add a new product
 * @param {Object} data - Product data
 */
function addProduct(data) {
  const list = loadProducts();
  list.push({ ...data, id: uid(), createdAt: Date.now() });
  saveProducts(list);
  render();
}

/**
 * Update an existing product
 * @param {string} id - Product ID
 * @param {Object} changes - Changes to apply
 * @returns {boolean} Success status
 */
function updateProduct(id, changes) {
  const list = loadProducts();
  const idx = list.findIndex(p => p.id === id);
  if (idx === -1) return false;
  list[idx] = { ...list[idx], ...changes };
  saveProducts(list);
  render();
  return true;
}

/**
 * Remove a product
 * @param {string} id - Product ID
 */
function removeProduct(id) {
  if (!confirm('❗ Yakin ingin menghapus produk ini?')) return;
  let list = loadProducts();
  list = list.filter(p => p.id !== id);
  saveProducts(list);
  render();
  showMessage('✅ Produk berhasil dihapus');
}

/**
 * Start editing a product
 * @param {string} id - Product ID
 */
function startEdit(id) {
  const list = loadProducts();
  const p = list.find(x => x.id === id);
  if (!p) return alert('Produk tidak ditemukan');

  productIdIn.value = p.id;
  titleIn.value = p.title;
  priceIn.value = p.price;
  imageIn.value = p.image;
  descIn.value = p.description || '';

  showMessage('📝 Mode edit - tekan Simpan untuk memperbarui');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/**
 * Validate URL
 * @param {string} str - URL string
 * @returns {boolean} Is valid URL
 */
function isValidUrl(str) {
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch (e) {
    return false;
  }
}

// Event Listeners

// Form Submit
form.addEventListener('submit', e => {
  e.preventDefault();

  const id = productIdIn.value;
  const title = titleIn.value.trim();
  const price = parseFloat(priceIn.value);
  const image = imageIn.value.trim();
  const description = descIn.value.trim();

  if (!title || !image || isNaN(price)) {
    showMessage('⚠️ Mohon isi semua field yang diperlukan', true);
    return;
  }

  if (!isValidUrl(image)) {
    showMessage('⚠️ URL gambar tidak valid', true);
    return;
  }

  if (id) {
    updateProduct(id, { title, price, image, description });
    showMessage('✅ Produk berhasil diperbarui!');
  } else {
    addProduct({ title, price, image, description });
    showMessage('✅ Produk berhasil ditambahkan!');
  }

  form.reset();
  productIdIn.value = '';
});

// Reset Form Button
resetFormBtn.addEventListener('click', () => {
  form.reset();
  productIdIn.value = '';
  showMessage('🔄 Form berhasil dibersihkan');
});

// Search Input
searchIn.addEventListener('input', render);

// Sort Select
sortIn.addEventListener('change', render);

// Clear Storage Button
clearStorageBtn.addEventListener('click', () => {
  if (!confirm('❗ Reset semua data produk? Tindakan ini tidak dapat dibatalkan.')) return;
  localStorage.removeItem(LS_KEY);
  render();
  showMessage('✅ Semua data berhasil direset');
});

// Sample Data Button
btnSample.addEventListener('click', () => {
  const samples = [
    {
      title: 'Kemeja Casual Premium',
      price: 249000,
      image: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=800&q=80',
      description: 'Kemeja casual premium dengan bahan katun berkualitas tinggi, nyaman untuk aktivitas sehari-hari.'
    },
    {
      title: 'Sneakers Sport Edition',
      price: 599000,
      image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
      description: 'Sepatu sport dengan teknologi cushioning terbaru, ringan dan nyaman untuk berlari.'
    },
    {
      title: 'Headset Wireless Pro',
      price: 899000,
      image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&q=80',
      description: 'Headset wireless dengan audio jernih, noise cancelling aktif, dan baterai tahan lama.'
    },
    {
      title: 'Smartwatch Fitness',
      price: 1299000,
      image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&q=80',
      description: 'Smartwatch dengan fitur tracking kesehatan lengkap dan desain elegan.'
    }
  ];

  saveProducts(samples.map(s => ({
    ...s,
    id: uid(),
    createdAt: Date.now()
  })));

  render();
  showMessage('✅ Data contoh berhasil dimuat!');
});

// Initial render
render();