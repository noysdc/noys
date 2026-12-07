---
layout: main
title: ارتباط با NOYS
permalink: /contact/
description: پیشنهاد موضوع مستند، گزارش اشکال مقاله، ارسال اطلاعات و سرنخ، درخواست همکاری و ارتباط با مدیریت NOYS
hide-newsletter: true
---

<section class="noys-contact" dir="rtl" aria-labelledby="noys-contact-title">
  <header class="noys-contact-head">
    <span class="noys-contact-eyebrow">NOYS · ارتباط مستقیم</span>
    <h1 id="noys-contact-title">هر چیزی که به یک روایت بهتر کمک می‌کند</h1>
    <p>موضوعی برای مستند داری؟ ایرادی در مقاله دیدی؟ اطلاعاتی درباره یک پرونده می‌دانی یا می‌خواهی همکاری کنی؟ از فرم مربوط استفاده کن. پیام‌ها مستقیم به تیم NOYS می‌رسند.</p>
  </header>

  <form class="noys-contact-form" data-contact-form>
    <div class="noys-contact-grid">
      <label>نوع درخواست
        <select name="request_type" id="contactType" required>
          <option value="topic_suggestion">پیشنهاد موضوع مستند</option>
          <option value="article_error">گزارش اشکال مقاله</option>
          <option value="documentary_tip">ارسال اطلاعات و سرنخ</option>
          <option value="collaboration">درخواست همکاری</option>
          <option value="general_contact">ارتباط با مدیریت</option>
        </select>
      </label>
      <label>موضوع
        <select name="topic" id="contactTopic" required></select>
      </label>
    </div>

    <div class="noys-contact-grid">
      <label>نام
        <input name="name" maxlength="80" autocomplete="name" required>
      </label>
      <label>ایمیل
        <input name="email" type="email" maxlength="160" autocomplete="email" placeholder="name@example.com">
      </label>
      <label>آیدی تلگرام
        <input name="telegram" maxlength="80" placeholder="@username">
      </label>
      <label data-only="topic_suggestion,documentary_tip,general_contact">عنوان یا نام پرونده
        <input name="subject" maxlength="180" placeholder="عنوان کوتاه درخواست">
      </label>
      <label data-only="article_error" hidden>مسیر مقاله
        <input name="page_path" maxlength="500" placeholder="/article-slug/">
      </label>
      <label data-only="article_error,documentary_tip" hidden>لینک منبع یا مدرک
        <input name="evidence_url" type="url" maxlength="500" placeholder="https://">
      </label>
      <label data-only="documentary_tip" hidden>نوع منبع
        <input name="source_kind" maxlength="80" placeholder="گزارش، سند، مصاحبه، تجربه شخصی و...">
      </label>
      <label data-only="collaboration" hidden>زمینه همکاری
        <input name="collaboration_role" maxlength="100" placeholder="پژوهش، ترجمه، نویسندگی، صدا، تصویر و...">
      </label>
      <label data-only="collaboration" hidden>لینک نمونه‌کار یا رزومه
        <input name="portfolio_url" type="url" maxlength="500" placeholder="https://">
      </label>
    </div>

    <label class="message-label" id="messageLabel">توضیحات
      <textarea name="message" rows="6" maxlength="3000" required placeholder="جزئیات درخواستت را بنویس..."></textarea>
    </label>
    <div class="noys-contact-trap" aria-hidden="true"><input name="website" tabindex="-1" autocomplete="off"></div>
    <div class="noys-contact-submit">
      <button type="submit">ارسال درخواست</button>
      <p class="noys-contact-status" role="status" aria-live="polite"></p>
    </div>
    <p class="noys-contact-footnote">برای دریافت پاسخ، دست‌کم یکی از راه‌های ارتباطی ایمیل یا آیدی تلگرام را وارد کن. ارسال اطلاعات تماس به‌معنای عضویت در خبرنامه نیست.</p>
  </form>
</section>

<style>
.noys-contact{--nc-line:rgba(128,128,128,.22);--nc-panel:rgba(128,128,128,.055);max-width:920px;margin:24px auto 50px;padding:clamp(16px,3vw,30px);color:inherit}
.noys-contact-head{max-width:760px;margin:0 auto 28px;text-align:center}
.noys-contact-eyebrow{color:#b7a900;font-size:.82rem;font-weight:800;letter-spacing:.08em}
.noys-contact-head h1{margin:8px 0 12px;font-size:clamp(1.5rem,4vw,2.25rem);font-weight:850}
.noys-contact-head p,.noys-contact-footnote{color:var(--text-muted,#858b92);line-height:2}
.noys-contact-form{display:grid;gap:16px;padding:clamp(18px,3vw,28px);border:1px solid var(--nc-line);border-radius:24px;background:var(--nc-panel);box-shadow:inset 0 1px 0 rgba(255,255,255,.12);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}
.noys-contact-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.noys-contact-form label{display:grid;gap:7px;font-size:.88rem;font-weight:700}
.noys-contact-form input,.noys-contact-form textarea,.noys-contact-form select{width:100%;min-width:0;padding:12px 13px;border:1px solid var(--nc-line);border-radius:12px;background:rgba(128,128,128,.07);color:inherit;font:inherit;outline:none}
.noys-contact-form select option{color:#151515}
.noys-contact-form input:focus,.noys-contact-form textarea:focus,.noys-contact-form select:focus{border-color:rgba(190,175,0,.65);box-shadow:0 0 0 3px rgba(190,175,0,.09)}
.noys-contact-form textarea{resize:vertical;min-height:140px}
.noys-contact-submit{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.noys-contact-form button{padding:10px 22px;border:1px solid rgba(190,175,0,.5);border-radius:999px;background:rgba(190,175,0,.12);color:inherit;font:inherit;font-weight:800;cursor:pointer}
.noys-contact-form button:disabled{opacity:.55;cursor:wait}
.noys-contact-status{min-height:1.5em;margin:0;font-size:.83rem;color:var(--text-muted,#858b92)}
.noys-contact-trap{position:absolute!important;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.noys-contact-footnote{margin:0;font-size:.82rem;text-align:center}
[hidden]{display:none!important}
@media(max-width:650px){.noys-contact-grid{grid-template-columns:1fr}.noys-contact{padding:12px}}
</style>

<script>
(() => {
  const endpoint = 'https://noysdc-ir-core.younes-shojaei.workers.dev/api/v1/contact';
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const type = form.querySelector('#contactType');
  const topic = form.querySelector('#contactTopic');
  const requestedType = new URLSearchParams(window.location.search).get('request');
  if (requestedType === 'topic_suggestion' || requestedType === 'general_contact') {
    type.value = requestedType;
  }
  const messageLabel = form.querySelector('#messageLabel');
  const messageInput = form.querySelector('[name="message"]');
  const topicOptions = {
    topic_suggestion: ['کسب‌وکارهای سایه','کلاهبرداری و فریب','بازار سیاه و قاچاق','پرونده‌های واقعی','شخصیت‌ها و ماجراهای تاریخی','سایر'],
    article_error: ['اطلاعات نادرست','اشتباه تاریخی یا زمانی','نام یا آمار نادرست','لینک خراب یا منبع نامعتبر','نکته تکمیلی','سایر'],
    documentary_tip: ['معرفی منبع و گزارش','سند و مدرک','شاهد یا تجربه مستقیم','اطلاعات تکمیلی یک پرونده','معرفی پرونده تازه','سایر'],
    collaboration: ['پژوهش و راستی‌آزمایی','ترجمه و ویرایش','نویسندگی و روایت','صدا و تدوین','تصویر و تولید سه‌بعدی','همکاری رسانه‌ای','سایر'],
    general_contact: ['انتقاد و پیشنهاد','مشکل فنی سایت','تبلیغات و حمایت','رسانه و روابط عمومی','سایر']
  };
  const copy = {
    topic_suggestion: ['عنوان یا نام پرونده','چرا این موضوع ارزش مستند شدن دارد؟','درباره پرونده، افراد یا منابعی که می‌شناسی بنویس...'],
    article_error: ['گزارش دقیق اشکال','چه بخشی نیاز به اصلاح دارد؟','اشکال را توضیح بده و اگر منبعی داری لینک آن را اضافه کن...'],
    documentary_tip: ['عنوان یا نام پرونده','چه اطلاعاتی می‌توانی در اختیارمان بگذاری؟','منبع، سند، تجربه یا سرنخی را که داری با جزئیات توضیح بده...'],
    collaboration: ['معرفی کوتاه','چه نوع همکاری‌ای پیشنهاد می‌کنی؟','از تجربه، توانایی‌ها و شکل همکاری پیشنهادی‌ات بگو...'],
    general_contact: ['موضوع پیام','متن پیام','پیامت برای مدیریت NOYS را بنویس...']
  };
  function updateForm() {
    const selected = type.value;
    topic.replaceChildren(...topicOptions[selected].map(value => {
      const option = document.createElement('option'); option.value = value; option.textContent = value; return option;
    }));
    form.querySelectorAll('[data-only]').forEach(field => {
      const visible = field.dataset.only.split(',').includes(selected);
      field.hidden = !visible;
      field.querySelectorAll('input,select,textarea').forEach(input => { input.disabled = !visible; });
    });
    const [subjectLabel, label, placeholder] = copy[selected];
    const subject = form.querySelector('[name="subject"]');
    if (subject) subject.closest('label').firstChild.textContent = subjectLabel;
    messageLabel.firstChild.textContent = label;
    messageInput.placeholder = placeholder;
    const page = form.querySelector('[name="page_path"]');
    if (page) page.required = selected === 'article_error';
  }
  type.addEventListener('change', updateForm);
  updateForm();

  const contactNavLinks = document.querySelectorAll('[data-contact-nav]');
  if (contactNavLinks.length) {
    contactNavLinks.forEach(link => link.classList.toggle(
      'is-active',
      link.dataset.contactNav === (requestedType === 'topic_suggestion' ? 'suggestion' : 'message')
    ));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector('.noys-contact-status');
    const values = new FormData(form);
    if (!String(values.get('email') || '').trim() && !String(values.get('telegram') || '').trim()) {
      status.textContent = 'لطفاً ایمیل یا آیدی تلگرام را وارد کن.';
      return;
    }
    button.disabled = true;
    status.textContent = 'در حال ارسال…';
    const payload = Object.fromEntries(values.entries());
    try {
      const response = await fetch(endpoint, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'ارسال درخواست انجام نشد.');
      form.reset();
      updateForm();
      status.textContent = data.message || 'درخواست دریافت شد.';
    } catch (error) {
      status.textContent = error.message || 'ارتباط با سامانه برقرار نشد. دوباره تلاش کن.';
    } finally { button.disabled = false; }
  });
})();
</script>
