/* ==========================================================================
   CAMPUS DIARY - AUTHENTICATION & USER SESSION MODULE
   ========================================================================== */

CampusDiaryApp.prototype.showAuthAlert = function (containerId, message, type = 'error') {
    const el = document.getElementById(containerId);
    if (!el) return;

    const icons = {
        error: 'fa-exclamation-circle',
        success: 'fa-check-circle',
        info: 'fa-info-circle'
    };
    const icon = icons[type] || icons.info;

    el.className = `auth-alert ${type}`;
    el.innerHTML = `<i class="fas ${icon} mt-1"></i><span>${message}</span>`;
};

CampusDiaryApp.prototype.clearAuthAlert = function (containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.className = 'd-none';
    el.textContent = '';
};

CampusDiaryApp.prototype.togglePasswordVisibility = function (inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const isPassword = input.type === 'password';
    input.type = isPassword ? 'text' : 'password';

    const icon = btn && btn.querySelector('i');
    if (icon) {
        icon.classList.toggle('fa-eye', !isPassword);
        icon.classList.toggle('fa-eye-slash', isPassword);
    }
};

CampusDiaryApp.prototype.verifyPassword = function (password, user) {
    if (!user || !user.passwordHash) return false;
    return hashPassword(password) === user.passwordHash;
};

CampusDiaryApp.prototype.isValidEmail = function (email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

CampusDiaryApp.prototype.setAuthRole = function (role) {
    document.querySelectorAll('.role-pill').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.role === role);
    });
    const roleInput = document.getElementById('selectedAuthRole');
    if (roleInput) roleInput.value = role;

    const emailInput = document.getElementById('loginEmail');
    const passInput = document.getElementById('loginPassword');

    const demoEmails = ['student@demo.com', 'teacher@demo.com', 'admin@demo.com'];
    if (emailInput && passInput) {
        const currentEmail = emailInput.value.trim().toLowerCase();
        if (!currentEmail || demoEmails.includes(currentEmail)) {
            if (role === 'student') { emailInput.value = 'student@demo.com'; passInput.value = 'password123'; }
            if (role === 'teacher') { emailInput.value = 'teacher@demo.com'; passInput.value = 'password123'; }
            if (role === 'admin') { emailInput.value = 'admin@demo.com'; passInput.value = 'password123'; }
        }
    }
};

CampusDiaryApp.prototype.handleDemoLogin = function (role) {
    let demoEmail = 'student@demo.com';
    if (role === 'teacher') demoEmail = 'teacher@demo.com';
    if (role === 'admin') demoEmail = 'admin@demo.com';

    const user = this.users.find(u => u.email === demoEmail);
    if (user) {
        this.loginUser(user);
    }
};

CampusDiaryApp.prototype.handleLoginSubmit = function (e) {
    e.preventDefault();
    this.clearAuthAlert('loginAlert');

    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;
    const roleInput = document.getElementById('selectedAuthRole');
    const selectedRole = roleInput ? roleInput.value : 'student';

    if (!this.isValidEmail(email)) {
        this.showAuthAlert('loginAlert', 'Please enter a valid email address.', 'error');
        return;
    }

    if (!password) {
        this.showAuthAlert('loginAlert', 'Please enter your password.', 'error');
        return;
    }

    const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
        this.showAuthAlert('loginAlert', 'No account found with that email address. Please check your email or register first.', 'error');
        return;
    }

    if (user.status && user.status.toLowerCase() !== 'active') {
        this.showAuthAlert('loginAlert', 'This account is currently inactive. Please contact an administrator.', 'error');
        return;
    }

    if (!this.verifyPassword(password, user)) {
        this.showAuthAlert('loginAlert', 'Incorrect password. Please try again or use Forgot Password.', 'error');
        return;
    }

    if (user.role !== selectedRole) {
        this.showAuthAlert(
            'loginAlert',
            `This account is registered as ${user.role.toUpperCase()}. Please select the ${user.role} role pill above to sign in.`,
            'error'
        );
        return;
    }

    this.loginUser(user);
};

CampusDiaryApp.prototype.handleRegisterSubmit = function (e) {
    e.preventDefault();
    this.clearAuthAlert('registerAlert');

    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const role = document.getElementById('regRole').value;
    const dept = document.getElementById('regDept').value.trim();
    const password = document.getElementById('regPassword').value;
    const confirmPassword = document.getElementById('regConfirmPassword').value;

    if (name.length < 2) {
        this.showAuthAlert('registerAlert', 'Full name must be at least 2 characters.', 'error');
        return;
    }

    if (!this.isValidEmail(email)) {
        this.showAuthAlert('registerAlert', 'Please enter a valid email address.', 'error');
        return;
    }

    if (!dept) {
        this.showAuthAlert('registerAlert', 'Please enter your department.', 'error');
        return;
    }

    const existing = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
        this.showAuthAlert('registerAlert', 'An account with this email already exists. Please sign in instead.', 'error');
        return;
    }

    if (password.length < 6) {
        this.showAuthAlert('registerAlert', 'Password must be at least 6 characters long.', 'error');
        return;
    }

    if (password !== confirmPassword) {
        this.showAuthAlert('registerAlert', 'Passwords do not match. Please re-enter them.', 'error');
        return;
    }

    const newUser = {
        id: 'usr-' + Date.now(),
        name,
        email,
        passwordHash: hashPassword(password),
        role,
        department: dept || 'Computer Science',
        phone: '+91 98000 00000',
        status: 'Active',
        avatar: name.charAt(0).toUpperCase()
    };

    this.users.push(newUser);
    this.logAction(name, `Registered new account (${role.toUpperCase()})`, 'Auth');
    this.saveState();

    this.showAuthAlert('registerAlert', 'Registration successful! Redirecting to sign in...', 'success');
    setTimeout(() => {
        const params = new URLSearchParams({ registered: '1', email, role });
        window.location.href = `login.html?${params.toString()}`;
    }, 900);
};

CampusDiaryApp.prototype.handleForgotSubmit = function (e) {
    e.preventDefault();
    this.clearAuthAlert('forgotAlert');

    const email = document.getElementById('forgotEmail').value.trim();
    const newPassword = document.getElementById('forgotNewPassword').value;
    const confirmPassword = document.getElementById('forgotConfirmPassword').value;

    if (!this.isValidEmail(email)) {
        this.showAuthAlert('forgotAlert', 'Please enter a valid email address.', 'error');
        return;
    }

    const user = this.users.find(u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
            this.showAuthAlert('forgotAlert', 'Email address not found in system records.', 'error');
            return;
        }

        if (newPassword.length < 6) {
            this.showAuthAlert('forgotAlert', 'New password must be at least 6 characters long.', 'error');
            return;
        }

        if (newPassword !== confirmPassword) {
            this.showAuthAlert('forgotAlert', 'Passwords do not match. Please re-enter them.', 'error');
            return;
        }

        user.passwordHash = hashPassword(newPassword);
        this.logAction(user.name, 'Reset account password', 'Auth');
        this.saveState();

        this.showAuthAlert('forgotAlert', 'Password updated! Redirecting to login...', 'success');
        setTimeout(() => {
            const params = new URLSearchParams({ reset: '1', email: user.email, role: user.role });
            window.location.href = `login.html?${params.toString()}`;
        }, 900);
    };

    CampusDiaryApp.prototype.loginUser = function (user) {
        const sessionUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            department: user.department,
            phone: user.phone,
            status: user.status,
            avatar: user.avatar
        };
        this.currentUser = sessionUser;
        localStorage.setItem('cd_auth_session', JSON.stringify({
            userId: user.id,
            role: user.role,
            loggedInAt: new Date().toISOString()
        }));
        this.logAction(user.name, `Logged in as ${user.role.toUpperCase()}`, 'Auth');
        this.saveState();
        window.location.href = 'dashboard.html';
    };

    CampusDiaryApp.prototype.logout = function () {
        if (confirm('Are you sure you want to logout?')) {
            if (this.currentUser) this.logAction(this.currentUser.name, 'Logged out', 'Auth');
            this.currentUser = null;
            localStorage.removeItem('cd_current_user');
            localStorage.removeItem('cd_auth_session');
            window.location.href = 'index.html';
        }
    };

    document.addEventListener('DOMContentLoaded', () => {
        const params = new URLSearchParams(window.location.search);
        const loginEmail = document.getElementById('loginEmail');
        const loginPass = document.getElementById('loginPassword');

        if (loginEmail && params.get('email')) {
            const email = params.get('email');
            const role = params.get('role') || 'student';
            loginEmail.value = email;
            if (loginPass) loginPass.value = '';
            app.setAuthRole(role);
        }

        if (params.get('registered') === '1') {
            app.showAuthAlert('loginAlert', 'Account created successfully! Enter your password to sign in.', 'success');
        } else if (params.get('reset') === '1') {
            app.showAuthAlert('loginAlert', 'Password reset successful! Sign in with your new password.', 'success');
        }
    });
