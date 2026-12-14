(function () {
  function initNavigation(activePage) {
    const user = window.AppAPI.getCurrentUser();
    if (!user) return;

    const sidebarMount = document.getElementById('app-sidebar');
    const mobileHeaderMount = document.getElementById('mobile-header');
    const mobileNavMount = document.getElementById('mobile-bottom-nav');

    const profileHref = `/profile.html?id=${encodeURIComponent(user._id)}`;
    const followersHref = `/followers.html?id=${encodeURIComponent(user._id)}&tab=followers`;
    const themeLabel =
      document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'Light Mode'
        : 'Dark Mode';

    if (sidebarMount) {
      sidebarMount.innerHTML = `
        <a href="/index.html" class="brand-logo">
          <span class="brand-icon">L</span>
          <span class="brand-text">Lumina</span>
        </a>

        <nav class="sidebar-nav" aria-label="Primary navigation">
          <a href="/index.html" class="nav-item ${activePage === 'feed' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            <span>Home Feed</span>
          </a>
          <a href="${profileHref}" class="nav-item ${activePage === 'profile' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span>Profile</span>
          </a>
          <a href="/edit-profile.html" class="nav-item ${activePage === 'edit-profile' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            <span>Edit Profile</span>
          </a>
          <a href="${followersHref}" class="nav-item ${activePage === 'followers' ? 'active' : ''}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
            <span>Network</span>
          </a>
          <button type="button" class="nav-item" data-theme-toggle>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
            <span data-theme-label>${themeLabel}</span>
          </button>
          <button type="button" class="nav-item danger" data-logout-btn>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Logout</span>
          </button>
        </nav>

        <div class="sidebar-footer">
          <a href="${profileHref}" class="sidebar-user">
            ${window.AppAPI.renderAvatarHtml(user, 'avatar-sm')}
            <div class="sidebar-user-meta">
              <div class="sidebar-user-name">@${window.AppAPI.escapeHtml(user.username)}</div>
              <div class="sidebar-user-sub">View profile</div>
            </div>
          </a>
        </div>
      `;
    }

    if (mobileHeaderMount) {
      mobileHeaderMount.innerHTML = `
        <a href="/index.html" class="brand-logo">
          <span class="brand-icon">L</span>
          <span class="brand-text">Lumina</span>
        </a>
        <div class="mobile-header-actions">
          <button type="button" class="btn btn-icon" data-theme-toggle title="Toggle theme" aria-label="Toggle theme">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
          </button>
          <button type="button" class="btn btn-icon" data-logout-btn title="Logout" aria-label="Logout">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          </button>
        </div>
      `;
    }

    if (mobileNavMount) {
      mobileNavMount.innerHTML = `
        <a href="/index.html" class="mobile-nav-link ${activePage === 'feed' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
          <span>Home</span>
        </a>
        <a href="${followersHref}" class="mobile-nav-link ${activePage === 'followers' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span>Network</span>
        </a>
        <a href="/edit-profile.html" class="mobile-nav-link ${activePage === 'edit-profile' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          <span>Edit</span>
        </a>
        <a href="${profileHref}" class="mobile-nav-link ${activePage === 'profile' ? 'active' : ''}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>Profile</span>
        </a>
      `;
    }

    document.querySelectorAll('[data-logout-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.AppAPI.clearSession();
        window.showToast('Logged out successfully.', 'success');
        setTimeout(() => {
          window.location.replace('/login.html');
        }, 300);
      });
    });
  }

  function refreshUserCard(user) {
    if (!user) return;
    const footerLink = document.querySelector('.sidebar-footer .sidebar-user');
    if (!footerLink) return;
    footerLink.href = `/profile.html?id=${encodeURIComponent(user._id)}`;
    footerLink.innerHTML = `
      ${window.AppAPI.renderAvatarHtml(user, 'avatar-sm')}
      <div class="sidebar-user-meta">
        <div class="sidebar-user-name">@${window.AppAPI.escapeHtml(user.username)}</div>
        <div class="sidebar-user-sub">View profile</div>
      </div>
    `;
  }

  window.AppNav = { initNavigation, refreshUserCard };
})();
