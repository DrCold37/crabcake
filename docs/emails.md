# Emails

Every email from Crabcake has one look: the clay town picture with the logo, a white card and a sandy foot. It lives in `letter` in `functions/api/_mail.js`, with the pieces (title, text, box, button) above it.

- **Code email:** sent by itself after a purchase (`codeLetter`).
- **The owner's own emails:** `/reply`, linked from `/codes` and nowhere else, with the same password. The owner fills in the parent's address, a subject and the message, sees the finished email, then sends it. It goes out from hello@crabcake.kids through Resend, and a copy comes back to that address. The site keeps nothing. It arrives as a new email, not inside the parent's earlier conversation. A preview sends real emails too when `MAIL_KEY` is set there.
- The picture is `assets/email/banner.jpg`, made from `docs/email-banner.html`. It is a JPEG because some mail apps can't show WebP. Emails already sent keep pointing at it, so never delete it, and give a new picture a new name.
- Mail apps drop style sheets and web fonts, so styles are inline and the layout is tables. Junk folders hide pictures, so the email must read well without them. Always send a plain text version too, and keep links few: both help it stay out of junk.
- No tracking: leave open and click tracking off in Resend, because the privacy page promises none.
