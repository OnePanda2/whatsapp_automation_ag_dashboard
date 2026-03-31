import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ExternalLink, RefreshCw } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export default function Dashboard() {
  const [email, setEmail] = useState('');
  const [leads, setLeads] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState('All');
  
  const navigate = useNavigate();

  useEffect(() => {
    const storedEmail = localStorage.getItem('wa_workflow_email');
    if (!storedEmail) {
      navigate('/login');
    } else {
      setEmail(storedEmail);
      fetchData(storedEmail);
    }
  }, [navigate]);

  const fetchData = async (userEmail) => {
    setLoading(true);
    setError(null);
    try {
      const [leadsRes, statsRes] = await Promise.all([
        fetch(`${API_BASE}/api/leads/all?email=${userEmail}`),
        fetch(`${API_BASE}/api/leads/stats?email=${userEmail}`)
      ]);
      
      const leadsData = await leadsRes.json();
      const statsData = await statsRes.json();

      if (!leadsRes.ok || !statsRes.ok) {
         throw new Error(leadsData.error || statsData.error || 'Failed to fetch data');
      }
      
      setLeads(leadsData.leads || []);
      setStats(statsData);
    } catch (err) {
      setError("Couldn't load leads. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  const updateLeadStatus = async (id, newStatus) => {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
    
    try {
      await fetch(`${API_BASE}/api/leads/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetch(`${API_BASE}/api/leads/stats?email=${email}`)
        .then(res => res.json())
        .then(data => {
            if(!data.error) setStats(data);
        })
        .catch(console.error);
    } catch (err) {
      alert("Failed to update status");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('wa_workflow_email');
    navigate('/login');
  };

  const filteredLeads = leads.filter(lead => {
    if (activeFilter === 'All') return true;
    return lead.status.toLowerCase() === activeFilter.toLowerCase();
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Workflow Automator Dashboard</h1>
          </div>
          <div className="flex items-center space-x-4 text-sm">
            {stats && (
              <span className={`px-2 py-1 rounded text-xs font-semibold uppercase tracking-wider ${stats.plan === 'pro' ? 'bg-indigo-100 text-indigo-800' : 'bg-gray-100 text-gray-800'}`}>
                {stats.plan === 'pro' ? 'Pro' : 'Free'}
              </span>
            )}
            {stats && (
              <span className="text-gray-600 font-medium whitespace-nowrap">
                {stats.runs_used} / {stats.runs_limit} this month
              </span>
            )}
            <span className="text-gray-500 border-l pl-4 border-gray-300 hidden sm:inline">{email}</span>
            <button onClick={handleLogout} className="text-blue-600 hover:text-blue-800 font-medium">Logout</button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
           <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative mb-6 flex justify-between items-center">
             <span>{error}</span>
             <button onClick={() => fetchData(email)} className="flex items-center px-3 py-1 bg-white rounded border border-red-300 hover:bg-red-50 text-sm">
               <RefreshCw className="w-4 h-4 mr-2" /> Retry
             </button>
           </div>
        )}

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 space-y-4 sm:space-y-0">
          <h2 className="text-lg font-medium text-gray-900">Your LinkedIn Leads</h2>
          <div className="flex space-x-2 bg-white p-1 rounded-lg border border-gray-200 shadow-sm overflow-x-auto">
            {['All', 'New', 'Contacted', 'Closed'].map(filter => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeFilter === filter 
                    ? 'bg-blue-100 text-blue-700' 
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white shadow rounded-lg p-6 space-y-4 border border-gray-200">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse flex space-x-4">
                <div className="flex-1 space-y-4 py-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 rounded"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredLeads.length === 0 ? (
          <div className="bg-white shadow rounded-lg p-12 text-center text-gray-500 border border-gray-200">
             <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
             </svg>
             <p className="text-base text-gray-600 font-medium">
               {leads.length === 0 
                 ? "No leads captured yet."
                 : `No leads match the "${activeFilter}" filter.`}
             </p>
             {leads.length === 0 && (
               <p className="mt-1 text-sm">Go to a LinkedIn profile and click Capture in the extension.</p>
             )}
          </div>
        ) : (
          <div className="bg-white shadow rounded-lg overflow-x-auto border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Job & Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Profile</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Captured</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLeads.map(lead => (
                  <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{lead.name || 'Unknown'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{lead.job_title || '-'}</div>
                      <div className="text-sm text-gray-500">{lead.company || '-'}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <a href={lead.profile_url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-900 inline-flex items-center">
                        View <ExternalLink className="w-3 h-3 ml-1" />
                      </a>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(lead.captured_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <select
                        value={lead.status}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                        className={`text-sm rounded-full px-3 py-1 font-medium border-0 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 outline-none cursor-pointer appearance-none ${
                          lead.status === 'new' ? 'bg-green-100 text-green-800' :
                          lead.status === 'contacted' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}
                      >
                        <option value="new" className="bg-white text-gray-900">New</option>
                        <option value="contacted" className="bg-white text-gray-900">Contacted</option>
                        <option value="closed" className="bg-white text-gray-900">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
