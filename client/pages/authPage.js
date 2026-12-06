import { login, signup } from '../api/authApi.js';

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('auth-error');
    errEl.textContent = '';
    try {
      await login(loginForm.username.value, loginForm.password.value);
      window.location.href = '/encrypt.html';
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}

const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('auth-error');
    errEl.textContent = '';
    try {
      await signup(signupForm.username.value, signupForm.password.value, signupForm.confirmPassword.value);
      window.location.href = '/login.html';
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}
