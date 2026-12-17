
// Auto-hide floating CTA on scroll (up/down) and show again when scrolling stops
(function () {
  let scrollTimer = null;
  const selectors = '.floating-widget, .floating-actions, .sticky-cta, .cmp-floating-widget, [class*="sticky-right"]';
  window.addEventListener('scroll', function () {
    document.querySelectorAll(selectors).forEach(function (el) {
      el.classList.add('ez-scroll-hidden');
    });
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () {
      document.querySelectorAll(selectors).forEach(function (el) {
        el.classList.remove('ez-scroll-hidden');
      });
    }, 280);
  }, { passive: true });

  // Ensure ALL tabs inside #tabs-0c9e2035e5 (Solaroof, EZ Home, EZ Charge, Other Businesses) have active forms
  document.addEventListener('DOMContentLoaded', function () {
    const tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (!tabRoot) return;
    tabRoot.querySelectorAll('[role="tab"], .cmp-tabs__tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setTimeout(function () {
          tabRoot.querySelectorAll('form').forEach(function (form) {
            if (!form.dataset.ezBound) {
              form.dataset.ezBound = '1';
              form.querySelectorAll('input, select, textarea').forEach(function (field) {
                field.removeAttribute('disabled');
              });
            }
          });
        }, 120);
      });
    });
  });
})();

// Bind #tabs-0c9e2035e5 tabs (Solaroof, EZ Home, EZ Charge, Other Businesses) to submit JSON to contact API
(function () {
  function getTabSlug(form) {
    const panel = form.closest('[role="tabpanel"], .cmp-tabs__tabpanel');
    const rawId = panel?.getAttribute('data-id') || panel?.id || 'solaroof';
    return rawId.replace(/-tabpanel-\d+$/i, '').toLowerCase();
  }

  function activateTabForms() {
    const tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (!tabRoot) return;
    tabRoot.querySelectorAll('form').forEach(function (form) {
      form.querySelectorAll('input, select, textarea, button').forEach(function (el) {
        el.removeAttribute('disabled');
      });
      if (form.dataset.ezSubmitBound === '1') return;
      form.dataset.ezSubmitBound = '1';

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        const slug = getTabSlug(form);
        const layoutInput = form.querySelector('input[name="formLayout"]');
        const formType = (layoutInput && layoutInput.value) ? layoutInput.value : ('tab_' + slug.replace(/[^a-z0-9_-]/gi, '_'));
        const fields = {};
        new FormData(form).forEach(function (val, key) {
          if (typeof val === 'string') fields[key] = val;
        });
        if (Object.keys(fields).length === 0) return;

        const apiUrl = (window.EZ_CONTACT_API_URL) || 'https://tata.powerez.in/api/contact.php';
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
            const msg = result.data && result.data.message ? result.data.message : (result.ok ? 'Submitted successfully.' : 'Submission failed.');
            alert(msg);
          })
          .catch(function () {
            alert('Network error while submitting enquiry.');
          });
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    activateTabForms();
    const tabRoot = document.querySelector('#tabs-0c9e2035e5');
    if (!tabRoot) return;
    tabRoot.addEventListener('click', function () {
      setTimeout(activateTabForms, 100);
    });
  });
})();


(function () {
  if (window.__ezCtaFloaterScrollBound) return;
  window.__ezCtaFloaterScrollBound = true;

  var scrollTimer = null;
  var selector = ".cmp-ctafloater, .floating-widget, .floating-actions, .sticky-cta, .cmp-floating-widget";

  function setScrollingState(scrolling) {
    var nodes = document.querySelectorAll(selector);
    nodes.forEach(function (el) {
      if (scrolling) {
        el.classList.add("ez-scroll-hidden");
        el.classList.add("is-scrolling");
      } else {
        el.classList.remove("ez-scroll-hidden");
        el.classList.remove("is-scrolling");
      }
    });
  }

  function onScroll() {
    setScrollingState(true);
    if (scrollTimer !== null) {
      window.clearTimeout(scrollTimer);
    }
    scrollTimer = window.setTimeout(function () {
      setScrollingState(false);
    }, 220);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onScroll, { passive: true });
  window.addEventListener("touchmove", onScroll, { passive: true });
})();
