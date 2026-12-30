/** Sends the "Report a typo" form without leaving the page. Without script it is a normal form. */
export function setupTypo() {
  const form = document.querySelector<HTMLFormElement>('#typo form');
  if (!form) return;
  const status = form.querySelector<HTMLElement>('[role=status]')!;
  const button = form.querySelector('button')!;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok || !(await response.json()).success) throw new Error(`Form: ${response.status}`);
      form.reset();
      status.textContent = 'Thanks! Your message has been sent.';
    } catch (error) {
      console.error(error);
      // What the visitor typed stays in the form.
      status.textContent = `That did not work. Try again, or email ${form.dataset.email}.`;
    } finally {
      button.disabled = false;
    }
  });
}
