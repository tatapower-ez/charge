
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
