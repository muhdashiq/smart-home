# Home Display Companion · native shell

The iOS and Android Companion starts with region selection. Sign in to the selected project or create an account by email, then choose an existing household or create one in that region. The selected household appears by name. Owners and admins open a paired regional display to rename it or choose Daylight, Midnight or Garden. The theme label shows **From household** or **Set here**; **Use household theme** clears the override. A stale change prompts a reload. **Switch household** returns to the households available to this identity. **Choose region** leaves the regional session saved on this device; **Sign out** ends the current regional session. Existing phone web Companion handles pairing and board configuration.

## Configure a development build

1. Initialize each intended regional Supabase project and enable the `home_display` Data API schema as described in the [regional pilot](../../backend/regional/README.md). Enable email/password sign-in and configure confirmation email delivery.
2. In this directory copy `.env.example` to `.env.local`. Fill the HTTPS project URL and its **publishable** key (`sb_publishable_…`) for each region you want available. One configured region is sufficient. Expo embeds the `EXPO_PUBLIC_*` variables in the app. Keep server credentials in the regional backend.
3. For optional Google or Apple browser sign-in, configure that provider in the corresponding Supabase project's Auth settings. Register its Supabase callback URL with the provider. Allow the mobile return URL `homedisplaycompanion://auth/callback` in the Supabase redirect allowlist. Set the project's `EXPO_PUBLIC_EU_PROVIDERS` or `EXPO_PUBLIC_US_PROVIDERS` to the configured names, e.g. `apple,google`. This uses a browser authorization code exchange with PKCE. A development build registered for this app scheme is required.
4. With Node 24 and pnpm 11, run `pnpm install --frozen-lockfile` here. Use `pnpm exec expo run:ios` on a Mac with Xcode or `pnpm exec expo run:android` with the Android SDK and a simulator/device. Use your team's own bundle/package identifiers before distributing an app.
5. Choose the regional project, create an email account, confirm using the email link if required, then sign in. Create a named household, switch back to the list, select it again and sign out. Verify that another identity sees only its own households.

Supabase refreshes the session while the application is active. Its session and PKCE values are stored in bounded chunks in iOS Keychain or Android SecureStore under a key scoped to the region and HTTPS origin. The Android plugin handles backup exclusion. The session is retained when returning to the region. Test Keychain/Keystore behavior, assistive technologies, external sign-in and callback routing on actual native builds with configured accounts.

## Verify locally

Run `node --test secure-session.test.mjs` and `pnpm exec expo export --platform ios --platform android --max-workers 2` from this folder. The same checks run in CI. Export verifies platform JavaScript bundles. Native device installation and managed provider sign-in have separate acceptance checks. The regional integration suite independently exercises the Auth and PostgREST APIs with disposable email accounts.
