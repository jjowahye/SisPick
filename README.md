# SisPick App — Execution & Deployment Guide

## Google AI Studio / React Development Mode (Full Source Code)
The upgraded React 19 + TypeScript + Tailwind CSS application source code from Google AI Studio (`sispick---ai-뷰티-결정-도우미_(1).zip`) is located directly in this folder.

### Directory Structure:
```
outputs/app/
├── index.html                 # Vite HTML entry point for React app
├── vite.config.ts             # Vite configuration
├── tsconfig.json              # TypeScript configuration
├── package.json               # Dependencies & scripts
├── server.ts                  # Express + Gemini backend server
├── src/
│   ├── App.tsx                # Main application component
│   ├── main.tsx               # React DOM entry
│   ├── index.css              # Global styles & Tailwind
│   ├── components/            # UI Components (DecisionFlow, ProductPhotoScanner, OnboardingDiagnosis, PouchView, ProfileView, UnnieChatView, SituationGuideModal, AppleScrollOverlay, uiPrimitives)
│   ├── data/                  # App data, Olive Young reference catalog & personas (sispickData.ts, oliveYoungCatalog.ts)
│   ├── services/              # AI Client & Gemini streaming (aiClient.ts)
│   └── utils/                 # Deterministic scoring & constraint engine (recommendationEngine.ts)
└── public/                    # Static assets & code reference
```

### How to Run Locally with Vite / Node.js:
1. Ensure Node.js (v18+) is installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and add your Gemini API Key:
   ```bash
   GEMINI_API_KEY=your_gemini_api_key_here
   ```
4. Start the application:
   ```bash
   npm run dev
   ```
