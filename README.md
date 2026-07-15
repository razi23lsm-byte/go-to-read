# Go To Read

Go To Read is an Android reading and learning app that is publicly available on Google Play:

https://play.google.com/store/apps/details?id=com.chairulrazi.gotoread

The app is built as a native Android WebView application with a local HTML, CSS, and JavaScript experience, backed by Firebase/Firestore content in the production release. This public repository is prepared as a safe portfolio source release and intentionally excludes production credentials, signing files, local machine configuration, and release binaries.

## Features

- Reading home screen with curated reading recommendations, latest daily news, and premium book highlights.
- Book browsing by categories such as history, stories, religion and spirituality, end-times topics, afterlife topics, motivation, knowledge, social life, and translated books.
- Full-screen reader views for books and playlist-style reading content.
- Playlist reading flow with episode/page navigation, references, recommendations, and coin-based access rules.
- Daily news and global information sections for discovering current reading material and broader information.
- Local coin wallet, daily reward flow, spin reward flow, and rewarded-ad bridge for coin rewards.
- Premium subscription support through Google Play Billing, including purchase, restore, and premium status handling.
- Premium locks and guards for premium-only books and reading experiences.
- Legal, privacy, terms, and about pages bundled inside the app.
- Android WebView integration with safe-area inset handling, Android back-button coordination, and external-link routing.

## My Contribution

I developed Go To Read as an independent AI-assisted developer. My work included product design, feature planning, Android and WebView implementation, frontend implementation, reading and subscription flows, testing, debugging, release preparation, and publishing the app on Google Play.

AI tools were used as development assistance for ideation, implementation support, debugging, and documentation, while I directed the product decisions, integration work, testing, and release process.

## Tech Stack

- Kotlin
- Android WebView
- HTML, CSS, and JavaScript
- Firebase/Firestore in the production app
- Google Play Billing
- Google Mobile Ads
- Gradle Kotlin DSL

## Public Source Safety

This repository is configured for public portfolio use. The following files and data are excluded or replaced with safe placeholders:

- `local.properties`
- Gradle and IDE build/cache folders
- APK and AAB release artifacts
- Android signing keys and keystore files
- service-account files and Google service configuration files
- production Firebase configuration
- production AdMob identifiers
- personal contact details
- logs and temporary files

The public source uses Google sample ad identifiers where an ad ID is required by the Android integration. Production credentials and signing material should be kept outside Git and supplied only through a private release process.

## Notes

This repository is intended to demonstrate the project structure and implementation approach for portfolio review. It does not include private production configuration needed to connect to the live backend or sign a Play Store release.
