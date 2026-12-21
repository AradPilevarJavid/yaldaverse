# GTM and GA4 setup

Yaldaverse loads Google Tag Manager container `GTM-PMGW86WV` only on the
production GitHub Pages origin, after the visitor opts into analytics. The
development server, tests, and local preview do not send analytics events.
Advertising storage, ad personalization, and advertising user data remain
denied. No GA4 Measurement ID is stored in the repository; configure it in the
GTM workspace.

The consent record is versioned in local storage so a changed policy prompts
for a new choice. Visitors can reopen **Privacy settings** in the footer to
change their choice. If the choice cannot be saved, analytics stays disabled.
Event parameters are allowlisted: route, game/activity ID, fixed game mode,
language, and share action. Do not add names, room codes, poem/interpretation
text, Fal intentions, query strings, or other user-entered values.

## Connect GA4 in GTM

1. Create or select the GA4 property and a web data stream for
   `https://aradpilevarjavid.github.io/yaldaverse/`.
2. In GTM, add a Google tag using the Measurement ID from that stream. Keep
   advertising features, remarketing, and ad-personalization tags disabled.
3. Disable the Google tag's automatic page view (`send_page_view: false`).
   Yaldaverse emits its own `page_view` event for React Router transitions.
4. Configure the Google tag and every GA4 event tag to require
   `analytics_storage` consent. Do not create advertising tags or no-JavaScript
   tracking tags.
5. Create one Custom Event trigger for each exact event name below, then create
   GA4 Event tags that forward the event parameters with the same names:

   | Custom Event trigger | Parameters |
   | --- | --- |
   | `page_view` | `page_path`, `language` |
   | `game_started` | `game_id`, `game_mode`, `language` |
   | `game_completed` | `game_id`, `game_mode`, `language` |
   | `fal_hafez_drawn` | `game_id`, `game_mode`, `language` |
   | `share_clicked` | `game_id`, `game_mode`, `share_method`, `language` |
   | `language_changed` | `language` |

   Use Data Layer Variables for the listed parameters. Do not forward the
   browser's full URL, query string, referrer parameters, user-entered text,
   room identifiers, or user properties.
6. Use GTM Preview to verify the consent-required behavior and tag mappings,
   then submit and publish the container. Preview the production site only;
   local previews intentionally do not load GTM.

## Verify collection

After publishing, visit the production URL, choose **Allow analytics**, and
confirm in Tag Assistant that the GTM container loads only after the choice.
Check that refusing analytics produces no GTM/GA4 request and that changing a
route emits one `page_view` in the data layer. Then check **Reports → Realtime**
in GA4. For DebugView, use Tag Assistant preview against the production site
after granting consent and confirm the six event names and their allowed
parameters. Do not test by adding a Measurement ID to source or by enabling
analytics on localhost.

The standard `<noscript>` GTM iframe is included for compatibility and is
removed from Vite's non-production HTML. A static GitHub Pages document cannot
conditionally render that iframe based on a consent value when JavaScript is
disabled. Keep all GTM no-JavaScript tags disabled; if policy requires blocking
even the iframe request before consent, remove the noscript iframe or move to a
host that can gate the response server-side.
