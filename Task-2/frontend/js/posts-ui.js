(function () {
  const {
    apiRequest,
    escapeHtml,
    formatTimeAgo,
    renderAvatarHtml,
    getCurrentUser
  } = window.AppAPI;

  function renderCommentHtml(comment, currentUserId) {
    const author = comment.user || { username: 'Unknown' };
    const isOwner = author._id && author._id === currentUserId;
    const authorUrl = author._id
      ? `/profile.html?id=${encodeURIComponent(author._id)}`
      : '#';

    return `
      <div class="comment-item" data-comment-id="${escapeHtml(comment._id)}">
        <div class="comment-main">
          <a href="${authorUrl}">
            ${renderAvatarHtml(author, 'avatar-sm')}
          </a>
          <div class="comment-body">
            <div class="comment-meta">
              <a href="${authorUrl}" class="comment-author">@${escapeHtml(author.username)}</a>
              <span class="comment-time" title="${escapeHtml(new Date(comment.createdAt).toLocaleString())}">
                ${escapeHtml(formatTimeAgo(comment.createdAt))}
              </span>
            </div>
            <div class="comment-text">${escapeHtml(comment.text)}</div>
          </div>
        </div>
        ${
          isOwner
            ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-delete-comment="${escapeHtml(comment._id)}" title="Delete comment" aria-label="Delete comment">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
              </button>`
            : ''
        }
      </div>
    `;
  }

  function renderPostCardHtml(post, currentUserId) {
    const author = post.user || { username: 'Unknown' };
    const isOwner = author._id && author._id === currentUserId;
    const authorUrl = author._id
      ? `/profile.html?id=${encodeURIComponent(author._id)}`
      : '#';
    const commentsHtml = (post.comments || [])
      .map((c) => renderCommentHtml(c, currentUserId))
      .join('');

    return `
      <article class="card post-card" data-post-id="${escapeHtml(post._id)}">
        <div class="post-header">
          <div class="post-author">
            <a href="${authorUrl}">
              ${renderAvatarHtml(author, 'avatar-md')}
            </a>
            <div class="post-author-info">
              <a href="${authorUrl}" class="post-author-name">@${escapeHtml(author.username)}</a>
              <div class="post-timestamp" title="${escapeHtml(new Date(post.createdAt).toLocaleString())}">
                ${escapeHtml(formatTimeAgo(post.createdAt))}
              </div>
            </div>
          </div>
          ${
            isOwner
              ? `<button type="button" class="btn btn-danger-ghost btn-sm" data-delete-post="${escapeHtml(post._id)}" title="Delete post">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
                  <span>Delete</span>
                </button>`
              : ''
          }
        </div>

        <div class="post-body">
          ${post.content ? `<p class="post-content">${escapeHtml(post.content)}</p>` : ''}
          ${
            post.image
              ? `<div class="post-image-wrap">
                  <img src="${escapeHtml(post.image)}" alt="Post image by @${escapeHtml(author.username)}" class="post-image" loading="lazy" />
                </div>`
              : ''
          }
        </div>

        <div class="post-actions">
          <button type="button" class="action-btn ${post.isLiked ? 'liked' : ''}" data-like-btn="${escapeHtml(post._id)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
            <span data-like-count="${escapeHtml(post._id)}">${post.likesCount}</span>
            <span>${post.likesCount === 1 ? 'Like' : 'Likes'}</span>
          </button>

          <button type="button" class="action-btn" data-focus-comment="${escapeHtml(post._id)}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <span data-comment-count="${escapeHtml(post._id)}">${post.commentsCount}</span>
            <span>Comments</span>
          </button>
        </div>

        <div class="comments-section">
          <div class="comments-list" data-comments-list="${escapeHtml(post._id)}">
            ${commentsHtml}
          </div>
          <form class="comment-form" data-comment-form="${escapeHtml(post._id)}">
            <input
              type="text"
              class="comment-input"
              placeholder="Write a comment..."
              maxlength="500"
              required
            />
            <button type="submit" class="btn btn-secondary btn-sm">Reply</button>
          </form>
        </div>
      </article>
    `;
  }

  function renderPostsList(container, posts, options = {}) {
    const currentUser = getCurrentUser();
    const currentUserId = currentUser ? currentUser._id : '';

    if (!posts || posts.length === 0) {
      container.innerHTML = `
        <div class="card empty-state">
          <p>${escapeHtml(options.emptyMessage || 'No posts yet. Be the first to share something!')}</p>
        </div>
      `;
      return;
    }

    container.innerHTML = posts
      .map((post) => renderPostCardHtml(post, currentUserId))
      .join('');
  }

  function attachPostInteractions(container, callbacks = {}) {
    container.addEventListener('click', async (e) => {
      // Like / Unlike toggle
      const likeBtn = e.target.closest('[data-like-btn]');
      if (likeBtn) {
        const postId = likeBtn.getAttribute('data-like-btn');
        likeBtn.disabled = true;
        try {
          const data = await apiRequest(`/posts/${postId}/like`, { method: 'POST' });
          likeBtn.classList.toggle('liked', data.isLiked);
          const countEl = likeBtn.querySelector(`[data-like-count="${postId}"]`);
          const labelEl = likeBtn.querySelector('span:last-child');
          if (countEl) countEl.textContent = data.likesCount;
          if (labelEl) labelEl.textContent = data.likesCount === 1 ? 'Like' : 'Likes';
        } catch (err) {
          window.showToast(err.message, 'error');
        } finally {
          likeBtn.disabled = false;
        }
        return;
      }

      // Focus comment input
      const focusCommentBtn = e.target.closest('[data-focus-comment]');
      if (focusCommentBtn) {
        const postId = focusCommentBtn.getAttribute('data-focus-comment');
        const form = container.querySelector(`[data-comment-form="${postId}"]`);
        const input = form && form.querySelector('.comment-input');
        if (input) input.focus();
        return;
      }

      // Delete post
      const deletePostBtn = e.target.closest('[data-delete-post]');
      if (deletePostBtn) {
        const postId = deletePostBtn.getAttribute('data-delete-post');
        if (!window.confirm('Delete this post permanently?')) return;

        deletePostBtn.disabled = true;
        try {
          await apiRequest(`/posts/${postId}`, { method: 'DELETE' });
          const card = container.querySelector(`[data-post-id="${postId}"]`);
          if (card) card.remove();
          window.showToast('Post deleted.', 'success');
          if (typeof callbacks.onPostDeleted === 'function') {
            callbacks.onPostDeleted(postId);
          }
          if (!container.querySelector('.post-card')) {
            renderPostsList(container, [], callbacks);
          }
        } catch (err) {
          deletePostBtn.disabled = false;
          window.showToast(err.message, 'error');
        }
        return;
      }

      // Delete comment
      const deleteCommentBtn = e.target.closest('[data-delete-comment]');
      if (deleteCommentBtn) {
        const commentId = deleteCommentBtn.getAttribute('data-delete-comment');
        deleteCommentBtn.disabled = true;
        try {
          await apiRequest(`/comments/${commentId}`, { method: 'DELETE' });
          const commentEl = container.querySelector(`[data-comment-id="${commentId}"]`);
          const postCard = commentEl && commentEl.closest('.post-card');
          const postId = postCard && postCard.getAttribute('data-post-id');
          if (commentEl) commentEl.remove();

          if (postId) {
            const listEl = postCard.querySelector(`[data-comments-list="${postId}"]`);
            const countEl = postCard.querySelector(`[data-comment-count="${postId}"]`);
            if (countEl && listEl) {
              countEl.textContent = listEl.querySelectorAll('.comment-item').length;
            }
          }
          window.showToast('Comment deleted.', 'success');
        } catch (err) {
          deleteCommentBtn.disabled = false;
          window.showToast(err.message, 'error');
        }
      }
    });

    // Submit new comment
    container.addEventListener('submit', async (e) => {
      const form = e.target.closest('[data-comment-form]');
      if (!form) return;
      e.preventDefault();

      const postId = form.getAttribute('data-comment-form');
      const input = form.querySelector('.comment-input');
      const submitBtn = form.querySelector('button[type="submit"]');
      const text = input.value.trim();

      if (!text) {
        window.showToast('Comment cannot be empty.', 'error');
        return;
      }

      const activeUser = getCurrentUser();
      const activeUserId = activeUser ? activeUser._id : '';

      submitBtn.disabled = true;
      try {
        const data = await apiRequest(`/posts/${postId}/comments`, {
          method: 'POST',
          body: JSON.stringify({ text })
        });
        const listEl = container.querySelector(`[data-comments-list="${postId}"]`);
        const countEl = container.querySelector(`[data-comment-count="${postId}"]`);

        if (listEl) {
          listEl.insertAdjacentHTML(
            'beforeend',
            renderCommentHtml(data.comment, activeUserId)
          );
          if (countEl) {
            countEl.textContent = listEl.querySelectorAll('.comment-item').length;
          }
        }
        input.value = '';
        window.showToast('Comment added.', 'success');
      } catch (err) {
        window.showToast(err.message, 'error');
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  window.PostsUI = {
    renderPostCardHtml,
    renderPostsList,
    attachPostInteractions
  };
})();
