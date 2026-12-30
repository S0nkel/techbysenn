/** The Share button: the share sheet of the device, or copy the link. */
export function setupShare() {
  const button = document.querySelector<HTMLButtonElement>('#share');
  if (!button) return;
  const label = button.querySelector('span')!;
  button.addEventListener('click', async () => {
    const url = location.origin + location.pathname;
    try {
      if (navigator.share) await navigator.share({ title: button.dataset.title!, url });
      else {
        await navigator.clipboard.writeText(url);
        label.textContent = 'Link copied';
        setTimeout(() => (label.textContent = 'Share'), 2500);
      }
    } catch (error) {
      // Closing the share sheet is not a problem worth reporting.
      if ((error as Error).name !== 'AbortError') label.textContent = 'Copy the link from the address bar';
    }
  });
}
