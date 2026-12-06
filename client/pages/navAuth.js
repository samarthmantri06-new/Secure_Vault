import { getMe, logout } from '../api/authApi.js';

export async function initNavAuth({ requireLogin = false } = {}) {
  const nav = document.getElementById('nav-links');
  try {
    const user = await getMe();
    if (nav) {
      nav.innerHTML = `
        <a href="/encrypt.html" class="menu-btn">Encrypt</a>
        <a href="/decrypt.html" class="menu-btn">Decrypt</a>
        <a href="/vaults.html" class="menu-btn">My Vaults</a>
        <a href="/history.html" class="menu-btn">History</a>
        <a href="/profile.html" class="menu-btn">${user.username}</a>
        <button id="logout-btn" class="menu-btn" type="button">Logout</button>
      `;
      document.getElementById('logout-btn')?.addEventListener('click', async () => {
        await logout();
        window.location.href = '/login.html';
      });
    }
    return user;
  } catch {
    if (requireLogin) {
      window.location.href = '/login.html';
      return null;
    }
    if (nav) {
      nav.innerHTML = `
        <a href="/encrypt.html" class="menu-btn">Encrypt</a>
        <a href="/decrypt.html" class="menu-btn">Decrypt</a>
        <a href="/login.html" class="menu-btn">Login</a>
        <a href="/signup.html" class="menu-btn">Sign Up</a>
      `;
    }
    return null;
  }
}
