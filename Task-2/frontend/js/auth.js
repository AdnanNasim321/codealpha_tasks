(function () {
  const {
    redirectIfAuthenticated,
    apiRequest,
    setSession,
    setButtonLoading
  } = window.AppAPI;

  if (redirectIfAuthenticated()) return;

  function showFormError(el, message) {
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
  }

  function hideFormError(el) {
    if (!el) return;
    el.textContent = '';
    el.classList.add('hidden');
  }

  // Toggle password visibility
  document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Hide' : 'Show';
    });
  });

  // Login Form
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    const errorBanner = document.getElementById('auth-error');
    const submitBtn = document.getElementById('login-submit');

    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormError(errorBanner);

      const email = document.getElementById('login-email').value.trim();
      const password = document.getElementById('login-password').value;

      if (!email || !password) {
        showFormError(errorBanner, 'Please enter your email/username and password.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Signing in...');
      try {
        const data = await apiRequest('/auth/login', {
          method: 'POST',
          skipAuthRedirect: true,
          body: JSON.stringify({ email, password })
        });
        setSession(data.token, data.user);
        window.showToast(`Welcome back, @${data.user.username}!`, 'success');
        setTimeout(() => {
          window.location.replace('/index.html');
        }, 350);
      } catch (err) {
        showFormError(errorBanner, err.message);
        window.showToast(err.message, 'error');
        setButtonLoading(submitBtn, false);
      }
    });
  }

  // Registration Form
  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    const errorBanner = document.getElementById('auth-error');
    const submitBtn = document.getElementById('register-submit');

    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideFormError(errorBanner);

      const username = document.getElementById('reg-username').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const password = document.getElementById('reg-password').value;
      const confirmPassword = document.getElementById('reg-confirm-password').value;

      if (username.length < 3 || !/^[a-zA-Z0-9_]+$/.test(username)) {
        showFormError(
          errorBanner,
          'Username must be 3–30 characters using only letters, numbers, and underscores.'
        );
        return;
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showFormError(errorBanner, 'Please enter a valid email address.');
        return;
      }

      if (password.length < 6) {
        showFormError(errorBanner, 'Password must be at least 6 characters.');
        return;
      }

      if (password !== confirmPassword) {
        showFormError(errorBanner, 'Passwords do not match.');
        return;
      }

      setButtonLoading(submitBtn, true, 'Creating account...');
      try {
        const data = await apiRequest('/auth/register', {
          method: 'POST',
          skipAuthRedirect: true,
          body: JSON.stringify({ username, email, password })
        });
        setSession(data.token, data.user);
        window.showToast('Account created! Welcome to Lumina.', 'success');
        setTimeout(() => {
          window.location.replace('/index.html');
        }, 350);
      } catch (err) {
        showFormError(errorBanner, err.message);
        window.showToast(err.message, 'error');
        setButtonLoading(submitBtn, false);
      }
    });
  }
})();
