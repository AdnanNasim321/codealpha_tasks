(function () {
  const {
    requireAuth,
    getCurrentUser,
    setSession,
    getToken,
    apiRequest,
    renderAvatarHtml,
    setButtonLoading,
    validateImageFile
  } = window.AppAPI;

  if (!requireAuth()) return;
  window.AppNav.initNavigation('edit-profile');

  const form = document.getElementById('edit-profile-form');
  const avatarPreviewEl = document.getElementById('edit-avatar-preview');
  const pictureInput = document.getElementById('edit-picture-input');
  const removePictureBtn = document.getElementById('remove-picture-btn');
  const usernameInput = document.getElementById('edit-username');
  const bioInput = document.getElementById('edit-bio');
  const bioCountEl = document.getElementById('bio-char-count');
  const saveBtn = document.getElementById('save-profile-btn');
  const cancelBtn = document.getElementById('cancel-edit-btn');
  const errorBanner = document.getElementById('edit-error');

  let removePictureFlag = false;

  function populateForm(user) {
    usernameInput.value = user.username || '';
    bioInput.value = user.bio || '';
    bioCountEl.textContent = `${(user.bio || '').length} / 200`;
    avatarPreviewEl.innerHTML = renderAvatarHtml(user, 'avatar-lg');
    removePictureBtn.classList.toggle('hidden', !user.profilePicture);

    if (cancelBtn) {
      cancelBtn.href = `/profile.html?id=${encodeURIComponent(user._id)}`;
    }
  }

  async function loadLatestProfile() {
    const cached = getCurrentUser();
    if (cached) populateForm(cached);

    try {
      const data = await apiRequest('/auth/me');
      setSession(getToken(), data.user);
      populateForm(data.user);
      window.AppNav.refreshUserCard(data.user);
    } catch (err) {
      window.showToast(err.message, 'error');
    }
  }

  bioInput.addEventListener('input', () => {
    bioCountEl.textContent = `${bioInput.value.length} / 200`;
  });

  pictureInput.addEventListener('change', () => {
    const file = pictureInput.files[0];
    if (!file) return;
    const validationError = validateImageFile(file);
    if (validationError) {
      pictureInput.value = '';
      window.showToast(validationError, 'error');
      return;
    }
    removePictureFlag = false;
    const reader = new FileReader();
    reader.onload = (ev) => {
      avatarPreviewEl.innerHTML = `<img src="${ev.target.result}" alt="Preview" class="avatar avatar-lg" />`;
      removePictureBtn.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });

  removePictureBtn.addEventListener('click', () => {
    pictureInput.value = '';
    removePictureFlag = true;
    const tempUser = {
      username: usernameInput.value.trim() || 'U',
      profilePicture: ''
    };
    avatarPreviewEl.innerHTML = renderAvatarHtml(tempUser, 'avatar-lg');
    removePictureBtn.classList.add('hidden');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBanner.classList.add('hidden');

    const username = usernameInput.value.trim();
    const bio = bioInput.value.trim();

    if (username.length < 3 || !/^[a-zA-Z0-9_]+$/.test(username)) {
      errorBanner.textContent =
        'Username must be 3–30 characters using only letters, numbers, and underscores.';
      errorBanner.classList.remove('hidden');
      return;
    }

    const formData = new FormData();
    formData.append('username', username);
    formData.append('bio', bio);
    if (pictureInput.files[0]) {
      formData.append('profilePicture', pictureInput.files[0]);
    } else if (removePictureFlag) {
      formData.append('removePicture', 'true');
    }

    setButtonLoading(saveBtn, true, 'Saving...');
    try {
      const data = await apiRequest('/users/profile', {
        method: 'PUT',
        body: formData
      });

      setSession(getToken(), data.user);
      window.AppNav.refreshUserCard(data.user);
      window.showToast('Profile updated successfully!', 'success');
      setTimeout(() => {
        window.location.href = `/profile.html?id=${encodeURIComponent(data.user._id)}`;
      }, 450);
    } catch (err) {
      errorBanner.textContent = err.message;
      errorBanner.classList.remove('hidden');
      window.showToast(err.message, 'error');
      setButtonLoading(saveBtn, false);
    }
  });

  loadLatestProfile();
})();
