# Ahmzeal Bathroom — Receipts & Quotations

A single page: fill in a receipt or quotation, then share or save it as an **image** or **PDF**.
No login, no server, no database.

## Run it

Needs Node.js 20+.

```bash
npm install
npm run dev
```

Open the address it shows. To use it on your phone, connect the phone to the same Wi-Fi and open the
"Network" address it prints (e.g. `http://192.168.0.5:5173`).

## Change the shop details

Edit **`src/shop.ts`**: name, services, address, phone numbers, bank details, colour, footer note and
the starting receipt number (229 → RC-000229).
For a logo, put the image in the `public` folder named **`logo.png`**.

## Put it online (optional, free)

`npm run build` makes a `dist` folder. Drag that folder onto <https://app.netlify.com/drop>
(or upload it to Cloudflare Pages) and you get a link you can open on any phone.
Sharing a file straight into WhatsApp only works on a phone when the page is opened from an `https://` link,
so use the online link on phones.

## Notes

- Each phone/browser keeps its own receipt counter; you can always type the number yourself in the **No.** box.
- The form you're filling is kept if the page is closed; tap **New** to clear it.
