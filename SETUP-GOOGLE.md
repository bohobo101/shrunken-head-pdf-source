# Setting up Google sign-in and Drive

Phase 2 needs a Firebase project and a Google Cloud OAuth client. Everything here is free.
Without these settings the Google features stay hidden and the app works as in Phase 1.

1. **Firebase** (console.firebase.google.com): Add project `shrunken-head-pdf`, Analytics off, Spark plan.
2. Build > Authentication > Sign-in method > Google > Enable.
3. Project settings > Your apps > Web (`</>`): register an app. Note `apiKey`, `authDomain`, `projectId`, `appId`, and the **Project number**.
4. **Google Cloud** (same project): APIs & Services > Library: enable **Google Drive API** and **Google Picker API**.
5. OAuth consent screen: External, app name, support email, scope `.../auth/drive.file` only, add yourself as a test user.
6. Credentials > OAuth client ID > Web application, authorised JavaScript origin `http://localhost:5173` (add your live address before launch). Note the Client ID.
7. Credentials > API key, restricted to your site address and the Google Picker API only.
8. Copy `.env.example` to `.env.local` and fill in the seven values. `.env.local` is ignored by git.

## Why only `drive.file`?

It is Google's narrowest Drive permission: the app can only see files a person picks in Google's Picker, and files it creates itself. It needs no Google security review. The catch is that the app can only save into a folder the person has chosen in the Picker, so the first save asks for a folder if the original's folder is not reachable.

## Open with

In Google Cloud, Drive API > Drive UI integration: set the Open URL to your site address, tick `application/pdf`, and tick "Importing". Drive then opens the site with `?state=...` and the app offers a button to load those files. That button only asks Google for access to the files. It never asks for an account with this app, because Marketplace rules allow one Google sign-in and no extra credentials.

## Live address and Marketplace listing (Drive "Open with")

Live address: `https://shrunken.afterdarkdesigns.co.uk` (Firebase Hosting custom domain, CNAME at IONOS).
When it is Connected, add it in three places:
1. Google Cloud > Credentials > OAuth client > Authorised JavaScript origins.
2. Firebase > Authentication > Settings > Authorised domains.
3. Google Cloud > API key restrictions > allowed website addresses.
Then: Google Cloud > Google Workspace Marketplace SDK > App Configuration (Drive integration, Open URL = live address, `application/pdf`), then Store Listing (name, descriptions, 128px and 32px icons, screenshots, privacy `/privacy/`, terms `/terms/`, support link).
