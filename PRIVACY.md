# Privacy policy

This extension collects no data.

- It only has access to the Stellantis login domains (`idpcvs.peugeot.com`, `idpcvs.citroen.com`, `idpcvs.driveds.com`, `idpcvs.opel.com`, `idpcvs.vauxhall.co.uk`).
- On those domains it reads only the redirect address at the end of the login, to extract the one-time OAuth code. It then shows that code on a page inside the extension.
- The code is never stored or logged. It goes to your clipboard only when you click **Copy**.
- When Home Assistant started the login (option "Use the Login Helper browser extension"), the extension opens your Home Assistant callback page with the code. It does this only for a Home Assistant address that you approved on the code page.
- It stores only the approved Home Assistant addresses, in the browser's local extension storage. You can remove them on the options page.
- It has no analytics, tracking or remote code, and it makes no network requests of its own.
