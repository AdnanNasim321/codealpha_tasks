(function () {
  const { showToast, setAuthSession, apiRequest, initPage } = window.ShopEase;

  function showError(msg) {
    const box = document.getElementById('register-error');
    box.textContent = msg;
    box.style.display = 'block';
  }

  function getNextUrl() {
    const next = new URLSearchParams(window.location.search).get('next');
    return next && next.startsWith('/') ? next : '/';
  }

  document.addEventListener('DOMContentLoaded', () => {
    initPage('/register.html');

    const form = document.getElementById('register-form');
    const submitBtn = document.getElementById('reg-submit-btn');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      document.getElementById('register-error').style.display = 'none';

      const name = document.getElementById('reg-name').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;

      if (name.length < 2) {
        showError('Full name must be at least 2 characters.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Please enter a valid email address.');
        return;
      }
      if (password.length < 6) {
        showError('Password must be at least 6 characters.');
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password })
        });
        setAuthSession(data.token, data.user);
        showToast('Account created successfully!');
        window.location.href = getNextUrl();
      } catch (err) {
        showError(err.message);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Account';
      }
    });
  });
})();
