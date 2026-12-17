(function () {
  var scrollTimer = null;
  var floaterSelector = '.cmp-ctafloater, .floating-widget, .floating-actions, .sticky-cta, .cmp-floating-widget, [class*="sticky-right"], [class*="ctafloater"]';

  function setFloaterScrolling(hidden) {
    document.querySelectorAll(floaterSelector).forEach(function (el) {
      if (hidden) {
        el.classList.add('ez-scroll-hidden');
        el.classList.add('is-scrolling');
      } else {
        el.classList.remove('ez-scroll-hidden');
        el.classList.remove('is-scrolling');
      }
    });
  }

  function onAnyScroll() {
    setFloaterScrolling(true);
    if (scrollTimer) {
      window.clearTimeout(scrollTimer);
    }
    scrollTimer = window.setTimeout(function () {
      setFloaterScrolling(false);
    }, 220);
  }

  document.addEventListener('scroll', onAnyScroll, { passive: true, capture: true });
  window.addEventListener('scroll', onAnyScroll, { passive: true });
  document.addEventListener('wheel', onAnyScroll, { passive: true, capture: true });
  document.addEventListener('touchmove', onAnyScroll, { passive: true, capture: true });

  function getTabLabel(form) {
    var panel = form.closest('[role="tabpanel"], .cmp-tabs__tabpanel');
    if (panel) {
      var labelledBy = panel.getAttribute('aria-labelledby');
      if (labelledBy) {
        var tabEl = document.getElementById(labelledBy);
        if (tabEl && tabEl.textContent) {
          var txt = tabEl.textContent.trim();
          if (txt) return txt;
        }
      }
      var rawId = panel.getAttribute('data-id') || panel.id || '';
      if (rawId) return rawId.replace(/-tabpanel-\d+$/i, '').replace(/[-_]+/g, ' ').trim();
    }
    return 'contact_tab';
  }

  function collectFormFields(form) {
    var fields = {};
    new FormData(form).forEach(function (val, key) {
      if (typeof val === 'string' && key) {
        fields[key] = val;
      }
    });

    if (Object.keys(fields).length === 0) {
      var idx = 1;
      form.querySelectorAll('input, select, textarea').forEach(function (el) {
        var type = (el.getAttribute('type') || '').toLowerCase();
        if (type === 'submit' || type === 'button' || type === 'reset' || type === 'hidden') return;
        var key = el.getAttribute('name') || el.getAttribute('id') || el.getAttribute('aria-label') || el.getAttribute('placeholder') || ('field_' + idx);
        key = String(key).trim().replace(/[^A-Za-z0-9_.-]+/g, '_').replace(/^[^A-Za-z]+/, 'f_').slice(0, 60);
        if (!key) key = 'field_' + idx;
        var val = (type === 'checkbox') ? (el.checked ? 'on' : '') : (el.value || '');
        if (String(val).trim() !== '') {
          fields[key] = String(val);
        }
        idx += 1;
      });
    }
    return fields;
  }

  function enableTabForm(form) {
    form.querySelectorAll('input, select, textarea, button').forEach(function (el) {
      el.removeAttribute('disabled');
    });
  }

  function activateAllTabForms() {
    var tabRoot = document.querySelector('#tabs-0c9e2035e5');
    var scope = tabRoot || document;
    scope.querySelectorAll('form').forEach(enableTabForm);
  }

  function handleTabSubmit(e) {
    var form = e.target && e.target.closest ? e.target.closest('form') : null;
    if (!form) return;
    var tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (tabRoot && !tabRoot.contains(form)) return;

    e.preventDefault();
    if (typeof e.stopImmediatePropagation === 'function') {
      e.stopImmediatePropagation();
    }

    enableTabForm(form);
    var tabLabel = getTabLabel(form);
    var layoutInput = form.querySelector('input[name="formLayout"]');
    var formType = (layoutInput && layoutInput.value)
      ? layoutInput.value
      : ('tab_' + tabLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''));

    var fields = collectFormFields(form);
    if (!fields.tab_name) {
      fields.tab_name = tabLabel;
    }

    var apiUrl = window.EZ_CONTACT_API_URL || 'https://tata.powerez.in/api/contact.php';
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formType: formType, fields: fields })
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function (result) {
        var msg = (result.data && result.data.message)
          ? result.data.message
          : (result.ok ? 'Your enquiry has been submitted.' : ('Submission failed (' + result.status + ').'));
        alert(msg);
        if (result.ok && typeof form.reset === 'function') {
          form.reset();
        }
      })
      .catch(function () {
        alert('Network error while submitting enquiry.');
      });
  }

  document.addEventListener('DOMContentLoaded', function () {
    activateAllTabForms();
    document.querySelectorAll('[role="tab"], .cmp-tabs__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setTimeout(activateAllTabForms, 120);
      });
    });
  });

  document.addEventListener('submit', handleTabSubmit, true);
})();
