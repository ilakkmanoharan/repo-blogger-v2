// Client-side enhancements: form validation and dynamic collapse for blog posts
document.addEventListener('DOMContentLoaded', () => {
  // Form validation
  const form = document.querySelector('form');
  if (form) {
    form.addEventListener('submit', (e) => {
      const url = form.repoUrl.value;
      if (!url.startsWith('https://github.com/')) {
        alert('Please enter a valid GitHub repo URL.');
        e.preventDefault();
      }
    });
  }

  // Dynamic collapse for blog posts
  const blogTitles = document.querySelectorAll('.blog-title');
  blogTitles.forEach(title => {
    title.addEventListener('click', () => {
      const content = title.nextElementSibling;
      content.style.display = content.style.display === 'none' ? 'block' : 'none';
    });
    // Initially collapse
    title.nextElementSibling.style.display = 'none';
  });
});