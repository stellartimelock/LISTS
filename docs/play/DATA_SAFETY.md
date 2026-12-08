# Mega List: Play Console Data safety answers (DRAFT, nothing entered in Play Console)

Based on code at 1.2.3 plus the permission changes in this branch (INTERNET and others blocked). Verified with `aapt2 dump badging` on a release build of this branch (LISTS-1.2.3-play.apk, same manifest as the AAB): USE_BIOMETRIC, USE_FINGERPRINT, VIBRATE, ACCESS_NETWORK_STATE, WAKE_LOCK, the wallet PICK_KEY permission and the app's own DYNAMIC_RECEIVER signature permission. Re-check the final AAB before submitting.

## Data collection and sharing

- Does your app collect or share any of the required user data types? **No.**
  - Google counts "collect" as sending data off the device. Mega List sends nothing off the device. Data processed only on the device (lists, the folder choice, the public key, clipboard text the user asked to paste) is not "collected".
  - Because the answer is No, the follow-up questions (data types, purposes, encryption in transit, deletion request) are skipped by the form.
- Per category, for reference: Location No. Personal info No. Financial info No. Health and fitness No. Messages No. Photos and videos No. Audio No. Files and docs No (reads and writes only the folder the user picks, on the device). Calendar No. Contacts No. App activity No. Web browsing No. App info and performance No. Device or other IDs No.
- Is all collected data encrypted in transit? Not asked (nothing is transmitted).
- Data deletion: not asked. Users delete their files, sign out in Settings, or uninstall.

## Other App content declarations

- **Privacy policy URL:** the published `https://megalist.stellartimelock.com/privacy.html` (custom domain DNS is pending; the interim URL is `https://mega-list-web.pages.dev/privacy.html`). It must be live and public before submission. Source: `docs/play/PRIVACY_POLICY.md` and `website/privacy.html` in this branch.
- **Ads:** answer **Yes** while the bottom StellarTimeLock wallet banner exists. Play counts a small banner promoting your own other app as a "house ad" ("Contains ads" label). Answer No is only defensible if the promotion lives in a menu section such as Settings, not on Home and List detail. See `RELEASE_READINESS.md`.
- **App access:** the app is gated by a first-launch setup. Reviewer instructions: "On first launch tap Choose folder, pick or create a folder and allow access, tap Next, then tap Create a new key, tick the box and tap Continue. No account or password is needed."
- **Target audience:** 13+ / general audience, not designed for children. No Families program.
- **Content rating questionnaire:** utility/productivity, no user-to-user content, no violence, no purchases. Expect Everyone / 3+.
- **Government, health, financial, news app declarations:** No. (The app only links to a crypto wallet listing; it is not itself a financial or crypto app. Check the Financial features declaration wording in the live console.)
- **Permissions declarations:** none needed. No SMS/call log, no all-files access, no foreground service, no exact alarm, no photo/video, no accessibility.
- **Advertising ID:** not used. Select "No" for the Advertising ID declaration (the merged manifest has no AD_ID permission; confirm in the final AAB).
- **App category:** Productivity. **Free, no in-app purchases.**
