{
const KEY = 'secondlook-v1', $ = s => document.querySelector(s), app = $('#app'), dlg = $('#dlg');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEYS = Object.keys(CHECKS);
const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const lower = c => c === 'gst' ? 'GST type' : c === 'amount' ? 'amount against PO' : CHECKS[c].toLowerCase();

function fresh() {
  const events = [];
  for (const [v, p] of Object.entries(PAST)) for (const c of KEYS) [...p[c]].forEach((k, i) => {
    if (k !== '-') events.push({ v, c, inv: p.list[i][0], t: +new Date(p.list[i][1] + 'T12:00'), k: { c: 'ok', w: 'wrong', f: 'fold' }[k] });
  });
  return { name: '', started: false, firstMs: 0, po: {}, inv: Object.fromEntries(Object.keys(INVOICES).map(k => [k, { status: 'new', rev: {}, accepted: [] }])), events, log: [], head: [] };
}
let S = fresh(), t0 = 0, pending = null;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.inv && s.events) S = s; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const who = () => S.name || 'Reviewer';
const log = (id, head, body = '', by = who()) => S.log.push({ t: Date.now(), who: by, inv: id && INVOICES[id].no, v: id && INVOICES[id].vendor, head, body });

/* ---------- reading the state of one invoice ---------- */
function past(vendor, id) {
  const old = PAST[vendor]?.list || [];
  const head = (HEADSTART[vendor] || []).filter(p => S.head.includes(p[0])).map(p => [p[0], p[1]]);
  const box = Object.entries(INVOICES).filter(([k, i]) => k !== id && i.vendor === vendor && i.date < INVOICES[id].date).map(([, i]) => [i.no, i.date]);
  return [...old, ...head, ...box];
}
function look(id) {
  const st = S.inv[id], base = INVOICES[id], inv = { ...base, ...st.typed, typed: !!st.typed };
  const conflict = base.pos.length > 1 && st.ver == null;
  const po = S.po[id] || base.pos[st.ver ?? 0];
  const r = runChecks(inv, po, past(inv.vendor, id), st.place);
  if (conflict) r.terms = { res: Q, say: `Two versions of ${po.no} disagree. Choose one above.`, a: r.terms.a };
  for (const c of KEYS) {
    const x = r[c], rev = st.rev[c];
    x.tag = x.res; x.open = x.res !== M;
    if (rev?.k === 'corrected') { x.tag = rev.res; x.res = rev.res; x.open = rev.res !== M; x.byYou = true; }
    if (rev?.k === 'cleared') { x.tag = 'Cleared by ' + rev.who; x.open = false; }
    if (st.accepted.includes(c)) { x.tag = 'Accepted'; x.open = false; }
    const tr = trustOf(S.events, inv.vendor, c, inv.no);
    x.fold = x.res === M && !x.byYou && tr.spot && !tr.dueSpot; x.spotted = x.res === M && tr.dueSpot;
  }
  const open = KEYS.filter(c => r[c].open);
  return { id, st, inv, po, r, open, conflict, noTotal: inv.total == null, locked: ['approved', 'waiting', 'rejected'].includes(st.status),
    unseen: KEYS.filter(c => !r[c].fold && !st.rev[c]) };
}
const issues = n => `${n} open issue${n === 1 ? '' : 's'}`;
function status(L) {
  const s = L.st.status, n = L.open.length;
  if (s === 'approved') return n ? `Approved with ${issues(n)}` : 'Approved';
  if (s === 'waiting') return `Not approved. Waiting for ${SECOND}`;
  if (s === 'held') return 'On hold'; if (s === 'rejected') return 'Rejected';
  return n ? `${n} check${n === 1 ? ' needs' : 's need'} you` : 'All 7 match';
}
const tag = x => `<span class="tag ${x.tag === M ? 'm' : x.tag === X ? 'x' : x.tag === Q ? 'q' : 'o'}">${h(x.tag)}</span>`;

/* ---------- changing the state ---------- */
function event(vendor, c, no, k) {
  S.events.push({ v: vendor, c, inv: no, t: Date.now(), k });
  if (k !== 'wrong') return false;
  const other = S.events.some(e => e.k === 'wrong' && e.c === c && e.v !== vendor && Date.now() - e.t < 7 * 864e5);
  if (other) for (const v of new Set(Object.values(INVOICES).map(i => i.vendor))) S.events.push({ v, c, inv: 'shared-' + S.events.length, t: Date.now(), k: 'shared' });
  return other;
}
function confirmCheck(id, c, quiet) {
  const { inv, r } = look(id), before = trustOf(S.events, inv.vendor, c);
  S.inv[id].rev[c] = { k: 'ok', who: who() };
  event(inv.vendor, c, inv.no, 'ok');
  const now = trustOf(S.events, inv.vendor, c), up = now.spot && !before.spot;
  log(id, `Confirmed ${lower(c)}: ${r[c].res}`, up ? `${inv.vendor}, ${lower(c)}: moved to Spot-check.` : now.spot ? 'Stays at Spot-check.' : `${now.streak} of 5 correct in a row.`);
  if (!quiet) toast(up ? `5 correct in a row. ${inv.vendor}, ${lower(c)} moves to Spot-check.` : now.spot ? 'Confirmed. This stays at Spot-check.' : `Confirmed. ${now.streak} of 5 correct in a row.`);
}
function correctCheck(id, c, res, reason) {
  const { inv, r } = look(id), was = r[c].res;
  S.inv[id].rev[c] = { k: 'corrected', res, who: who(), reason };
  const shared = event(inv.vendor, c, inv.no, 'wrong');
  log(id, `Corrected ${lower(c)}: ${was} changed to ${res}`, `${reason}. ${shared ? `Second vendor in 7 days, so ${lower(c)} is back to Check every time for all vendors.` : `${inv.vendor}, ${lower(c)}: Check every time, 0 of 5. No other check changed.`}`);
  toast(shared ? `Logged. ${CHECKS[c]} is back to Check every time for all vendors.` : `Logged. Only ${inv.vendor}, ${lower(c)} goes back to Check every time.`);
}
function finish(id, d, wait) {
  S.name = d.name;
  if (d.why === 'wrong') d.checks.forEach(c => correctCheck(id, c, M, d.reason));
  if (d.why === 'accept' || d.why === 'other') {
    const { r } = look(id), diff = COMMERCIAL.filter(c => r[c].open && r[c].res === X);
    if (d.why === 'accept') diff.forEach(c => { if (!S.inv[id].rev[c]) confirmCheck(id, c, true); });
    S.inv[id].accepted = diff;
  }
  const L = look(id);
  L.st.status = wait ? 'waiting' : 'approved';
  const kind = { wrong: 'The check is wrong', accept: 'We accept the difference', other: 'Something else' }[d.why];
  log(id, wait ? `Sent to ${SECOND} for second approval` : status(L), [kind, d.reason, d.proof && 'Proof: ' + d.proof,
    L.open.length && 'Still open: ' + join(L.open.map(lower)), L.unseen.length && 'Not confirmed: ' + join(L.unseen.map(lower)), d.extra].filter(Boolean).join('. '));
  if (!wait) seal(id);
  const left = L.open.length ? `The ${join(L.open.map(lower))} ${L.open.length > 1 ? 'are' : 'is'} still open.` : '';
  toast(wait ? `Sent to ${SECOND}. Until ${SECOND} replies, it stays Not approved.` : `Logged. This applies to this invoice only. ${left}`);
}
const seal = id => { const L = look(id); KEYS.filter(c => L.r[c].fold && !L.st.rev[c]).forEach(c => event(L.inv.vendor, c, L.inv.no, 'fold')); };

/* ---------- papers ---------- */
function paper(id, lit) {
  const i = INVOICES[id];
  if (i.img) return `<div class="paper"><img src="${i.img}" alt="ACME tax invoice INV-2026-1187 for ₹59,000, dated 20 Dec 2026, due 19 Jan 2027">${Object.entries(i.boxes).map(([k, b]) => `<i class="box ${k === lit ? 'lit' : ''}" data-r="${k}" style="left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%"></i>`).join('')}</div>`;
  const v = { ...i, ...i.scan }, sm = i.scan ? 'smudge' : '';
  return `<div class="paper html ${i.scan ? 'scan' : ''}"><div class="top"><div><strong>${i.vendor}</strong><br>${i.addr}<br>GSTIN: ${i.sellerGstin}</div><strong>Tax invoice</strong></div>
  <div class="cols"><div data-r="buyer"><b>Bill to</b><br>${BUYER}<br>Bhubaneswar, Odisha<br>GSTIN: ${i.buyerGstin}<br>Place of supply: ${i.place}</div><div><span data-r="no">Invoice no.: ${i.no}</span><br><span data-r="dates">Invoice date: ${day(i.date)}<br>Due date: ${day(i.due)}</span></div></div>
  <table><tr><th>Description</th><th>HSN</th><th class="n">Qty</th><th class="n">Amount</th></tr><tr><td><span data-r="item">${i.item}</span></td><td>${i.hsn}</td><td class="n">${i.qty}</td><td class="n">${rs(i.taxable)}</td></tr></table>
  <table data-r="calc" style="width:62%;margin:14px 0 0 auto"><tbody data-r="tax" class="${sm}"><tr><td>CGST (9%)</td><td class="n">${rs(v.cgst)}</td></tr><tr><td>SGST (9%)</td><td class="n">${rs(v.sgst)}</td></tr></tbody><tbody data-r="total" class="${sm}"><tr><td><b>Total</b></td><td class="n"><b>${rs(v.total)}</b></td></tr></tbody></table></div>`;
}
const poPaper = p => `<div class="paper po"><b>Purchase order ${h(p.no)}</b>, ${day(p.date)}<dl><dt>Item</dt><dd data-r="po-item">${h(p.item || 'Not given')} × ${h(p.qty)}</dd><dt>Agreed price</dt><dd data-r="po-amount">${p.amount == null ? 'Not given' : rs(p.amount) + (p.incl ? ' including GST' : ' before GST')}</dd><dt>Payment terms</dt><dd data-r="po-terms">${p.terms == null ? 'Not given' : p.terms + ' days'}</dd></dl></div>`;

// Problems first. The order is kept while someone works, so checks don't move under their cursor.
function order(L) {
  const { st, r, po } = L, key = JSON.stringify([st.typed, st.ver, po]);
  if (st.order?.key !== key) st.order = { key, list: [X, Q, M].flatMap(k => KEYS.filter(c => r[c].res === k)) };
  return st.order.list;
}
function summary(L) {
  const of = k => L.open.filter(c => L.r[c].res === k).map(lower), x = of(X), q = of(Q);
  const say = [x.length && `<b>Problems found: ${join(x)}.</b>`, q.length && `Couldn't verify: ${join(q)}.`].filter(Boolean).join(' ') || '<b>Nothing is open.</b>';
  return `<section class="sumup"><div><p>${say}</p><p class="small">Trust counts correct results in a row for this vendor. At 5, matches for that check are folded away.</p></div><button data-a="decision">Go to your decision</button></section>`;
}

/* ---------- views ---------- */
function vStart() {
  t0 = t0 || Date.now();
  const p = INVOICES['acme-1187'].pos[0];
  return `<div class="start"><form class="ask stack" id="first"><h1>Check your first invoice</h1>
  <p>Compare one vendor invoice with what you agreed to pay. No account to connect and no rules to set up.</p>
  <div class="file"><div><b>Invoice_ACME_Supplies.pdf</b><br><span class="small">Sample invoice, 1 page. This prototype reads its own samples only.</span></div></div>
  <h2>What did you agree?</h2>
  <p class="small">Filled in from sample order PO-0412. Change anything and the results change with it.</p>
  <div class="two"><label for="f-item">Item<input id="f-item" value="${p.item}"></label><label for="f-qty">Quantity<input id="f-qty" inputmode="numeric" value="1"></label>
  <label for="f-amount">Agreed price (₹)<input id="f-amount" inputmode="decimal" value="50,000"></label><label for="f-incl">That price is<select id="f-incl"><option value="1">Including GST</option><option value="">Before GST</option></select></label>
  <label for="f-terms">Payment terms (days)<input id="f-terms" inputmode="numeric" value="45"></label><label for="f-name">Your name, for the log<input id="f-name" autocomplete="given-name" value="${h(S.name)}" placeholder="Reviewer"></label></div>
  <p class="err" id="e"></p><button class="go">Check this invoice</button></form><div class="pic">${paper('acme-1187', 'total')}</div></div>`;
}
const ROUTE = [
  ['First result in under 2 minutes', 'Check the ACME invoice against its order.', '#acme-1187', () => S.firstMs],
  ['A case the AI gets right', 'Open Utkal, follow a source, then confirm payment terms.', '#utkal-0932', () => Object.values(S.inv['utkal-0932'].rev).some(r => r.k === 'ok')],
  ['Unclear or conflicting', 'Mahanadi has an unreadable scan. ACME 1204 has two order versions.', '#mahanadi-318', () => S.inv['mahanadi-318'].typed || S.inv['acme-1204'].ver != null],
  ['Correct, approve, see it logged', 'Correct one ACME check and approve. Then open the trust record.', '#acme-1187', () => S.inv['acme-1187'].status === 'approved'],
];
function vInvoices() {
  const ap = Object.keys(INVOICES).filter(k => S.inv[k].status === 'approved' && !S.inv[k].exported).length;
  return `<div class="wrap"><div class="head"><h1>Invoices</h1><button data-a="export" ${ap ? '' : 'disabled'}>Export approved (${ap})</button></div><div class="list">${Object.keys(INVOICES).map(id => {
    const L = look(id), i = L.inv;
    const note = L.conflict ? 'Two versions of the order disagree' : L.noTotal ? 'Half the scan is unreadable' : L.open.length ? 'Open: ' + join(L.open.map(lower)) : 'Nothing open';
    return `<a class="inv" href="#${id}"><div><h3>${i.vendor}</h3><span class="soft">${i.no}, ${shortDay(i.date)}</span></div><div class="amt">${L.noTotal ? '<span class="soft">Unread</span>' : rs(i.total)}</div><div class="res soft">${h(note)}</div><span class="tag ${L.st.status === 'new' ? (L.open.length ? 'q' : 'm') : 'o'}">${h(status(L))}</span></a>`;
  }).join('')}</div></div>
  <section class="try"><div class="wrap"><h2>Four things to try</h2><ol>${ROUTE.map(([a, b, to, ok]) => `<li class="${ok() ? 'ok' : ''}"><h3>${a}</h3><p class="soft">${b}</p><a href="${to}">${ok() ? 'Done. Open again' : 'Open'}</a></li>`).join('')}</ol></div></section>`;
}
const dots = n => `<span class="dots" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
function acts(L, c) {
  const x = L.r[c], rev = L.st.rev[c], b = (a, t, cls = '') => `<button class="${cls}" data-a="${a}" data-c="${c}">${t}</button>`;
  const vendorMsg = x.open && ['gst', 'details'].includes(c) && x.res === X ? `<button class="link" data-a="askvendor">Draft a message asking for a corrected invoice</button>` : '';
  if (L.st.accepted.includes(c)) return `<div class="done"><span>The difference was accepted for this invoice only.</span></div>`;
  if (rev) {
    const tr = trustOf(S.events, L.inv.vendor, c);
    const t = { ok: `Confirmed. ${tr.spot ? 'Now at Spot-check.' : tr.streak + ' of 5 in a row.'}`, corrected: `Corrected by ${rev.who}. ${tr.streak} of 5 in a row.`, cleared: `${rev.note}`, left: 'Left open. It will stay on the record.' }[rev.k];
    return `<div class="done"><span>${h(t)}</span>${L.locked ? '' : `<button class="link" data-a="change" data-c="${c}">Change</button>`}</div>${vendorMsg}`;
  }
  if (L.locked && !(c === 'gst' && x.res === Q)) return vendorMsg;
  if (x.res !== Q) return `<div class="row">${b('ok', 'Confirm this result')}${b('wrong', 'The check is wrong')}</div>${vendorMsg && `<div style="margin-top:8px">${vendorMsg}</div>`}`;
  if (c === 'gst' && L.inv.total != null) return `<p style="margin-bottom:8px"><b>Where were the goods delivered?</b></p><div class="row">${[...new Set([L.inv.buyerState, L.inv.sellerState])].map(s => `<button data-a="place" data-s="${s}">${s}</button>`).join('')}${L.locked ? '' : b('left', "I don't know")}</div>`;
  if (c === 'item') return `<div class="row">${b('clear', 'It is what we ordered')}${b('wrong', "It isn't")}${b('left', 'Leave it open')}</div>`;
  if (c === 'duplicate') return `<div class="row">${b('clear', "I've checked, it's new")}${b('left', 'Leave it open')}</div>`;
  if (L.conflict && c === 'terms' || L.noTotal) return '';
  return `<div class="row">${b('left', 'Leave it open')}</div>`;
}
function side(s) {
  if (!s) return `<div class="soft"><b>Nothing to compare</b><span>No second source</span></div>`;
  return s.ref ? `<button data-a="src" data-ref="${s.ref}"><b>${h(s.value)}</b><span>${h(s.src)}</span></button>` : `<div><b>${h(s.value)}</b><span>${h(s.src)}</span></div>`;
}
function card(L, c) {
  const x = L.r[c], tr = trustOf(S.events, L.inv.vendor, c);
  return `<article class="check" id="c-${c}" tabindex="-1"><div class="t"><h3>${CHECKS[c]}</h3>${tag(x)}<a class="st small" href="#trust">${x.spotted ? 'Opened for a spot check' : tr.spot ? 'Trust: Spot-check' : `Trust: ${tr.streak} of 5 ${dots(tr.streak)}`}</a></div>
  <p>${h(x.say)}${x.rule ? ` <a href="${RULE}" target="_blank" rel="noopener">IGST Act, sections 7, 8 and 10</a>` : ''}</p>${x.a || x.b ? `<div class="cmp">${x.a ? side(x.a) : side()}${side(x.b)}</div>` : '<div style="height:8px"></div>'}${acts(L, c)}</article>`;
}
function vSheet(id) {
  const L = look(id), { inv, st, r, po } = L, i = INVOICES[id];
  const folded = KEYS.filter(c => r[c].fold && !st.rev[c]), shown = order(L).filter(c => !folded.includes(c));
  let alert = '';
  if (i.scan && !st.typed) alert = `<section class="alert"><p>I can't read the total or the GST lines on this scan. I've left them blank instead of guessing. The other 5 fields are ready to check.</p>
    <div class="crop scan" role="img" aria-label="Blurred crop of the GST and total lines"><div class="smudge"><span>CGST (9%)</span><span>${rs(i.scan.cgst)}</span></div><div class="smudge"><span>SGST (9%)</span><span>${rs(i.scan.sgst)}</span></div><div class="smudge"><b>Total</b><b>${rs(i.scan.total)}</b></div></div>
    <div class="row"><button class="go" data-a="type">Type them in</button><button data-a="clearer">Ask vendor for a clearer copy</button></div></section>`;
  if (L.conflict) { const [a, b] = i.pos; alert = `<section class="alert"><p>Two versions of ${a.no} disagree. ${shortDay(a.date)} says ${a.terms} days. ${shortDay(b.date)} says ${b.terms} days. The invoice says ${daysBetween(i.date, i.due)}. Which one applies?</p>
    <div class="vers">${i.pos.map(p => `<div><b>${p.no}, ${shortDay(p.date)}</b><dl><dt>Item</dt><dd>${p.item} × ${p.qty}</dd><dt>Price including GST</dt><dd>${rs(p.amount)}</dd><dt>Payment terms</dt><dd><mark>${p.terms} days</mark></dd></dl></div>`).join('')}</div>
    <div class="row">${i.pos.map((p, n) => `<button data-a="ver" data-n="${n}">Use ${shortDay(p.date)}</button>`).join('')}<button data-a="unsure">I'm not sure, hold it</button></div></section>`; }
  const n = L.open.length, stop = L.noTotal ? 'The total is missing, so this can be held but not approved.' : L.conflict ? 'Choose the order version first. Until then this can be held but not approved.' : '';
  let end;
  if (st.status === 'waiting') end = `<div class="verdict stack"><h2>Not approved. Waiting for ${SECOND}</h2><p>With no reply it stays this way. Time never approves an invoice.</p><div class="row"><button class="go" data-a="second">Open as ${SECOND}</button><button data-a="withdraw">Withdraw</button></div><p style="font-size:14px">In the demo you can play the second approver yourself.</p></div>`;
  else if (st.status === 'approved' || st.status === 'rejected') end = `<div class="verdict stack"><h2>${h(status(L))}</h2><p>${n && st.status === 'approved' ? 'Still open: ' + h(join(L.open.map(lower))) + '. ' : ''}${st.exported ? 'Exported, so the approval can no longer be withdrawn.' : 'This decision applies to this invoice only.'}</p><div class="row"><a class="btn go" href="#trust">See the trust record</a><a class="btn" href="#log">See the log</a>${st.exported ? '' : `<button data-a="withdraw">Withdraw ${st.status === 'approved' ? 'approval' : 'rejection'}</button>`}</div></div>`;
  else end = `<div class="decide stack" id="decision" tabindex="-1"><h2>${st.status === 'held' ? 'On hold. Ready to decide?' : 'Your decision'}</h2><p class="soft">${stop || (L.unseen.length ? `You haven't confirmed ${L.unseen.length} check${L.unseen.length > 1 ? 's' : ''}. You can still approve, but unconfirmed checks earn no trust.` : 'You have looked at every open check.')}</p><div class="row"><button class="go" data-a="approve" ${stop ? 'disabled' : ''}>${n ? `Approve with ${issues(n)}` : 'Approve'}</button>${st.status === 'held' ? '' : '<button data-a="hold">Hold</button>'}<button data-a="reject">Reject</button></div></div>`;
  const quick = id === 'acme-1187' && S.firstMs ? `<p class="soft">First result in ${Math.max(1, Math.round(S.firstMs / 1000))} seconds, from opening the page.</p>` : '';
  return `<div class="wrap"><div class="head"><div><a href="#invoices">All invoices</a><h1>${inv.vendor}, ${L.noTotal ? 'total unread' : rs(inv.total)}</h1><p class="soft">${inv.no}, due ${day(inv.due)}</p>${quick}</div><div class="sum">${h(status(L))}</div></div>${alert || (L.locked ? '' : summary(L))}
  <div class="sheet"><div>${shown.map(c => card(L, c)).join('')}${folded.length ? `<details class="check"><summary>${folded.length} match${folded.length > 1 ? 'es' : ''} folded away: ${h(join(folded.map(lower)))}</summary><p class="soft" style="margin:8px 0 12px">Five correct in a row for this vendor. One in five is still opened.</p>${folded.map(c => card(L, c)).join('')}</details>` : ''}${end}</div>
  <aside class="docs" aria-label="Source documents">${paper(id)}${(L.conflict ? i.pos : [po]).map(poPaper).join('')}</aside></div></div><button id="back" data-a="back">Back to the check</button>`;
}
function vTrust() {
  const vs = [...new Set(Object.values(INVOICES).map(i => i.vendor))], word = { ok: 'confirmed', wrong: 'the check was wrong', fold: 'folded away', shared: 'reset for all vendors' };
  return `<div class="wrap"><h1>Trust record</h1><p style="max-width:64ch;margin-top:12px">Each vendor and check earns its own status. Five correct results in a row move it to Spot-check. One mistake sends that check back, for that vendor. No status ever approves an invoice.</p><div style="margin-top:36px">${vs.map(v => `<section class="vend"><div class="head" style="margin:0"><h2>${v}</h2>${HEADSTART[v] && S.head.length < 5 ? '<button data-a="head">Add 5 past invoices</button>' : ''}</div><table class="g"><thead><tr><th>Check</th><th>Status</th><th>Why</th><th>Invoices behind it</th></tr></thead><tbody>${KEYS.map(c => { const t = trustOf(S.events, v, c);
    return `<tr><td><b>${CHECKS[c]}</b></td><td><span class="tag ${t.spot ? 'm' : 'o'}">${t.name}</span> ${t.spot ? '' : dots(t.streak)}</td><td>${h(t.why)}</td><td>${t.used.length ? `<details><summary>${t.used.length} result${t.used.length > 1 ? 's' : ''}</summary>${t.used.slice().reverse().map(e => `${e.inv.startsWith('shared') ? 'All vendors' : h(e.inv)}: ${word[e.k]}`).join('<br>')}</details>` : '<span class="soft">None yet</span>'}</td></tr>`; }).join('')}</tbody></table></section>`).join('')}</div></div>`;
}
const when = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function vLog() {
  return `<div class="wrap"><h1>Decision log</h1><p style="margin-top:12px">Entries can't be edited. A correction is a new entry.</p>${S.log.length ? `<ul class="logs">${S.log.slice().reverse().map(e => `<li><span class="soft">${when(e.t)}</span><div><b>${h(e.head)}</b>${e.body ? `<br><span class="soft">${h(e.body)}</span>` : ''}</div><span class="soft">${h(e.who)}${e.inv ? '<br>' + h(e.v) + ', ' + h(e.inv) : ''}</span></li>`).join('')}</ul>` : `<div class="empty"><h2>No decisions yet</h2><p style="margin:8px 0 16px">Confirm, correct or approve something and it appears here.</p><a class="btn go" href="#invoices">Open invoices</a></div>`}</div>`;
}
const vAbout = () => `<div class="wrap about"><h1>What is real here, and what isn't</h1><div style="margin-top:28px">
<section><h2>Working in this prototype</h2><ul><li>The seven checks are calculated by fixed rules. Change the order on the first screen and the results change.</li><li>Trust statuses are worked out from the results behind them, which you can open on the trust record.</li><li>Decisions, overrides and corrections are saved in this browser only.</li></ul></section>
<section><h2>Mocked</h2><ul><li>No AI model runs. The values "read" from each invoice were entered by hand.</li><li>Vendors, orders, invoices, GSTINs, ${SECOND} and the past history are made up. The ACME invoice is a sample PDF.</li><li>Messages are drafts to copy. Nothing is sent, and no payment is made.</li></ul></section>
<section><h2>Limits of the rules</h2><ul><li>GST type compares the seller's state with the place of supply for goods. An accountant should review the rules before anyone relies on them.</li><li>Approvals above ${rs(LIMIT)} need a second person. That limit is a sample setting.</li><li>A result of "Couldn't verify" never counts towards trust.</li></ul></section></div><p style="margin-top:32px"><a href="#start">See the first-run screen again</a></p></div>`;

/* ---------- dialogs ---------- */
const nameField = `<label for="d-name">Your name<input id="d-name" autocomplete="given-name"></label>`;
function ask(html, submit) {
  dlg.innerHTML = `<form class="stack" novalidate>${html}</form>`;
  const n = $('#d-name'); if (n) n.value = S.name;
  dlg.onsubmit = e => { e.preventDefault(); const err = submit?.(new FormData(e.target), e.submitter?.value); if (err) { const p = $('#d-err'); if (p) p.textContent = err; } else { dlg.close(); save(); render(); } };
  if (!dlg.open) dlg.showModal();
}
const val = i => $('#' + i)?.value.trim() || '';
const foot = (t, extra = '') => `<p class="err" id="d-err" role="alert"></p><div class="row"><button class="go">${t}</button>${extra}<button type="button" data-a="close">Cancel</button></div>`;
const radios = (name, title, o) => `<fieldset class="opts"><legend>${title}</legend>${o.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}">${t}</label>`).join('')}</fieldset>`;
function draft(title, text, note) {
  ask(`<h2>${title}</h2><p class="soft">${note} Nothing is sent from this prototype.</p><p class="draft" id="d-draft">${h(text)}</p><div class="row"><button type="button" class="go" data-a="copy">Copy message</button><button type="button" data-a="close">Close</button></div>`);
}
function dWrong(id, c) {
  const L = look(id), res = L.r[c].res;
  ask(`<h2>What should ${lower(c)} be?</h2><p>The check said <b>${res}</b>. Your correction lowers trust in this check for ${L.inv.vendor} and nothing else.</p>${radios('res', 'Correct result', [M, X, Q].filter(r => r !== res).map(r => [r, r]))}${nameField}<label for="d-reason">What did it get wrong?<textarea id="d-reason" rows="2"></textarea></label>${foot('Save correction')}`,
    f => { if (!f.get('res')) return 'Choose the correct result.'; if (!val('d-name') || !val('d-reason')) return 'A correction needs your name and a reason.'; S.name = val('d-name'); correctCheck(id, c, f.get('res'), val('d-reason')); });
}
function dApprove(id) {
  const L = look(id), over = COMMERCIAL.filter(c => L.r[c].open && L.r[c].res === X), am = L.r.amount;
  const gstLeft = L.open.filter(c => !over.includes(c));
  const what = over.includes('amount') && am.diff ? `${rs(Math.abs(am.diff))} ${am.diff > 0 ? 'above' : 'below'} the PO` : `with different ${join(over.map(lower))}`;
  const more = over.filter(c => c !== 'amount' || !am.diff).map(c => L.r[c].say);
  ask(over.length ? `<h2>You're approving ${what}. What happened?</h2>${more.length ? `<p>Also different: ${h(more.join(' '))}</p>` : ''}${radios('why', 'Choose one', [['wrong', 'The check is wrong'], ['accept', 'We accept the difference'], ['other', 'Something else']])}
    <div id="d-which" hidden><fieldset class="opts"><legend>Which check?</legend>${over.map(c => `<label><input type="checkbox" name="chk" value="${c}">${CHECKS[c]}</label>`).join('')}</fieldset></div>
    ${nameField}<label for="d-reason">Reason<textarea id="d-reason" rows="2" placeholder="For example: owner agreed the new price"></textarea></label><label for="d-proof">Proof <small>Optional. Who approved it and where, such as an email date</small><input id="d-proof"></label>${gstLeft.length ? `<p class="soft">This won't close: ${h(join(gstLeft.map(lower)))}.</p>` : ''}${foot('Continue')}`
    : `<h2>${L.open.length ? `Approve with ${issues(L.open.length)}?` : `Approve ${rs(L.inv.total)} to ${L.inv.vendor}?`}</h2>${L.open.length ? `<p>These stay on the record: ${h(join(L.open.map(lower)))}.</p>` : '<p>Every check matches. Approval adds it to the export. SecondLook never moves money.</p>'}${nameField}<label for="d-reason">Reason ${L.open.length ? '' : '<small>Optional</small>'}<textarea id="d-reason" rows="2"></textarea></label>${foot('Approve')}`,
    f => {
      const d = { why: f.get('why'), checks: f.getAll('chk'), name: val('d-name'), reason: val('d-reason'), proof: val('d-proof') };
      if (over.length && !d.why) return 'Choose what happened.';
      if (d.why === 'wrong' && !d.checks.length) return 'Choose which check is wrong.';
      if (!d.name || (L.open.length && !d.reason)) return L.open.length ? "An override can't be saved without a name and a reason." : 'Add your name for the log.';
      if (d.why === 'wrong' && over.some(c => !d.checks.includes(c))) return `You also need to accept or correct: ${join(over.filter(c => !d.checks.includes(c)).map(lower))}.`;
      if (L.inv.total > LIMIT) {
        if (plain(d.name) === plain(SECOND)) return `${SECOND} is the second approver, so the first must be someone else.`;
        setTimeout(() => dStakes(id, d)); return;
      }
      finish(id, d);
    });
  dlg.onchange = e => { if (e.target.name === 'why') $('#d-which').hidden = e.target.value !== 'wrong'; };
}
function dStakes(id, d) {
  const L = look(id), gone = d.why ? COMMERCIAL : [], left = L.open.filter(c => !(gone.includes(c) && L.r[c].res === X)), began = Date.now(); let bad = 0;
  ask(`<h2>You're approving ${rs(L.inv.total)} to ${L.inv.vendor}.</h2><p>${left.length ? `${left.length} issue${left.length > 1 ? 's are' : ' is'} still open: ${h(join(left.map(lower)))}. ` : ''}Once the bank sends this, SecondLook can't reverse it. Type the amount to continue.</p><label for="d-amt">Amount in ₹<input id="d-amt" inputmode="decimal" autocomplete="off"></label>${foot(`Send to ${SECOND} for second approval`, '<button value="hold" formnovalidate>Hold</button>')}`,
    (f, btn) => {
      if (btn === 'hold') { S.name = d.name; hold(id, 'Held at the final confirmation'); return; }
      if (Number(val('d-amt').replace(/[₹,\s]/g, '')) !== L.inv.total) { bad++; return `That isn't the invoice amount. Check it against the invoice and type it again.`; }
      d.extra = `Amount typed wrongly ${bad} time${bad === 1 ? '' : 's'}, ${Math.max(1, Math.round((Date.now() - began) / 1000))} seconds on the confirmation screen`; finish(id, d, true);
    });
}
function hold(id, reason) { S.inv[id].status = 'held'; log(id, 'Put on hold', reason); toast('On hold. It stays Not approved until you decide.'); }
function dReason(title, btn, done, text = '') {
  ask(`<h2>${title}</h2>${text}${nameField}<label for="d-reason">Reason<textarea id="d-reason" rows="2"></textarea></label>${foot(btn)}`,
    () => { if (!val('d-name') || !val('d-reason')) return 'Add your name and a reason.'; S.name = val('d-name'); done(val('d-reason')); });
}
function csv() {
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const ids = Object.keys(INVOICES).filter(k => S.inv[k].status === 'approved' && !S.inv[k].exported);
  const rows = ids.map(k => { const L = look(k), e = S.log.filter(e => e.inv === L.inv.no && /^Approved/.test(e.head)).at(-1);
    return [L.inv.no, L.inv.vendor, L.inv.total, status(L), L.open.map(lower).join('; '), e?.who, e && new Date(e.t).toLocaleString('en-IN'), e?.body]; });
  return { ids, text: [['Invoice', 'Vendor', 'Amount INR', 'Decision', 'Open issues', 'Approved by', 'Approved at', 'Notes'], ...rows].map(r => r.map(cell).join(',')).join('\r\n') };
}
const exported = ids => { ids.forEach(k => { S.inv[k].exported = true; log(k, 'Exported as CSV', 'The approval can no longer be withdrawn.'); }); dlg.close(); save(); render(); toast('Exported. SecondLook has not moved any money.'); };

/* ---------- actions ---------- */
const act = {
  close: () => dlg.close(),
  ok: (id, d) => confirmCheck(id, d.c),
  wrong: (id, d) => { if (d.c === 'item' && look(id).r.item.res === Q) { S.inv[id].rev.item = { k: 'corrected', res: X, who: who() }; log(id, 'Marked item description: Mismatch', 'The reviewer says this is not what was ordered.'); toast('Marked as a mismatch.'); } else { dWrong(id, d.c); return 1; } },
  left: (id, d) => { S.inv[id].rev[d.c] = { k: 'left', who: who() }; log(id, `Left ${lower(d.c)} open`); },
  clear: (id, d) => { S.inv[id].rev[d.c] = { k: 'cleared', who: who(), note: d.c === 'item' ? 'You said this is what was ordered.' : 'You said this has not been billed before.' }; log(id, `Cleared ${lower(d.c)}`, 'Settled by the reviewer, not by the check, so it earns no trust.'); },
  change: (id, d) => { const L = look(id), r = L.st.rev[d.c]; delete L.st.rev[d.c]; if (['ok', 'corrected'].includes(r.k)) S.events = S.events.filter(e => !(e.inv === L.inv.no && e.c === d.c)); log(id, `Reopened ${lower(d.c)}`, 'The earlier answer stays in this log.'); },
  place: (id, d) => { S.inv[id].place = d.s; delete S.inv[id].rev.gst; const L = look(id); log(id, `Delivery place given: ${d.s}`, `GST type is now ${L.r.gst.res}. ${L.r.gst.say}`); toast(`GST type is now ${L.r.gst.res}.`); },
  src: (id, d, el) => {
    document.querySelectorAll('.docs .lit').forEach(e => e.classList.remove('lit')); document.querySelectorAll('.cur').forEach(e => e.classList.remove('cur'));
    const hits = document.querySelectorAll(`.docs [data-r="${d.ref}"]`); hits.forEach(e => e.classList.add('lit')); el.classList.add('cur');
    hits[0]?.scrollIntoView({ block: innerWidth > 900 ? 'nearest' : 'center' }); const b = $('#back'); b.classList.add('on'); b.dataset.to = el.closest('.check').id; return 1;
  },
  decision: () => { const e = $('#decision'); e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); return 1; },
  back: (id, d, el) => { const c = $('#' + d.to); c?.scrollIntoView(); c?.focus({ preventScroll: true }); el.classList.remove('on'); return 1; },
  type: id => { ask(`<h2>Type what the invoice says</h2><p class="soft">The checks run on these values, and the log shows that you typed them.</p><div class="two"><label for="t-cgst">CGST (₹)<input id="t-cgst" inputmode="decimal"></label><label for="t-sgst">SGST (₹)<input id="t-sgst" inputmode="decimal"></label><label for="t-igst">IGST (₹) <input id="t-igst" inputmode="decimal" placeholder="0"></label><label for="t-total">Total (₹)<input id="t-total" inputmode="decimal"></label></div>${foot('Run the checks')}`, () => {
    const n = k => { const s = val('t-' + k).replace(/[₹,\s]/g, ''); return s === '' ? null : Number(s); }, t = { cgst: n('cgst') ?? 0, sgst: n('sgst') ?? 0, igst: n('igst') ?? 0, total: n('total') };
    if (Object.values(t).some(v => v !== null && !(v >= 0 && isFinite(v)))) return 'Use numbers only.'; if (!t.total) return 'The total is needed before this can be approved.'; if (!(t.cgst + t.sgst + t.igst)) return 'Enter the GST amounts shown on the invoice.';
    S.inv[id].typed = t; S.inv[id].rev = {}; log(id, 'Typed the unreadable fields', `CGST ${rs(t.cgst)}, SGST ${rs(t.sgst)}, IGST ${rs(t.igst)}, total ${rs(t.total)}. Unreadable on this vendor's scan: GST lines and total.`); toast('The checks have run on the values you typed.'); }); return 1; },
  clearer: id => { const i = INVOICES[id]; if (S.inv[id].status !== 'held') hold(id, 'Clearer copy requested. Unreadable: total and GST lines'); save(); render(); draft('Ask for a clearer copy', `Hello,\n\nWe received invoice ${i.no} dated ${day(i.date)}, but the GST lines and total are unreadable on our copy. Please send a clearer PDF so we can process it.\n\nThank you,\n${who()}`, 'The invoice is on hold.'); return 1; },
  askvendor: id => { const L = look(id), n = []; if (L.r.details.open) n.push(L.r.details.say.replace('absent', 'missing')); if (L.r.gst.open) n.push(L.r.gst.res === X ? L.r.gst.say : 'Please confirm the place of supply, so we can check CGST + SGST against IGST.'); log(id, 'Drafted a request for a corrected invoice', n.join(' ')); save(); draft('Ask for a corrected invoice', `Hello,\n\nPlease check invoice ${L.inv.no} dated ${day(L.inv.date)}:\n\n${n.map(x => '- ' + x).join('\n')}\n\nIf you agree, please send a corrected invoice.\n\nThank you,\n${who()}`, 'The issue stays open until the corrected invoice arrives.'); return 1; },
  ver: (id, d) => { const p = INVOICES[id].pos[d.n]; dReason(`Use the ${shortDay(p.date)} version`, 'Use this version', r => { S.inv[id].ver = +d.n; if (S.inv[id].status === 'held') S.inv[id].status = 'new'; log(id, `Chose ${p.no} of ${shortDay(p.date)}, ${p.terms} days`, r); toast(`Payment terms now compare with ${p.terms} days.`); }, `<p>Payment terms will be compared with ${p.terms} days.</p>`); return 1; },
  unsure: id => { const [a, b] = INVOICES[id].pos; if (S.inv[id].status !== 'held') hold(id, `Not sure which ${a.no} version applies`); save(); render(); draft('Ask whoever raised the order', `Hello,\n\nWe have two versions of ${a.no}. The one from ${shortDay(a.date)} says ${a.terms} days, and the one from ${shortDay(b.date)} says ${b.terms} days. Which one did we agree with ${INVOICES[id].vendor}?\n\nThank you,\n${who()}`, 'The invoice is on hold.'); return 1; },
  approve: id => { dApprove(id); return 1; },
  hold: id => { dReason('Put this on hold', 'Hold', r => hold(id, r)); return 1; },
  reject: id => { dReason('Reject this invoice', 'Reject', r => { S.inv[id].status = 'rejected'; log(id, 'Rejected', r + (look(id).open.length ? '. Open: ' + join(look(id).open.map(lower)) : '')); seal(id); toast('Rejected and logged.'); }); return 1; },
  withdraw: id => { dReason('Withdraw this decision', 'Withdraw', r => { const L = look(id); L.st.status = 'new'; L.st.accepted = []; S.events = S.events.filter(e => !(e.inv === L.inv.no && e.k === 'fold')); log(id, 'Withdrew the decision', r); toast('Withdrawn. The invoice needs a new decision.'); }); return 1; },
  second: id => { const L = look(id); ask(`<h2>${SECOND}, please confirm ${rs(L.inv.total)} to ${L.inv.vendor}</h2><p>${h(who())} approved this first. ${L.open.length ? `Still open: ${h(join(L.open.map(lower)))}.` : 'Nothing is open.'}</p><label for="d-note">Note <small>Needed if you send it back</small><textarea id="d-note" rows="2"></textarea></label><p class="err" id="d-err" role="alert"></p><div class="row"><button class="go" value="yes">Confirm approval</button><button value="no">Send it back</button><button type="button" data-a="close">Decide later</button></div>`, (f, b) => {
    if (b === 'no') { if (!val('d-note')) return 'Say what needs changing.'; L.st.status = 'held'; L.st.accepted = []; log(id, 'Sent back by the second approver', val('d-note'), SECOND); toast('Sent back. The invoice is on hold.'); return; }
    L.st.status = 'approved'; seal(id); log(id, status(look(id)), [`First approved by ${who()}`, val('d-note'), L.open.length && 'Still open: ' + join(L.open.map(lower))].filter(Boolean).join('. '), SECOND); toast('Approved by two people and logged.'); }); return 1; },
  head: () => { ask(`<h2>Give ACME a head start</h2><p>These are five past sample invoices. All seven checks match on each. Tick the ones you agree with. Only those count.</p><fieldset class="opts"><legend>Results are right</legend>${HEADSTART['ACME Supplies'].filter(p => !S.head.includes(p[0])).map(p => `<label><input type="checkbox" name="p" value="${p[0]}"><span>${p[0]}, ${p[2]}, ${rs(p[3])}<br><span class="small">${day(p[1])}, 7 of 7 match</span></span></label>`).join('')}</fieldset>${foot('Add to the trust record')}`, f => {
    const got = f.getAll('p'); if (!got.length) return 'Tick at least one invoice.'; const add = [];
    HEADSTART['ACME Supplies'].filter(p => got.includes(p[0])).forEach(p => { S.head.push(p[0]); KEYS.forEach(c => add.push({ v: 'ACME Supplies', c, inv: p[0], t: +new Date(p[1] + 'T12:00'), k: 'ok' })); });
    S.events.unshift(...add); log(null, `Added ${got.length} past ACME invoice${got.length > 1 ? 's' : ''}`, got.join(', ')); toast('Added. ACME checks now start with that history.'); }); return 1; },
  export: () => { const c = csv(), inClaude = !!window.claude; ask(`<h2>Export ${c.ids.length} approved invoice${c.ids.length > 1 ? 's' : ''}</h2><p>After this, the approval can't be withdrawn here. SecondLook never moves money.</p><pre class="draft scroll" id="d-draft" style="white-space:pre;font-size:13px">${h(c.text)}</pre><p class="err" id="d-err"></p><div class="row">${inClaude ? '' : '<button type="button" class="go" data-a="dl">Download CSV</button>'}<button type="button" class="${inClaude ? 'go' : ''}" data-a="copycsv">Copy CSV</button><button type="button" data-a="close">Cancel</button></div>`); return 1; },
  dl: () => { const c = csv(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + c.text], { type: 'text/csv' })); a.download = 'secondlook-approved.csv'; a.click(); exported(c.ids); return 1; },
  copycsv: () => { const c = csv(); navigator.clipboard.writeText(c.text).then(() => exported(c.ids), () => { $('#d-err').textContent = 'Copying was blocked. Select the text and copy it by hand.'; }); return 1; },
  copy: (id, d, el) => { navigator.clipboard.writeText($('#d-draft').textContent).then(() => el.textContent = 'Copied', () => { getSelection().selectAllChildren($('#d-draft')); el.textContent = 'Selected, press copy'; }); return 1; },
  reset: () => { ask(`<h2>Reset the demo?</h2><p>This clears every decision, correction and log entry saved in this browser.</p><div class="row"><button class="go">Reset</button><button type="button" data-a="close">Cancel</button></div>`, () => { S = fresh(); t0 = Date.now(); location.hash = 'start'; }); return 1; },
};
const route = () => { const r = location.hash.slice(1); return !S.started ? 'start' : INVOICES[r] || ['start', 'trust', 'log', 'about'].includes(r) ? r : 'invoices'; };
function render(moved) {
  const r = route();
  app.innerHTML = INVOICES[r] ? vSheet(r) : { start: vStart, trust: vTrust, log: vLog, about: vAbout, invoices: vInvoices }[r]();
  document.querySelector('nav').hidden = !S.started;
  document.querySelectorAll('nav a').forEach(a => { const on = a.hash === '#' + (INVOICES[r] ? 'invoices' : r); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (moved === true) { document.body.scrollTo(0, 0); app.focus({ preventScroll: true }); }
}
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 5200); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const openFold = !!b.closest('details')?.open;
  if (act[b.dataset.a](route(), b.dataset, b)) return;
  if (b.dataset.a === 'close') return;
  save(); render(); if (openFold) { const f = $('details.check'); if (f) f.open = true; }
  if (b.dataset.c) $('#c-' + b.dataset.c)?.focus({ preventScroll: true });
});
app.addEventListener('submit', e => {
  e.preventDefault(); if (e.target.id !== 'first') return;
  const num = i => { const s = val(i).replace(/[₹,\s]/g, ''); return s === '' ? null : Number(s); };
  const a = num('f-amount'), t = num('f-terms'), q = num('f-qty');
  if ([a, t, q].some(v => v !== null && !(v >= 0 && isFinite(v)))) { $('#e').textContent = 'Use numbers for quantity, price and days.'; return; }
  const seed = INVOICES['acme-1187'].pos[0], redo = S.started;
  S.po['acme-1187'] = { ...seed, item: val('f-item'), qty: q ?? 1, amount: a, incl: !!val('f-incl'), terms: t }; S.name = val('f-name') || S.name;
  if (redo) { S.inv['acme-1187'] = { status: 'new', rev: {}, accepted: [] }; S.events = S.events.filter(x => x.inv !== 'INV-2026-1187'); }
  $('.ask').innerHTML = `<h1>Reading the invoice</h1><ul class="steps" role="status"><li class="on">Finding the values on the page</li><li>Comparing them with your order</li><li>Marking what needs you</li></ul><p class="small">Reading is simulated. The comparison is real.</p>`;
  document.body.scrollTo(0, 0); const li = document.querySelectorAll('.steps li');
  setTimeout(() => li[1].classList.add('on'), 600); setTimeout(() => li[2].classList.add('on'), 1200);
  setTimeout(() => { S.started = true; if (!S.firstMs) S.firstMs = Date.now() - t0; const L = look('acme-1187'); log('acme-1187', 'Checked the invoice', `${7 - L.open.length} match, ${L.open.length} need a person.`, 'SecondLook'); save(); location.hash === '#acme-1187' ? render(true) : location.hash = 'acme-1187'; }, 1700);
});
addEventListener('hashchange', () => { $('#toast').classList.remove('on'); render(true); });
render();
}
