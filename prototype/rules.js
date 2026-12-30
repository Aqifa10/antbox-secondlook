// AI reads, code decides. These are the fixed rules: same values in, same result out.
const M = 'Match', X = 'Mismatch', Q = "Couldn't verify";
const rs = n => '₹' + Number(n).toLocaleString('en-IN');
const day = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const shortDay = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00') - new Date(a + 'T00:00')) / 864e5);
const plain = s => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// A side of a comparison: the value, where it came from, and the region to highlight.
const from = (value, src, ref) => ({ value, src, ref });

// inv: values read (or typed). po: the chosen PO version, or null. past: earlier invoices. place: delivery state, if known.
function runChecks(inv, po, past, place) {
  const r = {};
  const poSrc = po ? `${po.no}, ${shortDay(po.date)}` : 'PO';
  const typed = inv.typed ? 'typed by you' : 'total line';
  const taxRead = inv.cgst != null && inv.sgst != null && inv.igst != null;
  const tax = taxRead ? inv.cgst + inv.sgst + inv.igst : null;

  if (inv.total == null || !taxRead) r.arithmetic = { res: Q, say: 'The total and GST lines on this scan are unreadable, so there is nothing to add up.' };
  else {
    const sum = inv.taxable + tax, ok = Math.abs(sum - inv.total) < 0.5;
    r.arithmetic = { res: ok ? M : X, say: `${rs(inv.taxable)} + ${rs(tax)} = ${rs(sum)}`,
      a: from(rs(sum), 'Added up from the lines', 'calc'), b: from(rs(inv.total), 'Invoice, ' + typed, 'total') };
  }

  if (!past.length) r.duplicate = { res: Q, say: `No earlier ${inv.vendor.split(' ')[0]} invoices to compare with yet.`, a: from(inv.no, 'Invoice number', 'no') };
  else {
    const same = past.find(p => plain(p[0]) === plain(inv.no));
    r.duplicate = { res: same ? X : M, say: same ? `${inv.no} was already received on ${day(same[1])}.` : `Number compared with ${past.length} earlier invoice${past.length > 1 ? 's' : ''}. None is the same.`,
      a: from(inv.no, 'Invoice number', 'no'), b: from(past.map(p => p[0]).slice(-3).join(', '), past.length > 3 ? 'The latest 3 on file' : 'On file') };
  }

  // Like for like: a PO price that includes GST is only ever compared with a total that includes GST.
  const billed = po && (po.incl ? inv.total : inv.taxable);
  if (!po || po.amount == null) r.amount = { res: Q, say: 'There is no PO amount to compare with.' };
  else if (billed == null) r.amount = { res: Q, say: 'The total on this scan is unreadable.', b: from(rs(po.amount), poSrc, 'po-amount') };
  else {
    const kind = po.incl ? 'including GST' : 'before GST', diff = billed - po.amount;
    r.amount = { res: Math.abs(diff) < 0.5 ? M : X, diff,
      say: diff ? `${rs(billed)} billed, ${rs(po.amount)} agreed ${kind}. ${rs(Math.abs(diff))} ${diff > 0 ? 'over' : 'under'}.` : `Both sides are ${kind}.`,
      a: from(rs(billed), `Invoice, ${po.incl ? typed : 'amount before GST'}`, po.incl ? 'total' : 'calc'), b: from(rs(po.amount), poSrc, 'po-amount') };
  }

  const got = daysBetween(inv.date, inv.due);
  if (!po || po.terms == null) r.terms = { res: Q, say: 'There are no agreed terms to compare with.', a: from(got + ' days', 'Invoice date to due date', 'dates') };
  else r.terms = { res: got === po.terms ? M : X, say: `${got} days on the invoice, ${po.terms} on the PO.`,
    a: from(got + ' days', 'Invoice date to due date', 'dates'), b: from(po.terms + ' days', poSrc, 'po-terms') };

  if (!po || !po.item) r.item = { res: Q, say: 'There is no PO item to compare with.', a: from(inv.item, 'Invoice, line 1', 'item') };
  else {
    const ok = plain(inv.item) === plain(po.item) && inv.qty === po.qty;
    r.item = { res: ok ? M : Q, say: ok ? 'Same description and quantity.' : `"${inv.item}" may or may not be the ${po.item.toLowerCase()} ordered. The AI can suggest a fit, but it can't mark this a match.`,
      a: from(`${inv.item} × ${inv.qty}`, 'Invoice, line 1', 'item'), b: from(`${po.item} × ${po.qty}`, poSrc, 'po-item') };
  }

  const where = inv.place || place;
  if (!taxRead) r.gst = { res: Q, say: 'The GST lines on this scan are unreadable.' };
  else {
    const charged = inv.igst ? 'IGST' : 'CGST + SGST';
    const a = from(charged, 'Invoice, ' + (inv.typed ? 'typed by you' : 'tax lines'), 'tax');
    if (!where) r.gst = { res: Q, rule: 1, a, say: `${charged} charged. If delivery was to ${inv.buyerState}, it should be ${inv.sellerState === inv.buyerState ? 'CGST + SGST' : 'IGST'}. The invoice doesn't state the place of supply.` };
    else {
      const should = inv.sellerState === where ? 'CGST + SGST' : 'IGST';
      r.gst = { res: should === charged ? M : X, rule: 1, a, b: from(should, inv.place ? `Rule, for ${inv.sellerState} to ${where}` : `Rule, for delivery to ${where}, as you told us`, inv.place ? 'buyer' : null),
        say: should === charged ? `Seller in ${inv.sellerState}, supply in ${where}.` : `Seller in ${inv.sellerState}, supply in ${where}, so it should be ${should}.` };
    }
  }

  const need = { 'seller GSTIN': inv.sellerGstin, 'buyer GSTIN': inv.buyerGstin, 'invoice number': inv.no, 'invoice date': inv.date, 'HSN code': inv.hsn, 'place of supply': inv.place };
  const gone = Object.keys(need).filter(k => !need[k]), n = Object.keys(need).length;
  const list = gone.join(' and ');
  r.details = { res: gone.length ? X : M, say: gone.length ? `${list[0].toUpperCase() + list.slice(1)} ${gone.length > 1 ? 'are' : 'is'} absent.` : Object.keys(need).join(', ').replace(/^s/, 'S') + '.',
    a: from(`${n - gone.length} of ${n} found`, 'Invoice', 'buyer'), b: from(`${n} needed`, 'GST detail list') };
  return r;
}

// Trust is replayed from the events, so every status can be explained by the invoices behind it.
// Only the latest event for one invoice and check counts, which is how a changed mind is handled.
function trustOf(events, vendor, check, exceptInv) {
  const mine = events.filter(e => e.v === vendor && e.c === check && e.inv !== exceptInv);
  const last = {}; mine.forEach((e, i) => last[e.inv] = i);
  let streak = 0, spot = false, folded = 0, why = 'New here. Every check starts this way.';
  const used = mine.filter((e, i) => last[e.inv] === i);
  for (const e of used) {
    if (e.k === 'ok') { streak++; folded = 0; if (!spot && streak >= 5) { spot = true; why = `5 correct in a row, the fifth on ${e.inv}.`; } else if (!spot) why = `${streak} of 5 correct in a row.`; }
    if (e.k === 'fold') folded++;
    if (e.k === 'wrong') { streak = 0; spot = false; folded = 0; why = `The check was wrong on ${e.inv}.`; }
    if (e.k === 'shared') { streak = 0; spot = false; folded = 0; why = 'This check was wrong for 2 vendors within 7 days, so it restarts for everyone.'; }
  }
  return { spot, streak, why, used, dueSpot: spot && folded >= 4, name: spot ? 'Spot-check' : 'Check every time' };
}
