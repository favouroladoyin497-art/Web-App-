import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const CATEGORIES = ["Technology", "Design", "Productivity", "Lifestyle", "Tutorial"];

let nextId = 4;

// In-memory store (resets when the server restarts)
let posts = [
  {
    id: 1,
    title: "Building Clean Web Apps with Express and EJS",
    author: "Ebenezer Favour",
    category: "Capstone Project",
    createdAt: "Dec 1, 2026",
    content:
      "Server-rendered web applications offer a fast, reliable way to deliver dynamic HTML without heavy client-side complexity.\n\nWith Express.js handling routing and EJS templates composing reusable partials, you can keep your architecture clean and easy to reason about. Start by separating your data logic from your view templates, and use semantic HTML so your CSS stays maintainable.\n\nIn this capstone project, every post lives in memory for the current server session—making it fast to prototype, test CRUD workflows, and focus on user experience."
  },
  {
    id: 2,
    title: "Why Typography Matters More Than You Think",
    author: "Maya Chen",
    category: "Design",
    createdAt: "Nov 29, 2026",
    content:
      "On a blog or editorial platform, typography is ninety percent of the interface. Before a visitor notices your color palette or animations, they feel the rhythm of your headings, line height, and column width.\n\nKeeping body copy between 60 and 75 characters per line, pairing a warm serif display heading with a crisp sans-serif body font, and leaving generous whitespace around paragraphs immediately elevates readability.\n\nGood design never gets in the way of the story—it invites the reader to stay."
  },
  {
    id: 3,
    title: "Small Daily Habits for Consistent Coding Progress",
    author: "Jordan Taylor",
    category: "Productivity",
    createdAt: "Nov 26, 2026",
    content:
      "Learning web development is less about marathon weekend sessions and more about showing up consistently. Even thirty focused minutes a day builds strong muscle memory.\n\nPick one small problem to solve each session—whether it is styling a card grid, refactoring a route handler, or debugging a form submission. Document what you learn along the way, and celebrate shipping working projects."
  }
];

function estimateReadTime(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

function formatDate() {
  return new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
}

function findPostById(idParam) {
  const id = Number(idParam);
  return posts.find((post) => post.id === id);
}

// Home - list & filter posts
app.get("/", (req, res) => {
  const searchQuery = (req.query.q || "").trim();
  const activeCategory = (req.query.category || "").trim();

  const filteredPosts = posts.filter((post) => {
    const matchesCategory =
      !activeCategory || post.category.toLowerCase() === activeCategory.toLowerCase();
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.content.toLowerCase().includes(q) ||
      post.author.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  res.render("index", {
    pageTitle: "The Inkwell — Express & EJS Blog",
    posts: filteredPosts,
    categories: CATEGORIES,
    activeCategory,
    searchQuery,
    estimateReadTime,
    draft: { title: "", author: "", category: "Technology", content: "" },
    error: null
  });
});

// New post form
app.get("/posts/new", (req, res) => {
  res.render("new", {
    pageTitle: "Write a New Post — The Inkwell",
    categories: CATEGORIES,
    post: { title: "", author: "", category: "Technology", content: "" },
    error: null
  });
});

// Create post
app.post("/posts", (req, res) => {
  const title = (req.body.title || "").trim();
  const author = (req.body.author || "").trim() || "Anonymous";
  const category = CATEGORIES.includes(req.body.category)
    ? req.body.category
    : "Technology";
  const content = (req.body.content || "").trim();

  if (!title || !content) {
    const draft = { title, author: req.body.author || "", category, content };
    if (req.body.source === "home") {
      return res.status(400).render("index", {
        pageTitle: "The Inkwell — Express & EJS Blog",
        posts,
        categories: CATEGORIES,
        activeCategory: "",
        searchQuery: "",
        estimateReadTime,
        draft,
        error: "Please provide both a title and post content."
      });
    }

    return res.status(400).render("new", {
      pageTitle: "Write a New Post — The Inkwell",
      categories: CATEGORIES,
      post: draft,
      error: "Please provide both a title and post content."
    });
  }

  const newPost = {
    id: nextId++,
    title,
    author,
    category,
    createdAt: formatDate(),
    content
  };

  posts.unshift(newPost);
  res.redirect(req.body.source === "home" ? "/" : `/posts/${newPost.id}`);
});

// View single post
app.get("/posts/:id", (req, res) => {
  const post = findPostById(req.params.id);
  if (!post) {
    return res.status(404).render("404", {
      pageTitle: "Post Not Found — The Inkwell"
    });
  }

  const paragraphs = post.content
    .split(/\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  res.render("post", {
    pageTitle: `${post.title} — The Inkwell`,
    post,
    paragraphs,
    readTime: estimateReadTime(post.content)
  });
});

// Edit post form
app.get("/posts/:id/edit", (req, res) => {
  const post = findPostById(req.params.id);
  if (!post) {
    return res.status(404).render("404", {
      pageTitle: "Post Not Found — The Inkwell"
    });
  }

  res.render("edit", {
    pageTitle: `Edit "${post.title}" — The Inkwell`,
    categories: CATEGORIES,
    post,
    error: null
  });
});

// Update post
app.post("/posts/:id/edit", (req, res) => {
  const post = findPostById(req.params.id);
  if (!post) {
    return res.status(404).render("404", {
      pageTitle: "Post Not Found — The Inkwell"
    });
  }

  const title = (req.body.title || "").trim();
  const author = (req.body.author || "").trim() || "Anonymous";
  const category = CATEGORIES.includes(req.body.category)
    ? req.body.category
    : post.category;
  const content = (req.body.content || "").trim();

  if (!title || !content) {
    return res.status(400).render("edit", {
      pageTitle: `Edit "${post.title}" — The Inkwell`,
      categories: CATEGORIES,
      post: { ...post, title, author: req.body.author || "", category, content },
      error: "Title and content cannot be empty."
    });
  }

  post.title = title;
  post.author = author;
  post.category = category;
  post.content = content;

  res.redirect(`/posts/${post.id}`);
});

// Delete post
app.post("/posts/:id/delete", (req, res) => {
  const id = Number(req.params.id);
  posts = posts.filter((post) => post.id !== id);
  res.redirect("/");
});

// About page
app.get("/about", (req, res) => {
  res.render("about", {
    pageTitle: "About — The Inkwell",
    postCount: posts.length
  });
});

// 404 fallback
app.use((req, res) => {
  res.status(404).render("404", {
    pageTitle: "Page Not Found — The Inkwell"
  });
});

app.listen(PORT, () => {
  console.log(`Blog server running at http://localhost:${PORT}`);
});
