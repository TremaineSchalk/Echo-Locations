const samplePosts = Array.isArray(window.echoLocationsPosts)
  ? window.echoLocationsPosts
  : [];

const storageKeys = {
  user: "echoLocationsUser",
  postReactions: "echoLocationsPostReactions",
  commentReactions: "echoLocationsCommentReactions",
  comments: "echoLocationsComments"
};

const seedComments = {
  "setenil-de-las-bodegas": [
    {
      id: "c1",
      author: "Mira",
      email: "mira@example.com",
      body: "The ordinary routines happening under that much stone are what make this place feel useful for fiction rather than just visually strange.",
      date: "April 20, 2026",
      pinned: true
    },
    {
      id: "c2",
      author: "Jon",
      email: "jon@example.com",
      body: "This instantly suggests a settlement that values defensibility and inherited local customs more than expansion.",
      date: "April 20, 2026",
      pinned: false
    }
  ]
};

function qs(selector) {
  return document.querySelector(selector);
}

function readJson(key, fallback) {
  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function getCommentsStore() {
  const stored = readJson(storageKeys.comments, null);
  if (stored) return stored;
  writeJson(storageKeys.comments, seedComments);
  return seedComments;
}

function getCurrentUser() {
  return readJson(storageKeys.user, null);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatTags(tags = []) {
  return tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join("");
}

function slugHref(slug) {
  return `post.html?slug=${encodeURIComponent(slug)}`;
}

function getPostBySlug(slug) {
  return samplePosts.find((post) => post.slug === slug) || samplePosts[0] || null;
}

function createCardMarkup(post, cardClass, linkLabel) {
  return `
    <article class="${cardClass}">
      <div class="card-visual" style="background-image:${post.image}"></div>
      <div class="card-meta">
        <span class="chip">${escapeHtml(post.date)}</span>
        <span class="chip">${escapeHtml(post.readTime)}</span>
      </div>
      <div class="card-body">
        <h3>${escapeHtml(post.title)}</h3>
        <p>${escapeHtml(post.excerpt)}</p>
        <ul class="tag-list">${formatTags(post.tags)}</ul>
      </div>
      <a class="section-link" href="${slugHref(post.slug)}">${linkLabel}</a>
    </article>
  `;
}

function getReactionStoreKey(targetType) {
  return targetType === "post"
    ? storageKeys.postReactions
    : storageKeys.commentReactions;
}

function renderUnavailableState(mount, title, message) {
  if (!mount) return;
  mount.innerHTML = `
    <article class="archive-card">
      <div class="card-body">
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
      </div>
    </article>
  `;
}

function renderFeaturedPosts() {
  const mount = qs("#featured-posts");
  if (!mount) return;

  if (!samplePosts.length) {
    renderUnavailableState(
      mount,
      "Archive unavailable",
      "No entries were loaded yet. Add at least one post to posts.js."
    );
    return;
  }

  mount.innerHTML = samplePosts
    .slice(0, 3)
    .map((post) => createCardMarkup(post, "feature-card", "Open entry"))
    .join("");
}

function renderArchive() {
  const mount = qs("#archive-grid");
  if (!mount) return;

  if (!samplePosts.length) {
    renderUnavailableState(
      mount,
      "Archive unavailable",
      "The content ledger is empty or could not be loaded."
    );
    return;
  }

  const search = qs("#archive-search");

  const draw = () => {
    const term = (search?.value || "").trim().toLowerCase();
    const filtered = samplePosts.filter((post) => {
      const haystack =
        `${post.title} ${post.excerpt} ${post.tags.join(" ")} ${post.subtitle}`.toLowerCase();
      return haystack.includes(term);
    });

    mount.innerHTML = filtered.length
      ? filtered
          .map((post) => createCardMarkup(post, "archive-card", "Read study"))
          .join("")
      : `
        <article class="archive-card">
          <div class="card-body">
            <h3>No matching entries</h3>
            <p>Try a broader term or a different mood word.</p>
          </div>
        </article>
      `;
  };

  search?.addEventListener("input", draw);
  draw();
}

function getReactionCount(slug, targetType, reactionType) {
  const store = readJson(getReactionStoreKey(targetType), {});
  const scoped = store[slug] || {};
  return Object.values(scoped).filter((value) => value === reactionType).length;
}

function toggleReaction(slug, targetId, targetType, reactionType) {
  const user = getCurrentUser();
  if (!user) {
    window.alert("Sign in first so the prototype can attach your reaction to a local user.");
    return;
  }

  const key = getReactionStoreKey(targetType);
  const store = readJson(key, {});
  const scoped = store[slug] || {};
  const reactionKey = `${targetId}:${user.email}`;
  scoped[reactionKey] = scoped[reactionKey] === reactionType ? null : reactionType;
  store[slug] = scoped;
  writeJson(key, store);
  renderPostPage();
}

function renderPostPage() {
  const mount = qs("#post-root");
  if (!mount) return;

  if (!samplePosts.length) {
    renderUnavailableState(
      mount,
      "Entry unavailable",
      "No posts were loaded. Check posts.js before opening a location page."
    );
    return;
  }

  const requestedSlug =
    new URLSearchParams(window.location.search).get("slug") || samplePosts[0].slug;
  const post = getPostBySlug(requestedSlug);
  if (!post) return;

  const slug = post.slug;
  if (requestedSlug !== slug) {
    window.history.replaceState({}, "", slugHref(slug));
  }

  const user = getCurrentUser();
  const commentsStore = getCommentsStore();
  const comments = [...(commentsStore[slug] || [])].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned)
  );
  const postLikes = getReactionCount(slug, "post", "like");
  const postDislikes = getReactionCount(slug, "post", "dislike");

  document.title = `${post.title} | Echo Locations`;

  mount.innerHTML = `
    <article class="entry-shell reveal">
      <section class="entry-head">
        <div class="entry-lead">
          <p class="eyebrow">Location Study</p>
          <h1>${escapeHtml(post.title)}</h1>
          <p class="lede">${escapeHtml(post.subtitle)}</p>
          <div class="entry-meta">
            <span class="chip">${escapeHtml(post.date)}</span>
            <span class="chip">${escapeHtml(post.readTime)}</span>
            <span class="chip">${comments.length} comments</span>
          </div>
          <ul class="tag-list">${formatTags(post.tags)}</ul>
          <div class="reaction-row">
            <button class="reaction-button" data-reaction-target="post" data-reaction-type="like" data-target-id="${slug}">
              <span>Like</span>
              <strong>${postLikes}</strong>
            </button>
            <button class="reaction-button" data-reaction-target="post" data-reaction-type="dislike" data-target-id="${slug}">
              <span>Dislike</span>
              <strong>${postDislikes}</strong>
            </button>
          </div>
        </div>
        <div class="entry-visual" style="background-image:${post.image}"></div>
      </section>

      <section class="entry-body-wrap">
        <article class="entry-article">
          <p class="section-label">Field Notes</p>
          <div class="entry-copy">
            ${post.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          </div>
        </article>
        <aside class="entry-sidebar">
          <div>
            <p class="section-label">Creative Use</p>
            <p>
              Read this location as more than reference material. Ask what kind of
              people it produces, what routines it protects, and what tension the
              terrain quietly enforces.
            </p>
          </div>
          <div>
            <p class="section-label">Archive Principle</p>
            <p>
              Accurate where possible, open to correction where needed, and always
              written to be more suggestive than a plain factual summary.
            </p>
          </div>
        </aside>
      </section>
    </article>

    <section class="comment-form-panel reveal">
      <div class="section-header">
        <div>
          <p class="section-label">Reader Annotations</p>
          <h2>Leave a correction, addition, or better interpretation.</h2>
        </div>
        <a class="section-link" href="signup.html">${
          user ? `Signed in as ${escapeHtml(user.name)}` : "Sign in to comment"
        }</a>
      </div>
      <form class="comment-form" id="comment-form">
        <label>
          <span>Your note</span>
          <textarea id="comment-body" name="commentBody" placeholder="What did this place make you think of?" ${
            user ? "" : "disabled"
          } required></textarea>
        </label>
        <div class="comment-actions">
          <button class="button button-primary" type="submit" ${user ? "" : "disabled"}>Add note</button>
        </div>
      </form>
    </section>

    <section class="comment-panel reveal">
      <div class="section-header">
        <div>
          <p class="section-label">Discussion</p>
          <h2>What other readers noticed</h2>
        </div>
        <span class="helper-text">${
          user?.isAdmin ? "Admin moderation is enabled in this prototype." : "Pinned notes rise to the top."
        }</span>
      </div>
      <div class="comment-stack">
        ${
          comments.length
            ? comments
                .map((comment) => {
                  const likeCount = getReactionCount(
                    slug,
                    "comment",
                    `like:${comment.id}`
                  );
                  const dislikeCount = getReactionCount(
                    slug,
                    "comment",
                    `dislike:${comment.id}`
                  );

                  return `
                    <article class="comment-card ${comment.pinned ? "pinned" : ""}">
                      <div class="comment-topline">
                        <div>
                          <strong>${escapeHtml(comment.author)}</strong>
                          <div class="comment-meta">
                            <span class="chip">${escapeHtml(comment.date)}</span>
                            ${comment.pinned ? `<span class="chip">Pinned</span>` : ""}
                          </div>
                        </div>
                      </div>
                      <p>${escapeHtml(comment.body)}</p>
                      <div class="comment-controls">
                        <div class="comment-actions">
                          <button class="mini-button" data-reaction-target="comment" data-reaction-type="like:${comment.id}" data-target-id="${comment.id}">
                            Like ${likeCount}
                          </button>
                          <button class="mini-button" data-reaction-target="comment" data-reaction-type="dislike:${comment.id}" data-target-id="${comment.id}">
                            Dislike ${dislikeCount}
                          </button>
                        </div>
                        ${
                          user?.isAdmin || user?.email === comment.email
                            ? `
                            <div class="comment-actions">
                              ${
                                user?.isAdmin
                                  ? `
                                <button class="mini-button" data-admin-action="pin" data-comment-id="${comment.id}">
                                  ${comment.pinned ? "Unpin" : "Pin"}
                                </button>
                              `
                                  : ""
                              }
                              <button class="mini-button icon-button" aria-label="Delete comment" title="Delete comment" data-admin-action="delete" data-comment-id="${comment.id}">
                                &#128465;
                              </button>
                            </div>
                          `
                            : ""
                        }
                      </div>
                    </article>
                  `;
                })
                .join("")
            : `
              <article class="comment-card">
                <p class="empty-state">No reader annotations yet. This entry is waiting for its first correction or creative angle.</p>
              </article>
            `
        }
      </div>
    </section>
  `;

  mount.querySelectorAll("[data-reaction-target]").forEach((button) => {
    button.addEventListener("click", () => {
      toggleReaction(
        slug,
        button.dataset.targetId,
        button.dataset.reactionTarget,
        button.dataset.reactionType
      );
    });
  });

  mount.querySelector("#comment-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!user) return;

    const textarea = qs("#comment-body");
    const value = textarea.value.trim();
    if (!value) return;

    const store = getCommentsStore();
    const current = store[slug] || [];
    current.unshift({
      id: `c${Date.now()}`,
      author: user.name,
      email: user.email,
      body: value,
      date: new Date().toLocaleDateString("en-ZA", {
        year: "numeric",
        month: "long",
        day: "numeric"
      }),
      pinned: false
    });
    store[slug] = current;
    writeJson(storageKeys.comments, store);
    textarea.value = "";
    renderPostPage();
  });

  mount.querySelectorAll("[data-admin-action]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!user) return;

      const action = button.dataset.adminAction;
      const commentId = button.dataset.commentId;
      const store = getCommentsStore();
      const current = [...(store[slug] || [])];
      const targetComment = current.find((comment) => comment.id === commentId);

      if (!targetComment) return;
      if (action === "pin" && !user.isAdmin) return;
      if (action === "delete" && !user.isAdmin && user.email !== targetComment.email) return;

      store[slug] = current
        .map((comment) =>
          comment.id === commentId && action === "pin"
            ? { ...comment, pinned: !comment.pinned }
            : comment
        )
        .filter((comment) => !(comment.id === commentId && action === "delete"));

      writeJson(storageKeys.comments, store);
      renderPostPage();
    });
  });
}

function renderSignupPage() {
  const form = qs("#demo-signup-form");
  if (!form) return;

  const status = qs("#auth-status");
  const signOut = qs("#sign-out-button");

  const draw = () => {
    const user = getCurrentUser();
    status.innerHTML = user
      ? `
        <div>
          <strong>${escapeHtml(user.name)}</strong>
          <div class="helper-text">${escapeHtml(user.email)}${user.isAdmin ? " • Admin mode" : ""}</div>
        </div>
      `
      : `
        <div>
          <strong>Not signed in</strong>
          <div class="helper-text">Use the local prototype form to unlock comments.</div>
        </div>
      `;
    signOut.classList.toggle("hidden", !user);
    form.classList.toggle("hidden", Boolean(user));
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = qs("#display-name").value.trim();
    const email = qs("#email").value.trim().toLowerCase();
    if (!name || !email) return;

    writeJson(storageKeys.user, {
      name,
      email,
      isAdmin: email.endsWith("@echolocations.admin")
    });
    draw();
  });

  signOut.addEventListener("click", () => {
    window.localStorage.removeItem(storageKeys.user);
    draw();
  });

  draw();
}

function init() {
  renderSignupPage();
  renderFeaturedPosts();
  renderArchive();
  renderPostPage();
}

init();
