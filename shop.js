// Supabase Configuration
const SUPABASE_URL = 'https://nupimiogcelzxdjbnjlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zchgetxAPZVrlUjB9Bs5wA_OOK-W8Rt';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let allProducts = [];

// State Management
let filteredItems = [];
let currentPage = 1;
const itemsPerPage = 4;
const cart = JSON.parse(localStorage.getItem('sulav_cart')) || [];

// DOM Elements
const container = document.getElementById('shop-product-container');
const paginationBox = document.getElementById('pagination-controls');
const searchInput = document.getElementById('shop-search');
const searchResults = document.getElementById('search-results');
const filterLinks = document.querySelectorAll('#category-filters li');

const menuToggle = document.getElementById('menu-toggle');
const navLinksContainer = document.querySelector('.nav-links');
const offersLink = document.querySelector('a[href*="#offers"]');
const accountToggle = document.getElementById('account-toggle');
const accountModal = document.getElementById('account-modal');
const closeAccountModal = document.getElementById('close-account-modal');

// Helper to safely get image/icon URL
function getProductImg(obj) {
    if (!obj) return 'https://via.placeholder.com/200?text=No+Data';
    let url = obj.img || obj.image_url || obj.image || obj.img_url || obj.icon_class || obj.avatar_url || '';
    if (!url) {
        const possibleKey = Object.keys(obj).find(k => /img|url|image|icon/i.test(k));
        if (possibleKey) url = obj[possibleKey];
    }
    return (typeof url === 'string' ? url.trim() : '') || 'https://via.placeholder.com/200?text=No+Image';
}

// Create Toast Element for Shop Page
const toastEl = document.createElement('div');
toastEl.className = 'toast-container';
toastEl.id = 'toast-notification';
document.body.appendChild(toastEl);

function showToast(message, icon = 'fa-check-circle') {
    toastEl.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    toastEl.classList.add('active');
    setTimeout(() => toastEl.classList.remove('active'), 3000);
}

// Fetch from Supabase
async function fetchProducts() {
    try {
        const { data, error } = await _supabase.from('products').select('*');
        if (error) throw error;
        
        allProducts = data || [];

        // Handle initial filter based on URL hash (e.g., shop.html#offers)
        if (window.location.hash === '#offers') {
            filterByOffers();
        } else {
            filteredItems = [...allProducts];
            renderShop();
        }
    } catch (error) {
        console.error("Error fetching products:", error);
        document.getElementById('product-count-meta').innerText = "Failed to load products.";
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px;">
                <p>Could not load products. Please check your Supabase configuration.</p>
            </div>`;
    }
}

// Helper: Generate Star Icons
function getStarsHTML(rating) {
    let stars = '';
    for (let i = 0; i < 5; i++) {
        stars += `<i class="fa-${i < rating ? 'solid' : 'regular'} fa-star"></i>`;
    }
    return stars;
}

// Render Products
function renderShop() {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedItems = filteredItems.slice(start, end);

    document.getElementById('product-count-meta').innerText = `Showing ${paginatedItems.length} of ${filteredItems.length} products`;

    if (filteredItems.length === 0) {
        container.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: #888;">
                <i class="fa-solid fa-box-open" style="font-size: 3rem; margin-bottom: 15px;"></i>
                <p>No products found. Please try a different category or search term.</p>
            </div>`;
        paginationBox.innerHTML = '';
        return;
    }

    container.innerHTML = paginatedItems.map(p => `
        <div class="product-card">
            <img src="${getProductImg(p)}" alt="${p.name}" loading="lazy"
                 onerror="this.onerror=null; this.src='https://via.placeholder.com/200?text=No+Image';">
            <div class="rating">${getStarsHTML(p.rating)}</div>
            <h3>${p.name}</h3>
            <p class="price">रू ${p.price}</p> 
            <div class="qty-selector">
                <label>Qty:</label>
                <input type="number" id="qty-shop-${p.id}" value="1" min="1">
            </div>
            <button class="add-btn" onclick="addToCart(${p.id})">Add to Cart</button>
        </div>
    `).join('');

    renderPagination();
}

// Render Pagination Controls
function renderPagination() {
    const totalPages = Math.ceil(filteredItems.length / itemsPerPage);
    let html = '';

    for (let i = 1; i <= totalPages; i++) {
        html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
    }
    paginationBox.innerHTML = html;
}

window.goToPage = (page) => {
    currentPage = page;
    renderShop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Filtering & Searching
function applyFilters() {
    const query = searchInput.value.toLowerCase();
    const category = document.querySelector('#category-filters li.active').dataset.category;

    filteredItems = allProducts.filter(p => {
        const matchesSearch = p.name.toLowerCase().includes(query);
        const matchesCategory = category === 'all' || p.category === category;
        return matchesSearch && matchesCategory;
    });

    currentPage = 1;
    renderShop();
}

function filterByOffers() {
    if (!allProducts || allProducts.length === 0) {
        // If data isn't loaded yet, fetchProducts will handle it once it finishes
        return;
    }
    filterLinks.forEach(l => l.classList.remove('active'));
    filteredItems = allProducts.filter(p => (p.discount && p.discount > 0) || (p.rating && p.rating >= 4));
    currentPage = 1;
    renderShop();
}

searchInput.addEventListener('input', applyFilters);

filterLinks.forEach(link => {
    link.addEventListener('click', () => {
        filterLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        applyFilters();
    });
});

if (offersLink) {
    offersLink.addEventListener('click', (e) => {
        filterByOffers();
    });
}

// Cart Logic (Reused from app.js)
window.addToCart = function(id) {
    const qtyInput = document.getElementById(`qty-shop-${id}`);
    const quantity = parseInt(qtyInput.value) || 1;
    const product = allProducts.find(p => p.id === id);
    
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({ ...product, quantity: quantity });
    }
    updateCartUI();
    showToast(`${product.name} added to basket!`);
    document.getElementById('cart-drawer').classList.add('active');
    document.getElementById('overlay').classList.add('active');
    qtyInput.value = 1; // Reset quantity input
};

window.removeFromCart = function(id) {
    const index = cart.findIndex(item => item.id === id);
    if (index !== -1) {
        cart.splice(index, 1);
        updateCartUI();
    }
};

window.updateCartQuantity = function(id, change) {
    const item = cart.find(p => p.id === id);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(id);
            return;
        }
        updateCartUI();
    }
};

function updateCartUI() {
    const cartCount = document.getElementById('cart-count');
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');

    cartCount.innerText = cart.reduce((sum, i) => sum + i.quantity, 0);
    localStorage.setItem('sulav_cart', JSON.stringify(cart));

    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <span class="cart-item-name">${item.name}</span>
                <div class="cart-qty-controls">
                    <button class="qty-btn" onclick="updateCartQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="qty-btn" onclick="updateCartQuantity(${item.id}, 1)">+</button>
                </div>
                <strong>Rs. ${item.price * item.quantity}</strong>
            </div>
            <button class="remove-btn" onclick="removeFromCart(${item.id})">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        </div>
    `).join('');
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.innerText = `Rs. ${total}`;
}

// Account UI Logic
async function checkAuth() {
    const { data: { user } } = await _supabase.auth.getUser();
    const nameDisplay = document.getElementById('user-name-display');
    const emailDisplay = document.getElementById('user-email-display');
    const avatarDisplay = document.getElementById('user-avatar-display');
    const logoutBtn = document.querySelector('.logout-btn');
    const accountBtn = document.getElementById('account-toggle');

    if (user) {
        emailDisplay.innerText = user.email || user.phone || 'No contact';
        avatarDisplay.src = getProductImg(user.user_metadata);
        
        // Update Join Date
        const joinDate = new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        const joinEl = document.getElementById('user-join-date');
        if (joinEl) joinEl.innerText = joinDate;

        // Fetch real order count
        const { count, error: countErr } = await _supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('customer_id', user.id);
        
        if (!countErr) {
            const orderCountEl = document.getElementById('user-orders-count');
            if (orderCountEl) orderCountEl.innerText = count || 0;
        }

        // Show admin links if user has admin role
        const isAdmin = user.user_metadata?.role === 'admin';
        nameDisplay.innerHTML = `${user.user_metadata.full_name || 'User'} ${isAdmin ? '<span class="admin-badge">Admin</span>' : ''}`;

        const adminMenuLink = document.getElementById('admin-menu-link');

        // The account menu link remains restricted to admins only
        if (adminMenuLink) adminMenuLink.style.display = isAdmin ? 'block' : 'none';
        logoutBtn.innerText = 'Logout';
    } else {
        nameDisplay.innerText = 'Guest';
        emailDisplay.innerText = 'Not logged in';
        avatarDisplay.src = 'https://via.placeholder.com/150?text=Guest';
        logoutBtn.innerText = 'Login / Signup';
        logoutBtn.onclick = () => window.location.href = 'auth.html';
    }
}

// Handle Admin Link Click Feedback
function initAdminLink() {
    const adminNavLink = document.getElementById('admin-nav-link');
    if (adminNavLink) {
        adminNavLink.addEventListener('click', async (e) => {
            const { data: { user } } = await _supabase.auth.getUser();
            const role = user?.user_metadata?.role;
            const isAdmin = role === 'admin';

            if (!isAdmin) {
                e.preventDefault();
                showToast(`Admin required (Your role: ${role || 'Guest'})`, "fa-user-lock");
                setTimeout(() => window.location.href = 'auth.html', 1500);
            }
        });
    }
}

// Global UI Helpers
window.updateAccountInfo = async () => {
    const { data: { user } } = await _supabase.auth.getUser();
    if (!user) return;
    
    const newName = prompt("Enter your new full name:", user.user_metadata.full_name || "");
    if (newName && newName !== user.user_metadata.full_name) {
        showToast("Updating...", "fa-spinner fa-spin");
        const { error } = await _supabase.auth.updateUser({
            data: { full_name: newName }
        });
        
        if (error) showToast(error.message, "fa-circle-xmark");
        else {
            showToast("Profile updated!", "fa-circle-check");
            checkAuth();
        }
    }
};

window.updateSecurity = async () => {
    const { data: { user } } = await _supabase.auth.getUser();
    if (!user) return;
    if (confirm("Would you like to receive a password reset link via email?")) {
        showToast("Sending reset link...", "fa-paper-plane");
        const { error } = await _supabase.auth.resetPasswordForEmail(user.email);
        if (error) showToast(error.message, "fa-circle-xmark");
        else showToast("Reset link sent!", "fa-circle-check");
    }
};

window.updateAddressBook = async () => {
    const { data: { user } } = await _supabase.auth.getUser();
    if (!user) return;
    const currentAddress = user.user_metadata?.address || "";
    const newAddress = prompt("Update your delivery address:", currentAddress);
    if (newAddress !== null && newAddress !== currentAddress) {
        showToast("Saving address...", "fa-spinner fa-spin");
        const { error } = await _supabase.auth.updateUser({
            data: { address: newAddress }
        });
        if (error) showToast(error.message, "fa-circle-xmark");
        else showToast("Address updated!", "fa-circle-check");
    }
};

function initDarkModeToggle() {
    const darkModeCheckbox = document.getElementById('dark-mode-checkbox');
    if (darkModeCheckbox) {
        darkModeCheckbox.checked = document.body.classList.contains('dark-theme');

        darkModeCheckbox.addEventListener('change', () => {
            document.body.classList.toggle('dark-theme');
            const nowDark = document.body.classList.contains('dark-theme');
            localStorage.setItem('sulav_theme', nowDark ? 'dark' : 'light');
            showToast(`Dark Mode ${nowDark ? 'Enabled' : 'Disabled'}`, nowDark ? "fa-moon" : "fa-sun");
        });
    }
}

window.updateSettings = () => {
    // This function can be used for other settings, or simply provide a generic message.
    showToast("Settings updated!", "fa-gear");
};

window.provideFeedback = () => {
    const feedback = prompt("Please share your feedback with us:");
    if (feedback) {
        showToast("Thank you for your feedback!", "fa-heart");
    }
};

window.featureComingSoon = (feature) => {
    showToast(`${feature} feature coming soon!`, "fa-person-digging");
};

function initAvatarUpload() {
    const avatarInput = document.getElementById('avatar-input');
    if (avatarInput) {
        avatarInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const { data: { user } } = await _supabase.auth.getUser();
            if (!user) return alert("Please login first");

            showToast("Uploading...", "fa-spinner fa-spin");

            const fileExt = file.name.split('.').pop();
            const fileName = `${user.id}-${Math.random()}.${fileExt}`;
            const filePath = fileName;

            const { error: uploadError } = await _supabase.storage.from('avatars').upload(filePath, file);
            if (uploadError) {
                console.error("Storage Error:", uploadError);
                return showToast("Upload failed: " + uploadError.message, "fa-circle-xmark");
            }

            const { data: { publicUrl } } = _supabase.storage.from('avatars').getPublicUrl(filePath);
            
            const { error: updateError } = await _supabase.auth.updateUser({
                data: { avatar_url: publicUrl }
            });

            if (updateError) return showToast("Update failed: " + updateError.message, "fa-circle-xmark");

            document.getElementById('user-avatar-display').src = publicUrl;
            showToast("Profile picture updated!", "fa-circle-check");
        });
    }
}

function toggleAccountModal() {
    accountModal.classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
    checkAuth();
}

if (accountToggle) accountToggle.addEventListener('click', toggleAccountModal);
if (closeAccountModal) closeAccountModal.addEventListener('click', toggleAccountModal);

async function handleLogout() {
    const { data: { user } } = await _supabase.auth.getUser();
    if (!user) return window.location.href = 'auth.html';

    if(confirm("Are you sure you want to logout?")) {
        await _supabase.auth.signOut();
        window.location.reload();
    }
}

document.querySelectorAll('.logout-btn').forEach(btn => {
    btn.addEventListener('click', handleLogout);
});

// Basic UI Listeners
document.getElementById('cart-toggle').addEventListener('click', () => {
    document.getElementById('cart-drawer').classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
});

document.getElementById('close-cart').addEventListener('click', () => {
    document.getElementById('cart-drawer').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
});

document.getElementById('overlay').addEventListener('click', () => {
    document.getElementById('cart-drawer').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
    document.getElementById('checkout-modal').classList.remove('active');
    if (accountModal) accountModal.classList.remove('active');
    document.querySelectorAll('.search-results').forEach(r => r.classList.remove('active'));
});

document.querySelector('.checkout-btn').addEventListener('click', () => {
    if(cart.length === 0) return alert("Cart is empty");
    window.location.href = 'checkout.html';
});

// Use the unique ID for the modal close button
document.getElementById('close-checkout-modal').addEventListener('click', () => {
    document.getElementById('checkout-modal').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
});

// Mobile Menu Toggle
menuToggle.addEventListener('click', () => {
    navLinksContainer.classList.toggle('active');
    const icon = menuToggle.querySelector('i');
    icon.classList.toggle('fa-bars');
    icon.classList.toggle('fa-xmark');
});

document.getElementById('checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    alert("Order Placed Successfully!");
    cart.length = 0; // Correct way to clear a const array
    updateCartUI();
    document.getElementById('checkout-modal').classList.remove('active');
    document.getElementById('overlay').classList.remove('active');
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Load Theme Preference
    if (localStorage.getItem('sulav_theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }
    fetchProducts();
    updateCartUI();
    initAvatarUpload();
    initDarkModeToggle();
    initAdminLink();
});