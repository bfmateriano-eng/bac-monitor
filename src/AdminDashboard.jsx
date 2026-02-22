import React, { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { 
  RefreshCw, CheckCircle, FileText, Trash2, Search, Eye, X, 
  Package, Truck, ArrowUpDown, TrendingUp, Clock, CheckCircle2 
} from 'lucide-react';

export default function AdminDashboard() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  
  // States for the "View Details" Modal
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [modalData, setModalData] = useState({ items: [], suppliers: [] });
  const [modalLoading, setModalLoading] = useState(false);

  useEffect(() => {
    fetchRecords();
  }, []);

  async function fetchRecords() {
    setLoading(true);
    const { data, error } = await supabase
      .from('procurements')
      .select(`*, offices(name, code), signatories(name)`)
      .order('created_at', { ascending: false });
    if (error) alert(error.message);
    else setRecords(data);
    setLoading(false);
  }

  // Sorting Logic
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const sortedRecords = [...records].sort((a, b) => {
    if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
    if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const filteredRecords = sortedRecords.filter(rec => 
    rec.custom_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.offices?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rec.title?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Analytics Calculations
  const totalBudget = records.reduce((sum, r) => sum + parseFloat(r.budget || 0), 0);
  const pendingCount = records.filter(r => r.status === 'Pending').length;
  const signedCount = records.filter(r => r.status === 'Signed').length;

  async function viewDetails(record) {
    setSelectedRecord(record);
    setModalLoading(true);
    const { data: items } = await supabase.from('procurement_items').select('*').eq('procurement_id', record.id);
    const { data: suppliers } = await supabase.from('procurement_suppliers').select('*').eq('procurement_id', record.id);
    setModalData({ items: items || [], suppliers: suppliers || [] });
    setModalLoading(false);
  }

  async function updateStatus(id, newStatus) {
    const { error } = await supabase.from('procurements').update({ status: newStatus }).eq('id', id);
    if (error) alert(error.message);
    else {
      fetchRecords();
      if (selectedRecord) setSelectedRecord({...selectedRecord, status: newStatus});
    }
  }

  async function deleteRecord(id) {
    if (window.confirm("Permanent Action: Delete this procurement and all associated data?")) {
      const { error } = await supabase.from('procurements').delete().eq('id', id);
      if (error) alert(error.message);
      else {
        fetchRecords();
        setSelectedRecord(null);
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* ANALYTICS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm relative overflow-hidden group">
          <TrendingUp className="absolute right-[-10px] bottom-[-10px] text-slate-50 size-24 group-hover:text-indigo-50 transition-colors" />
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest relative z-10">Total ABC Volume</p>
          <h4 className="text-3xl font-black text-slate-900 mt-1 relative z-10">₱{totalBudget.toLocaleString()}</h4>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm border-l-4 border-l-amber-400">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Awaiting Review</p>
              <h4 className="text-3xl font-black text-slate-900 mt-1">{pendingCount}</h4>
            </div>
            <Clock className="text-amber-400" size={24} />
          </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm border-l-4 border-l-green-500">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Signed & Finalized</p>
              <h4 className="text-3xl font-black text-slate-900 mt-1">{signedCount}</h4>
            </div>
            <CheckCircle2 className="text-green-500" size={24} />
          </div>
        </div>
      </div>

      {/* MAIN DATA TABLE */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between items-start md:items-center bg-slate-50 gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-800 uppercase tracking-tight italic">Procurement Master List</h2>
            <p className="text-xs text-slate-500 font-medium">Secretary Admin Control Panel</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" placeholder="Filter by ID, Office, or Title..." 
                className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button onClick={fetchRecords} className="p-2.5 hover:bg-white rounded-xl border border-transparent hover:border-slate-200 transition-all text-slate-600 bg-slate-100">
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900 text-white uppercase text-[10px] font-black tracking-widest">
                <th className="p-4 text-center w-16">View</th>
                <th className="p-4 cursor-pointer hover:bg-slate-800" onClick={() => requestSort('custom_id')}>
                  <div className="flex items-center gap-2">Coding ID <ArrowUpDown size={12}/></div>
                </th>
                <th className="p-4 cursor-pointer hover:bg-slate-800" onClick={() => requestSort('title')}>
                  <div className="flex items-center gap-2">Activity / Office <ArrowUpDown size={12}/></div>
                </th>
                <th className="p-4 text-right cursor-pointer hover:bg-slate-800" onClick={() => requestSort('budget')}>
                  <div className="flex items-center justify-end gap-2">Budget <ArrowUpDown size={12}/></div>
                </th>
                <th className="p-4 text-center">Status</th>
                <th className="p-4 text-right pr-8">Management</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRecords.map((rec) => (
                <tr key={rec.id} className="hover:bg-indigo-50/30 transition-colors group cursor-pointer" onClick={() => viewDetails(rec)}>
                  <td className="p-4 text-center">
                    <button className="p-2 text-slate-400 group-hover:text-indigo-600 transition-all">
                      <Eye size={20} />
                    </button>
                  </td>
                  <td className="p-4">
                    <div className="font-mono text-xs font-bold text-indigo-600">{rec.custom_id}</div>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-slate-800 text-sm">{rec.title || 'No Title'}</div>
                    <div className="text-[10px] text-slate-500 font-bold uppercase">{rec.offices?.name}</div>
                  </td>
                  <td className="p-4 text-right">
                    <div className="font-black text-slate-700 text-sm">₱{parseFloat(rec.budget || 0).toLocaleString()}</div>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${
                      rec.status === 'Signed' ? 'bg-green-100 text-green-700 border-green-200' :
                      rec.status === 'Approved Electronic' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                      'bg-amber-100 text-amber-700 border-amber-200'
                    }`}>
                      {rec.status}
                    </span>
                  </td>
                  <td className="p-4 text-right pr-6" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => updateStatus(rec.id, 'Approved Electronic')} title="Approve Electronic" className="p-2 text-blue-600 hover:bg-white rounded-lg border border-transparent hover:border-blue-100 shadow-sm transition-all"><CheckCircle size={18} /></button>
                      <button onClick={() => updateStatus(rec.id, 'Signed')} title="Mark as Signed" className="p-2 text-green-600 hover:bg-white rounded-lg border border-transparent hover:border-green-100 shadow-sm transition-all"><FileText size={18} /></button>
                      <button onClick={() => deleteRecord(rec.id)} title="Delete Record" className="p-2 text-red-400 hover:bg-white rounded-lg border border-transparent hover:border-red-100 shadow-sm transition-all"><Trash2 size={18} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRecords.length === 0 && (
            <div className="p-20 text-center text-slate-400 font-medium italic">No records matching your search criteria.</div>
          )}
        </div>
      </div>

      {/* THE DETAILS MODAL */}
      {selectedRecord && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl rounded-[2rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 bg-slate-900 text-white flex justify-between items-center">
              <div>
                <span className="bg-indigo-600 text-[10px] font-black px-2 py-1 rounded uppercase mb-2 inline-block">Activity Review</span>
                <h3 className="text-2xl font-black italic uppercase tracking-tight">{selectedRecord.title || 'Procurement Detail'}</h3>
                <p className="text-indigo-400 font-mono text-sm mt-1">{selectedRecord.custom_id}</p>
              </div>
              <button onClick={() => setSelectedRecord(null)} className="p-3 hover:bg-white/10 rounded-full transition-colors"><X size={28} /></button>
            </div>

            <div className="p-10 max-h-[75vh] overflow-y-auto space-y-10">
              {/* Top Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ABC Budget</p>
                  <p className="text-xl font-black text-slate-800 mt-1">₱{parseFloat(selectedRecord.budget).toLocaleString()}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mode</p>
                  <p className="text-sm font-black text-slate-800 mt-1 uppercase">{selectedRecord.mode_of_procurement}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">End-User</p>
                  <p className="text-sm font-black text-slate-800 mt-1 uppercase">{selectedRecord.offices?.name}</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">PO Date</p>
                  <p className="text-sm font-black text-slate-800 mt-1">{selectedRecord.po_date || 'N/A'}</p>
                </div>
              </div>

              {/* Items Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-l-4 border-indigo-600 pl-4">
                  <Package className="text-indigo-600" size={20} />
                  <h4 className="font-black text-slate-800 uppercase tracking-tighter">Line Item Breakdown</h4>
                </div>
                <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-black">
                      <tr><th className="p-4">Technical Description</th><th className="p-4">Unit</th><th className="p-4 text-center">Quantity</th></tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {modalData.items.map((item, i) => (
                        <tr key={i} className="text-slate-700">
                          <td className="p-4 font-bold">{item.description}</td>
                          <td className="p-4 italic text-slate-500">{item.unit}</td>
                          <td className="p-4 text-center font-black bg-slate-50/50">{item.quantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Suppliers Section */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-l-4 border-orange-500 pl-4">
                  <Truck className="text-orange-500" size={20} />
                  <h4 className="font-black text-slate-800 uppercase tracking-tighter">Bids & Proposals</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {modalData.suppliers.map((sup, i) => (
                    <div key={i} className="flex justify-between items-center p-5 bg-white border border-slate-200 rounded-2xl shadow-sm hover:border-orange-200 transition-colors">
                      <div>
                        <p className="font-black text-slate-800 uppercase text-xs">{sup.name}</p>
                        <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${sup.is_responsive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {sup.is_responsive ? 'Responsive' : 'Non-Responsive'}
                        </span>
                      </div>
                      <p className="text-xl font-black text-slate-900 italic">₱{parseFloat(sup.amount).toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="p-8 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
               <div className="flex gap-2">
                  <button onClick={() => updateStatus(selectedRecord.id, 'Approved Electronic')} className="px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-sm hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">Approve Electronic</button>
                  <button onClick={() => updateStatus(selectedRecord.id, 'Signed')} className="px-5 py-2.5 bg-green-600 text-white rounded-xl font-bold text-sm hover:bg-green-700 transition-all shadow-lg shadow-green-100">Mark Signed</button>
               </div>
               <button onClick={() => setSelectedRecord(null)} className="px-8 py-2.5 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 transition-all">Close Review</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}