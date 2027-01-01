import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { billingService } from '../../services/billingService';

const SBadge = ({ s }: { s:string }) => {
  const m:Record<string,string> = { Paid:'bg-soft-success text-success', Pending:'bg-soft-warning text-warning', Overdue:'bg-soft-danger text-danger', Cancelled:'bg-soft-secondary text-secondary' };
  return <span className={`badge ${m[s]||'bg-secondary'}`}>{s}</span>
}

export default function InvoiceList() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      const res = await billingService.getInvoices();
      if (res.success) {
        setInvoices(res.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this invoice?')) {
      try {
        await billingService.deleteInvoice(id);
        fetchInvoices();
      } catch (e) {
        alert((e as any).response?.data?.message || 'Cannot delete invoice');
      }
    }
  };

  return (
    <div className="content pb-0">
      <div className="d-md-flex align-items-center justify-content-between page-breadcrumb mb-4">
        <div>
          <h2 className="fw-bold mb-1">Invoices</h2>
          <nav><ol className="breadcrumb mb-0">
            <li className="breadcrumb-item"><Link to="/accountant/dashboard"><i className="ti ti-smart-home"></i></Link></li>
            <li className="breadcrumb-item active">Invoices</li>
          </ol></nav>
        </div>
        <div className="d-flex gap-2 mt-2 mt-md-0">
          <Link to="/accountant/invoices/new" className="btn btn-primary"><i className="ti ti-circle-plus me-1"></i>New Invoice</Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="thead-light">
                <tr>
                  <th>Invoice No</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Net Amount</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-4">Loading...</td></tr>
                ) : invoices.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-4">No Invoices found</td></tr>
                ) : (
                  invoices.filter((inv) => inv.isactive).map((inv, i)=>(
                    <tr key={i}>
                      <td><span className="fw-medium text-primary">{inv.invoice_number}</span></td>
                      <td>{inv.patient_name || '--'}</td>
                      <td>{inv.doctor_name || '--'}</td>
                      <td>{new Date(inv.bill_date).toLocaleDateString()}</td>
                      <td className="fw-semibold">Rs. {Number(inv.net_amount).toFixed(2)}</td>
                      <td><SBadge s={inv.payment_status} />
                        {!!inv.pending_reference && <div className="text-primary">Transfer to review</div>}
                        <div>{inv.needs_review ? 'Review required' : Number(inv.refund_due) > 0
                          ? 'Refund Rs. ' + inv.refund_due : 'Due Rs. ' + inv.balance_due}</div>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          <Link to={`/accountant/invoices/${inv.id}`} className="btn btn-sm btn-soft-primary"><i className="ti ti-eye"></i></Link>
                          {!inv.needs_review && <Link to={`/accountant/invoices/edit/${inv.id}`} className="btn btn-sm btn-soft-warning"><i className="ti ti-edit"></i></Link>}
                          {!inv.needs_review && !Number(inv.deposit_amount) && !Number(inv.payments) && inv.payment_status !== 'Paid' &&
                          <button onClick={() => handleDelete(inv.id)} className="btn btn-sm btn-soft-danger"><i className="ti ti-trash"></i></button>}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
