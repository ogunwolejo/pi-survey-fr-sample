This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Environment Variables

This project requires the following environment variables to be set in a `.env.local` file:

### `NEXT_PUBLIC_API_URL`
**Purpose:** Base URL for the backend API server.  
**Usage:** Used for making HTTP requests to the backend from both client and server components. All API calls use this URL as the base endpoint.  
**Example:** `http://localhost:5000` or `https://api.example.com`

### `NEXT_PUBLIC_SOCKET_URL`
**Purpose:** WebSocket server URL for real-time communication.  
**Usage:** Used for establishing WebSocket connections to receive real-time updates for payments, job tracking, order status, and live chat messaging. The `NEXT_PUBLIC_` prefix allows access from the browser.  
**Example:** `http://localhost:5001` or `wss://socket.example.com`

### `BETTER_AUTH_SECRET`
**Purpose:** Secret key for authentication and session management.  
**Usage:** Used by BetterAuth to securely sign and verify authentication tokens. This must be a strong, random string kept confidential and only set on the server.  
**Security:** This should NOT be exposed to the client. Store in `.env.local` (not committed to git).  
**Example:** Generate with `openssl rand -base64 32`

### `NEXT_PUBLIC_GOOGLE_MAPS_KEY`
**Purpose:** API key for Google Maps integration.  
**Usage:** Used for location-based features including address autocomplete, map rendering, and geolocation functionality (e.g., route tracking, delivery planning, and site surveys).  
**Example:** `AIzaSyD...` (from Google Cloud Console)

**Setup:**
Create a `.env.local` file in the root directory:
```bash
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
BETTER_AUTH_SECRET=your-secret-key-here
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-key-here
```

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
