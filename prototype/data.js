// Sample data. Everything here stands in for what the AI would read from a file.
const CHECKS = {
  arithmetic: 'Arithmetic', duplicate: 'Duplicate invoice', amount: 'Amount against PO', terms: 'Payment terms',
  item: 'Item description', gst: 'GST type', details: 'Missing details',
};
const COMMERCIAL = ['amount', 'terms', 'item']; // an owner may accept these
const LIMIT = 100000;                           // approvals above this need a second person
const SECOND = 'Priya';
const RULE = 'https://taxinformation.cbic.gov.in/content/html/tax_repository/gst/acts/2017_IGST_Act/documents/Integrated_Goods_And_Services_Tax_Act,_2017_27-March-2020.html';
const BUYER = 'SecondLook Technologies Pvt. Ltd.';

const INVOICES = {
  'acme-1187': {
    vendor: 'ACME Supplies', no: 'INV-2026-1187', date: '2026-12-20', due: '2027-01-19',
    item: 'IT Equipment', hsn: '8471', qty: 1, taxable: 50000, cgst: 4500, sgst: 4500, igst: 0, total: 59000,
    sellerGstin: '29AABCA1234F1Z5', sellerState: 'Karnataka', buyerState: 'Odisha', buyerGstin: '', place: '',
    img: 'invoice-acme.png',
    // where each value sits on the page, in % of width and height: left, top, width, height
    boxes: { total: [43, 55.2, 48, 2.6], calc: [43, 43.6, 48, 14.2], dates: [50.6, 22.2, 22, 3.4], no: [50.6, 20.8, 22, 1.8],
      item: [17, 38, 12, 2.2], tax: [43, 46.8, 48, 5], buyer: [10, 20.8, 26, 3.4] },
    pos: [{ no: 'PO-0412', date: '2026-12-02', item: 'Laptop', qty: 1, amount: 50000, incl: true, terms: 45 }],
  },
  'utkal-0932': {
    vendor: 'Utkal Office Supplies', no: 'UOS-0932', date: '2026-12-22', due: '2027-01-21',
    item: 'Toner cartridge', hsn: '8443', qty: 4, taxable: 10000, cgst: 900, sgst: 900, igst: 0, total: 11800,
    sellerGstin: '21AAAAA1111A1Z1', sellerState: 'Odisha', buyerState: 'Odisha', buyerGstin: '21AAAAA0000A1Z5', place: 'Odisha',
    addr: 'Janpath, Bhubaneswar, Odisha',
    pos: [{ no: 'PO-0419', date: '2026-12-18', item: 'Toner cartridge', qty: 4, amount: 11800, incl: true, terms: 30 }],
  },
  'mahanadi-318': {
    vendor: 'Mahanadi Furniture', no: 'MF-318', date: '2026-12-23', due: '2027-01-07',
    item: 'Office chair', hsn: '9401', qty: 2, taxable: 8000, cgst: null, sgst: null, igst: null, total: null,
    sellerGstin: '21AAAAA2222A1Z2', sellerState: 'Odisha', buyerState: 'Odisha', buyerGstin: '21AAAAA0000A1Z5', place: 'Odisha',
    addr: 'Link Road, Cuttack, Odisha', scan: { cgst: 720, sgst: 720, total: 9440 },
    pos: [{ no: 'PO-0421', date: '2026-12-19', item: 'Office chair', qty: 2, amount: 9440, incl: true, terms: 15 }],
  },
  'acme-1204': {
    vendor: 'ACME Supplies', no: 'INV-2026-1204', date: '2026-12-27', due: '2027-01-26',
    item: 'Laptop', hsn: '8471', qty: 2, taxable: 100000, cgst: 9000, sgst: 9000, igst: 0, total: 118000,
    sellerGstin: '29AABCA1234F1Z5', sellerState: 'Karnataka', buyerState: 'Odisha', buyerGstin: '21AAAAA0000A1Z5', place: 'Odisha',
    addr: '#22, Industrial Estate, Electronic City, Bengaluru, Karnataka',
    pos: [
      { no: 'PO-0427', date: '2026-12-02', item: 'Laptop', qty: 2, amount: 118000, incl: true, terms: 45 },
      { no: 'PO-0427', date: '2026-12-09', item: 'Laptop', qty: 2, amount: 118000, incl: true, terms: 30 },
    ],
  },
};

// Past invoices behind the starting trust record. One letter per invoice, oldest first:
// c = opened and confirmed, w = the check was wrong, f = folded away, - = approved without opening (earns nothing)
const PAST = {
  'Utkal Office Supplies': {
    list: [['UOS-0711', '2026-04-22'], ['UOS-0736', '2026-05-22'], ['UOS-0760', '2026-06-22'], ['UOS-0789', '2026-07-22'], ['UOS-0815', '2026-08-21'],
      ['UOS-0841', '2026-09-22'], ['UOS-0866', '2026-10-22'], ['UOS-0890', '2026-11-20'], ['UOS-0911', '2026-12-04']],
    arithmetic: 'cccccffff', duplicate: 'wcccccfff', amount: 'ccccwcccc', terms: '-----cccc', item: '-----cccc', gst: '----wcccc', details: '-----cccc',
  },
  'Mahanadi Furniture': {
    list: [['MF-274', '2026-09-11'], ['MF-301', '2026-11-13']],
    arithmetic: 'cc', duplicate: 'cc', amount: 'cc', terms: 'cc', item: 'cc', gst: 'cc', details: 'cc',
  },
};
// The optional head start for ACME: five earlier invoices the reviewer confirms by hand.
const HEADSTART = {
  'ACME Supplies': [['INV-2026-0702', '2026-07-20', 'Keyboard', 11800], ['INV-2026-0810', '2026-08-20', 'Monitor', 23600], ['INV-2026-0915', '2026-09-21', 'Docking station', 17700],
    ['INV-2026-1011', '2026-10-20', 'Monitor', 23600], ['INV-2026-1102', '2026-11-20', 'Webcam', 5900]],
};
