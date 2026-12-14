// Browser-only profile switcher for the Order Pad and Order History wireframe.
(() => {
  const key = 'cascade.orderDemoProfile.v1';
  const pharmacies = [
    'Pyramid Pharma Health & Beauty', 'PYRAMID HEALTHCARE LTD B4466',
    'Woodbridge Hill Healthcare Ltd', 'Midhurst (Hanwell) Ltd',
    'Pyramid Pharmacy Morden Hall', 'Pyramid Pharmacy Lavender Hill',
    'Pyramid Pharmacy Westmoreland', 'Pyramid Pharmacy Iver'
  ];
  let pharmacy = '';
  try {
    const saved = sessionStorage.getItem(key) || '';
    if (pharmacies.includes(saved)) pharmacy = saved;
  } catch (_) { /* Default to Head Office when browser storage is unavailable. */ }

  const profile = window.CascadeDemoOrderProfile = { pharmacy, isHeadOffice: !pharmacy, beforeSwitch: null };
  if (pharmacy) document.documentElement.classList.add('pharmacy-order-profile');
  const account = document.querySelector('.account-menu');
  const button = account?.querySelector('.profile-button');
  const dropdown = account?.querySelector('.account-dropdown');
  if (!button || !dropdown) return;
  button.textContent = pharmacy ? `Hello, ${pharmacy}` : 'Hello, Head';
  button.title = pharmacy || 'Head Office';
  button.dataset.accountId = pharmacy || 'DUMMY1';

  const section = document.createElement('div');
  section.className = 'demo-profile-options';
  const heading = document.createElement('div');
  heading.className = 'demo-profile-heading';
  heading.textContent = 'Switch profile';
  const note = document.createElement('span');
  note.className = 'demo-profile-note';
  note.textContent = 'For wireframe purpose only';
  heading.appendChild(note);
  section.appendChild(heading);
  [{ label: 'Head Office', value: '' }, ...pharmacies.map((name) => ({ label: name, value: name }))].forEach((entry) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'demo-profile-option';
    option.setAttribute('role', 'menuitemradio');
    option.setAttribute('aria-checked', String(entry.value === pharmacy));
    option.textContent = entry.label;
    option.addEventListener('click', () => {
      if (entry.value === pharmacy) return;
      if (typeof profile.beforeSwitch === 'function' && !profile.beforeSwitch()) return;
      try { sessionStorage.setItem(key, entry.value); }
      catch (_) { window.alert('Unable to switch profiles. Please enable browser storage and try again.'); return; }
      window.location.reload();
    });
    section.appendChild(option);
  });
  dropdown.prepend(section);
  account.classList.add('has-demo-profiles');
})();
