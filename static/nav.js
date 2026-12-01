const section = location.pathname.split('/')[1];
const active = ['cabinets','slots'].includes(section) ? 'towers' : section;
for (const item of document.querySelectorAll('nav a')) {
  if (item.pathname.split('/')[1] === active) item.setAttribute('aria-current','page');
}
