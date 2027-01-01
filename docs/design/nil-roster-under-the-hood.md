# NIL Roster: everything under the hood

Guy's brief (Jan 1, 2027): NIL Roster should be where an athlete learns and runs sports
marketing, sports business, personal branding, self-development and career development,
with every capability in one place, so they never need to leave. The bar is the depth of
Secrets of Athleticism: the body has systems, and so does an athlete's career.

This map lists what the app should hold, what exists today, and what needs Guy's yes.

## 1. The five systems of an athlete's career

| System | What the athlete needs to do | In NIL Roster today | Next |
|---|---|---|---|
| **Identity** (personal branding) | Know their story, colors, voice, audience | Profile, brand colors, Profile Preview, portfolio with 5 designs and brand studio (PR 38) | Voice guide from their own posts; brand audit score |
| **Proof** (performance record) | Show verified numbers, film, training | Stats, highlights, verified badges (`verifiedBy`), training log proof lines | Vanta and GameSpeed results flowing in live; Houze Evidence tab sync |
| **Market** (sports marketing) | Find who pays, see fit, pitch | Matches, Atlas with schools/businesses filter, "Who's paying" filter, sponsor source links, dossiers | Saved lists, pitch tracker, outreach drafts, reply tracking |
| **Business** (sports business) | Price, contract, invoice, tax, comply | Deal tools, disclosure helpers (existing) | Rate card by follower count and market, contract red-flag reader, 1099 and tax set-aside tracker, state law and school policy lookup |
| **Growth** (self and career development) | Learn, plan life after sport, build a network | Agent mode, Houze eligibility tracker and life after sport (Houze PR 90) | Lessons track inside NIL Roster, mentor and alumni network, internships from the same sponsor pool |

## 2. Everyone who pays athletes

The Atlas now tags every entity with one of these (`src/atlas/orgTypes.ts`):

- **Brands**: national and regional companies
- **Local businesses**: restaurants, gyms, dealers, shops (Google Maps, Yelp, BBB, SBA)
- **Nonprofits**: charities and community causes (ProPublica Nonprofit Explorer, IRS search)
- **Booster clubs**: school supporter groups
- **Alumni groups**: chapters and associations
- **NIL collectives**: groups that pool donor money for a school's athletes
- **Agencies**: marketing and talent agencies that place athletes
- **Events and camps**: camps, clinics, tournaments, appearances
- **Open calls**: job posts and public asks for a spokesperson, ambassador or sponsor
- **Schools**: programs for recruiting

Kinds of paid deal (15): social posts, appearances, autographs, camps and clinics,
spokesperson, brand ambassador, commercials and shoots, licensing and merch, affiliate codes,
product seeding, charity campaigns, speaking, coaching and lessons, content creation,
equity or revenue share. Each org type lists the deals it usually pays for.

## 3. Sources catalog

| Source | What it gives | How we use it now | Limits |
|---|---|---|---|
| Google Maps and Places | Local businesses near the athlete | Search links; Places API already wired in the app | Paid API key, existing setup |
| Yelp | Reviews, local businesses | Search links | Fusion API needs a key (Guy's yes) |
| BBB | Business reputation | Search links | No open API |
| SBA certification search | Small, minority and veteran owned businesses | Search links | No key needed for the site |
| ProPublica Nonprofit Explorer | Nonprofit filings | Search links only | Its data terms bar charging or ads, so no live integration |
| IRS Exempt Organizations (EO BMF) | Every US nonprofit, public domain | Search link | Bulk import needs a DB table (Guy's yes) |
| Chambers of commerce | Local member businesses | Search links | Each chamber differs |
| Indeed, LinkedIn Jobs | Open calls for ambassadors and spokespeople | Search links | No free posting API |
| School and collective NIL pages | Booster, alumni and collective contacts | Search links with the school name | Manual |
| Houze | Athlete profile, goals, evidence | Read through Houze AI connector today | Needs a Houze-side read API for NIL Roster |
| Vanta, GameSpeed | Verified movement and speed numbers | `verifiedBy` badge on stats | Needs an export or shared table |

Rule: links open in a new tab today; each one becomes an in-app result as its data source is
added, so the athlete stays inside NIL Roster.

## 4. Keeping athletes in the app

- Every outbound search is a stepping stone. The goal is an in-app card for each result.
- The portfolio is the athlete's home page; posts, proof and brand live there.
- Agent mode answers questions in place instead of sending people to search engines.
- Lessons and daily prompts (brand tip, pitch of the day, money check) give a reason to return.

## 5. Data and privacy

- Photos are resized and stripped of location data on the device. With cloud media on
  (VITE_ENABLE_CLOUD_MEDIA), photos and video files up to 50 MB go to the private
  portfolio-media bucket, one folder per user, shown through signed links. Without it,
  twelve photos at most are saved with the profile.
- Video files stay on the device (IndexedDB) and show only on the owner's own preview.
  Video links (YouTube, Vimeo, Hudl and others) show on the public page.
- Minors: posts and contact details follow the existing minors mode; nothing from a minor's
  profile is used in public examples.

- Share links (/p/<12 letters>) are a snapshot the athlete makes and can turn off. Pages are
  noindex. The browser rebuilds the page from the stored copy with the same checks as the
  app, so a tampered copy can't add links or scripts. Under 18, a parent or guardian must type
  their name and approve before the link works (database rule), and the city, social links
  and reference names stay off.
- People reach the athlete through a contact form on the page; the athlete's email is never
  shown. Messages land in the athlete's inbox under Share and export.

## 6. Tools for every role (Team Hub, /app/team)

| Role | New | Already there |
| --- | --- | --- |
| Athlete | Share link, portfolio PDF, media kit PDF, data download, rate card, contract check, references | Atlas, Recruiting Desk, deals and tax set-aside |
| Parent or guardian | Guardian approval and inbox for minors, contract check | Family brief, agent check, state rules |
| Coach | Prospect board, references for athletes | State rules, NIL Hub |
| Recruiter | Prospect board with stages, ratings, follow-ups and CSV | Program search, Atlas |
| Manager or agent | Client board, rate card, contract check | Agent check, pipeline |
| School or club admin | Contract check, roster board | Deal log and compliance CSV, state rules |

The rate card and contract check run on the device. Rates are starting ranges, and the
contract check is not legal advice.

## 7. Nonprofits from the IRS list

The IRS Exempt Organizations Business Master File is loaded into nonprofit_orgs by
scripts/import-irs-eo-bmf.mjs (one state or all, --dry-run to count first). The Atlas
sponsor panel searches it by state, city, name and focus (sports, youth, schools,
community foundations, civic clubs) when VITE_ENABLE_NONPROFIT_SEARCH is on. Each result
links to its public filings on ProPublica.

## 8. Needs Guy's yes

1. Built, waiting: apply the two migrations and turn on the three switches. Supabase's free
   plan holds 1 GB of files; more needs the Pro plan (about $25 a month).
2. Built, waiting: run the IRS import after the nonprofit migration.
3. Yelp Fusion or other paid data keys.
4. Houze read API for NIL Roster (Houze repo change).
5. Vanta and GameSpeed export of verified numbers.
