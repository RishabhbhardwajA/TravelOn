# TravelOn feature guide

Use Node 22 and MongoDB with automatic index creation enabled. Install the locked packages with `npm ci --legacy-peer-deps`, then run `npm test` and `npm start`. Keep provider credentials in the deployment environment or the ignored local .env file.

## Explore

- Choose a destination, then open the calendar button for dates and guests. The weekend shortcut selects Friday through Sunday. On returning visits the destination field suggests previous searches stored in the browser.
- Filters combine a base nightly price range, property type, bedrooms, bathrooms, rating, and amenities. Dates exclude blocked nights and pending or confirmed reservations. On a search with dates, cards display the estimated total for the stay, including cleaning and configured tax. Sorting by price also uses those nights. Departure does not occupy a night.
- Choose Grid, Split, or Map. Only homes with public coordinates can appear on the map. The first 500 matching pins are returned. Moving the map filters loaded geolocated cards. Search this area runs a fresh search within the viewport. Select Clear all to remove bounds.
- Select the scale on up to three cards to compare. Use arrows or swipe when a listing has several images. The first card activation previews the property. The second opens it. On the property page, open Photos for room filters and zoom.
- Trip suggestions use recently opened homes, saved stays, locations, categories, price proximity, and reviews. Recent searches and view history stay in the current browser. If applicable, nearby places come from OpenStreetMap through Overpass, with external map search links as a fallback.

## Account menu

- **Profile & trips** stores a photo and biography, past stays, price alerts, and named trip boards. Open a stay to watch its base nightly rate or add it to a board. Alerts appear in the account menu when the host lowers that rate below the tracked value.
- **Trip boards** are private until the owner shares an invitation. Anyone with the invitation link and an account can join. Members can save homes, comment, vote, and estimate the base nightly cost per traveler. Only the owner can remove a home.
- **Inbox** contains conversations tied to a specific home and traveler. Guests start through Contact host. Hosts can reply or contact a booked guest through the dashboard. Open conversations refresh every 3.5 seconds and show the latest 100 messages. Other pages poll for unread counts every 45 seconds.
- **Trip planner** saves a text plan on this device per account. Generation sends the destination, duration, interests, and chosen language to the configured model. The plan can also be edited and downloaded without a provider key.
- **My bookings** includes guest-only PDF confirmations and access to the host. A completed, paid stay can earn one verified review badge. Test bookings cannot earn badges. Ordinary reviews remain available without a badge.
- **Language and currency** offer Hindi for common navigation, search, and booking controls, plus INR, USD, GBP, and EUR display estimates for browsing. Some secondary screens and messages remain English. Host content is shown as written. Checkout, reports, and receipts use INR.
- **Install TravelOn** appears on browsers that offer an install prompt over HTTPS or localhost. Other supported browsers can use their own install menu. Offline navigation displays a reconnect page. Private pages, messages, prices, and booking actions are not cached.

## Host setup

Existing listings keep their original cover photo and nightly price. Use Edit stay to add capacity, property type, amenities, bedrooms, bathrooms, and approximate public coordinates. A search specifying guests excludes homes without known capacity. Use a nearby landmark rather than a private street address.

Supply up to twelve JPEG, PNG or WebP files, up to 5 MB each. The first photo is the cover. Room names follow upload order, separated by commas. A new batch replaces the visible gallery. Old Cloudinary assets are retained.

From Host dashboard, open Manage calendar & earnings. Select a month for occupancy and custom rates. Enter a first night and an exclusive end date to block, unblock, price or reset dates. Special rates take precedence over Saturday and Sunday rates, then the normal price. The six-month chart shows gross confirmed booking value by check-in month, excluding new mock payments. It is not a payout statement.

## Configuration

| Variable | Effect when configured |
| --- | --- |
| CLOUD_NAME, API_KEY, API_SECRET | Existing Cloudinary integration for real uploads. |
| TRAVEL_TAX_PERCENT | Percentage applied to accommodation and cleaning after discounts. Defaults to zero. Configure the applicable rate before accepting payments. |
| TRAVEL_COUPON, TRAVEL_DISCOUNT_PERCENT | One case-insensitive code, discount greater than 0 and below 100, applied to accommodation only. Disabled when unset. |
| RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET | Both required for provider checkout. With neither, the app runs a visibly labeled mock checkout. Use test credentials and verify capture before enabling live payments. |
| SMTP_URL, MAIL_FROM | Enable confirmation emails with PDF attachments. With neither, PDFs remain accessible from My bookings. |
| RECEIPT_FONT | Optional absolute path to a server font supporting non-Latin property names. |
| OPENAI_API_KEY, TRAVEL_AI_MODEL | Enable itinerary generation. The default model is gpt-4.1-mini. The model must support the Responses API. |

## Operational limits

- Search and checkout use calendar dates and UTC day boundaries. The server recomputes totals before ordering. A unique partial MongoDB index holds the nights of each new reservation. Existing reservations are checked by date overlap. Confirm that production indexes are created before enabling orders.
- Mock payment holds expire after about 15 minutes. Real pending orders should be reconciled against Razorpay if a browser closes during payment. The app checks signatures, captured status, currency, amount, and order ID. It does not implement webhook reconciliation or automatic refunds. Cancelling a booking updates availability only.
- The map, weather, rates and nearby suggestions depend on external providers. Currency estimates come from Frankfurter and are cached for an hour. Missing rates fall back to INR. Check provider usage limits before public rollout.
- Email delivery is best effort. There is no retry queue. Never put live credentials in source control.
