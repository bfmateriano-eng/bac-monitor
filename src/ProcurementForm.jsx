import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { Save, Plus, Building2, UserCheck, Calendar, DollarSign, Package, Truck, Trash2, ArrowRight, Database, Tag, Info } from 'lucide-react';

export default function ProcurementForm() {
  const [loading, setLoading] = useState(false);
  const [records, setRecords] = useState([]); // For the Staff Monitoring Table
  const [offices, setOffices] = useState([]);
  const [signatories, setSignatories] = useState([]);
  
  // Section B: Breakdown of Items
  const [items, setItems] = useState([{ description: '', unit: '', quantity: 1 }]);
  
  // Section C: Supplier Section
  const [suppliers, setSuppliers] = useState([{ name: '', is_responsive: true, amount: '' }]);
  
  // Section A: Details of Procurement
  const [formData, setFormData] = useState({
    title: '',
    office_id: '', new_office_name: '', new_office_code: '',
    budget: '', pr_date: '', mode_of_procurement: '',
    philgeps_date: '', abstract_date: '', po_date: '',
    signatory_id: '', new_signatory_name: ''
  });

  useEffect(() => { 
    fetchLookupData(); 
    fetchStaffRecords();
  }, []);

  async function fetchLookupData() {
    const { data: off } = await supabase.from('offices').select('*').order('name');
    const { data: sig } = await supabase.from('signatories').select('*').order('name');
    if (off) setOffices(off);
    if (sig) setSignatories(sig);
  }

  // Fetch only Pending and Approved Electronic for Staff View
  async function fetchStaffRecords() {
    const { data } = await supabase
      .from('procurements')
      .select('*, offices(name, code)')
      .in('status', ['Pending', 'Approved Electronic'])
      .order('created_at', { ascending: false });
    if (data) setRecords(data);
  }

  const addItem = () => setItems([...items, { description: '', unit: '', quantity: 1 }]);
  const removeItem = (index) => setItems(items.filter((_, i) => i !== index));
  
  const addSupplier = () => setSuppliers([...suppliers, { name: '', is_responsive: true, amount: '' }]);
  const removeSupplier = (index) => setSuppliers(suppliers.filter((_, i) => i !== index));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let fOffId = formData.office_id;
      let fSigId = formData.signatory_id;

      // Logic for New Office Registration
      if (formData.office_id === 'new') {
        const { data: nO, error: eO } = await supabase.from('offices').insert([{ 
            name: formData.new_office_name, 
            code: formData.new_office_code.toUpperCase() 
        }]).select().single();
        if (eO) throw eO;
        fOffId = nO.id;
      }

      // Logic for New Signatory Registration
      if (formData.signatory_id === 'new') {
        const { data: nS, error: eS } = await supabase.from('signatories').insert([{ 
            name: formData.new_signatory_name 
        }]).select().single();
        if (eS) throw eS;
        fSigId = nS.id;
      }

      // 1. Insert Main Procurement (Section A)
      const { data: main, error: eM } = await supabase.from('procurements').insert([{
        title: formData.title,
        office_id: fOffId, 
        signatory_id: fSigId, 
        budget: formData.budget,
        pr_date: formData.pr_date || null, 
        mode_of_procurement: formData.mode_of_procurement,
        philgeps_date: formData.philgeps_date || null,
        abstract_date: formData.abstract_date || null,
        po_date: formData.po_date || null,
        status: 'Pending'
      }]).select().single();
      
      if (eM) throw eM;

      // 2. Insert Items (Section B)
      const { error: eItems } = await supabase.from('procurement_items').insert(
        items.map(i => ({ ...i, procurement_id: main.id }))
      );
      if (eItems) throw eItems;

      // 3. Insert Suppliers (Section C)
      const { error: eSups } = await supabase.from('procurement_suppliers').insert(
        suppliers.map(s => ({ ...s, procurement_id: main.id }))
      );
      if (eSups) throw eSups;
      
      alert('Record Saved Successfully! The Automatic Coding System has generated your ID.');
      window.location.reload();
    } catch (err) { 
      alert("Error: " + err.message); 
    } finally { 
      setLoading(false); 
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: SECTIONS A & B */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* SECTION A: DETAILS OF PROCUREMENT */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2 border-b pb-4">
              <Info className="text-indigo-600" size={20} />
              Section A: Details of Procurement
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2 space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Title of Procurement Activity</label>
                <input 
                  type="text" 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Purchase of Office Supplies for Q1"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                  required
                />
              </div>

              {/* Office Dropdown */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Office / End-User</label>
                <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={formData.office_id} onChange={(e) => setFormData({...formData, office_id: e.target.value})} required>
                  <option value="">Select Office...</option>
                  {offices.map(o => <option key={o.id} value={o.id}>{o.name} ({o.code})</option>)}
                  <option value="new">+ Register New Office</option>
                </select>
                {formData.office_id === 'new' && (
                  <div className="mt-3 p-4 bg-indigo-50 rounded-xl space-y-3 animate-in fade-in slide-in-from-top-2">
                    <input placeholder="New Office Name" className="w-full p-2 bg-white border border-indigo-100 rounded-lg text-sm" onChange={(e)=>setFormData({...formData, new_office_name: e.target.value})} />
                    <input placeholder="Office Code (ABC)" className="w-full p-2 bg-white border border-indigo-100 rounded-lg text-sm" onChange={(e)=>setFormData({...formData, new_office_code: e.target.value})} />
                  </div>
                )}
              </div>

              {/* Signatory Dropdown */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Signatory</label>
                <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" value={formData.signatory_id} onChange={(e) => setFormData({...formData, signatory_id: e.target.value})} required>
                  <option value="">Select Signatory...</option>
                  {signatories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  <option value="new">+ Add New Signatory</option>
                </select>
                {formData.signatory_id === 'new' && (
                  <div className="mt-3 p-4 bg-indigo-50 rounded-xl animate-in fade-in slide-in-from-top-2">
                    <input placeholder="Full Name of Signatory" className="w-full p-2 bg-white border border-indigo-100 rounded-lg text-sm" onChange={(e)=>setFormData({...formData, new_signatory_name: e.target.value})} />
                  </div>
                )}
              </div>

              {/* Dates */}
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1"><Calendar size={12}/> PR Date</label>
                <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" onChange={(e)=>setFormData({...formData, pr_date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1"><Calendar size={12}/> PO Date</label>
                <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" onChange={(e)=>setFormData({...formData, po_date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1"><Calendar size={12}/> PhilGEPS Posting</label>
                <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" onChange={(e)=>setFormData({...formData, philgeps_date: e.target.value})} />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1"><Calendar size={12}/> Abstract Date</label>
                <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm" onChange={(e)=>setFormData({...formData, abstract_date: e.target.value})} />
              </div>
            </div>
          </div>

          {/* SECTION B: BREAKDOWN OF ITEMS */}
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-6 border-b pb-4">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Package className="text-indigo-600" size={20} />
                Section B: Breakdown of Items
              </h3>
              <button type="button" onClick={addItem} className="text-xs font-bold bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1">
                <Plus size={14}/> Add Item
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, i) => (
                <div key={i} className="flex flex-wrap md:flex-nowrap gap-3 items-end bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex-1 min-w-[200px] space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Description</label>
                    <input placeholder="Technical Description" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm" value={item.description} onChange={(e) => { const n = [...items]; n[i].description = e.target.value; setItems(n); }} required />
                  </div>
                  <div className="w-24 space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Unit</label>
                    <input placeholder="pc/box" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm" value={item.unit} onChange={(e) => { const n = [...items]; n[i].unit = e.target.value; setItems(n); }} required />
                  </div>
                  <div className="w-20 space-y-1">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Qty</label>
                    <input type="number" className="w-full p-2 bg-white border border-slate-200 rounded-lg text-sm font-bold" value={item.quantity} onChange={(e) => { const n = [...items]; n[i].quantity = e.target.value; setItems(n); }} required />
                  </div>
                  {items.length > 1 && (
                    <button type="button" onClick={() => removeItem(i)} className="p-2 text-red-400 hover:text-red-600 mb-1"><Trash2 size={18}/></button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: FINANCIALS & SUPPLIERS */}
        <div className="space-y-6">
          <div className="bg-indigo-900 p-8 rounded-2xl shadow-xl shadow-indigo-200 text-white">
            <h3 className="text-lg font-bold mb-6 flex items-center gap-2 border-b border-indigo-700 pb-4">
              <DollarSign size={20} />
              Financials
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">Approved Budget (ABC)</label>
                <input type="number" className="w-full bg-indigo-800/50 border border-indigo-400/30 p-3 rounded-xl mt-1 outline-none focus:ring-2 focus:ring-white transition-all text-xl font-bold" placeholder="0.00" onChange={(e)=>setFormData({...formData, budget: e.target.value})} required />
              </div>
              <div>
                <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest">Procurement Mode</label>
                <select className="w-full bg-indigo-800/50 border border-indigo-400/30 p-3 rounded-xl mt-1 outline-none text-sm" onChange={(e)=>setFormData({...formData, mode_of_procurement: e.target.value})} required>
                   <option value="">Select...</option>
                   <option value="Small Value Procurement">Small Value</option>
                   <option value="Public Bidding">Public Bidding</option>
                   <option value="Direct Contracting">Direct Contracting</option>
                   <option value="Shopping">Shopping</option>
                </select>
              </div>
            </div>
          </div>

          {/* SECTION C: SUPPLIER SECTION */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-4 border-b pb-2">
              <h3 className="text-sm font-black text-slate-800 uppercase flex items-center gap-2">
                <Truck className="text-indigo-600" size={16} />
                Section C: Suppliers
              </h3>
              <button type="button" onClick={addSupplier} className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"><Plus size={18}/></button>
            </div>
            <div className="space-y-4">
              {suppliers.map((sup, i) => (
                <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                  <input placeholder="Supplier Name" className="w-full p-2 border rounded-lg text-sm" onChange={(e)=>{ const n=[...suppliers]; n[i].name=e.target.value; setSuppliers(n); }} required />
                  <div className="flex items-center gap-3">
                    <input type="number" placeholder="Amount" className="flex-1 p-2 border rounded-lg text-sm font-bold" onChange={(e)=>{ const n=[...suppliers]; n[i].amount=e.target.value; setSuppliers(n); }} required />
                    <select className="p-2 border rounded-lg text-[10px] font-bold" onChange={(e)=>{ const n=[...suppliers]; n[i].is_responsive=(e.target.value==='true'); setSuppliers(n); }}>
                      <option value="true">YES (Resp)</option>
                      <option value="false">NO (Non-Resp)</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full mt-6 bg-indigo-600 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 disabled:bg-slate-400"
            >
              {loading ? "Saving to Database..." : "Finalize & Submit Record"} <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </form>

      {/* STAFF MONITORING TABLE */}
      <div className="mt-12 space-y-4">
        <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 flex items-center gap-2 italic uppercase">
                <Database className="text-indigo-600" /> Secretariat Staff Monitoring
            </h3>
            <span className="text-[10px] font-bold bg-slate-200 text-slate-600 px-3 py-1 rounded-full uppercase">Only Showing: Pending / Approved Electronic</span>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-md">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-widest">
                        <th className="p-4">Coding ID</th>
                        <th className="p-4">Title / Office</th>
                        <th className="p-4 text-center">Status</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {records.length > 0 ? records.map(rec => (
                        <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4">
                                <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded border border-indigo-100 flex items-center gap-1 w-fit">
                                    <Tag size={12}/> {rec.custom_id}
                                </span>
                            </td>
                            <td className="p-4">
                                <div className="font-bold text-slate-800">{rec.title || 'Untitled Activity'}</div>
                                <div className="text-xs text-slate-500 font-medium">{rec.offices?.name}</div>
                            </td>
                            <td className="p-4 text-center">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${
                                    rec.status === 'Approved Electronic' 
                                    ? 'bg-blue-100 text-blue-700 border-blue-200' 
                                    : 'bg-amber-100 text-amber-700 border-amber-200'
                                }`}>
                                    {rec.status}
                                </span>
                            </td>
                        </tr>
                    )) : (
                        <tr>
                            <td colSpan="3" className="p-10 text-center text-slate-400 italic">No pending procurements found in the queue.</td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
}