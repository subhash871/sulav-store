document.addEventListener('DOMContentLoaded', () => {
    const cart = JSON.parse(localStorage.getItem('sulav_cart')) || [];
    const summaryItems = document.getElementById('summary-items');
    const summaryTotal = document.getElementById('summary-total');
    const form = document.getElementById('final-checkout-form');

    if (cart.length === 0) {
        alert("Your cart is empty. Redirecting back to shop...");
        window.location.href = 'shop.html';
        return;
    }

    // Display Cart Items in Summary
    summaryItems.innerHTML = cart.map(item => `
        <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
            <span>${item.name} (x${item.quantity})</span>
            <span>Rs. ${item.price * item.quantity}</span>
        </div>
    `).join('');

    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    summaryTotal.innerText = `Rs. ${total}`;

    // Validation and Submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        let isValid = true;
        const nameInput = document.getElementById('full-name');
        const phoneInput = document.getElementById('phone');
        const addressInput = document.getElementById('address');

        // Reset UI Errors
        document.querySelectorAll('.error-msg').forEach(el => el.innerText = '');
        [nameInput, phoneInput, addressInput].forEach(el => el.classList.remove('invalid'));

        // Name validation
        if (nameInput.value.trim().length < 3) {
            document.getElementById('name-error').innerText = 'Please enter your full name.';
            nameInput.classList.add('invalid');
            isValid = false;
        }

        // Phone validation (Nepali format: 98 or 97 followed by 8 digits)
        const phoneRegex = /^(98|97|96)\d{8}$/;
        if (!phoneRegex.test(phoneInput.value.trim())) {
            document.getElementById('phone-error').innerText = 'Enter a valid Nepali phone number (98/97XXXXXXXX).';
            phoneInput.classList.add('invalid');
            isValid = false;
        }

        // Address validation
        if (addressInput.value.trim().length < 5) {
            document.getElementById('address-error').innerText = 'Please provide a detailed delivery address.';
            addressInput.classList.add('invalid');
            isValid = false;
        }

        if (isValid) {
            const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
            
            // Final Order logic
            alert(`Order Placed Successfully!\n\nName: ${nameInput.value}\nPayment: ${paymentMethod}\n\nThank you for shopping at Sulav Store!`);
            
            // Clear cart and redirect
            localStorage.removeItem('sulav_cart');
            window.location.href = 'index.html';
        }
    });
});