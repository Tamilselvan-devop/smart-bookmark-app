# Smart Bookmark App

A simple web application to add, edit, delete, and view bookmarks in **real-time**.

---

## 🛠️ Tech Stack
- **Next.js (App Router)** – Frontend & Routing  
- **Supabase** – Authentication (Google OAuth), Database, Realtime updates  
- **Tailwind CSS** – Styling  

---

## 📝 Project Description
This is a **bookmark manager app** where users can log in using Google only (no email/password).  
Users can add bookmarks (title + URL), edit or delete them, and see updates **in real-time** across multiple tabs.

**Features:**
1. Google OAuth login only  
2. Add bookmarks (Title + URL)  
3. Private bookmarks (each user sees only their own)  
4. Real-time updates across multiple browser tabs  
5. Edit bookmarks  
6. Delete bookmarks  
7. Responsive UI with Tailwind CSS  
8. Dark mode support  

---

## 📂 Database Schema (Supabase)

**Table:** `bookmarks`

| Column      | Type      | Notes                        |
|------------|----------|-------------------------------|
| id         | uuid      | Primary key, auto-generated   |
| title      | text      | Bookmark title                |
| url        | text      | Bookmark URL                  |
| user_id    | uuid      | Foreign key (Supabase auth)  |
| created_at | timestamp | Default: now()                |

---

## 🚀 How to Run Locally

1. Clone this repo:
```bash
git clone <YOUR_REPO_URL>
cd smart-bookmark-app
npm install
NEXT_PUBLIC_SUPABASE_URL=<YOUR_SUPABASE_URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<YOUR_SUPABASE_ANON_KEY>
npm run dev
