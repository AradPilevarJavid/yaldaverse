# GTM and GA4 setup

Yaldaverse loads Google Tag Manager container `GTM-PMGW86WV` immediately on the
production GitHub Pages site. Vite removes the GTM snippets from development
and test builds. Consent Mode defaults to denied before GTM loads. The
analytics consent choice updates `analytics_storage`; advertising storage, ad
personalization, and advertising user data remain denied.

The consent record is versioned in local storage so a changed policy prompts
for a new choice. Visitors can reopen **Privacy settings** in the footer to
change their choice. If the choice cannot be saved, analytics stays disabled.
Event parameters are allowlisted: route, game/activity ID, fixed game mode,
language, and share action. Do not add names, room codes, poem/interpretation
text, Fal intentions, query strings, or other user-entered values.

## Connect GA4 in GTM

1. Create or select the GA4 property and a web data stream for
   `https://aradpilevarjavid.github.io/yaldaverse/`. The supplied Measurement
   ID is `G-G7RXMQ1V38`.
2. In GTM, add a Google tag with Measurement ID `G-G7RXMQ1V38`. Keep
   advertising features, remarketing, and ad-personalization tags disabled.
3. Require `analytics_storage` consent for the Google tag and all GA4 event
   tags. The default consent state is denied; the site's consent control sends
   an update only after a visitor chooses. Do not configure tags to send
   analytics data while consent is denied.
4. Disable the Google tag's automatic page view (`send_page_view: false`).
   Yaldaverse emits its own `page_view` event for React Router transitions.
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
6. Use GTM Preview to verify consent and tag mappings,
   then submit and publish the container. Preview the production site only;
   local previews intentionally do not load GTM.

## Verify collection

After publishing, visit the production URL and confirm in Tag Assistant that
the GTM container loads immediately. With consent denied, verify that no GA4
event tag fires; after allowing analytics, confirm that each route change
produces exactly one `page_view` and that other events carry only the allowed
parameters. Check **Reports → Realtime** in GA4. For DebugView, use Tag
Assistant Preview against the production site after granting consent and
confirm the six event names and their parameters.

The repository change installs GTM but cannot configure or publish the
container. Confirm that the Google tag and event tags are configured and
published in GTM before expecting GA4 events. The standard `<noscript>` GTM
iframe is also included for compatibility; configure no analytics tags to run
without JavaScript.
