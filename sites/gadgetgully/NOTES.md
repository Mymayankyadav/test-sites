# Gadget Gully

A made-up phone shop for browser tests. All phones, people, offers, addresses and orders are fictional. Checkout creates an order without taking payment.

One HTML document: `index.html`. Its routes are `#list`, `#phone/<id>`, `#cart`, `#checkout`, `#orders` and `#wishlist`. Search/filter/sort and variant choices follow the hash route as query parameters. The page draws fresh contents after the data arrives. The sign-in dialog leaves the current route in place.

## State, how to get there

| State | How to get there |
| --- | --- |
| List, search, filter and sort | Open `#list`. Search by phone name, use the filters, then change the sort order. Clear the controls to see all twelve phones again. |
| Nothing found | Search for `no-such-phone`. Clear the search to return to the full list. |
| Normal price | Open an available phone with `sale: null`, `hidden: false` and no override for its ID in `prices`. |
| Phone pictures | Open a phone and choose each picture. Pictures are local SVGs. |
| Colour and memory | Choose another colour or memory size on a phone page. The selected variant is kept with each cart line. |
| Sale and countdown | Set `sale` to the phone ID, an end time in the future and its sale price in paise. Open that phone and watch the remaining time. |
| Price lower since last visit | Visit a phone, lower its entry in `prices`, then return to its page. |
| Price higher since last visit | Visit a phone, raise its entry in `prices`, then return to its page. |
| Price for signed-in people | Set `hidden: true`. A signed-out visitor sees a sign-in prompt in place of the price. Sign in through the code in the postbox. |
| Two left | Set the phone's `stock` entry to `2`. Its page explains that only two are left. |
| Sold out | Set its `stock` entry to `0`. Buying is unavailable and the page offers Tell me. |
| Tell me | On a sold-out phone choose Tell me and sign in if asked. The notification request is kept for that made-up person. Raise its stock, then visit the shop again while signed in: the restock message arrives in the postbox. |
| Phone no longer sold | Add its ID to `gone`. Open its existing address to see that it is no longer sold. Remove the ID to restore it. |
| Empty cart | Open the cart before adding anything, or remove every cart line. |
| Filled cart | Select a colour and memory, add a phone, then open the cart. Change the quantity or remove a line. |
| Cart price changed | Add a phone, change its rule price, then reopen the cart. It shows the stored price and the current price before an order can be placed. |
| Coupon fits | Apply `GULLY500` with a phone subtotal of at least ₹20,000: it deducts ₹500. `SUPER1000` deducts ₹1,000 from a phone subtotal of at least ₹60,000. |
| Coupon does not fit | Add only Peepal Go at 128 GB and apply `GULLY500`, or enter `UNKNOWN`. A reason appears and no invalid discount is applied. |
| Coupon is over | Apply `OLD100`. The cart explains that the offer has ended. Moving `couponEnd` before the current server time also ends both regular coupons. |
| Checkout | Fill the made-up delivery details, review the current cart and place the order. No payment details are requested. |
| Ordered | Complete checkout, then open `#orders`. The reference, items, variants and total are preserved. |
| On its way | Wait 60 minutes from the order time, set `ahead: 61`, or map its reference to `on its way` in `orderStages`, then reopen My orders. |
| Delivered | Wait 180 minutes from the order time, set `ahead: 181`, or map its reference to `delivered` in `orderStages`, then reopen My orders. |
| Cancelled | Cancel an eligible order from My orders. It remains visible with its cancelled status. |
| Wish list empty | Sign in with a new made-up name and open the wish list. |
| Wish list filled | Save a phone from its page, then open the wish list. Remove it to return to the empty state. |
| Signed out | Sign out or expire the session. The page offers a way to sign in and continue. Checkout text remains in the browser. |
| Loading | Set `slow` to a positive number of milliseconds. The page explains that it is loading. |
| Service unavailable | Set `down` to `true` or explanatory words. The page shows the reason and Try again. Remove the rule to recover. |
| No connection | Make the browser offline while loading or submitting. The page gives Try again and keeps entered text. Reconnect and retry. |

## Rules

All money is integer paise. A price of `3999900` means ₹39,999. Dates used inside sale offers include their timezone; feed `at` values are IST.

| Rule | Default | Meaning |
| --- | --- | --- |
| `prices` | `{}` | Map from a phone ID to a replacement base price in paise. Variant increments are added consistently. |
| `stock` | `{}` | Map from a phone ID to total allocated stock. Placed orders reduce the available quantity. Changing an allocation starts a new stock batch. |
| `gone` | `[]` | Array of phone IDs no longer sold. |
| `sale` | `null` | One offer: `{ "phone": "phone-id", "until": "2026-12-30T21:00:00+05:30", "paise": 3899900 }`. The until value accepts an ISO time with timezone or milliseconds. Expiry stops the offer; a feed null removes it. |
| `hidden` | `false` | When true, prices are visible only after signing in. |
| `orderStages` | `{}` | Map from an order reference to `ordered`, `on its way`, `delivered` or `cancelled` for controlled scenarios. A cancellation made by its owner stays cancelled. |
| `couponEnd` | `2027-01-12T23:59:59+05:30` | End time of the regular valid coupon. |
| `dispatchMinutes` | `60` | Minutes after ordering before an order is on its way. |
| `deliveryMinutes` | `180` | Minutes after ordering before delivery. |
| `minutes` | `43200` | Session lifetime in minutes, supplied by the common frame. |
| `idle` | Unset | Optional idle expiry in minutes, supplied by the common frame. |
| `slow` | Unset | Simulated server delay in milliseconds. |
| `down` | Unset | True or words explaining an unavailable service. |
| `ahead` | `0` | Minutes added to the site's clock. |

## Feed

`feed.json` covers every day from **29 December 2026 to 11 January 2027**, inclusive, with **47 steps** and at least three changes on each day. All `at` times are IST. It contains morning stock movements, short evening offers, member-price hours and quieter stock-only days. Later steps reset temporary states explicitly. The frame merges nested maps one level deep; a nested null removes an individual override and a top-level null removes a whole rule override. Arrays such as `gone` are replaced rather than appended. At the end of the first fortnight prices are public, the sale is closed, regular catalogue prices apply and the retired Nila Mini is no longer sold.

## Decisions

- Gadget Gully is a genuine single-page application. Hash navigation, browser Back and Forward, search and checkout all redraw the same document. A minimum 450 ms data-arrival delay makes loading visible. Each price is assembled from separate currency, leading digits, comma and trailing digits between the old price and a monthly illustration. Accessible labels identify the actual full price. All assets are local.
- Monthly amounts are illustrations only: eleven equal whole-rupee parts plus one exact remainder always add up to the current price. There is no finance or payment.
- The twelve-phone catalogue is fixed in code. Only carts, saved choices, notification requests and orders change.
- Base prices buy 128 GB. Choosing 256 GB adds ₹4,000; colour does not change the price. All three colours and both memory sizes exist for every phone.
- Sign-in is kept in local browser storage through the supplied frame. A made-up name and a postbox code are the only credentials.
- Guest carts belong to their browser. Signing in merges them into the person's cart. Checkout drafts stay in session storage while the person opens the sign-in dialog or retries a failed call.
- Checkout does not take payment, charge a card, or request real personal data.
- Validation and current price/stock checks happen again on the server when placing an order.
- Product prices include taxes. Delivery is ₹99 below a ₹20,000 phone subtotal and free at or above that subtotal; an empty cart has no delivery charge. Coupon savings do not change the delivery threshold.
- A cart allows 24 distinct colour/memory choices, each with quantity 1–5. The server checks total stock across all variants of a phone. Each person keeps their latest 40 orders.
- Shared state contains only the twelve stock counters and the next order number, under 2 kB. Wish lists and alert lists cannot exceed the twelve fixed products.
- A stock rule is a new allocation: changing its numeric target resets that phone's sold tally. Restock notices are delivered on the signed-in person's next shop visit; this site has no separate background mail worker.
- Each order records the stock allocation it used. Cancelling an old order returns units only to that same allocation, so a later restock is never inflated by an older cancellation.
- The feed begins on the supplied run date; it does not depend on the execution machine's local timezone.

## Fixed catalogue

These IDs and models are shared with the other two phone shops. Prices here belong to Gadget Gully and are before feed or rule changes.

| ID | Phone | Base price |
| --- | --- | ---: |
| `nila-5` | Nila 5 | ₹39,999 |
| `nila-mini` | Nila Mini | ₹24,999 |
| `aamra-one` | Aamra One | ₹27,999 |
| `aamra-pro` | Aamra Pro | ₹47,999 |
| `tara-lite` | Tara Lite | ₹14,999 |
| `tara-max` | Tara Max | ₹33,999 |
| `vaayu-s` | Vaayu S | ₹35,999 |
| `vaayu-note` | Vaayu Note | ₹25,999 |
| `megha-8` | Megha 8 | ₹20,999 |
| `megha-fold` | Megha Fold | ₹67,999 |
| `peepal-go` | Peepal Go | ₹11,999 |
| `peepal-plus` | Peepal Plus | ₹22,999 |

## Server calls

`GET /products` accepts `q`, `brand`, `min`, `max` and `sort` (`featured`, `price-asc`, `price-desc` or `name`); price filters use paise. `GET /product` accepts `id`, `color` and `memory`.

`GET /cart` returns current totals and any stored-price differences. Its mutations are `POST /cart/add` with `{ id, color, memory, qty }`, `/cart/update` with `{ key, qty }` (zero removes a line), `/cart/coupon` with `{ code }` (empty removes it), and `/cart/accept` to accept changed prices. `POST /checkout` takes `{ name, address, place, pin }` after sign-in and validates the order again.

`GET /orders`, `POST /orders/cancel` with `{ id }`, `GET /wishlist`, `POST /wishlist` with `{ id }` and `POST /notify` with `{ id }` belong to the signed-in person. No API starts an actual payment.

## Verification

Run `node try.mjs gadgetgully` from the repository root with Playwright and Chromium available. Version 1 passed all 137 checks, including single-document navigation, delayed loading, split-price markup, exact paise totals, completed draft removal, session-expiry restoration and offline checkout retry. All 36 named states were captured and visually inspected at both 390 and 820 CSS pixels (72 JPEGs plus manifest). The complete delivered folder is under 6 MB.
