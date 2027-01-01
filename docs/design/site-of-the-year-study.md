# Site of the Year study for NIL Roster (Dec 31, 2026)

What the Awwwards Site of the Year winners and nominees from the last three years do with artistry, organization and navigation, and what NIL Roster borrows. Awwwards does not publish a ranked top five, so each year lists the winner, the Users' Choice and the strongest Site of the Month nominees.

| Year | Sites | What stands out |
| --- | --- | --- |
| 2025 | Lando Norris (OFF+BRAND, winner and Users' Choice), Messenger (Developer award), Dropbox Brand, Terminal Industries, Tracing Art | One signature idea carried everywhere (Lando's helmet and lime accent). An explorable little world (Messenger). A brand guide split into numbered chapters with the same type and spacing on every page (Dropbox Brand). The main action always in the top bar (Terminal Industries). A long scroll story (Tracing Art). |
| 2024 | Igloo Inc (winner and Developer award), Don't Board Me (Users' Choice), Zentry, Slosh Seltzer, David Whyte Experience | Portfolio companies shown as objects inside one explorable world, very little text per screen (Igloo). Useful content with strong copy and art direction (Don't Board Me). |
| 2023 | Lusion v3 (winner and Developer award), Noomo Agency (Users' Choice), Mana Yerba Mate, Inkfish | A portfolio that builds toward the contact step, with a creative menu and page transitions (Lusion). |

## What fits NIL Roster

1. **Dropbox Brand's organization** for the whole app: numbered chapters and an index, the same type scale and spacing on every screen. This matches the library look already in DESIGN.md.
2. **Igloo and Messenger's explorable world** for discovery: the Atlas puts every business and school on one map, and each opens into a viewer with their website, social accounts and latest news.
3. **Lando Norris's one idea** for athlete portfolios: each athlete gets a signature (their initials in their own brand color) that repeats through a scroll story with chapters, counting stats and a moving list of interests.
4. **Terminal Industries' always-visible action**: the chapter bar on a portfolio stays in view and ends with "Work with me".

What we leave out on purpose: full 3D scenes and heavy video. They are slow on phones, and most athletes open NIL Roster on a phone.

## What was built (branch feat/atlas-dossier-portfolio)

- **Atlas** at `/app/opportunities/atlas` and on `/demo?view=atlas`: map plus picture cards for saved businesses and recruiting schools, sorted into category chapters. Example entries show when nothing is saved yet, labeled as examples.
- **Viewer**: Overview (their own description and NIL Roster's fit read), Website (share picture and summary, and the live site inside the app when the site allows it), Social (accounts found on their site plus any the athlete adds), News & posts (their site's own news feed, plus a news search link).
- **Website reader** `GET /api/media/preview?url=`: reads a public page's title, share picture, icon, social links and news feed. It refuses private network addresses, checks every redirect, caps size and time, and rate-limits. No new services or keys.
- **Portfolio page** in Athlete Passport > public profile (and `/demo?view=portfolio` with a made-up athlete): a dark, animated scroll page. It uses only what the printable sheet may show; minors' mode leaves off city and social links. The printable sheet is still one tap away.

Sources: awwwards.com annual awards pages for 2023 and 2024, awwwards.com/annual-awards/winners, awwwards.com/websites/sites_of_the_month, annuals.awwwards.com/hall-of-fame, and CSSDA's 2025 Website of the Year (Dropbox Brand).
