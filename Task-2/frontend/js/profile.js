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
  window.AppNav.initNavigation('profile');

  const currentUser = getCurrentUser();
  const params = new URLSearchParams(window.location.search);
  const profileUserId = params.get('id') || (currentUser && currentUser._id);

  const profileHeaderEl = document.getElementById('profile-header-card');
  const profilePostsEl = document.getElementById('profile-posts');
  const postsHeadingEl = document.getElementById('profile-posts-heading');

  let profilePosts = [];
  let viewedUser = null;

  function renderProfileHeader(user) {
    const followersUrl = `/followers.html?id=${encodeURIComponent(user._id)}&tab=followers`;
    const followingUrl = `/followers.html?id=${encodeURIComponent(user._id)}&tab=following`;
    const joinedDate = new Date(user.createdAt).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric'
    });

    const actionHtml = user.isSelf
      ? `<a href="/edit-profile.html" class="btn btn-secondary">Edit Profile</a>`
      : `<button
          type="button"
          id="profile-follow-btn"
          class="btn ${user.isFollowing ? 'btn-secondary' : 'btn-primary'}"
        >
          ${user.isFollowing ? 'Unfollow' : 'Follow'}
        </button>`;

    profileHeaderEl.innerHTML = `
      <div class="profile-top">
        ${renderAvatarHtml(user, 'avatar-xl')}
        <div class="profile-info">
          <div class="profile-title-row">
            <div>
              <h1 class="profile-username">@${escapeHtml(user.username)}</h1>
              <div class="post-timestamp">Joined ${escapeHtml(joinedDate)}</div>
            </div>
            ${actionHtml}
          </div>

          <p class="profile-bio">${escapeHtml(user.bio || 'No bio yet.')}</p>

          <div class="profile-stats">
            <div class="stat-item">
              <span class="stat-value" id="profile-post-count">${user.postCount}</span>
              <span>Posts</span>
            </div>
            <a href="${followersUrl}" class="stat-item stat-link">
              <span class="stat-value" id="profile-followers-count">${user.followersCount}</span>
              <span>Followers</span>
            </a>
            <a href="${followingUrl}" class="stat-item stat-link">
              <span class="stat-value" id="profile-following-count">${user.followingCount}</span>
              <span>Following</span>
            </a>
          </div>
        </div>
      </div>
    `;

    const followBtn = document.getElementById('profile-follow-btn');
    if (followBtn) {
      followBtn.addEventListener('click', async () => {
        followBtn.disabled = true;
        try {
          const data = await apiRequest(`/users/${user._id}/follow`, {
            method: 'POST'
          });
          user.isFollowing = data.isFollowing;
          user.followersCount = data.followersCount;

          followBtn.textContent = data.isFollowing ? 'Unfollow' : 'Follow';
          followBtn.classList.toggle('btn-secondary', data.isFollowing);
          followBtn.classList.toggle('btn-primary', !data.isFollowing);

          const followersCountEl = document.getElementById('profile-followers-count');
          if (followersCountEl) {
            followersCountEl.textContent = data.followersCount;
          }
          window.showToast(data.message, 'success');
        } catch (err) {
          window.showToast(err.message, 'error');
        } finally {
          followBtn.disabled = false;
        }
      });
    }
  }

  async function loadProfile() {
    if (!profileUserId) {
      window.location.replace('/index.html');
      return;
    }

    try {
      const data = await apiRequest(`/users/${encodeURIComponent(profileUserId)}`);
      viewedUser = data.user;
      profilePosts = data.posts || [];

      document.title = `@${viewedUser.username} — Lumina`;
      renderProfileHeader(viewedUser);

      if (postsHeadingEl) {
        postsHeadingEl.textContent = viewedUser.isSelf
          ? 'Your Posts'
          : `Posts by @${viewedUser.username}`;
      }

      window.PostsUI.renderPostsList(profilePostsEl, profilePosts, {
        emptyMessage: viewedUser.isSelf
          ? "You haven't created any posts yet."
          : `@${viewedUser.username} hasn't posted anything yet.`
      });
    } catch (err) {
      profileHeaderEl.innerHTML = `
        <div class="empty-state">
          <p>${escapeHtml(err.message)}</p>
          <a href="/index.html" class="btn btn-primary" style="margin-top: 14px;">Back to Feed</a>
        </div>
      `;
      profilePostsEl.innerHTML = '';
      window.showToast(err.message, 'error');
    }
  }

  window.PostsUI.attachPostInteractions(profilePostsEl, {
    onPostDeleted: (deletedId) => {
      profilePosts = profilePosts.filter((p) => p._id !== deletedId);
      const countEl = document.getElementById('profile-post-count');
      if (countEl) {
        countEl.textContent = profilePosts.length;
      }
      if (viewedUser && viewedUser.isSelf) {
        const activeUser = getCurrentUser();
        if (activeUser) {
          activeUser.postCount = profilePosts.length;
          setSession(getToken(), activeUser);
        }
      }
    }
  });

  loadProfile();
})();
