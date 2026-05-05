# 🪞 PersonaFeed — Content Personalization Agent

> An AI-powered content discovery agent that learns your taste in real-time, building a dynamic user persona as you interact.

![PersonaFeed](https://images.unsplash.com/photo-1555255707-c07966088b7b?w=800&q=80)

## ✨ Features

- **Real-Time Persona Building** — Every like, save, dislike, and click updates your AI persona instantly
- **Multi-Weighted Scoring** — Tags (×3), Moods (×2), Genres (×1.5), Content Type (×1)
- **Mood Pivoting** — Set your current vibe and the feed adapts immediately
- **24 Content Items** — Movies, Music, Books, Podcasts & Articles
- **Live Persona Panel** — 6 evolving personality trait bars in the sidebar
- **Activity Log** — Full history of your interactions
- **Dark Glassmorphism UI** — Stunning premium design with micro-animations

## 🚀 Live Demo

[View on GitHub Pages](https://vishal-0000.github.io/content-personalization-agent/)

## 🛠️ Tech Stack

- **HTML5** — Semantic structure
- **Vanilla CSS** — Custom design system with CSS variables, animations
- **Vanilla JavaScript** — Zero dependencies, pure ES6+ agent engine

## 📁 Project Structure

```
├── index.html   # App shell + onboarding + persona modal
├── style.css    # Full design system (dark theme, glassmorphism)
├── app.js       # AI persona engine + recommendation algorithm
└── data.js      # 24-item content library with mood/tag metadata
```

## 🧠 How It Works

```
User Interaction → Score Update → Re-rank Content → Update Persona
       ↓                ↓               ↓                  ↓
  Like/Dislike    Tags×3 Moods×2   "For You" Grid    Trait Bars
  Save/Click      Genre×1.5 Type×1   Re-orders Live   Activity Log
```

## 🏁 Getting Started

Just open `index.html` in any browser — no build step, no dependencies!

```bash
git clone https://github.com/vishal-0000/content-personalization-agent.git
cd content-personalization-agent
# Open index.html in your browser
```

Or serve locally:
```bash
python -m http.server 3000
# Visit http://localhost:3000
```

## 💡 Inspired By

[MirrorGPT](https://github.com/crosleythomas/MirrorGPT) — Personalized LLM Agents that mirror user preferences.

---

Made with ❤️ using pure HTML, CSS & JavaScript
