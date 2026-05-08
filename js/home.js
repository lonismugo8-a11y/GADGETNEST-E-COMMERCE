// Home Page JavaScript
document.addEventListener('DOMContentLoaded', function() {
    loadFeaturedProducts();
    loadCategories();
});

// Load featured products
async function loadFeaturedProducts() {
    const loadingEl = document.getElementById('featuredLoading');
    const errorEl = document.getElementById('featuredError');
    const productsEl = document.getElementById('featuredProducts');

    try {
        // Try to fetch from API
        const data = await apiRequest(getApiUrl('products'));
        const products = data.results || data;
        const featured = products.slice(0, 8);
        
        renderProducts(featured, productsEl);
        loadingEl.style.display = 'none';
    } catch (error) {
        console.log('Using demo products - API not available');
        loadingEl.style.display = 'none';
        // Use demo products
        const demoProducts = getDemoProducts();
        renderProducts(demoProducts.slice(0, 8), productsEl);
    }
}

// Load categories
async function loadCategories() {
    const loadingEl = document.getElementById('categoriesLoading');
    const gridEl = document.getElementById('categoriesGrid');

    try {
        const data = await apiRequest(getApiUrl('categories'));
        const categories = data.results || data;
        renderCategories(categories, gridEl);
        loadingEl.style.display = 'none';
    } catch (error) {
        console.log('Using demo categories - API not available');
        loadingEl.style.display = 'none';
        const demoCategories = getDemoCategories();
        renderCategories(demoCategories, gridEl);
    }
}

// Render products
function renderProducts(products, container) {
    if (!products || products.length === 0) {
        container.innerHTML = '<p>No products available</p>';
        return;
    }

    container.innerHTML = products.map(product => createProductCard(product)).join('');
}

// Create product card HTML
function createProductCard(product) {
    const price = convertToKsh(product.price || 0);
    const emoji = getProductEmoji(product.category || product.category_name);
    const image = product.image || emoji;

    return `
        <div class="product-card">
            <div class="product-image">${image}</div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-category">${product.category || product.category_name || 'Gadgets'}</p>
                <div class="product-price">${formatCurrency(price)}</div>
                <button class="btn btn-primary" onclick="addToCart(${product.id}, '${product.name}', ${product.price}, '${product.category || product.category_name}', '${image}')">
                    Add to Cart
                </button>
            </div>
        </div>
    `;
}

// Render categories
function renderCategories(categories, container) {
    if (!categories || categories.length === 0) {
        container.innerHTML = '<p>No categories available</p>';
        return;
    }

    container.innerHTML = categories.map(cat => `
        <a href="products.html?category=${cat.id}" class="category-card">
            <div class="category-icon">${getProductEmoji(cat.name)}</div>
            <h3 class="category-name">${cat.name}</h3>
            <p>${cat.product_count || 0} products</p>
        </a>
    `).join('');
}

// Demo products for offline/fallback
function getDemoProducts() {
    return [
        { id: 1, name: 'Dell XPS 15 Laptop', category: 'Laptops', price: 150000, image: '💻' },
        { id: 2, name: 'HP LaserJet Printer', category: 'Printers', price: 45000, image: '🖨️' },
        { id: 3, name: 'TP-Link Router', category: 'Routers', price: 8500, image: '📡' },
        { id: 4, name: 'Wireless Mouse', category: 'Accessories', price: 2500, image: '🖱️' },
        { id: 5, name: 'Dell 27" Monitor', category: 'Monitors', price: 35000, image: '🖥️' },
        { id: 6, name: '1TB External HDD', category: 'Storage', price: 12000, image: '💾' },
        { id: 7, name: 'Network Switch 8-Port', category: 'Networking', price: 6500, image: '🌐' },
        { id: 8, name: 'Laptop Bag', category: 'Accessories', price: 3500, image: '🎒' }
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
