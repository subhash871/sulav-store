// Supabase Configuration
// Replace these with your actual Supabase Project URL and Anon Key
const SUPABASE_URL = 'https://nupimiogcelzxdjbnjlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zchgetxAPZVrlUjB9Bs5wA_OOK-W8Rt';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let products = [];
let categories = [];
let heroSlides = [];

const cart = JSON.parse(localStorage.getItem('sulav_cart')) || [];

// DOM Elements
const productContainer = document.getElementById('product-container');
const cartDrawer = document.getElementById('cart-drawer');
const overlay = document.getElementById('overlay');
const cartToggle = document.getElementById('cart-toggle');
const closeCart = document.getElementById('close-cart');
const cartItems = document.getElementById('cart-items');
const cartTotal = document.getElementById('cart-total');
const cartCount = document.getElementById('cart-count');
const messagesDrawer = document.getElementById('messages-drawer');
const messagesToggle = document.getElementById('messages-toggle');
const closeMessages = document.getElementById('close-messages');
const searchInput = document.getElementById('product-search');
const searchResults = document.getElementById('search-results');
const categoryGrid = document.querySelector('.category-grid');
const checkoutBtn = document.querySelector('.checkout-btn');
const checkoutModal = document.getElementById('checkout-modal');
const menuToggle = document.getElementById('menu-toggle');
const navLinksContainer = document.querySelector('.nav-links');
const offersLink = document.querySelector('a[href*="#offers"]');
const pdModal = document.getElementById('product-detail-modal');
const closePd = document.getElementById('close-pd');
const accountToggle = document.getElementById('account-toggle'); // New
const refreshBtn = document.getElementById('refresh-page');
const accountModal = document.getElementById('account-modal'); // New
const closeAccountModal = document.getElementById('close-account-modal'); // New

function getStarsHTML(rating = 5) {
    let stars = '';
    for (let i = 0; i < 5; i++) {
        stars += `<i class="fa-${i < Math.floor(rating) ? 'solid' : 'regular'} fa-star" style="color:#f1c40f; font-size:0.8rem;"></i>`;
    }
    return stars;
}

// Helper to safely get image/icon URL from any database object (Product or Category)
function getProductImg(obj) {
    if (!obj) return 'https://via.placeholder.com/200?text=No+Data';
    // Try common column names
    let url = obj.img || obj.image_url || obj.image || obj.img_url || obj.icon_class || '';
    // Auto-detect if standard names are missing
    if (!url) {
        const possibleKey = Object.keys(obj).find(k => /img|url|image|icon/i.test(k));
        if (possibleKey) url = obj[possibleKey];
    }
    return (typeof url === 'string' ? url.trim() : '') || 'https://via.placeholder.com/200?text=No+Image';
}

// Fetch Data from Supabase
async function fetchStoreData() {
    try {
        // Fetch Products
        const { data: productsData, error: pError } = await _supabase.from('products').select('*');
        if (pError) throw pError;
        products = productsData || [];

        // Fetch Categories
        const { data: categoriesData, error: cError } = await _supabase.from('categories').select('*');
        if (cError) throw cError;
        categories = categoriesData || [];

        // Fetch Hero Slides
        const { data: slidesData, error: sError } = await _supabase.from('hero_slides').select('*');
        if (sError) {
            console.error('Error fetching slides:', sError.message);
        } else {
            heroSlides = slidesData;
        }

        renderHeroSlider();
        renderCategories();
        renderProducts();
        renderFlashSale();
    } catch (err) {
        alert("Failed to load store data. Please ensure Supabase is configured correctly and data exists. Error: " + err.message);
        console.error('Error fetching data:', err.message);
    }
}

function renderHeroSlider() {
    const track = document.getElementById('hero-slider-track');
    const dotsContainer = document.getElementById('slider-dots');
    if (!track) return;

    // Fallback data if Supabase returns nothing
    const slidesToRender = heroSlides.length > 0 ? heroSlides : [
        { title: "Fresh Groceries", image_url: "https://images.unsplash.com/photo-1542838132-92c53300491e" },
        { title: "Daily Essentials", image_url: "https://images.unsplash.com/photo-1543168256-418811576931" }
    ];

    track.innerHTML = slidesToRender.map(slide => `
        <div class="slide" style="background-image: linear-gradient(rgba(0,0,0,0.3), rgba(0,0,0,0.3)), url('${getProductImg(slide)}');">
            <div class="slide-content">
                <span class="slide-badge">Fresh & Quality</span>
                <h2>${slide.title}</h2>
            </div>
        </div>
    `).join('');

    dotsContainer.innerHTML = slidesToRender.map((_, index) => `
        <span class="dot ${index === 0 ? 'active' : ''}" data-index="${index}"></span>
    `).join('');

    initHeroSlider();
}

function renderCategories() {
    categoryGrid.innerHTML = `
        <div class="category-item active" data-category="all"><i class="fa-solid fa-border-all"></i><span>All Items</span></div>
        ${categories.map(cat => {
            const iconRaw = getProductImg(cat);
            const isImage = iconRaw && (iconRaw.startsWith('http') || iconRaw.startsWith('/') || iconRaw.includes('.'));
            const mediaHtml = isImage 
                ? `<img src="${iconRaw}" alt="${cat.name}" class="category-media" onerror="this.src='https://via.placeholder.com/50?text=${cat.name.charAt(0)}'">`
                : `<i class="fa-solid ${iconRaw || 'fa-tag'}"></i>`;
            return `
                <div class="category-item" data-category="${cat.name}">${mediaHtml}<span>${cat.name}</span></div>
            `;
        }).join('')}
    `;
    setupCategoryListeners();
}

// Render Products
function renderProducts(productsToDisplay = products) {
    productContainer.innerHTML = productsToDisplay.length > 0 
        ? productsToDisplay.map(product => `
        <div class="product-card">
            ${product.discount ? `<div class="discount-badge">${product.discount}% OFF</div>` : ''}
            <img src="${getProductImg(product)}" alt="${product.name}" loading="lazy" 
                 onclick="openProductDetail(${product.id})" style="cursor:pointer"
                 onerror="this.onerror=null; this.src='https://via.placeholder.com/200?text=No+Image';">
            <h3 onclick="openProductDetail(${product.id})" style="cursor:pointer">${product.name}</h3>
            <div class="price-box">
                ${product.originalPrice ? `<span class="old-price">Rs. ${product.originalPrice}</span>` : ''}
                <p class="price">Rs. ${product.price}</p>
            </div>
            <div class="qty-selector">
                <label>Qty:</label>
                <input type="number" id="qty-${product.id}" value="1" min="1">
            </div>
            <button class="add-btn" onclick="addToCart(${product.id})">Add to Cart</button>
        </div>
    `).join('') : '<p>No products found matching your search.</p>';
}

// Flash Sale Rendering
function renderFlashSale() {
    const flashContainer = document.getElementById('flash-sale-container');
    if (!flashContainer) return;

    // Filter products for flash sale (e.g., those with a discount > 10%)
    const flashProducts = products.filter(p => p.discount >= 10).slice(0, 4);

    flashContainer.innerHTML = flashProducts.map(p => {
        // Mocking sold count and stock for UI demonstration
        const soldCount = Math.floor(Math.random() * 45) + 5;
        const totalStock = 60;
        const soldPercentage = (soldCount / totalStock) * 100;

        return `
        <div class="product-card">
            <div class="discount-badge" style="background: linear-gradient(to right, #e67e22, #e74c3c);">FLASH SALE</div>
            <img src="${getProductImg(p)}" alt="${p.name}" loading="lazy" 
                 onclick="openProductDetail(${p.id})" style="cursor:pointer"
                 onerror="this.onerror=null; this.src='https://via.placeholder.com/200?text=No+Image';">
            <h3 onclick="openProductDetail(${p.id})" style="cursor:pointer">${p.name}</h3>
            <div class="price-box">
                <span class="old-price">Rs. ${p.originalPrice || Math.round(p.price * 1.2)}</span>
                <p class="price">Rs. ${p.price}</p>
            </div>
            <div class="flash-meta">
                <div class="sold-info">
                    <span>Sold: ${soldCount} items</span>
                    <span>${Math.round(soldPercentage)}%</span>
                </div>
                <div class="stock-bar">
                    <div class="stock-fill" style="width: ${soldPercentage}%"></div>
                </div>
            </div>
            <button class="add-btn" onclick="addToCart(${p.id})">Add to Cart</button>
        </div>
    `;
    }).join('');
    
    initFlashTimer();
}

function initFlashTimer() {
    const timerEl = document.getElementById('flash-timer');
    if (!timerEl) return;

    const endTime = new Date();
    endTime.setHours(endTime.getHours() + 5); // Example: 5 hour sale

    setInterval(() => {
        const now = new Date();
        const diff = endTime - now;
        if (diff <= 0) {
            timerEl.innerText = "EXPIRED";
            return;
        }
        const h = Math.floor(diff / 3600000);
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        timerEl.innerText = `Ends in: ${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }, 1000);
}

// Product Detail Modal Logic
window.openProductDetail = (id) => {
    const p = products.find(prod => prod.id === id);
    if(!p) return;

    document.getElementById('pd-img').src = getProductImg(p);
    document.getElementById('pd-title').innerText = p.name;

    // Dynamic Price Formatting: Rs. [Current] cut Rs. [Original] -[Discount]%
    let priceHTML = `Rs. ${p.price}`;
    if (p.originalPrice) {
        priceHTML += ` <span style="text-decoration: line-through; color: #888; font-size: 1.1rem; font-weight: 400; margin-left: 12px;">cut Rs. ${p.originalPrice}</span>`;
    }
    if (p.discount) {
        priceHTML += ` <span style="color: #e74c3c; font-size: 1.1rem; font-weight: 600; margin-left: 8px;">-${p.discount}%</span>`;
    }
    document.getElementById('pd-price').innerHTML = priceHTML;

    // Tabs Content
    document.getElementById('overview-pane').innerHTML = `
        <p>Experience the finest quality with <strong>${p.name}</strong>. A premium choice from our ${p.category} collection.</p>
        <div style="margin: 20px 0;">${getStarsHTML(p.rating)} <span style="font-weight:600; margin-left:10px;">${p.rating || 5}.0 Rating</span></div>
        <button class="add-btn" onclick="addToCart(${p.id})">Add to Basket</button>
    `;
    
    document.getElementById('details-pane').innerText = p.description || `${p.name} is one of our top-rated products. We ensure freshness and quality standard in every batch. Category: ${p.category}.`;

    document.getElementById('ratings-pane').innerHTML = `
        <div class="review" style="border-bottom:1px solid #eee; padding-bottom:10px; margin-bottom:10px;">
            <strong>User123</strong> ${getStarsHTML(5)} <p>"Excellent quality, very fresh!"</p>
        </div>
        <div class="review">
            <strong>LocalGuide</strong> ${getStarsHTML(4)} <p>"Good product but delivery took a bit long."</p>
        </div>
    `;

    const recs = products.filter(item => item.category === p.category && item.id !== p.id).slice(0, 4);
    document.getElementById('recommendation-pane').innerHTML = `<div class="rec-list">
        ${recs.map(r => `
            <div class="rec-item" onclick="openProductDetail(${r.id})">
                <img src="${r.img}">
                <h4>${r.name}</h4>
                <p style="color:var(--primary-green); font-weight:bold;">Rs. ${r.price}</p>
            </div>
        `).join('') || '<p>No similar products found.</p>'}
    </div>`;

    document.getElementById('chat-msgs').innerHTML = `<div class="chat-msg msg-bot">Hello! Do you have any questions about ${p.name}?</div>`;

    pdModal.classList.add('active');
    overlay.classList.add('active');
};

// Modal Listeners
document.querySelectorAll('.tab-link').forEach(link => {
    link.addEventListener('click', () => {
        document.querySelectorAll('.tab-link').forEach(l => l.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        link.classList.add('active');
        document.getElementById(`${link.dataset.tab}-pane`).classList.add('active');
    });
});

closePd.onclick = () => { pdModal.classList.remove('active'); overlay.classList.remove('active'); };

// Cart Logic
window.addToCart = function(id) {
    const qtyInput = document.getElementById(`qty-${id}`);
    const quantity = parseInt(qtyInput.value) || 1;
    const product = products.find(p => p.id === id);
    
    const existingItem = cart.find(item => item.id === id);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({ ...product, quantity: quantity });
    }
    updateCart();
    qtyInput.value = 1;
};

window.removeFromCart = function(id) {
    const index = cart.findIndex(item => item.id === id);
    if (index !== -1) {
        cart.splice(index, 1);
        updateCart();
    }
};

window.updateCartQuantity = function(id, change) {
    const item = cart.find(p => p.id === id);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(id);
        } else {
            updateCart();
        }
    }
};

function updateCart() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.innerText = totalCount;
    localStorage.setItem('sulav_cart', JSON.stringify(cart));

    cartItems.innerHTML = cart.map((item) => `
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

// Search Logic
function handleSearchDropdown(input, resultsBox) {
    const term = input.value.toLowerCase();
    if (!term) {
        resultsBox.innerHTML = '';
        resultsBox.classList.remove('active');
        return;
    }

    // Filter products based on search term
    let matches = products.filter(p => p.name.toLowerCase().includes(term));

    // Sort matches to show "famous" (discounted/highly rated) products first
    matches.sort((a, b) => {
        // Prioritize products with discounts
        if (b.discount && !a.discount) return 1;
        if (a.discount && !b.discount) return -1;
        // If both have discounts or neither, sort by discount percentage (descending)
        if (a.discount !== b.discount) return (b.discount || 0) - (a.discount || 0);

        // If discounts are equal or absent, sort by rating (descending)
        return (b.rating || 0) - (a.rating || 0);
    });

    matches = matches.slice(0, 6);
    if (matches.length === 0) {
        resultsBox.innerHTML = '<div class="search-item">No products found</div>';
    } else {
        resultsBox.innerHTML = matches.map(p => `
            <div class="search-item" onclick="openProductDetail(${p.id}); document.querySelectorAll('.search-results').forEach(r => r.classList.remove('active'))">
                <img src="${p.img}" alt="${p.name}">
                <div class="info">
                    <h4>${p.name}</h4>
                    <span>Rs. ${p.price}</span>
                </div>
            </div>
        `).join('');
    }
    resultsBox.classList.add('active');
}

searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = products.filter(p => p.name.toLowerCase().includes(searchTerm));
    renderProducts(filtered);
    handleSearchDropdown(searchInput, searchResults);
});

// Category Logic
function setupCategoryListeners() {
    const categoryItems = document.querySelectorAll('.category-item');
    categoryItems.forEach(item => {
        item.addEventListener('click', () => {
            categoryItems.forEach(i => i.classList.remove('active'));
            item.classList.add('active');
            const category = item.getAttribute('data-category');
            const filtered = category === 'all' ? products : products.filter(p => p.category === category);
            renderProducts(filtered);
        });
    });
}

// Checkout Logic
checkoutBtn.addEventListener('click', () => {
    if (cart.length === 0) {
        alert("Your basket is empty!");
        return;
    }
    window.location.href = 'checkout.html';
});

function toggleCartDrawer() {
    cartDrawer.classList.toggle('active');
    overlay.classList.toggle('active');
}

// Mock data - Initial state for notifications
let mockMessages = [
    { id: 1, sender: "Sulav Support", text: "Your order #ORD001 has been dispatched!", time: "2m ago", unread: true },
    { id: 2, sender: "Promo Bot", text: "Flash sale starts in 1 hour! Don't miss out.", time: "1h ago", unread: false },
    { id: 3, sender: "System", text: "Welcome to Sulav Departmental Store! Enjoy your shopping experience.", time: "1d ago", unread: true }
];

function toggleMessagesDrawer() {
    messagesDrawer.classList.toggle('active');
    overlay.classList.toggle('active');
    renderMessages();
}

function renderMessages() {
    const container = document.getElementById('messages-list');
    const msgCountEl = document.getElementById('msg-count');
    
    // Calculate and update the badge globally
    const unreadCount = mockMessages.filter(m => m.unread).length;
    if (msgCountEl) {
        msgCountEl.innerText = unreadCount;
        msgCountEl.style.display = unreadCount > 0 ? 'flex' : 'none';
    }

    if (!container) return;

    if (mockMessages.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="fa-solid fa-envelope-open"></i><p>No new messages</p></div>`;
        return;
    }

    container.innerHTML = `
        <div style="padding: 15px 25px; display: flex; justify-content: flex-end; border-bottom: 1px solid #f0f0f0;">
            <button onclick="markAllMessagesRead()" style="background:none; border:none; color:var(--primary-green); cursor:pointer; font-weight:700; font-size:0.85rem; transition: 0.3s;">
                <i class="fa-solid fa-check-double" style="margin-right: 5px;"></i> Mark all as read
            </button>
        </div>
    ` + mockMessages.map(m => `
        <div class="message-item ${m.unread ? 'unread' : ''}">
            <div class="msg-header">
                <span class="msg-sender">${m.sender}</span>
                <div style="display: flex; align-items: center; gap: 10px;">
                    <span class="msg-time">${m.time}</span>
                    <button class="msg-delete-btn" onclick="deleteMessage(${m.id})" title="Delete Message"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            </div>
            <div class="msg-preview">${m.text}</div>
        </div>
    `).join('');
}

window.markAllMessagesRead = () => {
    mockMessages = mockMessages.map(m => ({ ...m, unread: false }));
    renderMessages();
    showToast("All messages marked as read", "fa-check-double");
};

window.deleteMessage = (id) => {
    if (confirm("Are you sure you want to delete this message?")) {
        mockMessages = mockMessages.filter(m => m.id !== id);
        renderMessages();
        showToast("Message deleted", "fa-trash-can");
    }
};

window.toggleMessagesFromAccount = () => {
    accountModal.classList.remove('active');
    // We don't remove the overlay so the message drawer can use it
    toggleMessagesDrawer();
};

// New: Function to toggle account modal
function toggleAccountModal() {
    accountModal.classList.toggle('active');
    overlay.classList.toggle('active');
}

// New: Account Modal Listeners
accountToggle.addEventListener('click', toggleAccountModal);
if (messagesToggle) messagesToggle.addEventListener('click', toggleMessagesDrawer);
if (closeMessages) closeMessages.addEventListener('click', toggleMessagesDrawer);
closeAccountModal.addEventListener('click', toggleAccountModal);

async function checkAuth() {
    const { data: { user } } = await _supabase.auth.getUser();
    const nameDisplay = document.getElementById('user-name-display');
    const emailDisplay = document.getElementById('user-email-display');
    const avatarDisplay = document.getElementById('user-avatar-display');
    const logoutBtn = document.querySelector('.logout-btn');
    const accountBtn = document.getElementById('account-toggle');

    if (user) {
        emailDisplay.innerText = user.email || user.phone || 'No contact';
        if (user.user_metadata.avatar_url) {
            avatarDisplay.src = user.user_metadata.avatar_url;
        }

        // Update Join Date
        const joinDate = new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        const joinEl = document.getElementById('user-join-date');
        if (joinEl) joinEl.innerText = joinDate;

        // Fetch real order count from Supabase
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
        accountBtn.innerHTML = `<i class="fa-solid fa-circle-user" style="color:var(--primary-green)"></i>`;
    } else {
        nameDisplay.innerText = 'Guest';
        emailDisplay.innerText = 'Not logged in';
        avatarDisplay.src = 'https://via.placeholder.com/100';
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

// Handle Profile Image Upload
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

            // 1. Upload to Supabase Storage
            const { error: uploadError } = await _supabase.storage
                .from('avatars')
                .upload(filePath, file);

            if (uploadError) {
                console.error("Storage Error:", uploadError);
                return showToast("Upload failed: " + uploadError.message, "fa-circle-xmark");
            }

            // 2. Get Public URL
            const { data: { publicUrl } } = _supabase.storage.from('avatars').getPublicUrl(filePath);

            // 3. Update User Metadata
            const { error: updateError } = await _supabase.auth.updateUser({
                data: { avatar_url: publicUrl }
            });

            if (updateError) return showToast("Update failed: " + updateError.message, "fa-circle-xmark");
            
            document.getElementById('user-avatar-display').src = publicUrl;
            showToast("Profile picture updated!", "fa-circle-check");
        });
    }
}

// Functional UI Helpers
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


// Mobile Menu Toggle
menuToggle.addEventListener('click', () => {
    navLinksContainer.classList.toggle('active');
    const icon = menuToggle.querySelector('i');
    icon.classList.toggle('fa-bars');
    icon.classList.toggle('fa-xmark');
});

// Chat Logic
document.getElementById('pd-chat-send').addEventListener('click', () => {
    const input = document.getElementById('pd-chat-input');
    if(!input.value.trim()) return;
    const msgs = document.getElementById('chat-msgs');
    msgs.innerHTML += `<div class="chat-msg msg-user">${input.value}</div>`;
    const userText = input.value.toLowerCase();
    input.value = '';
    setTimeout(() => {
        let reply = "Thanks for your inquiry! One of our staff members will get back to you soon.";
        if(userText.includes('price') || userText.includes('cost')) reply = "The price is as listed above. We often have discounts for bulk orders!";
        msgs.innerHTML += `<div class="chat-msg msg-bot">${reply}</div>`;
        msgs.scrollTop = msgs.scrollHeight;
    }, 800);
});

// Toast Notification Helper
function showToast(message, icon = 'fa-check-circle') {
    const toast = document.getElementById('toast-notification') || createToastElement();
    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3000);
}

function createToastElement() {
    const el = document.createElement('div');
    el.id = 'toast-notification';
    el.className = 'toast-container';
    document.body.appendChild(el);
    return el;
}

// Hero Slider Logic
function initHeroSlider() {
    const track = document.getElementById('hero-slider-track');
    const dots = document.querySelectorAll('#slider-dots .dot');
    if (!track) return;

    let currentSlide = 0;
    const slideCount = document.querySelectorAll('.slide').length;

    const updateSlider = () => {
        track.style.transform = `translateX(-${currentSlide * 100}%)`;
        dots.forEach((dot, index) => {
            dot.classList.toggle('active', index === currentSlide);
        });
    };

    // Only start interval if there is more than one slide
    if (slideCount > 1) {
        setInterval(() => {
            currentSlide = (currentSlide + 1) % slideCount;
            updateSlider();
        }, 5000);
    }

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => { currentSlide = index; updateSlider(); });
    });
}

if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
        refreshBtn.classList.add('spinning');
        await fetchStoreData();
        // Keep spinning for at least a second for visual feedback
        setTimeout(() => refreshBtn.classList.remove('spinning'), 1000);
    });
}



// Offers Link Listener
offersLink.addEventListener('click', (e) => {
    // If on homepage, handle via JS filter, otherwise let it navigate
    const activeCategory = document.querySelector('.category-item.active');
    if (activeCategory) {
        e.preventDefault();
        activeCategory.classList.remove('active');

        if (navLinksContainer.classList.contains('active')) {
            menuToggle.click(); // Close mobile menu on click
        }

        const discountedProducts = products.filter(p => p.discount);
        renderProducts(discountedProducts);
        document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    }
});

// Listeners
cartToggle.addEventListener('click', toggleCartDrawer);
closeCart.addEventListener('click', toggleCartDrawer);
overlay.addEventListener('click', () => {
    cartDrawer.classList.remove('active');
    messagesDrawer.classList.remove('active');
    pdModal.classList.remove('active');
    accountModal.classList.remove('active'); // New: Close account modal
    document.querySelectorAll('.search-results').forEach(r => r.classList.remove('active'));
    overlay.classList.remove('active');
});

document.addEventListener('DOMContentLoaded', () => {
    // Load Theme Preference
    if (localStorage.getItem('sulav_theme') === 'dark') {
        document.body.classList.add('dark-theme');
    }
    fetchStoreData();
    updateCart(); // Initialize cart from storage
    renderMessages(); // Load initial message count badge
    checkAuth();
    initAvatarUpload();
    initDarkModeToggle();
    initAdminLink();
});