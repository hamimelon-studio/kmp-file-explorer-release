# Privacy Policy — Melon Realm

**Effective date:** 30 December 2026
**Publisher:** HamiMelon Studio
**Contact:** support.hamimelon.studio@gmail.com

Melon Realm ("Melon"; listed as "Melon Realm: NAS Photo Backup") is a photo backup app and file manager for Android and iOS. This policy explains what information the app handles and where it goes.

## In short

- **Your photos, videos and files never come to us.** Melon backs them up straight to the NAS (network storage) you choose, moves them between your own devices on your own network, or, only if you sign in to a cloud drive, between your device and that drive.
- **No account, no ads, no tracking.** Melon has no account of its own (signing in to GitHub or a cloud drive is with that service, from your device), shows no ads, and contains no advertising or analytics SDK.
- **We only receive something when you choose to send it:** the feedback you write, a vote on a "What's coming" item, or an anonymous "milestone" count if you turn on *Help improve Melon* (off by default).

## Information that stays on your device or your own network

| What | Where it goes |
|---|---|
| Photos, videos and other files | Only to the NAS, computer or browser **you** choose, over your own network, or to a cloud drive or git server **you** sign in to (see "Services your device contacts directly"). Never to us. |
| NAS addresses, user names and passwords | Stored on your device, used only to connect to your NAS. |
| Backup settings and history | Stored on your device (and the backed-up files on your NAS). |
| Photo locations | Read from your photos to show them on a map and keep them in backups. Place names are looked up offline on your device by default. |
| Wi-Fi network name | Read only if you tap "Use Wi-Fi name" in backup settings, so backups can run only at home. Stays on your device. |
| Files you share with "Share via link" | Served from your phone on your local network only, until you stop sharing or after 30 minutes. |
| Photos for a note on your computer | When a computer paired with your phone asks for a photo ("Take photo with your phone") or shows your newest photos and screenshots in a note's picture tray, they go from your phone to that computer over your own network only. Never to us. |

## Information we receive

**Feedback (only when you send it).** When you submit feedback in Settings → Feedback & News we receive: your message, its category, your star rating, the email or other contact details you choose to type (optional, used only to reply to you), the app version, device model, operating-system version, platform and the time sent. We use it to answer you and to fix problems. It is stored in Google Cloud Firestore, which Google operates on our behalf. On this website's feedback page we receive the same, except that instead of an app version and device model we receive "web", your browser and system names (for example "Chrome on Windows") and the device you type, if any.

**Votes (only when you vote).** When you vote for an item under "What's coming" we receive the item, a random id the app made for this install (so one install counts once), the platform (Android, iOS or desktop) and app version, and the time the vote was cast. The id is not linked to your device, your account (there is none) or your feedback. On this website's "What's coming" page the random id is made by your browser and kept in its local storage (with the list of items you voted for), so one browser counts once; clearing your browser's site data removes it. A website vote is marked "web" instead of a platform and app version.

**Milestone counts (off by default).** If you turn on *Help improve Melon*, the app sends the name of a milestone when you first reach it (for example "first backup"), with the app version and platform. No photos, file names, device identifiers or contact details are sent. We use these counts to see whether the app works for people.

**This website.** The site itself sets no cookies and has no analytics or ads. The home and Android beta pages show videos embedded from YouTube in its privacy-enhanced mode (youtube-nocookie.com): your browser loads the player from YouTube when the page shows it, and YouTube's privacy policy applies to it and to playing the video. Your browser's local storage keeps only your light/dark choice and, if you vote, the random voting id. The "What's coming" and feedback pages talk directly to Google Cloud Firestore.

We do not sell, rent or share this information with anyone, and we do not use it for advertising.

## Purchases

Paid plans are bought through Google Play or the App Store, which handle the payment under their own privacy policies. We never see your card or payment details. The app asks the store on your device which plan you own; nothing about your purchase is sent to us.

## Services your device contacts directly

Some features connect from your device to another service. These happen only when you use the feature, and that service's own privacy policy applies.

| Feature | Service | What is sent |
|---|---|---|
| Look up place names online (you switch a catalogue's location source to OpenStreetMap) | OpenStreetMap Nominatim | The coordinates of the photos being named |
| Film and TV details (you add your own free TMDB key) | The Movie Database (TMDB) | The titles and years read from your video file and folder names, with your key |
| Playing a YouTube video embedded in a Markdown document you open | YouTube | What any web page embedding YouTube sends |
| Get images from web page (you give the link) | The website you named, and the sites its images are stored on | A normal web request for the page and its images, with the page as referrer. Melon identifies itself as Melon Realm; it asks again as a web browser only if a site refuses that, or if you choose "Load as a browser would", which opens the page in a built-in browser that runs the page's own scripts. Nothing is sent to us. |
| OneDrive or Dropbox (you sign in) | Microsoft OneDrive or Dropbox | You sign in on the service's own page, so Melon never sees your password. The service receives requests for the folders and files you open, and the files, changes and deletions you make there. The access token it gives Melon is kept sealed on your device. Nothing is sent to us. |
| MEGA (you sign in) | MEGA | You type your email, password and, if you use one, your two-factor code in Melon. The password stays on your device: Melon makes a sign-in key from it and sends only that key, your email and the code, and only to MEGA. The password is not stored; the session is kept sealed on your device. After that MEGA receives requests for the folders and files you open, and the files, changes and deletions you make there. Nothing is sent to us. |
| Search the web for words, or Google with a picture (you choose it in a menu) | The search engine you chose (Google, Bing or DuckDuckGo); for a picture, Google | The words you search for, or a copy of that picture, handed to your browser or to Google's app. Pictures behind a passcode are not sent this way on a phone. Nothing is sent to us. |
| AI features of versions before 1.1, set up with your own API key | The AI provider you chose (for example OpenAI, Anthropic or Google) | The text or content you send to it, under your own account with that provider |
| Git repos (you open a GitHub repo, sign in to GitHub, or add your own Gitea or Forgejo server) | GitHub, or the git server you add | Requests for the repos, folders and files you open, and the changes and invitations you make there; when you are signed in, your access token with them. The token is kept sealed on your device and never sent to us. Files from a repo are only displayed, never run. |
| Rating Melon, buying or restoring a plan, or opening a store link | Google Play or the App Store | What the store receives when you use it |

## Permissions

| Permission | Why |
|---|---|
| Photos and videos, all files access (Android) | To back up your photos and let you browse, open and manage your files. |
| Photo location (Android: media location) | To keep the location in your backed-up photos and show photos on a map. |
| Location (Android) | Android requires it to read the Wi-Fi network name. Asked only when you tap "Use Wi-Fi name"; Melon does not track where you are. |
| Local network / nearby devices | To find and connect to your NAS and your other devices. |
| Camera | To scan pairing QR codes, and to take a photo when your paired computer asks for one for a note (only when you tap "Take photo"). |
| Notifications | To show backup and transfer progress, and when your paired computer asks for a photo while Melon is in the background. |
| Run in the background / after restart | So backups and transfers can finish when the screen is off and resume after the phone restarts. |

## Keeping and deleting your information

Information on your device is deleted when you uninstall Melon. Files on your NAS or in a cloud drive stay there. The backup never deletes or overwrites them; in the file manager you can. Signing out of a cloud drive deletes its access token from your device.

Feedback, votes and milestone counts are kept only as long as needed to answer and improve the app. To have your feedback deleted, email support.hamimelon.studio@gmail.com with the approximate date you sent it (and the contact details you entered, if any) and we will delete it. Votes and milestone counts carry nothing that identifies you.

## Security

Feedback, votes and milestone counts are sent over encrypted HTTPS, and so is everything between Melon and OneDrive, Dropbox, MEGA or GitHub. Connections between your own devices are encrypted with TLS. Connections to your NAS or your own git server use the way that server offers, which may not be encrypted inside your home network.

## Children

Melon is not directed at children under 13 and does not knowingly collect information from them.

## Changes

If this policy changes, the new version will be posted at this address with a new effective date.

## Contact

Questions or requests: **support.hamimelon.studio@gmail.com**
