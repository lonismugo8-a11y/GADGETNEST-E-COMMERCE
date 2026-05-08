// Orders page - Compatible with existing auth.js TokenAuth system
document.addEventListener('DOMContentLoaded', function() {
    const API_BASE = '/api/';
    
    const ordersLoading = document.getElementById('ordersLoading');
    const ordersEmpty = document.getElementById('ordersEmpty');
    const ordersContainer = document.getElementById('ordersContainer');
    
    // Use existing auth functions from auth.js
    if (!window.isLoggedIn()) {
        window.location.href = '/login/?next=/orders/';
        return;
    }
    
    // Show states
    function showLoading() {
        ordersLoading.style.display = 'block';
        ordersEmpty.style.display = 'none';
        ordersContainer.style.display = 'none';
    }
    
    function showEmpty() {
        ordersLoading.style.display = 'none';
        ordersEmpty.style.display = 'block';
        ordersContainer.style.display = 'none';
    }
    
    function showContent() {
        ordersLoading.style.display = 'none';
        ordersEmpty.style.display = 'none';
        ordersContainer.style.display = 'block';
    }
    
    function showError(message) {
        ordersLoading.style.display = 'none';
        ordersContainer.innerHTML = `
            <div class="alert alert-danger text-center py-4" style="max-width: 600px; margin: 2rem auto;">
                <h5>⚠️ Error loading orders</h5>
                <p>${message}</p>
                <button class="btn btn-primary" onclick="loadOrders()">🔄 Retry</button>
            </div>
        `;
    }
    
    // Format helpers
    function formatDate(isoString) {
        return new Date(isoString).toLocaleString('en-KE', {
            year: 'numeric', month: 'short', day: 'numeric',
            hour: '2-digit', minute: '2-digit'
        });
    }
    
    function getStatusClass(status) {
        return status.toLowerCase();
    }
    
    function formatKsh(amount) {
        return new Intl.NumberFormat('en-KE', {
            style: 'currency', currency: 'KES'
        }).format(amount);
    }
    
    // Render order
    function renderOrder(order) {
        return `
            <div class="order-card">
                <div class="order-header">
                    <div>
                        <h3>Order #${order.order_number}</h3>
                        <div class="order-date">${formatDate(order.created_at)}</div>
                    </div>
                    <span class="order-status ${getStatusClass(order.status)}">${order.status.replace('_', ' ').replace(/\\b\\w/g, l => l.toUpperCase())}</span>
                </div>
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <span>${item.product_name || item.product?.name || 'Item'} × ${item.quantity}</span>
                            <span>${formatKsh(item.total)}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="order-summary">
                    <div class="order-total">
                        <span>Total:</span>
                        <span class="fw-bold fs-5 text-success">${formatKsh(order.total)}</span>
                    </div>
                </div>
            </div>
        `;
    }
    
    // Load orders using existing API pattern
    window.loadOrders = async function() {
        try {
            showLoading();
            
            const token = localStorage.getItem('authToken');
            const response = await fetch(`${API_BASE}orders/me/`, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Token ${token}`
                }
            });
            
            if (!response.ok) {
                if (response.status === 401) throw new Error('Authentication required');
                throw new Error(`Server error: ${response.status}`);
            }
            
            const orders = await response.json();
            
            if (!orders || orders.length === 0) {
                showEmpty();
            } else {
                showContent();
                ordersContainer.innerHTML = orders.map(renderOrder).join('');
            }
        } catch (error) {
            console.error('Orders error:', error);
            showError(error.message || 'Failed to load orders');
        }
    };
    
    // Auto-load
    loadOrders();
});
