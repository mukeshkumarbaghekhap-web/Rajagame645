# Anti-Theft Upload Server

Simple Node.js + Express server that accepts photo uploads and stores them locally.

## Run locally

```bash
npm install
npm start
```

Open http://localhost:3000 — you should see "Anti-theft upload server is running."

## Routes

- `GET /` — health check
- `POST /upload` — accepts a multipart form field named `photo`
- `GET /photos` — lists uploaded filenames
- `GET /uploads/<filename>` — view a specific uploaded photo

## Deploy on Render.com (free)

1. Push this folder to a GitHub repo
2. Go to render.com → New → Web Service
3. Connect your repo
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Deploy — you'll get a URL like `https://your-app.onrender.com`

Update your Android app's upload URL to:
```
https://your-app.onrender.com/upload
```

Note: Render's free tier sleeps after inactivity, so the first request after idle time can take 15-30 seconds.
