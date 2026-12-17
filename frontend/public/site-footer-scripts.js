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

  function getTabInfo(form) {
    var panel = form.closest('[role="tabpanel"], .cmp-tabs__tabpanel');
    var rawLabel = '';
    if (panel) {
      var labelledBy = panel.getAttribute('aria-labelledby');
      if (labelledBy) {
        var tabEl = document.getElementById(labelledBy);
        if (tabEl && tabEl.textContent && tabEl.textContent.trim()) {
          rawLabel = tabEl.textContent.trim();
        }
      }
      if (!rawLabel) {
        var dataLayer = panel.getAttribute('data-cmp-data-layer');
        if (dataLayer) {
          var m = dataLayer.match(/"dc:title"\s*:\s*"([^"]+)"/);
          if (m && m[1]) rawLabel = m[1].trim();
        }
      }
      if (!rawLabel) {
        var rawId = panel.getAttribute('data-id') || panel.id || '';
        rawLabel = rawId.replace(/-tabpanel-\d+$/i, '').replace(/[-_]+/g, ' ').trim();
      }
    }
    if (!rawLabel) rawLabel = 'contact_tab';
    var slug = rawLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'contact_tab';
    return {
      label: rawLabel,
      slug: slug,
      formType: ('tab_' + slug).slice(0, 100)
    };
  }

  function findFormLayout(form) {
    var localLayout = form.querySelector('input[name="formLayout"]');
    if (localLayout && localLayout.value) return localLayout.value.trim();
    var container = form.closest('.dynamicContactUs, .cmp-container, [role="tabpanel"], .cmp-tabs__tabpanel');
    if (container) {
      var cLayout = container.querySelector('input[name="formLayout"]');
      if (cLayout && cLayout.value) return cLayout.value.trim();
    }
    return '';
  }

  function sanitizeKey(raw, fallback) {
    var key = String(raw || '').trim()
      .replace(/[^A-Za-z0-9_.-]+/g, '_')
      .replace(/^[^A-Za-z]+/, '')
      .slice(0, 60);
    return key || fallback;
  }

  function collectAllFields(form) {
    var fields = {};
    var idx = 1;

    // Also include hidden formLayout near form if present
    var layoutVal = findFormLayout(form);
    if (layoutVal) {
      fields.formLayout = layoutVal;
    }

    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      var tag = el.tagName.toLowerCase();
      var type = (el.getAttribute('type') || '').toLowerCase();
      if (type === 'submit' || type === 'button' || type === 'reset') return;

      var rawKey = el.getAttribute('name') || el.getAttribute('data-id') || el.getAttribute('id') || el.getAttribute('aria-label') || el.getAttribute('placeholder') || ('field_' + idx);
      var key = sanitizeKey(rawKey, 'field_' + idx);
      idx += 1;

      if (type === 'radio') {
        if (el.checked && String(el.value || '').trim() !== '') {
          fields[key] = String(el.value).trim();
        }
        return;
      }

      if (type === 'checkbox') {
        if (el.checked) {
          fields[key] = (el.value && el.value !== 'on') ? String(el.value).trim() : 'on';
        }
        return;
      }

      var val = el.value;
      if (typeof val === 'string' && val.trim() !== '') {
        if (!(key in fields) || type !== 'hidden') {
          fields[key] = val.trim();
        }
      }
    });

    if (!fields.fullName && (fields.fName || fields.lName)) {
      fields.fullName = [fields.fName || '', fields.lName || ''].join(' ').trim();
    }

    return fields;
  }

  function enableTabForm(form) {
    form.querySelectorAll('input, select, textarea, button').forEach(function (el) {
      el.removeAttribute('disabled');
    });
  }

  function submitTabForm(form, e) {
    if (!form) return;
    var tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (tabRoot && !tabRoot.contains(form)) return;

    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    if (e && typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();

    enableTabForm(form);
    var tabInfo = getTabInfo(form);
    var fields = collectAllFields(form);
    if (!fields.tab_name) {
      fields.tab_name = tabInfo.label;
    }

    var apiUrl = window.EZ_CONTACT_API_URL || 'https://tata.powerez.in/api/contact.php';
    fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ formType: tabInfo.formType, fields: fields })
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

  function bindTabForms() {
    var tabRoot = document.querySelector('#tabs-0c9e2035e5');
    var scope = tabRoot || document;
    scope.querySelectorAll('form').forEach(function (form) {
      enableTabForm(form);
      if (!form.dataset.ezFormBound) {
        form.dataset.ezFormBound = '1';
        form.addEventListener('submit', function (e) {
          submitTabForm(form, e);
        }, true);
      }
      form.querySelectorAll('button[type="submit"], input[type="submit"], button:not([type])').forEach(function (btn) {
        if (!btn.dataset.ezBtnBound) {
          btn.dataset.ezBtnBound = '1';
          btn.addEventListener('click', function (e) {
            submitTabForm(form, e);
          }, true);
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindTabForms();
    document.querySelectorAll('[role="tab"], .cmp-tabs__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setTimeout(bindTabForms, 150);
      });
    });
  });
})();

/* Force Contact Us tab switching & reveal inputs for Solaroof, EZ Home, EZ Charge, Other Businesses */
(function () {
  function initForceContactTabs() {
    var tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (!tabRoot) return;

    var tabs = Array.prototype.slice.call(tabRoot.querySelectorAll('.cmp-tabs__tab, [role="tab"]'));
    var panels = Array.prototype.slice.call(tabRoot.querySelectorAll('.cmp-tabs__tabpanel, [role="tabpanel"]'));

    function activateTab(targetTab) {
      var targetId = targetTab.getAttribute('aria-controls');
      var targetIndex = tabs.indexOf(targetTab);

      tabs.forEach(function (t, i) {
        var active = (t === targetTab);
        t.classList.toggle('cmp-tabs__tab--active', active);
        t.setAttribute('aria-selected', active ? 'true' : 'false');
        t.setAttribute('tabindex', active ? '0' : '-1');
      });

      panels.forEach(function (p, i) {
        var active = targetId ? (p.id === targetId) : (i === targetIndex);
        p.classList.toggle('cmp-tabs__tabpanel--active', active);
        if (active) {
          p.removeAttribute('hidden');
          p.setAttribute('aria-hidden', 'false');
          p.style.display = 'block';
          p.style.visibility = 'visible';
          p.style.opacity = '1';
          p.querySelectorAll('form, input, select, textarea, button').forEach(function (el) {
            el.removeAttribute('disabled');
          });
        } else {
          p.setAttribute('hidden', 'hidden');
          p.setAttribute('aria-hidden', 'true');
          p.style.display = 'none';
        }
      });
    }

    tabs.forEach(function (tab) {
      if (tab.dataset.ezTabSwitchBound === '1') return;
      tab.dataset.ezTabSwitchBound = '1';
      tab.addEventListener('click', function (e) {
        activateTab(tab);
      }, true);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initForceContactTabs);
  } else {
    initForceContactTabs();
  }
})();
