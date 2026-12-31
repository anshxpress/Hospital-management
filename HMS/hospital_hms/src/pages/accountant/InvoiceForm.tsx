import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { billingService } from '../../services/billingService';
import axiosInstance from '../../utils/axiosInstance';

export default function InvoiceForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [sources, setSources] = useState<{ key:string, kind:string, id:number, doctor:number, deposit_amount:string, review?:boolean, items:any[] }[]>([]);
  const [sourceError, setSourceError] = useState(false);
  const [patients, setPatients] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState(() => {
    if (!isEdit) {
      const saved = localStorage.getItem('invoice_draft_form');
      if (saved) {
          try { return JSON.parse(saved); } catch (e) {}
      }
    }
    return {
      patient_id: '',
      doctor_id: '',
      bill_date: new Date().toISOString().split('T')[0],
      due_date: '',
      discount: 0,
      tax_amount: 0,
      payment_status: 'Pending',
      payment_method: '',
      notes: '',
    };
  });

  const [items, setItems] = useState<any[]>(() => {
    if (!isEdit) {
      const saved = localStorage.getItem('invoice_draft_items');
      if (saved) {
          try { return JSON.parse(saved); } catch (e) {}
      }
    }
    return [{ description: '', quantity: 1, unit_price: 0, amount: 0 }];
  });

  const [discountPercent, setDiscountPercent] = useState(() => {
    if (!isEdit) {
      const saved = localStorage.getItem('invoice_draft_discount');
      if (saved) return Number(saved);
    }
    return 0;
  });
  
  const [taxPercent, setTaxPercent] = useState(() => {
    if (!isEdit) {
      const saved = localStorage.getItem('invoice_draft_tax');
      if (saved) return Number(saved);
    }
    return 0;
  });

  useEffect(() => {
    if (!isEdit) {
      localStorage.setItem('invoice_draft_form', JSON.stringify(formData));
      localStorage.setItem('invoice_draft_items', JSON.stringify(items));
      localStorage.setItem('invoice_draft_discount', String(discountPercent));
      localStorage.setItem('invoice_draft_tax', String(taxPercent));
    }
  }, [formData, items, discountPercent, taxPercent, isEdit]);

  useEffect(() => {
    fetchPatientsAndDoctors();
    if (isEdit) {
      loadInvoice();
    }
  }, [isEdit, id]);

  useEffect(() => {
    setSources([]);
    setSourceError(false);
    if (isEdit || !formData.patient_id) return;
    const controller = new AbortController();
    axiosInstance.get('/api/billing/sources/' + formData.patient_id, { signal: controller.signal })
      .then(res => setSources(res.data.data))
      .catch(() => { if (!controller.signal.aborted) setSourceError(true); });
    return () => controller.abort();
  }, [isEdit, formData.patient_id]);

  function chooseSource(key: string) {
    const source = sources.find(row => row.key === key);
    if (!confirm('Replace current line items with the selected billing source?')) return;
    setFormData({ ...formData, sourceKey: key, deposit_amount:source?.deposit_amount || 0, doctor_id: source ? 'DOC-' + String(source.doctor).padStart(3, '0') : '',
      admission_id: source?.kind === 'admission' ? source.id : null,
      appointment_id: source?.kind === 'appointment' ? source.id : null });
    setItems(source?.items || [{ description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  }

  const fetchPatientsAndDoctors = async () => {
    try {
      const pRes = await axiosInstance.get('/api/patients');
      const dRes = await axiosInstance.get('/api/admindoctors');
      if (pRes.data && pRes.data.data) setPatients(pRes.data.data);
      if (dRes.data && dRes.data.data) setDoctors(dRes.data.data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadInvoice = async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await billingService.getInvoiceById(id);
      if (res.success) {
        const d = res.data;
        setFormData({
          patient_id: d.patient_id,
          doctor_id: d.doctor_id ? `DOC-${String(d.doctor_id).padStart(3, '0')}` : '',
          bill_date: d.bill_date ? new Date(d.bill_date).toISOString().split('T')[0] : '',
          due_date: d.due_date ? new Date(d.due_date).toISOString().split('T')[0] : '',
          discount: d.discount,
          tax_amount: d.tax_amount,
          deposit_amount: d.deposit_amount,
          payment_status: d.payment_status,
          payment_method: d.payment_method || '',
          notes: d.notes || '',
        });
        if (d.items && d.items.length > 0) {
          setItems(d.items);
          
          const tAmount = d.items.reduce((sum: number, item: any) => sum + Number(item.amount), 0);
          if (tAmount > 0) {
            setDiscountPercent((Number(d.discount) / tAmount) * 100);
            setTaxPercent((Number(d.tax_amount) / tAmount) * 100);
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === 'quantity' || field === 'unit_price') {
      newItems[index].amount = newItems[index].quantity * Math.round(newItems[index].unit_price * 100) / 100;
    }
    setItems(newItems);
  };

  const addItem = () => setItems([...items, { description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));

  const locked = isEdit || !!formData.sourceKey;
  const totalCents = items.reduce((sum, item) => sum + Math.round(Number(item.unit_price) * 100) * Number(item.quantity), 0);
  const totalAmount = totalCents / 100;
  const percentAmount = (pct:number) => Math.round(totalCents * Math.round(pct*100) / 10000) / 100;
  const calculatedDiscount = isEdit ? Number(formData.discount) : percentAmount(discountPercent);
  const calculatedTax = isEdit ? Number(formData.tax_amount) : percentAmount(taxPercent);
  const netAmount = (totalCents - Math.round(calculatedDiscount*100) + Math.round(calculatedTax*100)) / 100;
  const deposit = Number(formData.deposit_amount || 0);
  const selected = sources.find(row => row.key === formData.sourceKey);
  const staleSource = !isEdit && !!formData.sourceKey && (!selected || selected.review || Number(selected.deposit_amount) !== deposit);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || staleSource) return;
    setLoading(true);

    try {
      if (isEdit) {
        await billingService.updateInvoice(id!, { notes:formData.notes } as any);
        navigate(`/accountant/invoices/${id}`);
      } else {
        const res = await billingService.createInvoice({
          ...formData,
          payment_status:'Pending', deposit_amount:deposit,
          discount: calculatedDiscount.toFixed(2),
          tax_amount: calculatedTax.toFixed(2),
          items 
        } as any);
        
        // Clear drafts on successful creation
        localStorage.removeItem('invoice_draft_form');
        localStorage.removeItem('invoice_draft_items');
        localStorage.removeItem('invoice_draft_discount');
        localStorage.removeItem('invoice_draft_tax');
        
        if (res.data && res.data.id) {
            navigate(`/accountant/invoices/${res.data.id}?print=true`);
        } else {
            navigate('/accountant/invoices');
        }
      }
    } catch (e) {
      console.error(e);
      alert((e as any).response?.data?.message || 'Failed to save invoice.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="content pb-0">
      <div className="page-breadcrumb mb-4 d-flex justify-content-between">
        <div>
          <h2 className="fw-bold mb-1">{isEdit ? 'Edit Invoice' : 'New Invoice'}</h2>
          <nav>
            <ol className="breadcrumb mb-0">
              <li className="breadcrumb-item"><Link to="/accountant/dashboard"><i className="ti ti-smart-home"></i></Link></li>
              <li className="breadcrumb-item"><Link to="/accountant/invoices">Invoices</Link></li>
              <li className="breadcrumb-item active">{isEdit ? 'Edit' : 'New'}</li>
            </ol>
          </nav>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            {!isEdit && formData.patient_id && <label className="form-label mb-3 w-100">Import charges
              <select className="form-select" value={formData.sourceKey || ''} onChange={e => chooseSource(e.target.value)}>
                <option value="">Manual invoice</option>
                {sources.map(row => <option key={row.key} disabled={row.review} value={row.key}>{row.kind} #{row.id} · {row.review ? 'Needs rate review' : row.items.length + ' charges'}</option>)}
              </select>
              <small>Imported charges are fixed. Bed stays are billed per started 24 hours.</small>
              {sourceError && <p role="alert">Could not load charges. Reload before importing a visit.</p>}
              {staleSource && <p role="alert">Confirm the current charges by selecting the visit again.</p>}
            </label>}
            <div className="row g-3 mb-4">
              <div className="col-md-6">
                <label className="form-label">Patient *</label>
                <select className="form-select" required disabled={isEdit} value={formData.patient_id} onChange={e => {
                  if (formData.sourceKey) setItems([{description:'',quantity:1,unit_price:0,amount:0}]);
                  setFormData({...formData, patient_id:e.target.value, sourceKey:'', deposit_amount:0, appointment_id:null, admission_id:null, doctor_id:''});
                }}>
                  <option value="">Select Patient</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Doctor</label>
                <select className="form-select" disabled={isEdit || !!formData.sourceKey} value={formData.doctor_id} onChange={(e)=>setFormData({...formData, doctor_id: e.target.value})}>
                  <option value="">Select Doctor</option>
                  {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Bill Date *</label>
                <input type="date" className="form-control" required disabled={isEdit} value={formData.bill_date} onChange={(e)=>setFormData({...formData, bill_date: e.target.value})} />
              </div>
              <div className="col-md-6">
                <label className="form-label">Due Date</label>
                <input type="date" className="form-control" disabled={isEdit} value={formData.due_date} onChange={(e)=>setFormData({...formData, due_date: e.target.value})} />
              </div>
            </div>

            <h5 className="mb-3">Line Items</h5>
            <div className="table-responsive mb-4">
              <table className="table">
                <thead className="thead-light">
                  <tr>
                    <th>Description</th>
                    <th style={{ width: 120 }}>Quantity</th>
                    <th style={{ width: 150 }}>Unit Price</th>
                    <th style={{ width: 150 }}>Amount</th>
                    {!locked && <th style={{ width: 60 }}></th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={idx}>
                      <td>
                        <input className="form-control" required disabled={locked} value={item.description} onChange={(e)=>handleItemChange(idx, 'description', e.target.value)} />
                      </td>
                      <td>
                        <input type="number" min="1" className="form-control" required disabled={locked} value={item.quantity} onChange={(e)=>handleItemChange(idx, 'quantity', Number(e.target.value))} />
                      </td>
                      <td>
                        <input type="number" min="0" step="0.01" className="form-control" required disabled={locked} value={item.unit_price} onChange={(e)=>handleItemChange(idx, 'unit_price', Number(e.target.value))} />
                      </td>
                      <td>
                        <input type="number" className="form-control" disabled value={item.amount} />
                      </td>
                      {!locked && (
                        <td>
                          {idx > 0 && <button type="button" className="btn btn-soft-danger px-2" onClick={()=>removeItem(idx)}><i className="ti ti-trash"></i></button>}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!locked && (
                <button type="button" className="btn btn-sm btn-soft-primary mt-3 mb-4" onClick={addItem}>+ Add Item</button>
              )}
            </div>

            <div className="row mb-4 mt-3">
              <div className="col-md-6">
                <p>Record payments and refunds on the saved invoice.</p>
                <label className="form-label mt-3">Notes</label>
                <textarea className="form-control" rows={3} value={formData.notes} onChange={(e)=>setFormData({...formData, notes: e.target.value})}></textarea>
              </div>
              <div className="col-md-6 border rounded p-4 bg-light align-self-start mt-4">
                <div className="d-flex justify-content-between mb-2">
                  <span>Subtotal:</span>
                  <span className="fw-semibold">Rs. {totalAmount.toFixed(2)}</span>
                </div>
                <div className="d-flex justify-content-between mb-2 align-items-center">
                  <span>Discount (%):</span>
                  <div className="w-50 d-flex gap-2 align-items-center">
                    <input type="number" min="0" max="100" step="0.01" disabled={isEdit} className="form-control form-control-sm text-end" value={discountPercent} onChange={(e)=>setDiscountPercent(Number(e.target.value))} />
                  </div>
                </div>
                {discountPercent > 0 && (
                  <div className="text-end text-muted fs-12 mb-2">- Rs. {calculatedDiscount.toFixed(2)}</div>
                )}
                
                <div className="d-flex justify-content-between mb-2 align-items-center">
                  <span>Tax (%):</span>
                  <div className="w-50 d-flex gap-2 align-items-center">
                    <input type="number" min="0" max="100" step="0.01" disabled={isEdit} className="form-control form-control-sm text-end" value={taxPercent} onChange={(e)=>setTaxPercent(Number(e.target.value))} />
                  </div>
                </div>
                {taxPercent > 0 && (
                  <div className="text-end text-muted fs-12 mb-2">+ Rs. {calculatedTax.toFixed(2)}</div>
                )}
                <hr />
                <div className="d-flex justify-content-between fs-18">
                  <strong>Total Net:</strong>
                  <strong className="text-primary">Rs. {netAmount.toFixed(2)}</strong>
                </div>
                {!isEdit && <div className="text-end mt-2">
                  <div>Admission deposit Rs. {deposit.toFixed(2)}</div>
                  <strong>{deposit > netAmount ? 'Refund due' : 'Balance due'} Rs. {Math.abs(netAmount-deposit).toFixed(2)}</strong>
                </div>}
              </div>
            </div>

            <div className="text-end">
              <button type="button" className="btn btn-white me-2" onClick={()=>navigate(-1)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading || staleSource}>{loading ? 'Saving...' : isEdit ? 'Save notes' : 'Save & Print Invoice'}</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
