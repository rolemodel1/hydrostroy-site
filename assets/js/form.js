/* Гидрострой — форма заявки.
   Если задан data-endpoint — отправка POST (JSON) на ваш бэкенд / Formspree / Telegram-бота.
   Если endpoint пуст — собираем письмо через mailto: на указанный e-mail.
   См. README: «Подключение отправки заявок». */
(function () {
  'use strict';

  document.querySelectorAll('form[data-request-form]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var endpoint = form.getAttribute('data-endpoint') || '';
    var mailto = form.getAttribute('data-mailto') || 'info@example.com';

    function setStatus(msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'form__status ' + (ok ? 'form__status--ok' : 'form__status--err');
      status.hidden = false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      // Нативная валидация браузера
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var data = {};
      new FormData(form).forEach(function (value, key) { data[key] = value; });

      // honeypot — антиспам
      if (data._hp) { setStatus('Заявка отправлена.', true); form.reset(); return; }

      var submitBtn = form.querySelector('[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      function done(ok, msg) {
        setStatus(msg, ok);
        if (submitBtn) submitBtn.disabled = false;
        if (ok) form.reset();
      }

      if (endpoint) {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(data)
        }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          done(true, 'Спасибо! Заявка отправлена. Мы свяжемся с вами в ближайшее время.');
        }).catch(function () {
          done(false, 'Не удалось отправить заявку. Позвоните нам или напишите на почту.');
        });
      } else {
        // Fallback: открываем почтовый клиент с заполненным письмом
        var subject = 'Заявка с сайта Гидрострой';
        var lines = Object.keys(data).map(function (k) { return k + ': ' + data[k]; });
        var body = lines.join('\n');
        window.location.href = 'mailto:' + mailto +
          '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
        done(true, 'Открываем почтовый клиент с заполненным письмом. Если ничего не произошло — напишите нам на ' + mailto + '.');
      }
    });
  });
})();
