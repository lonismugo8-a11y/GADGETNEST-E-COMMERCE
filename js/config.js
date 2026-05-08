// API Configuration
const API_CONFIG = {
    BASE_URL: 'http://localhost:8000/api',
    ENDPOINTS: {
        products: '/products/',
        categories: '/categories/',
        collections: '/collections/',
        cart: '/cart/',
        checkout: '/store/cart/',
        orders: '/store/orders/',
        reviews: '/reviews/',
        customers: '/customers/',
        addresses: '/addresses/',
        wishlist: '/wishlist/',
        auth: '/api-auth/'
    }
};

// Currency configuration
const CURRENCY = {
    symbol: 'Ksh',
    code: 'KES',
    exchangeRate: 150 // 1 USD = ~150 Ksh
};

// Helper function to build full URL
function getApiUrl(endpoint) {
    return `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS[endpoint] || endpoint}`;
}

// Helper function for API requests
async function apiRequest(url, options = {}) {
    try {
        const token = localStorage.getItem('authToken');
        const response = await fetch(url, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { 'Authorization': `Token ${token}` } : {}),
                ...options.headers
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.detail || `HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API Request Error:', error);
        throw error;
    }
}

// Product emoji mapping
function getProductEmoji(category) {
    const emojis = {
        'Laptops': '💻',
        'Printers': '🖨️',
        'Routers': '📡',
        'Accessories': '🖱️',
        'Computer Parts': '🔧',
        'Monitors': '🖥️',
        'Networking': '🌐',
        'Storage': '💾'
    };
    return emojis[category] || '📦';
}

// Format currency - Ksh (prices already in Ksh)
function formatCurrency(amount) {
    const num = parseFloat(amount);
    return `Ksh ${num.toLocaleString('en-KE', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        background: ${type === 'success' ? '#4caf50' : type === 'error' ? '#f44336' : '#2196f3'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(style);
