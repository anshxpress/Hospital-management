const { RequestError, validId, money } = require('./transaction');
const cents = value => Math.round(Number(value) * 100);
const decimal = amount => (amount / 100).toFixed(2);
const statuses = ['Pending', 'Paid', 'Cancelled', 'Overdue'];

function calculateInvoice(body) {
  if (!Array.isArray(body.items) || !body.items.length || !validId(body.patient_id) ||
      !money(body.discount ?? 0) || !money(body.tax_amount ?? 0) ||
      !statuses.includes(body.payment_status ?? 'Pending') || !body.bill_date ||
      (body.due_date && body.due_date < body.bill_date)) {
    throw new RequestError(400, 'Invalid invoice details');
  }
  let total = 0;
  const items = body.items.map(item => {
    if (!item || typeof item.description !== 'string' || !item.description.trim() ||
        item.description.length > 255 || !validId(item.quantity) || !money(item.unit_price)) {
      throw new RequestError(400, 'Invalid invoice item');
    }
    const amount = cents(item.unit_price) * Number(item.quantity);
    total += amount;
    if (total > 9999999999 || Number(item.quantity) > 2147483647) throw new RequestError(400, 'Invoice limit exceeded');
    return { description: item.description.trim(), quantity: Number(item.quantity),
      unit_price: decimal(cents(item.unit_price)), amount: decimal(amount) };
  });
  const discount = cents(body.discount ?? 0);
  const tax = cents(body.tax_amount ?? 0);
  const net = total - discount + tax;
  if (discount > total || tax > total || net > 9999999999) throw new RequestError(400, 'Invalid discount or tax');
  return { items, total_amount: decimal(total), discount: decimal(discount), tax_amount: decimal(tax), net_amount: decimal(net) };
}

function entryBalance(invoice, entries) {
  let paid = 0, refunded = 0;
  for (const entry of entries) {
    if (entry.kind === 'payment') paid += cents(entry.amount);
    else refunded += cents(entry.amount);
  }
  return balance(invoice, paid, refunded);
}

function balance(invoice, paid, refunded) {
  if (invoice.deposit_amount == null) return { needs_review: true };
  const due = cents(invoice.net_amount) - cents(invoice.deposit_amount) - paid + refunded;
  return { needs_review: false, payments: decimal(paid), refunds: decimal(refunded),
    balance_due: decimal(Math.max(0, due)), refund_due: decimal(Math.max(0, -due)) };
}

module.exports = { calculateInvoice, balance, entryBalance, cents, decimal };
