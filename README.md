# 小步 (Xiaobu) — Study Planner

小步 helps students turn a larger study goal into small daily tasks, track progress, and review a little each day.

**Live app:** https://xiaobu-study-planner.traveling-stem.workers.dev/

## Features

- Create a study plan with a subject, due date, and estimated total study time. Xiaobu distributes the work into daily tasks.
- See today's tasks, overdue unfinished tasks, and progress; mark tasks complete.
- Take a five-question daily quiz using sample questions and questions you add yourself.
- Export and import plans, completion status, and custom questions as JSON backups.

## Try it

1. Open the live app and choose **新增計畫** (Add plan).
2. Enter a plan name, subject/category, due date, and estimated time.
3. Mark today's task complete, then visit **每日小測驗** (Daily quiz) to try a review.
4. Add your own review question from the quiz page. You can back up your data from **所有計畫** (All plans).

The interface is in Traditional Chinese. Plan and quiz data are stored in the browser's local storage on that device. Export a JSON backup before switching browsers or clearing site data. Importing a backup replaces the current local plans, progress, and custom questions after confirmation.

## Run locally

This is a static website with no build step. Serve this folder with any local static HTTP server and open `index.html`; the stylesheet and JavaScript are loaded from the same folder. Google Fonts (DM Sans and Noto Sans TC) are requested from Google Fonts when available.

## Built with and credits

- HTML, CSS, and vanilla JavaScript; browser `localStorage` for app data.
- Deployed on Cloudflare Workers.
- DM Sans and Noto Sans TC are loaded from Google Fonts.
- Cue AI assistance was used during the project work.

No third-party app framework or external API is required for the planner's core features.
