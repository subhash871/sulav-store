// Supabase Configuration
const SUPABASE_URL = 'https://nupimiogcelzxdjbnjlr.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_zchgetxAPZVrlUjB9Bs5wA_OOK-W8Rt';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener('DOMContentLoaded', () => {
    // Create Toast Element for Auth Page
    const toastEl = document.createElement('div');
    toastEl.className = 'toast-container';
    document.body.appendChild(toastEl);

    function showToast(message, icon = 'fa-check-circle') {
        toastEl.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
        toastEl.classList.add('active');
        setTimeout(() => toastEl.classList.remove('active'), 3000);
    }

    const toSignup = document.getElementById('to-signup');
    const toLogin = document.getElementById('to-login');
    const toForgot = document.getElementById('to-forgot');
    const toLoginFromForgot = document.getElementById('to-login-from-forgot');
    const loginSection = document.getElementById('login-section');
    const signupSection = document.getElementById('signup-section');
    const forgotSection = document.getElementById('forgot-password-section');

    toSignup.addEventListener('click', (e) => {
        e.preventDefault();
        loginSection.classList.remove('active');
        signupSection.classList.add('active');
    });

    toLogin.addEventListener('click', (e) => {
        e.preventDefault();
        signupSection.classList.remove('active');
        loginSection.classList.add('active');
    });

    toForgot.addEventListener('click', (e) => {
        e.preventDefault();
        loginSection.classList.remove('active');
        forgotSection.classList.add('active');
    });

    toLoginFromForgot.addEventListener('click', (e) => {
        e.preventDefault();
        forgotSection.classList.remove('active');
        loginSection.classList.add('active');
    });

    // Login Logic
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;

        const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
        if (error) {
            showToast(error.message, 'fa-circle-exclamation');
        } else {
            const role = data.user?.user_metadata?.role;
            showToast(`Welcome back, ${data.user.user_metadata.full_name || 'User'}!`, 'fa-circle-check');
            
            setTimeout(() => {
                if (role === 'admin') {
                    window.location.href = 'admin.html';
                } else {
                    window.location.href = 'index.html';
                }
            }, 1500);
        }
    });

    // Signup Logic
    document.getElementById('signup-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('signup-name').value;
        const email = document.getElementById('signup-email').value;
        const password = document.getElementById('signup-password').value;

        const { data, error } = await _supabase.auth.signUp({
            email,
            password,
            options: { 
                data: { 
                    full_name: name,
                    role: 'user' // Default role
                } 
            }
        });

        if (error) {
            showToast(error.message, 'fa-circle-exclamation');
        } else {
            showToast('Signup successful! Please check your email.', 'fa-envelope');
            setTimeout(() => { signupSection.classList.remove('active'); loginSection.classList.add('active'); }, 2000);
        }
    });

    // Forgot Password Logic
    document.getElementById('forgot-password-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('forgot-email').value;
        const { error } = await _supabase.auth.resetPasswordForEmail(email);
        
        if (error) {
            showToast(error.message, 'fa-circle-exclamation');
        } else {
            showToast('Reset link sent to your email.', 'fa-paper-plane');
        }
    });
});