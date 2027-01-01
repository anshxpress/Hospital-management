import React, { useEffect, useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { billingService } from '../../services/billingService';
import axiosInstance from '../../utils/axiosInstance';

const SBadge = ({ s }: { s:string }) => {
  const m:Record<string,string> = { Paid:'bg-soft-success text-success', Pending:'bg-soft-warning text-warning', Overdue:'bg-soft-danger text-danger', Cancelled:'bg-soft-secondary text-secondary' };
  return <span className={`badge ${m[s]||'bg-secondary'}`}>{s}</span>
}

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [entryError, setEntryError] = useState('');
  const requestId = React.useRef('');
  const [settings, setSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    loadInvoice();
    loadSettings();
  }, [id]);

  const loadSettings = async () => {
    try {
      const res = await axiosInstance.get('/settings/all');
      if (res.data && res.data.success) {
        const s: Record<string, string> = {};
        res.data.data.forEach((item: any) => {
          s[item.setting_key] = item.setting_value;
        });
        setSettings(s);
      }
    } catch(e) {
      console.error('Failed to load settings', e);
    }
  };

  useEffect(() => {
    if (invoice && window.location.search.includes('print=true')) {
        const timer = window.setTimeout(() => {
          window.print();
          navigate('/accountant/invoices/' + id, { replace:true });
        }, 500);
        return () => window.clearTimeout(timer);
    }
  }, [invoice]);

  const loadInvoice = async () => {
    try {
      if (!id) return;
      const res = await billingService.getInvoiceById(id);
      if (res.success) {
        setInvoice(res.data);
      } else {
        alert('Invoice not found');
        navigate('/accountant/invoices');
      }
    } catch (e) {
      console.error(e);
      alert('Failed to load invoice');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const refund = Number(invoice?.refund_due) > 0;
  const limit = refund ? invoice?.refund_due : invoice?.balance_due;

  const review = async (submission:number,status:'Confirmed'|'Declined') => {
    if (saving || !id || !window.confirm(status==='Confirmed' ? 'Confirm the transfer has been independently verified against the hospital account and post this payment?' : 'Decline this transfer reference?')) return;
    setSaving(true);
    setEntryError('');
    try {
      await axiosInstance.put('/api/billing/'+id+'/submissions/'+submission,{status});
      await loadInvoice();
    } catch (error:any) {
      setEntryError(error.response?.data?.message || 'Unable to review payment. Refresh and check the invoice.');
    } finally { setSaving(false); }
  };

  const record = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving || !id || String(invoice.id) !== id) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const kind = refund ? 'refund' : 'payment';
    if (!confirm('Record a completed ' + kind + ' of Rs. ' + fields.get('amount') + '?')) return;
    setSaving(true);
    setEntryError('');
    try {
      requestId.current ||= crypto.randomUUID();
      await axiosInstance.post('/api/billing/' + id + '/entries', {
        kind, method:fields.get('method'), amount:fields.get('amount'), request_id:requestId.current
      });
      requestId.current = '';
      form.reset();
      setInvoice(null);
      setLoading(true);
      await loadInvoice();
    } catch (error:any) {
      setEntryError(error.response?.data?.message || 'Could not confirm the entry. Check the history before retrying.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center p-5">Loading...</div>;
  if (!invoice) return <div className="text-center p-5">Invoice not found.</div>;

  return (
    <div className="content pb-0">
      <div className="d-print-none d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">Invoice Details</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><Link to="/accountant/dashboard"><i className="ti ti-smart-home"></i></Link></li>
              <li className="breadcrumb-item"><Link to="/accountant/invoices">Invoices</Link></li>
              <li className="breadcrumb-item active">{invoice.invoice_number}</li>
            </ol>
          </nav>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          {!invoice.needs_review && <Link to={`/accountant/invoices/edit/${id}`} className="btn btn-warning text-white">Edit notes</Link>}
          <button className="btn btn-primary" onClick={handlePrint}><i className="ti ti-printer me-1"></i>Print</button>
        </div>
      </div>

      {invoice.submissions?.map((s:{id:number,amount:string,reference_code:string,status:string})=>
        <div key={s.id} className="card card-body d-print-none">
          <strong>Transfer reference {s.reference_code} · Rs. {s.amount} · {s.status}</strong>
          {s.status==='Pending' && <div>
            <p>Verify the transfer against the hospital account before posting funds.</p>
            <button disabled={saving} className="btn btn-primary" onClick={()=>review(s.id,'Confirmed')}>Confirm receipt</button>
            <button disabled={saving} className="btn btn-outline-danger ms-2" onClick={()=>review(s.id,'Declined')}>Decline reference</button>
            {entryError && <p role="alert" className="text-danger">{entryError}</p>}
          </div>}
        </div>)}
      <div className="card" id="invoice-print-area">
        <div className="card-body p-5">
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-5 pb-4 border-bottom">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="ti ti-heartbeat fs-32 text-primary"></i>
                <h2 className="fw-bold mb-0 text-primary">{settings['hospital_name'] || 'Hospital'}</h2>
              </div>
              <p className="text-muted mb-0">
                {settings['hospital_address']}
                {settings['hospital_phone'] && <><br/>Phone: {settings['hospital_phone']}</>}
              </p>
            </div>
            <div className="text-end">
              <h1 className="fw-bold text-uppercase mb-2 text-dark">INVOICE</h1>
              <p className="mb-1"><span className="text-muted">Invoice No:</span> <span className="fw-semibold text-dark">{invoice.invoice_number}</span></p>
              <p className="mb-1"><span className="text-muted">Date:</span> <span className="fw-semibold text-dark">{new Date(invoice.bill_date).toLocaleDateString()}</span></p>
              {invoice.due_date && <p className="mb-0"><span className="text-muted">Due Date:</span> <span className="fw-semibold text-dark">{new Date(invoice.due_date).toLocaleDateString()}</span></p>}
            </div>
          </div>

          {/* Details */}
          <div className="row mb-5">
            <div className="col-sm-6">
              <h5 className="fw-semibold mb-3 text-muted">Bill To:</h5>
              <h4 className="fw-bold mb-1 text-dark">{invoice.patient_name}</h4>
              <p className="mb-0 text-muted">
                {invoice.patient_email && <><i className="ti ti-mail me-1"></i>{invoice.patient_email}<br/></>}
                {invoice.patient_phone && <><i className="ti ti-phone me-1"></i>{invoice.patient_phone}</>}
              </p>
            </div>
            <div className="col-sm-6 text-sm-end">
              <h5 className="fw-semibold mb-3 text-muted">Payment Details:</h5>
              <div className="d-inline-block text-start">
                  <p className="mb-1"><span className="text-muted">Status:</span> <SBadge s={invoice.payment_status} /></p>
                  {invoice.payment_method && <p className="mb-0"><span className="text-muted">Method:</span> <span className="fw-medium text-dark">{invoice.payment_method}</span></p>}
                  {invoice.doctor_name && (
                    <div className="mt-3">
                      <span className="text-muted">Attending Doctor:</span>
                      <p className="fw-semibold text-dark mb-0">{invoice.doctor_name}</p>
                    </div>
                  )}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="table-responsive mb-4">
            <table className="table table-bordered">
              <thead className="table-light">
                <tr>
                  <th>Description</th>
                  <th className="text-center" style={{ width: '10%' }}>Qty</th>
                  <th className="text-end" style={{ width: '15%' }}>Unit Price</th>
                  <th className="text-end" style={{ width: '20%' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items && invoice.items.length > 0 ? (
                  invoice.items.map((item: any) => (
                    <tr key={item.id}>
                      <td>{item.description}</td>
                      <td className="text-center">{item.quantity}</td>
                      <td className="text-end">Rs. {Number(item.unit_price).toFixed(2)}</td>
                      <td className="text-end fw-semibold text-dark">Rs. {Number(item.amount).toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr><td colSpan={4} className="text-center text-muted">No items found.</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="row justify-content-end">
            <div className="col-sm-5">
              <table className="table table-sm table-borderless">
                <tbody>
                  <tr>
                    <td className="text-end fw-medium text-muted">Subtotal</td>
                    <td className="text-end fw-medium text-dark">Rs. {Number(invoice.total_amount).toFixed(2)}</td>
                  </tr>
                  {Number(invoice.discount) > 0 && (
                    <tr>
                      <td className="text-end fw-medium text-muted">Discount</td>
                      <td className="text-end fw-medium text-danger">-Rs. {Number(invoice.discount).toFixed(2)}</td>
                    </tr>
                  )}
                  {Number(invoice.tax_amount) > 0 && (
                    <tr>
                      <td className="text-end fw-medium text-muted">Tax</td>
                      <td className="text-end fw-medium text-dark">Rs. {Number(invoice.tax_amount).toFixed(2)}</td>
                    </tr>
                  )}
                  <tr className="border-top">
                    <td className="text-end py-3"><h4 className="fw-bold mb-0 text-dark">Total</h4></td>
                    <td className="text-end py-3"><h4 className="fw-bold mb-0 text-primary">Rs. {Number(invoice.net_amount).toFixed(2)}</h4></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          
          {invoice.needs_review ? <p role="alert">Historical invoice. Verify deposits and payments before settlement.</p> : <>
            <div className="text-end mb-4">
              <div>Admission deposit Rs. {invoice.deposit_amount}</div>
              <div>Payments Rs. {invoice.payments}</div>
              <div>Refunds Rs. {invoice.refunds}</div>
              <h4>{refund ? 'Refund due' : 'Balance due'} Rs. {limit}</h4>
            </div>
            {invoice.entries.length > 0 && <table className="table">
              <thead><tr><th>Recorded</th><th>Entry</th><th>Method</th><th>Amount</th></tr></thead>
              <tbody>{invoice.entries.map((entry:any) => <tr key={entry.id}>
                <td>{new Date(entry.created_at).toLocaleString()}</td><td>{entry.kind}</td>
                <td>{entry.method}</td><td>Rs. {entry.amount}</td>
              </tr>)}</tbody>
            </table>}
            {Number(limit) > 0 && !invoice.submissions?.some((s:{status:string})=>s.status==='Pending') && <form className="d-print-none mb-4" onSubmit={record}>
              <p>Record only money already received or returned.</p>
              <div className="row g-2 align-items-end">
                <label className="col-md-4">Amount
                  <input className="form-control" name="amount" type="number" required min="0.01" max={limit} step="0.01" disabled={saving} />
                </label>
                <label className="col-md-4">Method
                  <input className="form-control" name="method" required maxLength={50} disabled={saving} />
                </label>
                <div className="col-md-4"><button className="btn btn-primary" disabled={saving}>
                  {refund ? 'Record refund' : 'Record payment'}
                </button></div>
              </div>
              {entryError && <p className="text-danger" role="alert">{entryError}</p>}
            </form>}
          </>}
          {invoice.notes && (
            <div className="mt-4 pb-3">
              <h6 className="fw-semibold text-muted">Notes:</h6>
              <p className="text-muted fs-14 bg-light p-3 rounded">{invoice.notes}</p>
            </div>
          )}

          <div className="mt-5 text-center text-muted fs-13 d-print-none border-top pt-4">
            Thank you for choosing CarePlus Hospital. For any billing inquiries, please contact our accounts department.
          </div>
        </div>
      </div>
      
      {/* CSS for printing to ensure it fits to page properly */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #invoice-print-area, #invoice-print-area * {
            visibility: visible;
          }
          #invoice-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            box-shadow: none !important;
            border: none !important;
          }
          @page {
            margin: 1.5cm;
          }
        }
      `}</style>
    </div>
  );
}
