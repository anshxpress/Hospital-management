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
        setTimeout(() => window.print(), 500);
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
          <Link to={`/accountant/invoices/edit/${id}`} className="btn btn-warning text-white"><i className="ti ti-edit me-1"></i>Edit Pay Info</Link>
          <button className="btn btn-primary" onClick={handlePrint}><i className="ti ti-printer me-1"></i>Print</button>
        </div>
      </div>

      <div className="card" id="invoice-print-area">
        <div className="card-body p-5">
          {/* Header */}
          <div className="d-flex justify-content-between align-items-center mb-5 pb-4 border-bottom">
            <div>
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="ti ti-heartbeat fs-32 text-primary"></i>
                <h2 className="fw-bold mb-0 text-primary">{settings['hospital_name'] || 'CarePlus Hospital'}</h2>
              </div>
              <p className="text-muted mb-0">
                {settings['hospital_address'] || '123 Health Avenue, Medical District, Cityville, State, 12345'}
                <br/>Phone: {settings['hospital_phone'] || '(123) 456-7890'}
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
