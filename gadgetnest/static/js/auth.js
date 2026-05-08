// ==========================================
// AUTHENTICATION SYSTEM
// Complete JWT Token Management & Route Protection
// ==========================================

// Global auth state
let currentUser = null;
let userOrders = [];

// ==========================================
// TOKEN MANAGEMENT
// ==========================================

// Store tokens securely
function storeTokens(accessToken, refreshToken, userData) {
    localStorage.setItem('authToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken || '');
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('tokenExpiry', Date.now().toString());
}

// Get access token
function getAuthToken() {
    return localStorage.getItem('authToken');
}

// Get refresh token
function getRefreshToken() {
    return localStorage.getItem('refreshToken');
}

// Check if token exists
function isAuthenticated() {
    const token = getAuthToken();
    return !!token;
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Clear all auth data
function clearAuth() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('tokenExpiry');
    currentUser = null;
    userOrders = [];
}

// ==========================================
// API REQUEST INTERCEPTOR
// ==========================================

// This function is called before each API request to add auth header
function getAuthHeaders() {
    const token = getAuthToken();
    if (token) {
        return { 'Authorization': `Token ${token}` };
    }
    return {};
}

// ==========================================
// TOKEN REFRESH
// ==========================================

async function refreshAccessToken() {
    const refreshToken = getRefreshToken();
    if (!refreshToken) {
        throw new Error('No refresh token available');
    }
    
    try {
        const response = await apiRequest('/api/token/refresh/', {
            method: 'POST',
            body: JSON.stringify({ refresh: refreshToken })
        });
        
        if (response.access) {
            localStorage.setItem('authToken', response.access);
            return response.access;
        }
    } catch (error) {
        console.error('Token refresh failed:', error);
        clearAuth();
        throw error;
    }
}

// ==========================================
// SIGN-UP
// ==========================================

async function handleSignup(event) {
    if (event) event.preventDefault();
    
    const username = document.getElementById('regUsername')?.value;
    const email = document.getElementById('regEmail')?.value;
    const password = document.getElementById('regPassword')?.value;
    const confirmPassword = document.getElementById('regConfirmPassword')?.value;
    
    if (!username || !email || !password) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    // Demo mode - create local account
    const newUser = {
        username: username,
        email: email,
        id: Date.now()
    };
    
    localStorage.setItem('authToken', 'demo_token_' + Date.now());
    localStorage.setItem('user', JSON.stringify(newUser));
    currentUser = newUser;
    
    showNotification('Account created! You are now logged in.', 'success');
    
    // Force redirect to update nav
    window.location.href = '/products/';
}

// ==========================================
// LOGIN
// ==========================================

async function handleLogin(event) {
    if (event) event.preventDefault();
    
    const username = document.getElementById('username')?.value;
    const password = document.getElementById('password')?.value;
    const messageEl = document.getElementById('loginMessage');
    
    if (!username || !password) {
        showNotification('Please enter username and password', 'error');
        return;
    }
    
    // Demo credentials
    const demoUsers = {
        'admin': { username: 'admin', email: 'admin@gadgetnest.com', password: 'admin123', id: 1, is_staff: true },
        'user1': { username: 'user1', email: 'user1@gadgetnest.com', password: 'password123', id: 2, is_staff: false }
    };
    
    // Fall back to demo login
    if (demoUsers[username] && demoUsers[username].password === password) {
        const user = demoUsers[username];
        localStorage.setItem('authToken', 'demo_token_' + username);
        localStorage.setItem('user', JSON.stringify(user));
        currentUser = user;
        showNotification('Login successful!', 'success');
        
        // Force redirect to update nav
        window.location.href = '/products/';
    } else {
        if (messageEl) {
            messageEl.textContent = 'Invalid username or password';
            messageEl.className = 'message error';
            messageEl.style.display = 'block';
        }
        showNotification('Invalid credentials', 'error');
    }
}

// ==========================================
// LOGOUT
// ==========================================

function handleLogout(event) {
    if (event) {
        event.preventDefault();
    }
    
    // Clear auth data
    localStorage.removeItem('authToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    localStorage.removeItem('tokenExpiry');
    currentUser = null;
    userOrders = [];
    
    showNotification('Logged out successfully', 'info');
    
    // Redirect to home
    window.location.href = '/';
}

// ==========================================
// AUTH STATUS CHECK - Update navigation
// ==========================================

function checkAuthStatus() {
    const token = getAuthToken();
    const user = getCurrentUser();
    
    const navLoginLink = document.getElementById('navLoginLink');
    const navUserLink = document.getElementById('navUserLink');
    const navOrdersLink = document.getElementById('navOrdersLink');
    const navLogoutLink = document.getElementById('navLogoutLink');
    const navUserName = document.getElementById('navUserName');
    
    if (token && user) {
        currentUser = user;
        
        // Hide login, show user links
        if (navLoginLink) navLoginLink.style.display = 'none';
        if (navUserLink) navUserLink.style.display = 'inline-flex';
        if (navOrdersLink) navOrdersLink.style.display = 'inline-block';
        if (navLogoutLink) navLogoutLink.style.display = 'inline-block';
        if (navUserName) navUserName.textContent = user.username || 'User';
    } else {
        // Show login, hide user links
        if (navLoginLink) navLoginLink.style.display = 'inline-block';
        if (navUserLink) navUserLink.style.display = 'none';
        if (navOrdersLink) navOrdersLink.style.display = 'none';
        if (navLogoutLink) navLogoutLink.style.display = 'none';
    }
}

// ==========================================
// ORDER HISTORY
// ==========================================

async function loadUserOrders() {
    const container = document.getElementById('ordersContainer');
    const loadingEl = document.getElementById('ordersLoading');
    
    if (!isAuthenticated()) {
        window.location.href = '/login/';
        return;
    }
    
    if (loadingEl) loadingEl.style.display = 'block';
    if (container) container.innerHTML = '';
    
    try {
        const data = await apiRequest(getApiUrl('orders'));
        userOrders = data.results || data;
        renderOrders(userOrders);
        
        if (loadingEl) loadingEl.style.display = 'none';
    } catch (error) {
        console.error('Error loading orders:', error);
        
        if (loadingEl) loadingEl.style.display = 'none';
        
        showError('Failed to load orders. Please check your connection and try again.');

    }
}

function renderOrders(orders) {
    const container = document.getElementById('ordersContainer');
    const emptyEl = document.getElementById('ordersEmpty');
    
    if (!container) return;
    
    if (!orders || orders.length === 0) {
        container.innerHTML = '';
        if (emptyEl) emptyEl.style.display = 'block';
        return;
    }
    
    if (emptyEl) emptyEl.style.display = 'none';
    container.innerHTML = orders.map(order => renderOrderCard(order)).join('');
}

function renderOrderCard(order) {
    const statusColors = {
        'pending': '#ff9800',
        'processing': '#2196f3',
        'shipped': '#9c27b0',
        'delivered': '#4caf50',
        'cancelled': '#f44336'
    };
    
    const statusColor = statusColors[order.status] || '#666';
    
    const itemsHtml = order.items ? order.items.map(item => `
        <div class="order-item">
            <span>${item.product_name || 'Product'} x ${item.quantity}</span>
            <span>${formatCurrency(convertToKsh(item.total || item.price * item.quantity))}</span>
        </div>
    `).join('') : '<p>No items</p>';
    
    return `
        <div class="order-card">
            <div class="order-header">
                <div>
                    <h3>Order #${order.order_number}</h3>
                    <p class="order-date">${formatDate(order.created_at)}</p>
                </div>
                <div class="order-status" style="color: ${statusColor};">
                    ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                </div>
            </div>
            <div class="order-items">${itemsHtml}</div>
            <div class="order-summary">
                <div class="order-total">
                    <span>Total:</span>
                    <span>${formatCurrency(convertToKsh(order.total))}</span>
                </div>
            </div>
        </div>
    `;
}

function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
}



// ==========================================
// INITIALIZATION
// ==========================================

document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    
    // Load orders if on orders page
    if (document.getElementById('ordersContainer')) {
        loadUserOrders();
    }
});

// Make functions globally available
window.isLoggedIn = isAuthenticated;
window.getCurrentUser = getCurrentUser;
window.handleLogin = handleLogin;
window.handleSignup = handleSignup;
window.handleLogout = handleLogout;
window.checkAuthStatus = checkAuthStatus;
