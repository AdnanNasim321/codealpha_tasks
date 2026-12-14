(function () {
  const {
    requireAuth,
    getCurrentUser,
    setSession,
    getToken,
    apiRequest,
    escapeHtml,
    renderAvatarHtml
  } = window.AppAPI;

  if (!requireAuth()) return;
  window.AppNav.initNavigation('followers');

  const currentUser = getCurrentUser();
  const params = new URLSearchParams(window.location.search);
  const targetUserId = params.get('id') || (currentUser && currentUser._id);
  let activeTab = params.get('tab') === 'following' ? 'following' : 'followers';

  const ownerTitleEl = document.getElementById('network-owner-title');
  const backProfileLink = document.getElementById('back-to-profile');
  const tabFollowersBtn = document.getElementById('tab-followers');
  const tabFollowingBtn = document.getElementById('tab-following');
  const followersCountBadge = document.getElementById('tab-followers-count');
  const followingCountBadge = document.getElementById('tab-following-count');
  const listContainer = document.getElementById('network-users-list');

  function setTabUI(tab) {
    activeTab = tab;
    tabFollowersBtn.classList.toggle('active', tab === 'followers');
    tabFollowingBtn.classList.toggle('active', tab === 'following');

    const url = new URL(window.location.href);
    url.searchParams.set('id', targetUserId);
    url.searchParams.set('tab', tab);
    window.history.replaceState({}, '', url.toString());
  }

  function renderUserList(users) {
    if (!users || users.length === 0) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <p>${
            activeTab === 'followers'
              ? 'No followers yet.'
              : 'Not following anyone yet.'
          }</p>
        </div>
      `;
      return;
    }

    listContainer.innerHTML = `
      <div class="user-list">
        ${users
          .map((u) => {
            const profileHref = `/profile.html?id=${encodeURIComponent(u._id)}`;
            return `
              <div class="user-row" style="padding: 10px 4px; border-bottom: 1px solid var(--border-color);">
                <a href="${profileHref}" class="user-row-info">
                  ${renderAvatarHtml(u, 'avatar-md')}
                  <div class="user-row-text">
                    <span class="user-row-name">@${escapeHtml(u.username)}</span>
                    <div class="user-row-bio">${escapeHtml(u.bio || 'No bio yet')}</div>
                  </div>
                </a>
                ${
                  u.isSelf
                    ? `<span class="post-timestamp">You</span>`
                    : `<button
                        type="button"
                        class="btn btn-sm ${u.isFollowing ? 'btn-secondary' : 'btn-primary'}"
                        data-follow-toggle="${escapeHtml(u._id)}"
                      >
                        ${u.isFollowing ? 'Following' : 'Follow'}
                      </button>`
                }
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  async function loadTabData(tab) {
    setTabUI(tab);
    listContainer.innerHTML = `
      <div class="loading-state">
        <div class="spinner"></div>
        <p>Loading ${tab}...</p>
      </div>
    `;

    try {
      const data = await apiRequest(
        `/users/${encodeURIComponent(targetUserId)}/${tab}`
      );
      const owner = data.owner;

      if (ownerTitleEl) {
        ownerTitleEl.textContent = `@${owner.username}'s Network`;
      }
      if (backProfileLink) {
        backProfileLink.href = `/profile.html?id=${encodeURIComponent(owner._id)}`;
      }
      if (followersCountBadge) {
        followersCountBadge.textContent = owner.followersCount;
      }
      if (followingCountBadge) {
        followingCountBadge.textContent = owner.followingCount;
      }

      renderUserList(data.users || []);
    } catch (err) {
      listContainer.innerHTML = `
        <div class="empty-state">
          <p>${escapeHtml(err.message)}</p>
        </div>
      `;
      window.showToast(err.message, 'error');
    }
  }

  tabFollowersBtn.addEventListener('click', () => loadTabData('followers'));
  tabFollowingBtn.addEventListener('click', () => loadTabData('following'));

  listContainer.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-follow-toggle]');
    if (!btn) return;
    const userId = btn.getAttribute('data-follow-toggle');
    btn.disabled = true;

    try {
      const data = await apiRequest(`/users/${userId}/follow`, {
        method: 'POST'
      });

      btn.textContent = data.isFollowing ? 'Following' : 'Follow';
      btn.classList.toggle('btn-secondary', data.isFollowing);
      btn.classList.toggle('btn-primary', !data.isFollowing);

      // If viewing our own following tab, update following count badge dynamically
      if (currentUser && targetUserId === currentUser._id && followingCountBadge) {
        followingCountBadge.textContent = data.currentUserFollowingCount;
      }
      if (currentUser && data.currentUserFollowingCount !== undefined) {
        currentUser.followingCount = data.currentUserFollowingCount;
        setSession(getToken(), currentUser);
      }
      window.showToast(data.message, 'success');
    } catch (err) {
      window.showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });

  loadTabData(activeTab);
})();
