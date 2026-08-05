function showForm(formId) {
    // Hide all forms
    document.getElementById('loginForm').classList.add('hidden');
    document.getElementById('signupForm').classList.add('hidden');
    document.getElementById('resetForm').classList.add('hidden');

    // Show the requested form
    document.getElementById(formId).classList.remove('hidden');
}

function requestOTP() {
    const btn = document.getElementById('otpBtn');
    const otpSection = document.getElementById('otpSection');

    // Simulate sending OTP
    btn.innerText = "Verifying...";

    setTimeout(() => {
        otpSection.classList.remove('hidden');
        btn.innerText = "Verify OTP";
        btn.style.background = "#28a745"; // Change to green when ready to verify
        alert("A 6-digit OTP has been sent to your account!");
    }, 1500);
}

function showCustomAlert(title, message) {
    const alertModal = document.getElementById('customAlert');
    const alertTitle = document.getElementById('alertTitle');
    const alertMessage = document.getElementById('alertMessage');

    if (alertModal && alertTitle && alertMessage) {
        alertTitle.innerText = title;
        alertMessage.innerText = message;
        alertModal.classList.remove('hidden');
    } else {
        // Fallback to native alert if elements aren't found
        alert(message);
    }
}

function closeAlert() {
    const alertModal = document.getElementById('customAlert');
    if (alertModal) {
        alertModal.classList.add('hidden');
    }
}

function togglePasswordVisibility(inputId, iconElement) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        iconElement.classList.remove('fa-eye');
        iconElement.classList.add('fa-eye-slash');
    } else {
        input.type = 'password';
        iconElement.classList.remove('fa-eye-slash');
        iconElement.classList.add('fa-eye');
    }
}

function isGitHubPages() {
    return window.location.hostname.endsWith('github.io');
}

function getStaticUsers() {
    const saved = localStorage.getItem('sampleLoginUsers');
    if (!saved) {
        const defaultUsers = [{
            tillUID: 1,
            tillAcctNr: '0001',
            tillUsername: 'etrust',
            tillCurrId: 'KHR',
            tillActive: true,
            tillBranch: 'Default',
            tillPwd: 'ounmomrath'
        }];
        localStorage.setItem('sampleLoginUsers', JSON.stringify(defaultUsers));
        return defaultUsers;
    }
    try {
        return JSON.parse(saved);
    } catch (err) {
        localStorage.removeItem('sampleLoginUsers');
        return getStaticUsers();
    }
}

function saveStaticUsers(users) {
    localStorage.setItem('sampleLoginUsers', JSON.stringify(users));
}

function staticLogin(form) {
    const users = getStaticUsers();
    const username = form.get('tillUsername');
    const password = form.get('tillPwd');
    const user = users.find((u) => u.tillUsername === username && u.tillPwd === password);
    return user ? { success: true, message: 'Login Successful!' } : { success: false, message: 'Invalid Username or Password' };
}

function staticSignup(form) {
    const users = getStaticUsers();
    const tillUsername = form.get('tillUsername');
    if (users.some((u) => u.tillUsername === tillUsername)) {
        return { success: false, message: 'Username already exists.' };
    }
    const nextUID = Math.max(0, ...users.map((u) => u.tillUID || 0)) + 1;
    users.push({
        tillUID: nextUID,
        tillAcctNr: form.get('tillAcctNr') || '',
        tillUsername,
        tillCurrId: form.get('tillCurrId') || '',
        tillActive: form.get('tillActive') === 'on',
        tillBranch: form.get('tillBranch') || '',
        tillPwd: form.get('tillPwd') || ''
    });
    saveStaticUsers(users);
    return { success: true, message: 'Signup Successful!' };
}

document.addEventListener('DOMContentLoaded', () => {
    const useStatic = isGitHubPages() && !window.BACKEND_URL;
    const loginForm = document.getElementById('actualLoginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new URLSearchParams(new FormData(loginForm));
            if (useStatic) {
                const result = staticLogin(formData);
                if (result.success) {
                    window.location.href = '/home.html';
                } else {
                    showCustomAlert('Login Failed', result.message);
                }
                return;
            }
            try {
                const baseUrl = window.BACKEND_URL || '';
                const endpoint = baseUrl ? `${baseUrl.replace(/\/$/, '')}/login` : '/login';
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: formData
                });
                const text = await response.text();
                let result;
                try {
                    result = JSON.parse(text);
                } catch (parseErr) {
                    showCustomAlert('Server Error', text || 'Invalid server response.');
                    return;
                }
                if (response.ok && result.success) {
                    window.location.href = '/home.html';
                } else {
                    showCustomAlert('Login Failed', result.message || 'Invalid Username or Password');
                }
            } catch (err) {
                showCustomAlert('Connection Error', `Error connecting to the server. ${err.message}`);
            }
        });
    }

    const signupForm = document.getElementById('actualSignupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new URLSearchParams(new FormData(signupForm));
            if (useStatic) {
                const result = staticSignup(formData);
                if (result.success) {
                    showCustomAlert('Success', result.message);
                    showForm('loginForm');
                } else {
                    showCustomAlert('Signup Failed', result.message);
                }
                return;
            }
            try {
                const baseUrl = window.BACKEND_URL || '';
                const endpoint = baseUrl ? `${baseUrl.replace(/\/$/, '')}/signup` : '/signup';
                const response = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: formData
                });
                const text = await response.text();
                let result;
                try {
                    result = JSON.parse(text);
                } catch (parseErr) {
                    showCustomAlert('Server Error', text || 'Invalid server response.');
                    return;
                }
                if (result.success) {
                    showCustomAlert('Success', result.message);
                    showForm('loginForm');
                } else {
                    showCustomAlert('Signup Failed', result.message || 'Signup failed.');
                }
            } catch (err) {
                showCustomAlert('Connection Error', `Error connecting to the server. ${err.message}`);
            }
        });
    }
});