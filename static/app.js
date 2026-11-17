const themeToggle = document.getElementById('themeToggle');
const browseBtn = document.getElementById('browseBtn');
const folderInput = document.getElementById('folderInput');
const pathInput = document.getElementById('path');

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
    themeToggle.textContent = document.body.classList.contains('light') ? 'Dark mode' : 'Light mode';
  });
}

if (browseBtn && folderInput) {
  browseBtn.addEventListener('click', () => {
    folderInput.click();
  });

  folderInput.addEventListener('change', (event) => {
    const files = event.target.files;
    if (!files || !files.length) {
      return;
    }

    const folder = files[0].webkitRelativePath || files[0].path || files[0].name;
    const parentPath = folder.split('/').slice(0, -1).join('/') || '.';
    if (parentPath && parentPath !== '.') {
      pathInput.value = parentPath;
      pathInput.form.requestSubmit();
    }
  });
}
