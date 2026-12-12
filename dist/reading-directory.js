// Keeps the selected article in the reader and restores the list and keyboard focus on return.
function bindReadingDirectory(container, openArticle) {
  const directory = container.firstElementChild;
  const buttons = [...directory.querySelectorAll('[data-open-reading]')];
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const detail = document.createElement('section');
      detail.innerHTML = `<button type="button" class="reader-action" data-reading-back>กลับไปที่รายการ</button>${openArticle(Number(button.dataset.openReading))}`;
      directory.replaceWith(detail);
      container.scrollIntoView({block: 'start', behavior: 'instant'});
      const heading = detail.querySelector('h3');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({preventScroll: true});
      }
      detail.querySelector('[data-reading-back]').addEventListener('click', () => {
        detail.querySelector('#cosmo3dCanvas')?.dispatchEvent(new Event('cosmology-close'));
        detail.replaceWith(directory);
        button.focus();
      });
      if (detail.querySelector('#cosmo3dCanvas')) initCosmologySimulation(detail);
    });
  }
}
