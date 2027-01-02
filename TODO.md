# TODO: Mind and Behaviour Clinic revamp

*Shri Gurudev Kripahi Kevalam.*

The site's to-do list, in order. The design rules are in [DESIGN.md](DESIGN.md), and how to run the lab is in [lab/README.md](lab/README.md). Branch: `revamp`.

## Tomorrow (2027-01-02): goal by end of day
Done in this order. Steps 2 and 3 run side by side.

1. **Glass UI first.** This is the UI kit every page uses:
   - the nav
   - the full-screen menu (its layout is to be discussed when we get there)
   - the buttons, including the glass maps button
   - the ticket for the HealthPlix code

   Content is dither; UI and HUD are light, frosty glass (see DESIGN.md). It must be lightweight: the frost is made from the field's own dots, not `backdrop-filter`, which is heavy on phones. Look in the vault first, for example the Codrops Liquid Glass demo (cd-LookbookHoverEffects, demo 07).
2. **Page scaffolding, starting with About.** Each page gets its folds blocked out with real text or placeholders, the field underneath and the nav. Pages are listed below.
3. **Homepage, folds 4 and 5** (in parallel with step 2):
   - **Fold 4, the clinic gallery:** 5–6 new photos from the clinic, each arriving through the dither. Use placeholders until the photos come.
   - **Fold 5, where and when:**
     - **The map:** a dotted map of India, drawn statically in the field's own dots and seen **in perspective**, zooms with scroll to Bihar, then Patna, then Kankarbagh, then the clinic. The last step is a simplified dotted street map around the clinic, with Manju Sinha Smriti Park as the landmark and a pin that breathes. It uses OpenStreetMap data, so the footer credits OSM.
     - **Beside the pin:** the address, the hours, and a **glass button with a maps icon** that opens the location in Google Maps (25.601648, 85.156080).
     - **Online:** a glass ticket with **HP1014** in large type, copied on tap, plus the link to download the HealthPlix app. The four booking steps go in its small print.
     - The footer sits under this fold.
4. **Transitions from the menu to each page, made smooth.** It should be good enough by end of day.

## Next (from 2027-01-02, evening)
- **Gallery side photos:** the breathing dither of the focus-mode side cards, plus chromatic aberration growing toward their edges; the centre photo stays clear.
- **Gallery drag:** a sideways drag or flick with momentum that snaps to a photo (vertical swipes stay the page's scroll).
- **Full About revamp** (curators, 2027-01-02: "the one we dislike the most, it has nothing going for it"). The scaffold works, but next to the home page it has no moment of its own. Discuss first: one or two signature moments in the home's spirit (e.g. the timeline as a scroll-scrubbed journey through the years, not a list), then rebuild it in one pass. Keep what was approved: the dark timeline card with weight, the hero's weight and waves, the associations lane on glass, the glass buttons, the small footer.
- **Full Visit & Consult revamp** (the contact page): same verdict as About. It can borrow one of the moments from the About discussion. Keep what was approved: the dark row cards, the walker that sits in meditation and the twirling phone (with their waves), the letter rise, the number's slot-machine reel, the map with Navigate, the doctor code.
- **Treatments: build it.** Not discussed yet (see Pages below), so discuss first. It is hidden from the menu until it exists (`PAGES` in `lab/glassmenu.js`).
- **Going live:** move the new site to the root (hero4 → `index.html`, about and visit beside it, fix paths), the old site under `/old/`, hide the ⚙ panel and the HUD, meta tags, favicon, shrink the card images, then merge `revamp` → `main` for Vercel.
- Location is dropped from the home page (decided 2027-01-02). The hero buttons were scrapped; the ending has Book online, Call and Email.
- **Gallery → navy with the seams:** the grid's seams should take part in the transition, with our round dither dots. Options on the table: (1) navy dots come out of the seams and spread into the photos, (2) the seams open and show navy, (3) pale dots light the seams, then navy spreads. For now it dithers straight into navy (the fallback). The merge and shader tries are in the 2027-01-02 session log.

## Pages
| Page | What goes in it |
|---|---|
| **Home** (5 folds) | 1 hero · 2 About / trust · 3 Specializations ring (focus mode) · 4 clinic gallery · 5 map + hours + online ticket + footer |
| **About Dr. Manish Kumar** | the timeline (below) · fellowships · the two videos · testimonials · profiles and reviews (Paras HMRI, JustDial) |
| **Visit & Consult** | the full version of fold 5: in person (address, landmark, hours, phone numbers, email, map) and online (HealthPlix: 4 steps, code HP1014, helpline 1800 1020 127, support@healthplix.com, app download) |
| **Treatments** | **done last; not discussed yet.** The content is three groups: Psychiatric (11), Psychological (6), Lab & Pharmacy (7), listed in the old `services.html` |

The template leftovers were deleted on 2027-01-02: 148 files, including `doctor.html`, `department.html`, the blog pages, `elements.html`, `main.html`, `Doc/`, `assets/scss/` and the stock images.

### The About timeline (port daddyyankee's, faithfully)
From our capture, `IdeaVault/sites/s005-daddyyankee` (the timeline code `fp`/`Db`/`ka` is in `app.js`; the CSS classes are `tl_*`):
- **The year counter:** large sideways digits (`writing-mode: vertical-lr` + `rotate(180deg)`), in a narrow left column (about 27.5%), sticky at the middle of the screen. The content scrolls past on the right.
- **Odometer digits:** each digit is a masked column of the numbers 0–9 that rolls by `translateY`. Only digits that change roll. Each higher digit lags by `0.12 s`.
- **The year follows scroll:** each entry has its own year, reached as the entry crosses the middle of the screen; between entries the year counts smoothly.
- **Its timing:**
  - the roll eases towards whole numbers (settle 0.6)
  - it glides to a stop (inertia `0.45 s power3.out`)
  - a fast scroll switches to quick rolls (`0.3 s power2.out`)
  - after 0.3 s still, it snaps to the exact year (`0.6 s power2.inOut`)
- **Era labels** swap with a masked slide (−140% / 140%, `0.6 s power3.inOut`) when the year crosses a set point. Our eras: *Training / Practice / The clinic*.
- **Our entries:** MBBS (Hons.), PMCH Patna → DPM, CIP Ranchi → MD Psychiatry, CIP Ranchi → clinical attachment in Neurology, PGIMER Chandigarh → Senior Resident, RINPAS Ranchi → Senior Consultant Psychiatrist, Paras HMRI → Mind and Behaviour Clinic (25+ years). **The years are placeholders** until the client sends them.
- Entry text fills letter by letter as it passes the middle, like the About lines on the home page.

### Videos (About)
There are two: the Paras HMRI feature (`youtube.com/embed/TqBVC-P3OoQ`) and the Republic TV feature (`youtube.com/embed/j1jz3lXbHBk`).
- Each gets a **short muted clip we host ourselves** (6–10 s, about 1 MB). It plays when it's in view and pauses when it leaves, dithered, and clears as it reaches the middle of the screen. A tap loads the real YouTube player with sound.
- With only two videos there's no carousel: each gets its own full-width moment, labelled with its channel.

### Testimonials (About, not the home page)
Five reviews were scraped from Google reviews: Surabhi, S. Saha, K. Kumar, D. Kumar, A. Anand. The real names aren't confirmed, so **show the names and pictures blurred**.

## Smoothness pass (crucial: not even slight lag)
- **The ring view still lags slightly. Profile it first.**
- Warm up shaders and textures during the preloader, and `img.decode()` images before they show.
- **Smaller images:** WebP/AVIF, sized for phones. The ten card images are about 9.5 MB now.
- Move things only by transform and opacity, cap drawing density, and pause work that's off-screen.
- No live embeds until a tap (see DESIGN.md).
- **Research for later:** techniques to load heavy animations during the preloader so everything is smooth from the first frame.

## Testing
- **No-cache dev server:** add a `Cache-Control: no-store` header to IdeaVault `tools/serve.mjs`. Needs the curators' OK first.
- **Real phone over Wi-Fi:** may need a firewall rule, which the curators run.
- **Android over USB:** `chrome://inspect`.
- **DevTools:** 4× CPU slowdown plus the frame-rate meter, to test like a mid-range phone.

## Smaller items
- **Focus dots:** very rounded squares with a slight outline and a better colour. They vanish against the dither now.
- **Proof line per condition** in the open card: ten short lines on how Dr. Manish Kumar is equipped for each condition. Every card shows the same placeholder now.
- **Fold 3:** where the ring settles (open question D), now that the art is in.
- **Desktop layout,** once the phone version is final.
- **Vault pass, once the site is final:** list the reusable effects from this site in IdeaVault's to-dos.

## Facts: placeholders until the client confirms
| Fact | Placeholder / status |
|---|---|
| Clinic hours | **Monday–Friday 8:30 AM – 7:00 PM, Saturday 8:30 AM – 6:00 PM** (confirmed 2027-01-02). Dr. Kumar takes very few holidays a year (e.g. 1 Jan 2027, the first in 5–6 months) |
| Timeline years | placeholders, to come from the client |
| PIN | **800020** (the old site said 80020, which is wrong) |
| WhatsApp number | unknown |
| Facebook | the old link is `facebook.com/sai4ull`: is it the clinic's? |
| Public email | the old site shows a Gmail address: confirm it's the public one |
| Testimonial names | unknown; blurred until then |
| Clinic photos | 5–6 new ones coming |
| "25+ years" vs "over two decades" | "25+ years" is signed off |
| Old-site links | the HealthPlix helpline dials the clinic; the support mailto opens the clinic's own email; the social links go to `#` |

**Address:** G53, People's Cooperative Colony, Kankarbagh, Patna 800020, Bihar. Landmark: near Manju Sinha Smriti Park.
**Phone numbers:** +91 8969669118 · +91 0612 3555060.
