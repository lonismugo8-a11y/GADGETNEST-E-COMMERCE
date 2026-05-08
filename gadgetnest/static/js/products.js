// Products Page JavaScript with Product Detail and Stock Handling

// Global state
let allProducts = [];
let allCategories = [];
let currentFilters = {
    category: 'all',
    price: 'all',
    sort: 'name',
    search: ''
};
let currentProductDetail = null; // Track current product being viewed

document.addEventListener('DOMContentLoaded', function() {
    // Check if we're on products page
    if (document.getElementById('productsGrid')) {
        loadProducts();
        loadCategories();
        setupFilters();
        
        // Check for category in URL
        const urlParams = new URLSearchParams(window.location.search);
        const categoryId = urlParams.get('category');
        if (categoryId) {
            currentFilters.category = categoryId;
            const radio = document.querySelector(`input[name="category"][value="${categoryId}"]`);
            if (radio) radio.click();
        }
        
        // Check for search in URL
        const searchQuery = urlParams.get('search');
        if (searchQuery) {
            currentFilters.search = searchQuery;
            const searchInput = document.getElementById('searchInput');
            if (searchInput) searchInput.value = searchQuery;
            applyFilters();
        }
    }
    
    // Check if we're on product detail page
    const detailSlug = window.location.pathname.split('/').filter(Boolean).pop();
    if (detailSlug && document.getElementById('productDetailContainer')) {
        loadProductDetail(detailSlug);
    }
});

// Load products from API
async function loadProducts() {
    const loadingEl = document.getElementById('loading');
    const errorEl = document.getElementById('error');
    const gridEl = document.getElementById('productsGrid');
    const countEl = document.getElementById('productsCount');
    const emptyEl = document.getElementById('emptyState');

    try {
        const data = await apiRequest(getApiUrl('products'));
        allProducts = data.results || data;
        applyFilters();
        loadingEl.style.display = 'none';
    } catch (error) {
        console.log('Using demo products - API not available');
        console.error('Error loading products:', error);
        loadingEl.style.display = 'none';
        allProducts = getDemoProducts();
        applyFilters();
        showNotification('Showing demo products', 'info');
    }
}

// Load categories from API
async function loadCategories() {
    try {
        const data = await apiRequest(getApiUrl('categories'));
        allCategories = data.results || data;
        renderCategoryFilters();
    } catch (error) {
        console.log('Using demo categories - API not available');
        allCategories = getDemoCategories();
        renderCategoryFilters();
    }
}

// Render category filters dynamically
function renderCategoryFilters() {
    const container = document.getElementById('categoryFilters');
    if (!container) return;
    
    const filtersHtml = `
        <label class="filter-option">
            <input type="radio" name="category" value="all" checked>
            <span>All Categories</span>
        </label>
        ${allCategories.map(cat => `
            <label class="filter-option">
                <input type="radio" name="category" value="${cat.id}">
                <span>${cat.name}</span>
            </label>
        `).join('')}
    `;
    
    container.innerHTML = filtersHtml;
    setupFilters();
}

// Setup filter event listeners
function setupFilters() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            currentFilters.search = e.target.value.toLowerCase();
            applyFilters();
        }, 300));
    }

    // Category filters
    document.querySelectorAll('input[name="category"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentFilters.category = e.target.value;
            applyFilters();
        });
    });

    // Price filters
    document.querySelectorAll('input[name="price"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentFilters.price = e.target.value;
            applyFilters();
        });
    });

    // Sort select
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentFilters.sort = e.target.value;
            applyFilters();
        });
    }
}

// Debounce utility function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Apply filters to products
function applyFilters() {
    const gridEl = document.getElementById('productsGrid');
    const countEl = document.getElementById('productsCount');
    const emptyEl = document.getElementById('emptyState');

    if (!gridEl) return;

    let filtered = [...allProducts];

    // Search filter
    if (currentFilters.search) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(currentFilters.search) ||
            (p.description && p.description.toLowerCase().includes(currentFilters.search))
        );
    }

    // Category filter
    if (currentFilters.category !== 'all') {
        filtered = filtered.filter(p => 
            p.category === parseInt(currentFilters.category) || 
            p.category_id === parseInt(currentFilters.category)
        );
    }

    // Price filter
    if (currentFilters.price !== 'all') {
        switch(currentFilters.price) {
            case '0-10000':
                filtered = filtered.filter(p => p.price <= 10000);
                break;
            case '10000-30000':
                filtered = filtered.filter(p => p.price > 10000 && p.price <= 30000);
                break;
            case '30000-60000':
                filtered = filtered.filter(p => p.price > 30000 && p.price <= 60000);
                break;
            case '60000+':
                filtered = filtered.filter(p => p.price > 60000);
                break;
        }
    }

    // Sort
    switch(currentFilters.sort) {
        case 'price-low':
            filtered.sort((a, b) => a.price - b.price);
            break;
        case 'price-high':
            filtered.sort((a, b) => b.price - a.price);
            break;
        case 'name':
            filtered.sort((a, b) => a.name.localeCompare(b.name));
            break;
        case 'newest':
            filtered.sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
            break;
    }

    // Update UI
    if (filtered.length === 0) {
        gridEl.innerHTML = '';
        if (emptyEl) emptyEl.style.display = 'block';
    } else {
        if (emptyEl) emptyEl.style.display = 'none';
        gridEl.innerHTML = filtered.map(p => createProductCard(p)).join('');
    }

    if (countEl) countEl.textContent = `${filtered.length} products found`;
}

// Create product card with stock handling
function createProductCard(product) {
    const price = product.price || 0;
    const emoji = getProductEmoji(product.category_name || product.category);
    
    // Check stock availability
    const stock = product.stock || 0;
    const isOutOfStock = stock <= 0;
    const isLowStock = stock > 0 && stock <= 5;
    
    // Get image
    let imageHtml = emoji;
    if (product.image_url) {
        imageHtml = `<img src="${product.image_url}" alt="${product.name}" onerror="this.outerHTML='${emoji}'">`;
    } else if (product.images && product.images.length > 0) {
        const primaryImage = product.images.find(img => img.is_primary) || product.images[0];
        if (primaryImage && primaryImage.image_url) {
            imageHtml = `<img src="${primaryImage.image_url}" alt="${product.name}" onerror="this.outerHTML='${emoji}'">`;
        }
    }

    // Determine button state
    const buttonDisabled = isOutOfStock ? 'disabled' : '';
    const buttonText = isOutOfStock ? 'Out of Stock' : (isLowStock ? `Only ${stock} left!` : 'Add to Cart');
    const buttonClass = isOutOfStock ? 'btn btn-secondary' : 'btn btn-primary';

    return `
        <div class="product-card ${isOutOfStock ? 'out-of-stock' : ''}">
            <div class="product-image" onclick="openProductModal(${product.id})">
                ${imageHtml}
                ${isOutOfStock ? '<div class="stock-badge out">Out of Stock</div>' : ''}
                ${isLowStock ? `<div class="stock-badge low">Only ${stock} left!</div>` : ''}
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-category">${product.category_name || 'Gadgets'}</p>
                <div class="product-price">${formatCurrency(price)}</div>
                ${product.original_price ? `<div class="product-original-price">${formatCurrency(product.original_price)}</div>` : ''}
                <div class="product-actions">
                    <button class="${buttonClass}" ${buttonDisabled} 
                        onclick="handleAddToCart(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price}, '${product.category_name || ''}', '${product.image_url || ''}', ${stock})">
                        ${buttonText}
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Handle add to cart with stock validation
async function handleAddToCart(productId, productName, price, category, image, stock) {
    await addToCart(productId);
}

// Open product modal with full details
async function openProductModal(productId) {
    const product = allProducts.find(p => p.id === productId);
    if (!product) {
        // Try to fetch from API if not in local list
        try {
            const data = await apiRequest(`${getApiUrl('products')}${productId}/`);
            showProductModal(data);
        } catch (error) {
            showNotification('Product not found', 'error');
        }
        return;
    }
    showProductModal(product);
}

// Show product modal
function showProductModal(product) {
    currentProductDetail = product;
    
    const modal = document.getElementById('productModal');
    if (!modal) {
        // Create modal if it doesn't exist
        createProductModal();
    }
    
    const nameEl = document.getElementById('modalProductName');
    const contentEl = document.getElementById('modalProductContent');
    
    const price = convertToKsh(product.price || 0);
    const emoji = getProductEmoji(product.category_name || product.category);
    const stock = product.stock || 0;
    const isOutOfStock = stock <= 0;
    const isLowStock = stock > 0 && stock <= 5;
    
    // Get image
    let imageHtml = emoji;
    if (product.image_url) {
        imageHtml = `<img src="${product.image_url}" alt="${product.name}" style="max-width: 100%; border-radius: 8px;">`;
    } else if (product.images && product.images.length > 0) {
        const primaryImage = product.images.find(img => img.is_primary) || product.images[0];
        if (primaryImage && primaryImage.image_url) {
            imageHtml = `<img src="${primaryImage.image_url}" alt="${product.name}" style="max-width: 100%; border-radius: 8px;">`;
        }
    }
    
    // Stock status
    let stockStatus = '';
    if (isOutOfStock) {
        stockStatus = '<span class="stock-status out-of-stock">❌ Out of Stock</span>';
    } else if (isLowStock) {
        stockStatus = `<span class="stock-status low-stock">⚠️ Only ${stock} items left!</span>`;
    } else {
        stockStatus = '<span class="stock-status in-stock">✅ In Stock</span>';
    }
    
    nameEl.textContent = product.name;
    contentEl.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: start;">
            <div style="text-align: center;">
                ${imageHtml}
            </div>
            <div>
                <p><strong>Category:</strong> ${product.category_name || 'Gadgets'}</p>
                <p><strong>Price:</strong> ${formatCurrency(price)}</p>
                ${product.original_price ? `<p><strong>Original Price:</strong> <span style="text-decoration: line-through;">${formatCurrency(convertToKsh(product.original_price))}</span></p>` : ''}
                <p><strong>Availability:</strong> ${stockStatus}</p>
                <p><strong>Description:</strong></p>
                <p>${product.description || 'No description available'}</p>
                ${!isOutOfStock ? `
                    <div style="margin-top: 1rem;">
                        <label><strong>Quantity:</strong></label>
                        <div style="display: flex; align-items: center; gap: 10px; margin-top: 5px;">
                            <button class="qty-btn" onclick="updateModalQuantity(-1)">-</button>
                            <input type="number" id="modalQuantity" value="1" min="1" max="${stock}" style="width: 60px; text-align: center;">
                            <button class="qty-btn" onclick="updateModalQuantity(1)">+</button>
                        </div>
                    </div>
                    <button class="btn btn-primary" style="margin-top: 1rem; width: 100%;" 
                        onclick="handleAddToCart(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price}, '${product.category_name || ''}', '${product.image_url || ''}', ${stock}); closeProductModal();">
                        Add to Cart
                    </button>
                ` : '<button class="btn btn-secondary" style="margin-top: 1rem; width: 100%;" disabled>Out of Stock</button>'}
            </div>
        </div>
    `;

    modal.classList.add('active');
}

// Update quantity in modal
function updateModalQuantity(change) {
    const input = document.getElementById('modalQuantity');
    if (!input) return;
    
    let value = parseInt(input.value) + change;
    const max = parseInt(input.max) || 99;
    
    if (value < 1) value = 1;
    if (value > max) value = max;
    
    input.value = value;
}

// Create product modal element
function createProductModal() {
    const modal = document.createElement('div');
    modal.id = 'productModal';
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <span class="modal-close" onclick="closeProductModal()">&times;</span>
            <h2 id="modalProductName"></h2>
            <div id="modalProductContent"></div>
        </div>
    `;
    document.body.appendChild(modal);
    
    // Add modal styles
    const style = document.createElement('style');
    style.textContent = `
        .modal { display: none; position: fixed; z-index: 1000; left: 0; top: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); }
        .modal.active { display: flex; align-items: center; justify-content: center; }
        .modal-content { background-color: #fff; padding: 2rem; border-radius: 12px; max-width: 800px; width: 90%; max-height: 90vh; overflow-y: auto; position: relative; }
        .modal-close { position: absolute; top: 1rem; right: 1rem; font-size: 2rem; cursor: pointer; color: #666; }
        .modal-close:hover { color: #000; }
        .stock-status { font-weight: bold; }
        .stock-status.out-of-stock { color: #f44336; }
        .stock-status.low-stock { color: #ff9800; }
        .stock-status.in-stock { color: #4caf50; }
    `;
    document.head.appendChild(style);
}

// Close product modal
function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (modal) {
        modal.classList.remove('active');
    }
    currentProductDetail = null;
}

// Load product detail by slug (for dedicated product page)
async function loadProductDetail(slug) {
    const container = document.getElementById('productDetailContainer');
    if (!container) return;
    
    container.innerHTML = '<div class="loading">Loading product...</div>';
    
    try {
        const product = await apiRequest(`${getApiUrl('products')}${slug}/`);
        renderProductDetail(product);
    } catch (error) {
        console.error('Error loading product:', error);
        container.innerHTML = `
            <div class="error-message">
                <h2>Product Not Found</h2>
                <p>The product you're looking for doesn't exist or is unavailable.</p>
                <a href="/products/" class="btn btn-primary">Browse Products</a>
            </div>
        `;
    }
}

// Render product detail page
function renderProductDetail(product) {
    const container = document.getElementById('productDetailContainer');
    if (!container) return;
    
    const price = convertToKsh(product.price || 0);
    const stock = product.stock || 0;
    const isOutOfStock = stock <= 0;
    const isLowStock = stock > 0 && stock <= 5;
    
    container.innerHTML = `
        <div class="product-detail">
            <div class="product-detail-image">
                ${product.image_url ? `<img src="${product.image_url}" alt="${product.name}">` : `<div style="font-size: 8rem;">${getProductEmoji(product.category_name)}</div>`}
            </div>
            <div class="product-detail-info">
                <h1>${product.name}</h1>
                <p class="product-category">${product.category_name || 'Gadgets'}</p>
                <div class="product-price">${formatCurrency(price)}</div>
                ${product.original_price ? `<div class="product-original-price">${formatCurrency(convertToKsh(product.original_price))}</div>` : ''}
                <div class="stock-info">
                    ${isOutOfStock ? '<span class="out-of-stock">❌ Out of Stock</span>' : 
                      isLowStock ? `<span class="low-stock">⚠️ Only ${stock} items left!</span>` : 
                      '<span class="in-stock">✅ In Stock</span>'}
                </div>
                <div class="product-description">
                    <h3>Description</h3>
                    <p>${product.description || 'No description available.'}</p>
                </div>
                ${!isOutOfStock ? `
                    <div class="add-to-cart-section">
                        <label>Quantity:</label>
                        <div class="quantity-controls">
                            <button class="qty-btn" onclick="document.getElementById('detailQuantity').value = Math.max(1, parseInt(document.getElementById('detailQuantity').value) - 1)">-</button>
                            <input type="number" id="detailQuantity" value="1" min="1" max="${stock}">
                            <button class="qty-btn" onclick="document.getElementById('detailQuantity').value = Math.min(${stock}, parseInt(document.getElementById('detailQuantity').value) + 1)">+</button>
                        </div>
                        <button class="btn btn-primary" onclick="handleDetailAddToCart(${product.id}, '${product.name.replace(/'/g, "\\'")}', ${product.price}, '${product.category_name || ''}', '${product.image_url || ''}', ${stock})">
                            Add to Cart
                        </button>
                    </div>
                ` : '<button class="btn btn-secondary" disabled>Out of Stock</button>'}
            </div>
        </div>
    `;
}

// Handle add to cart from detail page
async function handleDetailAddToCart(productId, productName, price, category, image, stock) {
    const qtyInput = document.getElementById('detailQuantity');
    const quantity = qtyInput ? parseInt(qtyInput.value) : 1;
    
    try {
        const response = await apiRequest(getApiUrl('cart') + 'add/', {
            method: 'POST',
            body: JSON.stringify({
                product_id: productId,
                quantity: quantity
            })
        });
        showNotification(`${quantity} x item added to cart!`, 'success');
        await refreshCart();
    } catch (error) {
        showNotification('Failed to add to cart', 'error');
    }
}

// Reset filters
function resetFilters() {
    currentFilters = {
        category: 'all',
        price: 'all',
        sort: 'name',
        search: ''
    };
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) searchInput.value = '';
    
    const allRadio = document.querySelector('input[name="category"][value="all"]');
    if (allRadio) allRadio.checked = true;
    
    const allPriceRadio = document.querySelector('input[name="price"][value="all"]');
    if (allPriceRadio) allPriceRadio.checked = true;
    
    const sortSelect = document.getElementById('sortSelect');
    if (sortSelect) sortSelect.value = 'name';
    
    applyFilters();
}

// Demo products
function getDemoProducts() {
    return [
        { id: 1, name: 'Dell XPS 15 Laptop', category_name: 'Laptops', price: 150000, description: 'High-performance laptop for professionals', stock: 10, image: '💻' },
        { id: 2, name: 'HP LaserJet Pro', category_name: 'Printers', price: 45000, description: 'Fast and reliable laser printer', stock: 5, image: '🖨️' },
        { id: 3, name: 'TP-Link Archer AX50', category_name: 'Routers', price: 8500, description: 'Dual-band WiFi 6 router', stock: 15, image: '📡' },
        { id: 4, name: 'Logitech MX Master 3', category_name: 'Accessories', price: 12000, description: 'Premium wireless mouse', stock: 20, image: '🖱️' },
        { id: 5, name: 'Dell UltraSharp 27"', category_name: 'Monitors', price: 35000, description: '4K USB-C monitor', stock: 8, image: '🖥️' },
        { id: 6, name: 'WD Elements 1TB', category_name: 'Storage', price: 12000, description: 'Portable external hard drive', stock: 25, image: '💾' },
        { id: 7, name: 'Netgear Switch 8-Port', category_name: 'Networking', price: 6500, description: 'Gigabit unmanaged switch', stock: 12, image: '🌐' },
        { id: 8, name: 'Lenovo ThinkPad E14', category_name: 'Laptops', price: 85000, description: 'Business laptop with great performance', stock: 0, image: '💻' }, // Out of stock example
        { id: 9, name: 'Canon Pixma G3010', category_name: 'Printers', price: 28000, description: 'Ink tank printer with wireless', stock: 3, image: '🖨️' }, // Low stock example
        { id: 10, name: 'ASUS RT-AX88U', category_name: 'Routers', price: 35000, description: 'Gaming router with WiFi 6', stock: 4, image: '📡' },
        { id: 11, name: 'Keyboard & Mouse Combo', category_name: 'Accessories', price: 4500, description: 'Wireless keyboard and mouse set', stock: 30, image: '⌨️' },
        { id: 12, name: 'Samsung 980 PRO 1TB', category_name: 'Storage', price: 18000, description: 'NVMe SSD for ultra-fast speeds', stock: 18, image: '💾' }
    ];
}

// Demo categories
function getDemoCategories() {
    return [
        { id: 1, name: 'Laptops', product_count: 15 },
        { id: 2, name: 'Printers', product_count: 8 },
        { id: 3, name: 'Routers', product_count: 12 },
        { id: 4, name: 'Accessories', product_count: 25 },
        { id: 5, name: 'Monitors', product_count: 10 },
        { id: 6, name: 'Storage', product_count: 7 },
        { id: 7, name: 'Networking', product_count: 9 }
    ];
}

