# SecondLook prototype

A clickable prototype of the product in [03_prd_and_strategy.md](../03_prd_and_strategy.md). The screens are plain HTML, CSS and JavaScript. `streamlit_app.py`, one folder up, shows them as a Streamlit app. To run it locally: `pip install -r requirements.txt`, then `streamlit run streamlit_app.py`. Opening `index.html` directly also works.

| The brief asks for | Where to click |
|---|---|
| First useful result in under 2 minutes | First screen: "Check this invoice". The check sheet shows how long it took |
| High-confidence case with evidence and citations | Utkal Office Supplies. Click any underlined source to highlight it on the invoice |
| Low-confidence or conflicting case, with review and override | Mahanadi Furniture (unreadable scan), ACME INV-2026-1204 (two order versions) |
| Correction and approval that update the log and trust | ACME INV-2026-1187: correct a check, approve, then open Trust record and Log |

**Working:** the seven checks, trust statuses, corrections, overrides, second approval, log and CSV export. Data stays in the browser.

**Mocked:** no AI model runs. The values "read" from invoices were entered by hand. Vendors, orders, people and past history are sample data. Messages are drafts, and nothing is sent or paid.

| File | What it holds |
|---|---|
| `data.js` | Sample invoices, orders and past history |
| `rules.js` | The seven fixed rules and the trust calculation |
| `app.js` | Screens and actions |

Claude wrote the code from the PRD.
