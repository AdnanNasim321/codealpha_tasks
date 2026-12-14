(function () {
  const {
    requireAuth,
    getCurrentUser,
    setSession,
    getToken,
    apiRequest,
    escapeHtml,
    renderAvatarHtml,
    setButtonLoading,
    validateImageFile
  } = window.AppAPI;

  if (!requireAuth()) return;
  window.AppNav.initNavigation('feed');

  const feedListEl = document.getElementById('feed-posts');
  const composerAvatarEl = document.getElementById('composer-avatar');
  const postForm = document.getElementById('create-post-form');
  const contentInput = document.getElementById('post-content-input');
  const imageInput = document.getElementById('post-image-input');
  const previewWrap = document.getElementById('image-preview-wrap');
  const previewImg = document.getElementById('image-preview');
  const removeImageBtn = document.getElementById('remove-image-btn');
  const charCountEl = document.getElementById('post-char-count');
  const submitPostBtn = document.getElementById('create-post-btn');

  const railProfileEl = document.getElementById('rail-user-card');
  const peopleListEl = document.getElementById('discover-people-list');
  const userSearchInput = document.getElementById('user-search-input');

  let postsState = [];

  function renderCurrentUserWidgets(user) {
    if (composerAvatarEl) {
      composerAvatarEl.innerHTML = renderAvatarHtml(user, 'avatar-md');
    }

    if (railProfileEl) {
      const profileHref = `/profile.html?id=${encodeURIComponent(user._id)}`;
      railProfileEl.innerHTML = `
        <div class="user-row" style="margin-bottom: 14px;">
          <a href="${profileHref}" class="user-row-info">
            ${renderAvatarHtml(user, 'avatar-md')}
            <div class="user-row-text">
              <span class="user-row-name">@${escapeHtml(user.username)}</span>
              <div class="user-row-bio">${escapeHtml(user.bio || 'No bio added yet')}</div>
            </div>
          </a>
          <a href="/edit-profile.html" class="btn btn-secondary btn-sm">Edit</a>
        </div>
        <div class="profile-stats" style="justify-content: space-between; gap: 10px;">
          <a href="${profileHref}" class="stat-item stat-link">
            <span class="stat-value" id="rail-posts-count">${user.postCount ?? 0}</span>
            <span>Posts</span>
          </a>
          <a href="/followers.html?id=${encodeURIComponent(user._id)}&tab=followers" class="stat-item stat-link">
            <span class="stat-value" id="rail-followers-count">${user.followersCount ?? 0}</span>
            <span>Followers</span>
          </a>
          <a href="/followers.html?id=${encodeURIComponent(user._id)}&tab=following" class="stat-item stat-link">
            <span class="stat-value" id="rail-following-count">${user.followingCount ?? 0}</span>
            <span>Following</span>
          </a>
        </div>
      `;
    }
  }

  async function syncCurrentUser() {
    try {
      const data = await apiRequest('/auth/me');
      setSession(getToken(), data.user);
      renderCurrentUserWidgets(data.user);
      window.AppNav.refreshUserCard(data.user);
    } catch {
      const cached = getCurrentUser();
      if (cached) renderCurrentUserWidgets(cached);
    }
  }

  async function loadFeed() {
    feedListEl.innerHTML = `
      <div class="card loading-state">
        <div class="spinner"></div>
        <p>Loading your feed...</p>
      </div>
    `;
    try {
      const data = await apiRequest('/posts');
      postsState = data.posts || [];
      window.PostsUI.renderPostsList(feedListEl, postsState, {
        emptyMessage: 'No posts in the feed yet. Share your first post above!'
      });
    } catch (err) {
      feedListEl.innerHTML = `
        <div class="card empty-state">
          <p>${escapeHtml(err.message)}</p>
        </div>
      `;
      window.showToast(err.message, 'error');
    }
  }

  async function loadUsers(search = '') {
    if (!peopleListEl) return;
    try {
      const query = search ? `?search=${encodeURIComponent(search)}` : '';
      const data = await apiRequest(`/users${query}`);
      const others = (data.users || []).filter((u) => !u.isSelf);

      if (others.length === 0) {
        peopleListEl.innerHTML = `<p class="post-timestamp">${
          search ? 'No matching users found.' : 'No other users registered yet.'
        }</p>`;
        return;
      }

      peopleListEl.innerHTML = others
        .map(
          (u) => `
          <div class="user-row">
            <a href="/profile.html?id=${encodeURIComponent(u._id)}" class="user-row-info">
              ${renderAvatarHtml(u, 'avatar-sm')}
              <div class="user-row-text">
                <span class="user-row-name">@${escapeHtml(u.username)}</span>
                <div class="user-row-bio">${escapeHtml(u.bio || `${u.followersCount} followers`)}</div>
              </div>
            </a>
            <button
              type="button"
              class="btn btn-sm ${u.isFollowing ? 'btn-secondary' : 'btn-primary'}"
              data-follow-user="${escapeHtml(u._id)}"
            >
              ${u.isFollowing ? 'Following' : 'Follow'}
            </button>
          </div>
        `
        )
        .join('');
    } catch (err) {
      peopleListEl.innerHTML = `<p class="post-timestamp">${escapeHtml(err.message)}</p>`;
    }
  }

  // Handle Follow / Unfollow inside Discover People
  if (peopleListEl) {
    peopleListEl.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-follow-user]');
      if (!btn) return;
      const targetId = btn.getAttribute('data-follow-user');
      btn.disabled = true;

      try {
        const data = await apiRequest(`/users/${targetId}/follow`, {
          method: 'POST'
        });
        btn.textContent = data.isFollowing ? 'Following' : 'Follow';
        btn.classList.toggle('btn-secondary', data.isFollowing);
        btn.classList.toggle('btn-primary', !data.isFollowing);

        const railFollowingEl = document.getElementById('rail-following-count');
        if (railFollowingEl && data.currentUserFollowingCount !== undefined) {
          railFollowingEl.textContent = data.currentUserFollowingCount;
        }
        const cached = getCurrentUser();
        if (cached && data.currentUserFollowingCount !== undefined) {
          cached.followingCount = data.currentUserFollowingCount;
          setSession(getToken(), cached);
        }
        window.showToast(data.message, 'success');
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        btn.disabled = false;
      }
    });
  }

  // Search users with light debounce
  if (userSearchInput) {
    let timer;
    userSearchInput.addEventListener('input', (e) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        loadUsers(e.target.value.trim());
      }, 250);
    });
  }

  // Composer character counter & image preview
  if (contentInput && charCountEl) {
    contentInput.addEventListener('input', () => {
      charCountEl.textContent = `${contentInput.value.length} / 2000`;
    });
  }

  if (imageInput) {
    imageInput.addEventListener('change', () => {
      const file = imageInput.files[0];
      if (!file) {
        previewWrap.classList.add('hidden');
        return;
      }
      const validationError = validateImageFile(file);
      if (validationError) {
        imageInput.value = '';
        previewImg.src = '';
        previewWrap.classList.add('hidden');
        window.showToast(validationError, 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        previewImg.src = ev.target.result;
        previewWrap.classList.remove('hidden');
      };
      reader.readAsDataURL(file);
    });
  }

  if (removeImageBtn) {
    removeImageBtn.addEventListener('click', () => {
      imageInput.value = '';
      previewImg.src = '';
      previewWrap.classList.add('hidden');
    });
  }

  // Create Post submit
  if (postForm) {
    postForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const content = contentInput.value.trim();
      const file = imageInput.files[0];

      if (!content && !file) {
        window.showToast('Write something or attach an image first.', 'error');
        return;
      }

      const formData = new FormData();
      formData.append('content', content);
      if (file) {
        formData.append('image', file);
      }

      setButtonLoading(submitPostBtn, true, 'Posting...');
      try {
        const data = await apiRequest('/posts', {
          method: 'POST',
          body: formData
        });

        postsState.unshift(data.post);
        const emptyCard = feedListEl.querySelector('.empty-state');
        if (emptyCard) {
          emptyCard.remove();
        }
        const activeUser = getCurrentUser();
        const newCardHtml = window.PostsUI.renderPostCardHtml(
          data.post,
          activeUser ? activeUser._id : ''
        );
        feedListEl.insertAdjacentHTML('afterbegin', newCardHtml);

        postForm.reset();
        charCountEl.textContent = '0 / 2000';
        previewImg.src = '';
        previewWrap.classList.add('hidden');

        const railPostsEl = document.getElementById('rail-posts-count');
        if (railPostsEl) {
          const nextCount = Number(railPostsEl.textContent || 0) + 1;
          railPostsEl.textContent = nextCount;
          if (activeUser) {
            activeUser.postCount = nextCount;
            setSession(getToken(), activeUser);
          }
        }
        window.showToast('Post published!', 'success');
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        setButtonLoading(submitPostBtn, false);
      }
    });
  }

  // Attach shared post actions (like, delete, comment)
  window.PostsUI.attachPostInteractions(feedListEl, {
    onPostDeleted: (deletedId) => {
      postsState = postsState.filter((p) => p._id !== deletedId);
      const railPostsEl = document.getElementById('rail-posts-count');
      if (railPostsEl) {
        const nextCount = Math.max(0, Number(railPostsEl.textContent || 0) - 1);
        railPostsEl.textContent = nextCount;
        const activeUser = getCurrentUser();
        if (activeUser) {
          activeUser.postCount = nextCount;
          setSession(getToken(), activeUser);
        }
      }
    }
  });

  // Initial load
  const cachedUser = getCurrentUser();
  if (cachedUser) renderCurrentUserWidgets(cachedUser);
  syncCurrentUser();
  loadFeed();
  loadUsers();
})();
