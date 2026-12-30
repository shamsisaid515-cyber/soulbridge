<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/8a99fe0a-5703-4c24-ab27-a48e9292dcc9

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Deploy to Vercel

The public website is a Vite static build. Connect this repository to Vercel and use the included `vercel.json`; deployments build with `npm run build` and serve `dist`. Pushes to the Vercel production branch trigger a production deployment, and other branches can be used for previews.

The interactive app is still an early preview. Peer matching and real-time chat need a persistent backend and are not provided by a static Vercel deployment. AI responses use the server-side `/api/ai-support` function; configure `GEMINI_API_KEY` in Vercel's server environment to enable it. Never add the key as a `VITE_` variable or expose it in client code. Do not enter sensitive personal information in the preview.
