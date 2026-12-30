import { mountDocket } from './docket-render.mjs';

const root = document.getElementById('docket');

try {
  const response = await fetch('generated/docket.json', { cache: 'no-store' });
  if (!response.ok) throw new Error(`docket record unavailable (${response.status})`);
  const view = await response.json();
  mountDocket(root, view);
  root.setAttribute('aria-busy', 'false');
} catch (error) {
  root.replaceChildren();
  const message = document.createElement('p');
  message.className = 'loading';
  message.textContent = 'The docket could not be opened. No claim is shown without its record.';
  root.append(message);
  console.error(error);
}
