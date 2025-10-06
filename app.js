const express = require('express');
const axios = require('axios');
const path = require('path');
const marked = require('marked');
const app = express();
const port = process.env.PORT || 3000;

// Set up EJS as templating engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files from public folder
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true })); // For parsing form data

// Landing page route
app.get('/', (req, res) => {
  res.render('index');
});

// Handle repo URL submission
app.post('/repo', async (req, res) => {
  const repoUrl = req.body.repoUrl;
  try {
    // Parse GitHub URL (e.g., https://github.com/user/repo)
    const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (!match) {
      throw new Error('Invalid GitHub repo URL');
    }
    const owner = match[1];
    const repo = match[2];

    // Fetch repo tree using GitHub API (recursive to get all files)
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/main?recursive=1`;
    const response = await axios.get(apiUrl, {
      headers: { 'User-Agent': 'repo-blogger' } // Required for GitHub API
    });

    const tree = response.data.tree;

    // Categorize files
    const categories = {
      Code: [],
      Documentation: [],
      Images: [],
      Other: []
    };

    tree.forEach(item => {
      if (item.type === 'blob') { // Only files, ignore trees (folders)
        const ext = path.extname(item.path).toLowerCase();
        if (['.js', '.py', '.java', '.cpp', '.html', '.css'].includes(ext)) {
          categories.Code.push(item);
        } else if (['.md', '.txt', '.doc', '.pdf'].includes(ext)) {
          categories.Documentation.push(item);
        } else if (['.jpg', '.png', '.gif', '.svg'].includes(ext)) {
          categories.Images.push(item);
        } else {
          categories.Other.push(item);
        }
      }
    });

    // Fetch and render Markdown for Documentation (blog posts)
    const renderer = new marked.Renderer();
    renderer.image = (href, title, text) => {
      let absHref = href;
      if (!href.startsWith('http')) {
        absHref = `https://raw.githubusercontent.com/${owner}/${repo}/main/${encodeURIComponent(href.replace(/^\//, ''))}`;
      }
      return `<img src="${absHref}" alt="${text}" title="${title || ''}" class="blog-image">`;
    };

    await Promise.all(categories.Documentation.map(async (item) => {
      const contentUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(item.path)}?ref=main`;
      const contentResponse = await axios.get(contentUrl, {
        headers: {
          'User-Agent': 'repo-blogger',
          'Accept': 'application/vnd.github.v3.raw'
        }
      });
      const content = contentResponse.data;
      item.html = marked.parse(content, { renderer });
      // Use filename as title (remove ext, replace -/_ with space, capitalize)
      item.title = path.basename(item.path, path.extname(item.path))
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, char => char.toUpperCase());
    }));

    // Add src for Images
    categories.Images.forEach(item => {
      item.src = `https://raw.githubusercontent.com/${owner}/${repo}/main/${encodeURIComponent(item.path)}`;
    });

    res.render('repo', { repoUrl, owner, repo, categories });
  } catch (error) {
    console.error(error);
    res.render('index', { error: 'Error fetching repo. Please check the URL and try again.' });
  }
});

app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});