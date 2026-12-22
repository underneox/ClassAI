# GemAI

GemAI is a responsive AI chat app built with Next.js and the Google Gemini API.

## Requirements
- Node.js 22 or newer
- A Gemini API key from Google AI Studio
- A GitHub account and a Vercel account for deployment

## Run locally
1. Install dependencies: `npm install`
2. Create `.env.local` in the project root.
3. Add: `GEMINI_API_KEY=your_key_here`
4. Start: `npm run dev`
5. Open `http://localhost:3000`

## Deploy to Vercel
1. Push this project to a GitHub repository.
2. Import the repository in Vercel.
3. In Vercel Project Settings → Environment Variables, add `GEMINI_API_KEY`.
4. Redeploy the project.

Never put the API key in a file beginning with `NEXT_PUBLIC_` or commit it to GitHub.
