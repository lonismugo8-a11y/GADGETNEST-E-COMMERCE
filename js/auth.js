// Authentication JavaScript with Order History

let currentUser = null;
let userOrders = []; // Store user's orders

document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    
    // Load orders if on orders page
    if (document.getElementById('ordersContainer')) {
        loadUserOrders();
    }
});

// Check authentication status
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    
    const loginForm = document.getElementById('loginForm');
    const userInfoCard = document.getElementById('userInfoCard');
    const navLoginLink = document.getElementById('navLoginLink');
    const navUserLink = document.getElementById('navUserLink');
    
    if (token && user) {
        currentUser = JSON.parse(user);
        if (loginForm) loginForm.style.display = 'none';
        if (userInfoCard) {
            userInfoCard.style.display = 'block';
            updateUserInfo();
        }
        // Update nav
        if (navLoginLink) navLoginLink.style.display = 'none';
        if (navUserLink) {
            navUserLink.style.display = 'flex';
            const navUserName = document.getElementById('navUserName');
            if (navUserName) navUserName.textContent = currentUser.username || 'User';
        }
    } else {
        if (loginForm) loginForm.style.display = 'block';
        if (userInfoCard) userInfoCard.style.display = 'none';
        // Update nav
        if (navLoginLink) navLoginLink.style.display = 'block';
        if (navUserLink) navUserLink.style.display = 'none';
    }
}

// Update user info display
function updateUserInfo() {
    const fullNameEl = document.getElementById('userFullName');
    const emailEl = document.getElementById('userEmail');
    
    if (fullNameEl) fullNameEl.textContent = currentUser.username || 'User';
    if (emailEl) emailEl.textContent = currentUser.email || 'user@example.com';
}

// Check if user is logged in
function isLoggedIn() {
    return !!localStorage.getItem('authToken');
}

// Get current user
function getCurrentUser() {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

// Get auth token
function getAuthToken() {
    return localStorage.getItem('authToken');
}

// Handle login
async function handleLogin(event) {
    if (event) event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const messageEl = document.getElementById('loginMessage');
    const submitBtn = event.target.querySelector('button[type="submit"]');
    
    // Validate input
    if (!username || !password) {
        showNotification('Please enter username and password', 'error');
        return;
    }
    
    // Show loading
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Logging in...';
    }
    
    // Demo credentials
    const demoUsers = {
        'admin': { username: 'admin', email: 'admin@gadgetnest.com', password: 'admin123', id: 1, is_staff: true },
        'user1': { username: 'user1', email: 'user1@gadgetnest.com', password: 'password123', id: 2, is_staff: false }
    };
    
    try {
        // Try API login first
        const response = await apiRequest(getApiUrl('auth') + 'login/', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        
        if (response.token) {
            localStorage.setItem('authToken', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));
            currentUser = response.user;
            showNotification('Login successful!', 'success');
            checkAuthStatus();
            
            // Redirect if needed
            const nextUrl = new URLSearchParams(window.location.search).get('next');
            if (nextUrl) {
                window.location.href = nextUrl;
            } else if (window.location.pathname.includes('login')) {
                window.location.href = '/';
            }
        }
    } catch (error) {
        console.log('Using demo login');
        
        // Fall back to demo login
        if (demoUsers[username] && demoUsers[username].password === password) {
            const user = demoUsers[username];
            localStorage.setItem('authToken', 'demo_token_' + username);
            localStorage.setItem('user', JSON.stringify(user));
            currentUser = user;
            showNotification('Login successful!', 'success');
            checkAuthStatus();
            
            // Redirect if needed
            const nextUrl = new URLSearchParams(window.location.search).get('next');
            if (nextUrl) {
                window.location.href = nextUrl;
            } else if (window.location.pathname.includes('login')) {
                window.location.href = '/';
            }
        } else {
            if (messageEl) {
                messageEl.textContent = 'Invalid username or password';
                messageEl.className = 'message error';
                messageEl.style.display = 'block';
            }
            showNotification('Invalid credentials', 'error');
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Login';
        }
    }
}

// Handle signup
async function handleSignup(event) {
    if (event) event.preventDefault();
    
    const username = document.getElementById('regUsername').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;
    const messageEl = document.getElementById('signupMessage');
    
    // Validate input
    if (!username || !email || !password) {
        showNotification('Please fill in all fields', 'error');
        return;
    }
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match', 'error');
        return;
    }
    
    if (password.length < 6) {
        showNotification('Password must be at least 6 characters', 'error');
        return;
    }
    
    // Show loading
    const submitBtn = event.target.querySelector('button[type="submit"]');
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Creating Account...';
    }
    
    try {
        const response = await apiRequest(getApiUrl('customers') + 'register/', {
            method: 'POST',
            body: JSON.stringify({ 
                username, 
                email, 
                password 
            })
        });
        
        // Store auth data
        localStorage.setItem('authToken', 'api_token_' + response.user.id);
        localStorage.setItem('user', JSON.stringify(response.user));
        currentUser = response.user;
        
        showNotification('Registration successful! Welcome!', 'success');
        checkAuthStatus();
        
        // Redirect to home or intended page
        const nextUrl = new URLSearchParams(window.location.search).get('next');
        if (nextUrl) {
            window.location.href = nextUrl;
        } else {
            window.location.href = '/';
        }
        
    } catch (error) {
        console.error('Registration error:', error);
        if (error.message.includes('exists')) {
            showNotification('Username or email already exists', 'error');
        } else {
            showNotification('Registration failed. Please try again.', 'error');
        }
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Account';
        }
    }
}

// Handle logout
function handleLogout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    // Don't clear cart on logout
    // localStorage.removeItem('gadgetnest_cart');
    currentUser = null;
    userOrders = [];
    
    showNotification('Logged out successfully', 'info');
    checkAuthStatus();
    
    // Redirect to home
    window.location.href = '/';
}

// View orders
function viewOrders() {
    window.location.href = '/orders/';
}

// View/edit profile
function viewProfile() {
    window.location.href = '/profile/';
}

// ==========================================
// ORDER HISTORY FUNCTIONALITY
// ==========================================

// Load user's orders
async function loadUserOrders() {
    const container = document.getElementById('ordersContainer');
    const loadingEl = document.getElementById('ordersLoading');
    const errorEl = document.getElementById('ordersError');
    
    if (!isLoggedIn()) {
        // Redirect to login
        window.location.href = '/login/?next=/orders/';
        return;
    }
    
    if (loadingEl) loadingEl.style.display = 'block';
    if (container) container.innerHTML = '';
    
    try {
        // Try to fetch from API
        const data = await apiRequest(getApiUrl('orders'));
        userOrders = data.results || data;
        
        renderOrders(userOrders);
        
        if (loadingEl) loadingEl.style.display = 'none';
    } catch (error) {
        console.error('Error loading orders:', error);
        
        if (loadingEl) loadingEl.style.display = 'none';
        
        if (error.message && error.message.includes('401')) {
            // Unauthorized - clear token and redirect
            localStorage.removeItem('authToken');
            showNotification('Please login to view your orders', 'error');
            window.location.href = '/login/?next=/orders/';
            return;
        }
        
        showNotification('Failed to load orders. Please check your connection.', 'error');
        if (errorEl) errorEl.style.display = 'block';
    }
}

// Render orders to container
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

// Render single order card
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
            <div class="order-items">
                ${itemsHtml}
            </div>
            <div class="order-summary">
                <div class="order-total">
                    <span>Total:</span>
                    <span>${formatCurrency(convertToKsh(order.total))}</span>
                </div>
            </div>
            <div class="order-actions">
                <button class="btn btn-secondary" onclick="viewOrderDetail(${order.id})">View Details</button>
            </div>
        </div>
    `;
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// View order detail
function viewOrderDetail(orderId) {
    const order = userOrders.find(o => o.id === orderId);
    if (!order) {
        showNotification('Order not found', 'error');
        return;
    }
    
    // Show order detail modal or navigate to detail page
    alert(`Order Details:\n\nOrder Number: ${order.order_number}\nStatus: ${order.status}\nTotal: ${formatCurrency(convertToKsh(order.total))}\nItems: ${order.items ? order.items.length : 0}`);
}



// ==========================================
// JWT AUTHENTICATION HELPERS (if using JWT)
// ==========================================

// Get JWT token (for future JWT implementation)
function getJWT() {
    return localStorage.getItem('authToken');
}

// Set JWT token
function setJWT(token) {
    localStorage.setItem('authToken', token);
}

// Clear auth data
function clearAuth() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    currentUser = null;
    userOrders = [];
}

// Require authentication (redirect if not logged in)
function requireAuth() {
    if (!isLoggedIn()) {
        const currentUrl = encodeURIComponent(window.location.pathname);
        window.location.href = `/login/?next=${currentUrl}`;
        return false;
    }
    return true;
}

