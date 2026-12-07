(() => {
  const root = document.getElementById('noys-comments');
  if (!root) return;
  const pagePath = root.dataset.pagePath || location.pathname;
  const list = document.getElementById('noys-comments-list');
  const form = document.getElementById('noys-comments-form');
  const feedback = document.getElementById('noys-comments-feedback');
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const date = value => new Date(Number(value) * 1000).toLocaleDateString('fa-IR');
  async function load() {
    try {
      const response = await fetch('https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/comments?page=' + encodeURIComponent(pagePath), {cache:'no-store'});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'دریافت دیدگاه‌ها ممکن نشد.');
      list.innerHTML = (data.comments || []).map(comment =>
        '<article class="noys-comment"><div class="noys-comment-meta"><strong>' + escapeHtml(comment.author_name) + '</strong><time>' + date(comment.created_at) + '</time></div><p>' + escapeHtml(comment.body) + '</p>' + (comment.admin_reply ? '<div class="noys-comment-reply"><strong>پاسخ نویز</strong><p>' + escapeHtml(comment.admin_reply) + '</p></div>' : '') + '</article>'
      ).join('') || '<p class="noys-comments-muted">هنوز دیدگاهی برای این مقاله ثبت نشده است.</p>';
    } catch (_) {
      list.innerHTML = '<p class="noys-comments-muted">در حال حاضر دریافت دیدگاه‌ها ممکن نیست.</p>';
    }
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    feedback.textContent = 'در حال ارسال…';
    const values = new FormData(form);
    try {
      const response = await fetch('https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/comments', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({page_path:pagePath,author_name:values.get('author_name'),body:values.get('body'),website:values.get('website')})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'ارسال دیدگاه ممکن نشد.');
      form.reset();
      feedback.textContent = data.message || 'دیدگاه ثبت شد و پس از بررسی نمایش داده می‌شود.';
    } catch (error) {
      feedback.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
  load();
})();
