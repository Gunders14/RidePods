# Ride Talk

Voice chat for two cyclists. One rider starts a ride and shares the 5-letter code or link, the other joins. Audio goes straight between the two phones and plays through whatever the phone is connected to (AirPods included).

## Run it on your computer to try it
    node server.js
Open http://localhost:3000 in two browser tabs. Phones need HTTPS (see below) because browsers only allow the microphone on secure pages.

## Put it online (needed for phones)
Any host that runs Node and gives you HTTPS works: Render, Railway, Fly.io.
1. Upload this folder (or push it to GitHub and connect it).
2. Build command: none. Start command: `npm start`.
3. Open the https URL on both phones, tap Start a new ride, share the code.

## If riders on mobile data can't hear each other
Most connections work with the built-in STUN server. Some mobile networks block direct connections and need a TURN relay. Get TURN credentials from a provider (Metered, Twilio, Cloudflare) and set this environment variable on your host:

    ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:YOUR_HOST:443","username":"USER","credential":"PASS"}]

## Using it on the bike
- Connect AirPods before opening the page. Set the ride up while stopped.
- Keep the page open and the screen on (it asks the phone to stay awake). Locking the phone or switching apps can pause the mic on iPhone.
- Mic noise suppression is on, but wind noise is still wind noise: a foam cover on the phone mic helps if you use it, and AirPods Pro with Transparency mode lets you hear traffic.
- Keep one ear open to the road.
