(function () {
  const { showToast, setAuthSession, apiRequest, initPage } = window.ShopEase;

  function showError(msg) {
    const box = document.getElementById('login-error');
    box.textContent = msg;
    box.style.display = 'block';
  }

  function getNextUrl() {
    const next = new URLSearchParams(window.location.search).get('next');
    return next && next.startsWith('/') ? next : '/';
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPage('/login.html');

    const form = document.getElementById('login-form');
    const submitBtn = document.getElementById('login-submit-btn');

    document.getElementById('demo-login-fill').addEventListener('click', () => {
      document.getElementById('login-email').value = 'demo@shopease.com';
      document.getElementById('login-password').value = 'password123';
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('login-error').style.display = 'none';

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Please enter a valid email address.');
        return;
      }
      if (!password) {
        showError('Please enter your password.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        setAuthSession(data.token, data.user);
        showToast(`Welcome back, ${data.user.name}!`);
        window.location.href = getNextUrl();
      } catch (err) {
        showError(err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Login';
      }
    });
  });
})();
