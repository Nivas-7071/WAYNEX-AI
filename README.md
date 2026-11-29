# WAYNEX AI
**Discover. Develop. Become.**

An AI-Powered Career Development Platform built for the **UnsaidTalks** hackathon, designed to guide students and fresh graduates from career confusion to job readiness.
https://github.com/user-attachments/assets/87e9fa4b-2712-472b-910f-63cb845bb0a9
---

## Problem
Students and fresh graduates struggle to decide which tech career to pursue, which skills to prioritize, how to prepare for internships and interviews, which topics to study, and whether they are making real progress. Instead of a clear path, they rely on scattered tutorials and generic roadmaps.

## Solution
**WAYNEX AI** turns a student's academic background, skills, interests, and weekly schedule into a personalised, interactive career journey—combining career discovery, skill assessment, gap diagnostics, a week-by-week roadmap, portfolio projects, live progress tracking, and interview prep.

## Features
- **Landing Page**: Futuristic dark UI introducing the platform, 3-step workflow, and core features.
- **Multi-Step Onboarding**: Collects degree, branch, year, skills (as chips), interests (as chips), career goal (or "Not sure"), weekly hours, and target weeks.
- **Career Exploration**: AI recommends top 3 matching careers (with match %, reasoning, and required skills) plus other roles to browse.
- **Skill Assessment**: 5-question AI-generated quiz one question at a time with progress bar, score, strengths, and focus areas.
- **Skill Gap Analysis**: Existing skills, prioritized skills to develop, biggest gap, next step, and a CSS bar chart (current vs required).
- **Personalised Roadmap**: Phase summary table + week-by-week plan tailored to weekly hours and assessment weaknesses, with interactive task checkboxes and a Regenerate button.
- **Project Recommendations**: 4–6 portfolio projects matched to level and career, with difficulty, hours, skills, and start tracking.
- **Progress Dashboard**: Live completion %, tasks done, milestones reached, skill readiness bars, and an **AI Insight** button.
- **Interview Prep**: 8 likely interview questions with answer tips + 5 resume/career tips.
- **Offline Fallback Mode**: Works completely even without an API key (or if an API call fails) using built-in sample data.
- **Demo Helpers**: One-click **Load demo student** and **Reset data** buttons.

## Tech Stack
- **Frontend**: Plain HTML5, CSS3 (Glassmorphism, Flexbox/Grid, CSS variables), Vanilla JavaScript (ES6+)
- **Persistence**: Browser `LocalStorage`
- **Fonts**: Google Fonts (`Space Grotesk` & `Inter`)
- **Zero Build Step**: No frameworks, no bundler, no backend required.

## AI Tools Used
- **Google Gemini API** via browser `fetch()`
- **Model**: `gemini-2.5-flash` (configured centrally in `js/config.js`)
- API key is never hardcoded—users paste their own key in the **Settings** page, stored locally in `LocalStorage`.

## Setup Steps
1. Clone or download this folder.
2. Serve the folder with any static HTTP server (for example):
   ```bash
   python -m http.server 8080
   ```
3. Open `http://localhost:8080` in your browser.
4. Click **Get Started** (or **Try Demo Student**).
5. *(Optional)* Go to **Settings (API Key)** in the sidebar and paste your Google Gemini API key to enable live AI generation. Without a key, the app runs seamlessly in **Offline Mode**.

## Project Structure
```text
waynex-ai/
├── index.html            # Landing page
├── app.html              # Main application workspace
├── css/
│   └── style.css         # Dark futuristic purple/blue design system
├── js/
│   ├── config.js         # Central Gemini model & LocalStorage keys
│   ├── storage.js        # LocalStorage helper functions
│   ├── fallback-data.js  # Built-in sample data for Offline Mode
│   ├── ai.js             # Gemini fetch() client with safe JSON parsing
│   └── app.js            # UI rendering, routing, and state management
├── README.md
└── .gitignore
```

## Demo Video
Demo Video: [Google Drive link]

## Future Improvements
- Export personalised roadmap and skill gap report as a PDF.
- Add user accounts & cloud sync for cross-device progress.
- Interactive mock interview chat mode with follow-up questions.
- Curated free learning resource links verified via an API.
