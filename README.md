# Pick n Choose quick commerce: working prototype

A clickable demo of the whole platform in one small static site: the customer app,
order updates on WhatsApp, the store and rider app, and the admin panel. Every part
shares one live state, so an order placed in the customer app shows up in the store
queue, on the rider's phone and in the admin panel as it happens.

It is a prototype. Nothing is live: no real orders, payments, messages or deliveries,
and the catalogue and prices are sample data. A bar across the top of every page says so.

## Put it on Vercel

There is no build step. Vercel serves the files as they are.

**Quickest: drag and drop**

1. Open https://vercel.com/drop and sign in.
2. Drag this folder, or the `.zip` it came in, onto the page.
3. Pick your team, name the project and select Deploy.

Vercel publishes it and gives you a live link to send to the client. Vercel also lets
you drop a static site without an account for a temporary link, which you can then claim.

**From a terminal**

```bash
npm i -g vercel
cd pick-n-choose-demo   # the folder you unzipped into
vercel            # the first deployment of a new project goes to production
vercel --prod     # use this for later production deployments
```

**From Git**

Push this folder to a repository and import it at https://vercel.com/new.
Choose the "Other" framework preset and leave the build command empty.

`vercel.json` only adds three response headers. One of them asks search engines not
to index the demo. Remove that header if you want the page to be found.

## Run it on your computer

Browsers do not load JavaScript modules from a file opened by double-click, so serve
the folder instead:

```bash
python3 -m http.server 4173
# or: npx serve .
```

Then open http://localhost:4173.

## A two-minute demo

1. **Customer app.** Add Royal Gala apples and a few other things. Open the cart, apply
   the FIRSTBEST coupon, add a tip and pay. No money is taken.
2. **Live tracking.** The order packs, leaves and arrives in about a minute. Part-way
   through, the picker asks whether to swap the apples for pears. Accept it, ask for a
   refund, or leave it and watch it refund by itself.
3. **WhatsApp bot.** The same updates arrive as messages. Try "Where is my order?" or
   "Reorder my regulars".
4. **Admin panel.** Watch the order cross the board with the rider on the map. Open
   Inventory to see stock drop, receive a case, or hide a product. Change a price or
   create a coupon and it shows in the customer app at once.
5. **Store and rider.** Switch off Autopilot and run an order by hand: scan items,
   mark the bag packed, accept the trip, collect with the handover code and finish
   with the customer's delivery PIN.

**Side by side** (on a laptop or larger) puts the customer, store and rider phones next
to each other. It is the best view for a screen share.

Good things to show: Kiwi starts out of stock, so tap Notify me, then receive a case in
Admin and the customer gets a back-in-stock notice. Pause the store from the store app
and the customer app says so. Take the rider offline and packed orders wait.

## What you should know before sharing

- **Each browser has its own demo.** The state lives in that browser's local storage.
  Tabs and windows on the same device stay in step with each other. Two different
  devices do not, because there is no server behind this prototype.
- **Reset demo** in the top bar clears everything back to the starting point.
- **Autopilot is on by default** so a visitor who only opens the customer app still
  sees an order travel. It can be switched off in the store app.
- **The catalogue is sample data:** 215 products in 34 categories across six departments
  (Fresh, Dairy and bread, Snacks, Drinks, Staples, Home care). Fresh produce uses real
  photos. Packaged goods use illustrated pack shots with made-up brand names such as
  Bakeleaf, Tok and Shwet, because the store's real brands and photos were not available.
  None of them is a real product. Swap in the real catalogue and photos before launch.
- **Light and dark theme.** The app follows the device's setting until someone chooses.
  The sun or moon button in the top bar switches it, and Account, then Appearance, offers
  Light, Dark and Match device. The choice is remembered on that device.

## What is simulated

| Area | In this prototype | In the live product |
|---|---|---|
| Payment | You pick a method. Nothing is charged and no card or UPI details are asked for | A payment gateway for UPI, cards, net banking and wallets |
| WhatsApp | A simulated chat inside the app | Approved templates sent through the WhatsApp Business API |
| Rider location | A drawn neighbourhood map with a timed route | Live GPS on a real map |
| Sign-in | None. You are "Sana", "Aamir K." or the store manager | Phone number and OTP, roles and permissions |
| Calls | A note explains the masked call | Number masking through a telephony provider |
| Invoice | A sample layout | GST invoice with HSN codes and tax lines |
| Sales history | Sample numbers, plus the orders you place | Real reporting |

The cart maths, fees, coupons, stock, substitutions, refunds and the order's journey are
real logic, not canned screens.

## Where to change things

| To change | Edit |
|---|---|
| Products, prices, stock, shelves | `src/data.js` |
| Delivery fee, free-delivery threshold, cash limit, ETA | `CFG` in `src/data.js` |
| How fast an order moves on autopilot | `D` in `src/data.js` (milliseconds per stage) |
| Customer, rider and store names, "Prepared by" line | `CFG` in `src/data.js` |
| Colours and type | the variables at the top of `src/styles.css`: one set for light, one for dark |
| Departments and categories | `DEPTS` and `CATS` in `src/data.js` |
| How the theme is chosen and remembered | `src/theme.js` |
| Logo | `assets/logo.png` and `assets/logo-mark.png` |
| Product photos | `assets/photos/<product id>.jpg`, on a white background |
| Category tiles | `assets/photos/cat_<category id>.jpg` |
| Bot replies | `chatSend` in `src/store.js` |

Files: `src/customer.js` (customer screens), `src/whatsapp.js`, `src/staff.js` (store and
rider), `src/admin.js`, `src/store.js` (state and the order engine), `src/ui.js` (shared
parts), `src/theme.js` (light and dark theme), `src/main.js` (shell and routing).

## Placeholders to fill

These appear in square brackets in the app and need the store's real details:
`[STORE ADDRESS]`, `[YOUR GSTIN]`, `[YOUR FSSAI NUMBER]`, `[PACKER NAME AND ADDRESS]`,
`[MAKER NAME AND ADDRESS]`
and the HSN `[CODE]` on invoice lines.

## Credits

Fresh produce photos are compositions made from the Fruits-360 dataset by Mihai Oltean,
licensed CC BY-SA 4.0. They are stand-ins for the store's own photography, and the
credit must stay visible while they are used. The packaged-goods pack shots are
illustrations drawn for this demo; their brand names are invented and any likeness to a
real brand is unintended. Libraries and fonts: Preact (MIT),
htm (Apache 2.0), Figtree (OFL 1.1), Satisfy (Apache 2.0). Full texts are in `licenses/`.

The Pick n Choose Supermarket name and logo belong to their owner and are used here
for this client demo.
