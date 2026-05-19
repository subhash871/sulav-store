// Supabase Configuration
const SUPABASE_URL = 'https://nupimiogcelzxdjbnjlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zchgetxAPZVrlUjB9Bs5wA_OOK-W8Rt';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let adminProducts = []; // Stores products fetched from Supabase
let adminOrders = [];   // Stores orders fetched from Supabase
let adminCategories = [];
let adminSlides = [];

// DOM Elements
const navItems = document.querySelectorAll('.admin-nav li[data-view]');
const sections = document.querySelectorAll('.admin-section');
const productTable = document.getElementById('admin-product-list');
const orderTable = document.getElementById('admin-order-list');
const categoryTable = document.getElementById('admin-category-list');
const slideTable = document.getElementById('admin-slide-list');
const userTable = document.getElementById('admin-user-list'); // New: For user management
const productModal = document.getElementById('product-modal');
const productForm = document.getElementById('admin-product-form');
const imgInput = document.getElementById('admin-p-img');

// New: Category Modal Elements
const categoryModal = document.getElementById('category-modal');
const categoryForm = document.getElementById('admin-category-form');
const adminCNameInput = document.getElementById('admin-c-name'); // Not directly used, but good to have reference

// New: Hero Slide Modal Elements
const slideModal = document.getElementById('slide-modal');
const slideForm = document.getElementById('admin-slide-form');
const imgPreview = document.getElementById('img-preview');

// Security Gate: Verify credentials (role)
async function checkAdminStatus() {
    const { data: { user }, error } = await _supabase.auth.getUser();
    console.log("Admin Check - Current Metadata:", user?.user_metadata);
    if (error || !user || user.user_metadata?.role !== 'admin') {
        alert("Access Denied: Admin credentials required.");
        window.location.href = 'auth.html';
        return false;
    }
    return true;
}

// 1. View Switching
navItems.forEach(item => {
    item.addEventListener('click', () => {
        if(item.querySelector('a')) return; // Allow normal link behavior for "View Store"
        const view = item.getAttribute('data-view');
        navItems.forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        
        sections.forEach(s => s.classList.remove('active'));
        document.getElementById(`${view}-view`).classList.add('active');
        document.getElementById('view-title').innerText = view.charAt(0).toUpperCase() + view.slice(1);
    });
});

// 2. Render Functions
// Helper to safely get image/icon URL from any database object (Product, Category, User)
function getProductImg(obj) {
    if (!obj) return 'https://via.placeholder.com/200?text=No+Data';
    // Try common column names
    let url = obj.img || obj.image_url || obj.image || obj.img_url || obj.icon_class || obj.avatar_url || '';
    // Auto-detect if standard names are missing
    if (!url) {
        const possibleKey = Object.keys(obj).find(k => /img|url|image|icon/i.test(k));
        if (possibleKey) url = obj[possibleKey];
    }
    return (typeof url === 'string' ? url.trim() : '') || 'https://via.placeholder.com/200?text=No+Image';
}

async function fetchAdminProducts() {
    const { data, error } = await _supabase.from('products').select('*');
    if (!error) {
        adminProducts = data;
        renderAdminProducts();
    }
}

async function fetchAdminCategories() {
    const { data, error } = await _supabase.from('categories').select('*');
    if (!error) {
        adminCategories = data;
        renderAdminCategories();
    }
}

async function fetchAdminSlides() {
    const { data, error } = await _supabase.from('hero_slides').select('*');
    if (!error) {
        adminSlides = data;
        renderAdminSlides();
    }
}

async function fetchAdminOrders() {
    // Assuming you have an 'orders' table in Supabase
    const { data, error } = await _supabase.from('orders').select('*');
    if (error) {
        console.error("Error fetching admin orders:", error.message);
    } else {
        adminOrders = data;
        renderAdminOrders();
    }
}

function renderAdminProducts() {
    productTable.innerHTML = adminProducts.map(p => `
        <tr>
            <td><img src="${getProductImg(p)}" alt="" onerror="this.src='https://via.placeholder.com/50?text=Err'"></td>
            <td>${p.name}</td>
            <td>${p.category}</td>
            <td>Rs. ${p.price}</td>
            <td class="action-btns">
                <button class="edit-btn" onclick="openEditModal(${p.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="delete-btn" onclick="deleteProduct(${p.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
    document.getElementById('total-prod-count').innerText = adminProducts.length;
}

function renderAdminCategories() {
    if (!categoryTable) return;
    categoryTable.innerHTML = adminCategories.map(c => {
        const isImg = c.icon_class && (c.icon_class.startsWith('http') || c.icon_class.startsWith('/') || c.icon_class.includes('.'));
        const media = isImg 
            ? `<img src="${c.icon_class}" style="width:30px;height:30px;object-fit:contain;" onerror="this.onerror=null; this.style.display='none'; this.nextElementSibling.style.display='inline-block';">` 
            : `<i class="fa-solid ${c.icon_class || 'fa-tag'}" style="font-size: 1.2rem; color: var(--primary-green);"></i>`;
        return `
        <tr>
            <td>
                ${isImg ? media + `<i class="fa-solid fa-tag" style="display:none; font-size: 1.2rem; color: #e74c3c;"></i>` : media}
            </td>
            <td>${c.name}</td>
            <td><code>${c.icon_class}</code></td>
            <td class="action-btns">
                <button class="edit-btn" onclick="openEditCategoryModal(${c.id})">
                    <i class="fa-solid fa-pen-to-square"></i>
                </button>
            </td>
        </tr>
    `}).join('');
}

function renderAdminSlides() {
    if (!slideTable) return;
    slideTable.innerHTML = adminSlides.map(s => `
        <tr>
            <td>${s.title}</td>
            <td><code>${getProductImg(s)}</code></td>
            <td class="action-btns">
                <button class="edit-btn" onclick="openEditSlideModal(${s.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="delete-btn" onclick="deleteHeroSlide(${s.id})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function renderAdminOrders() {
    if (!orderTable) return;
    if (adminOrders.length === 0) {
        orderTable.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:20px;">No orders found.</td></tr>`;
        return;
    }
    orderTable.innerHTML = adminOrders.map(o => `
        <tr>
            <td>#${o.id}</td>
            <td>${o.customer_name || 'N/A'}</td> <!-- Assuming customer_name column -->
            <td>Rs. ${o.total_amount || 0}</td> <!-- Assuming total_amount column -->
            <td><span class="status-badge status-${o.status.toLowerCase()}">${o.status}</span></td>
        </tr>
    `).join('');
}

// Placeholder for fetching users (client-side limitation explained)
async function fetchAdminUsers() {
    // IMPORTANT: Directly listing/modifying other users from client-side with SUPABASE_ANON_KEY is NOT possible
    // and would be a severe security risk if done with a Service Role Key.
    // For a real-world scenario, you would implement a Supabase Edge Function
    // or a custom backend API that uses the Service Role Key to interact with auth.users.
    // The client-side admin panel would then call this secure endpoint.

    console.warn("Client-side user management is limited. Implement a secure backend (e.g., Supabase Edge Function) for full user management.");
    renderAdminUsers(); // Render the placeholder message
}

function renderAdminUsers() {
    if (!userTable) return;
    // The HTML already contains a placeholder message, so we don't need to re-render it here
    // unless we actually fetch data.
}


// 3. CRUD Operations
document.getElementById('add-product-btn').addEventListener('click', () => {
    productForm.reset();
    imgInput.value = ""; // Clear the file input
    document.getElementById('edit-id').value = '';
    document.getElementById('modal-title').innerText = "Add New Product";
    imgPreview.style.display = 'none';
    imgPreview.src = '';
    productModal.classList.add('active');
});

// New: Category CRUD Operations
document.getElementById('add-category-btn').addEventListener('click', () => {
    categoryForm.reset();
    document.getElementById('edit-category-id').value = '';
    document.getElementById('category-modal-title').innerText = "Add New Category";
    categoryModal.classList.add('active');
});

window.openEditCategoryModal = (id) => {
    const c = adminCategories.find(cat => cat.id === id);
    document.getElementById('edit-category-id').value = c.id;
    document.getElementById('admin-c-name').value = c.name;
    document.getElementById('admin-c-icon').value = c.icon_class;
    document.getElementById('category-modal-title').innerText = "Edit Category";
    categoryModal.classList.add('active');
};

window.openEditSlideModal = (id) => {
    const s = adminSlides.find(slide => slide.id === id);
    document.getElementById('edit-slide-id').value = s.id;
    document.getElementById('admin-s-title').value = s.title;
    document.getElementById('admin-s-url').value = getProductImg(s);
    document.getElementById('slide-modal-title').innerText = "Edit Hero Slide";
    slideModal.classList.add('active');
};

document.getElementById('add-slide-btn').addEventListener('click', () => {
    slideForm.reset();
    document.getElementById('edit-slide-id').value = '';
    document.getElementById('slide-modal-title').innerText = "Add New Hero Slide";
    slideModal.classList.add('active');
});

window.openEditModal = (id) => {
    const p = adminProducts.find(prod => prod.id === id);
    document.getElementById('edit-id').value = p.id;
    document.getElementById('admin-p-name').value = p.name;
    document.getElementById('admin-p-cat').value = p.category;
    document.getElementById('admin-p-price').value = p.price;
    imgPreview.src = p.img;
    imgPreview.style.display = 'block';
    document.getElementById('modal-title').innerText = "Edit Product";
    productModal.classList.add('active');
};

categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-category-id').value;
    const categoryName = document.getElementById('admin-c-name').value;
    const categoryIcon = document.getElementById('admin-c-icon').value;

    const newCategory = {
        name: categoryName,
        icon_class: categoryIcon
    };

    if (id) {
        const { error } = await _supabase.from('categories').update(newCategory).eq('id', id);
        if (error) {
            alert("Error updating category: " + error.message);
        } else {
            fetchAdminCategories();
        }
    } else {
        const { error } = await _supabase.from('categories').insert([newCategory]);
        if (error) alert("Error adding category: " + error.message);
        else fetchAdminCategories();
    }
    categoryModal.classList.remove('active');
});

slideForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-slide-id').value;
    const title = document.getElementById('admin-s-title').value;
    const url = document.getElementById('admin-s-url').value;

    const newSlide = {
        title: title,
        image_url: url
    };

    if (id) {
        const { error } = await _supabase.from('hero_slides').update(newSlide).eq('id', id);
        if (error) alert("Error updating slide: " + error.message);
        else fetchAdminSlides();
    } else {
        const { error } = await _supabase.from('hero_slides').insert([newSlide]);
        if (error) alert("Error adding slide: " + error.message);
        else fetchAdminSlides();
    }
    slideModal.classList.remove('active');
});

window.deleteHeroSlide = async (id) => {
    if(confirm('Are you sure you want to delete this hero slide?')) {
        const { error } = await _supabase.from('hero_slides').delete().eq('id', id);
        if (!error) fetchAdminSlides();
        else alert("Error deleting slide: " + error.message);
    }
};

window.deleteProduct = async (id) => {
    if(confirm('Are you sure you want to delete this product?')) {
        const { error } = await _supabase.from('products').delete().eq('id', id);
        if (!error) fetchAdminProducts();
    }
};

// 4. Image Upload Simulation
imgInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            imgPreview.src = event.target.result;
            imgPreview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
    else {
        imgPreview.src = '';
        imgPreview.style.display = 'none';
    }
});

productForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const productName = document.getElementById('admin-p-name').value;
    const productCategory = document.getElementById('admin-p-cat').value;
    const productPrice = parseInt(document.getElementById('admin-p-price').value);
    const productDiscount = parseInt(document.getElementById('admin-p-discount').value) || 0;
    const imageFile = imgInput.files[0];

    let imageUrl = imgPreview.src; // Default to current preview if no new file

    if (imageFile) {
        // Upload new image to Supabase Storage
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${productName.replace(/\s/g, '_')}-${Date.now()}.${fileExt}`;
        const filePath = `product_images/${fileName}`; // Store in 'product_images' bucket

        const { data: uploadData, error: uploadError } = await _supabase.storage
            .from('product-images') // Ensure you have a public bucket named 'product-images'
            .upload(filePath, imageFile);

        if (uploadError) {
            alert("Error uploading image: " + uploadError.message);
            return;
        }
        
        // Get public URL of the uploaded image
        const { data: { publicUrl } } = _supabase.storage
            .from('product-images')
            .getPublicUrl(filePath);
        
        imageUrl = publicUrl;
    } else if (id && !imgPreview.src) {
        // If editing and no new image, but existing image was removed (e.g., cleared imgPreview.src)
        imageUrl = ''; // Clear image if it was explicitly removed
    }

    const newProduct = {
        name: productName,
        category: productCategory,
        price: productPrice,
        discount: productDiscount,
        img: imageUrl
    };

    if (id) {
        const { error } = await _supabase.from('products').update(newProduct).eq('id', id);
        if (error) alert("Error updating product: " + error.message);
    } else {
        const { error } = await _supabase.from('products').insert([newProduct]);
        if (error) alert("Error adding product: " + error.message);
    }

    fetchAdminProducts();
    productModal.classList.remove('active');
});

// 5. Analytics Chart
function initAnalytics() {
    const ctx = document.getElementById('salesChart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            datasets: [{
                label: 'Weekly Sales (Rs.)',
                data: [12000, 19000, 15000, 25000, 22000, 30000, 45000],
                borderColor: '#2ecc71',
                tension: 0.4,
                fill: true,
                backgroundColor: 'rgba(46, 204, 113, 0.1)'
            }]
        },
        options: { responsive: true, maintainAspectRatio: false }
    });
}

document.getElementById('close-admin-modal').onclick = () => productModal.classList.remove('active');
document.getElementById('close-category-modal').onclick = () => categoryModal.classList.remove('active'); // New: Close category modal
document.getElementById('close-slide-modal').onclick = () => slideModal.classList.remove('active');

document.addEventListener('DOMContentLoaded', async () => {
    const isAdmin = await checkAdminStatus();
    if (!isAdmin) return;

    fetchAdminProducts();    // Fetch products
    fetchAdminCategories();  // Fetch categories
    fetchAdminSlides();      // Fetch hero slides
    fetchAdminOrders();      // Fetch orders from Supabase
    fetchAdminUsers();       // Placeholder for user management
    initAnalytics();         // Initialize analytics chart
});