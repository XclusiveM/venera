(() => {
  const form = document.getElementById('careerForm');
  const statusEl = document.getElementById('careerStatus');
  const copyBtn = document.getElementById('careerCopyBtn');
  const tgLink = document.getElementById('careerTgLink');
  const prepareBtn = document.getElementById('careerPrepareBtn');
  const draft = document.getElementById('careerDraft');
  const draftLabel = document.getElementById('careerDraftLabel');
  if (!form || !statusEl || !prepareBtn || !draft || !draftLabel) return;
  const fields = Object.fromEntries([...form.querySelectorAll('[name]')].map(e => [e.name, e]));

  let draftGeneration = 0;
  let copyAttempt = 0;

  function buildMessage() {
    const name = (fields.name?.value || '').trim();
    const role = (fields.role?.value || '').trim();
    const exp = (fields.experience?.value || '').trim();
    const portfolio = (fields.portfolio?.value || '').trim();
    const contact = (fields.contact?.value || '').trim();
    const note = (fields.note?.value || '').trim();
    return [
      'Здравствуйте! Отклик в команду студии «Венера»:',
      `Имя: ${name}`,
      `Направление: ${role}`,
      `Опыт: ${exp}`,
      `Портфолио: ${portfolio || 'пришлю в переписке'}`,
      `Контакт для связи: ${contact}`,
      note ? `Комментарий: ${note}` : ''
    ].filter(Boolean).join('\n');
  }

  prepareBtn.addEventListener('click', () => {
    const consent = fields.consent;
    if (!consent || !consent.checked) {
      statusEl.className = 'career-status is-error';
      statusEl.textContent = 'Отметьте согласие на обработку персональных данных, чтобы подготовить отклик.';
      consent?.focus();
      return;
    }
    const requiredText = [
      ['name', 'Укажите имя.'],
      ['experience', 'Укажите опыт работы.'],
      ['contact', 'Укажите телефон или имя пользователя в Telegram.']
    ];
    for (const [key, message] of requiredText) {
      const field = fields[key];
      if (!field || field.value.trim()) continue;
      statusEl.className = 'career-status is-error';
      statusEl.textContent = message;
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      return;
    }
    for (const field of Object.values(fields)) {
      if (!field.reportValidity()) return;
    }

    const msg = buildMessage();
    const generation = ++draftGeneration;
    statusEl.className = 'career-status is-ready';
    statusEl.textContent = 'Отклик готов. Скопируйте текст и вставьте его в чате Telegram. Сайт сам ничего не отправляет.';

    if (tgLink) {
      tgLink.hidden = false;
    }
    draft.value = msg;
    draftLabel.hidden = false;
    if (copyBtn) {
      copyBtn.hidden = false;
      copyBtn.textContent = 'Скопировать текст';
      copyBtn.onclick = async () => {
        const attempt = ++copyAttempt;
        let copied = false;
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(msg);
            copied = true;
          }
        } catch {}
        if (generation !== draftGeneration || attempt !== copyAttempt) return;
        if (!copied) {
          draft.focus();
          draft.select();
          draft.setSelectionRange(0, draft.value.length);
          try { copied = document.execCommand('copy'); } catch {}
        }
        statusEl.textContent = copied ? 'Текст скопирован. Вставьте его в Telegram.' : 'Текст выделен. Выберите «Скопировать», затем вставьте его в Telegram.';
      };
    }
  });
  form.addEventListener('input', event => {
    draftGeneration++;
    event.target.removeAttribute('aria-invalid');
    statusEl.className = 'career-status';
    statusEl.textContent = '';
    if (draftLabel.hidden) return;
    draft.value = '';
    draftLabel.hidden = true;
    if (tgLink) tgLink.hidden = true;
    if (copyBtn) {
      copyBtn.hidden = true;
      copyBtn.onclick = null;
    }
  });
  form.hidden = false;
  const fallback = document.getElementById('careerFallback');
  if (fallback) fallback.hidden = true;
})();
