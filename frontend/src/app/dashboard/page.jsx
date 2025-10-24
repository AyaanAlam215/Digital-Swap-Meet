'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Dashboard() {
  const [items, setItems] = useState([]);
  const [swaps, setSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const router = useRouter();

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }

    try {
      const [itemsRes, swapsRes] = await Promise.all([
        fetch('http://localhost:5000/api/items/my', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('http://localhost:5000/api/swaps/my-swaps', { headers: { Authorization: `Bearer ${token}` } })
      ]);

      if (!itemsRes.ok) throw new Error('Failed to fetch items');
      if (!swapsRes.ok) {
        // allow swaps to be empty if endpoint fails
        setSwaps([]);
      } else {
        const swapsData = await swapsRes.json();
        // normalize: could be { sent, received } or array
        setSwaps(Array.isArray(swapsData) ? swapsData : (swapsData.received || swapsData.sent || []));
      }

      const itemsData = await itemsRes.json();
      setItems(itemsData || []);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-indigo-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
          </svg>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">
      <header className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">Overview of your items, swaps and quick actions.</p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/add-item" className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-md shadow hover:bg-indigo-700">
            Add Item
          </Link>
          <Link href="/browse" className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50">
            Browse Items
          </Link>
          <Link href="/manage-items" className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-md shadow-sm hover:bg-gray-50">
            Manage Items
          </Link>
        </div>
      </header>

      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
          {error}
        </div>
      )}

      {/* Summary cards */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Your Items</p>
          <p className="text-2xl font-semibold text-gray-900">{items.length}</p>
          <p className="text-xs text-gray-500 mt-1">Listed on the platform</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Active Items</p>
          <p className="text-2xl font-semibold text-gray-900">{items.filter(i => i.isActive !== false).length}</p>
          <p className="text-xs text-gray-500 mt-1">Visible to others</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-500">Swap Requests</p>
          <p className="text-2xl font-semibold text-gray-900">{swaps.length}</p>
          <p className="text-xs text-gray-500 mt-1">Pending & recent</p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Items */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Your Items</h2>
            <Link href="/add-item" className="text-sm text-indigo-600 hover:underline">Add new</Link>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">You have no items yet.</p>
              <Link href="/add-item" className="mt-4 inline-block px-4 py-2 bg-indigo-600 text-white rounded-md">Add your first item</Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {items.slice(0, 6).map(item => (
                <div key={item._id} className="flex border rounded-lg overflow-hidden">
                  <img
                    src={item.image ? `http://localhost:5000/uploads/${item.image}` : '/placeholder.png'}
                    alt={item.name}
                    className="w-28 h-28 object-cover"
                  />
                  <div className="p-3 flex-1">
                    <div className="flex items-start justify-between">
                      <h3 className="font-semibold text-gray-900 truncate">{item.name}</h3>
                      <span className="text-xs text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{item.category}</p>
                    <p className="text-sm text-gray-700 mt-2 line-clamp-2">{item.description}</p>
                    <div className="mt-3 flex gap-2">
                      <Link href={`/manage-items`} className="text-xs px-2 py-1 bg-blue-600 text-white rounded">Manage</Link>
                      <Link href={`/browse`} className="text-xs px-2 py-1 bg-gray-200 rounded">View</Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent swaps */}
        <aside className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Swaps</h2>
            <Link href="/my-swaps" className="text-sm text-indigo-600 hover:underline">View all</Link>
          </div>

          {swaps.length === 0 ? (
            <div className="text-center py-8 text-gray-500">No recent swaps or requests.</div>
          ) : (
            <ul className="space-y-3">
              {swaps.slice(0, 6).map(s => (
                <li key={s._id} className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-xs text-gray-600">
                    {s.status?.charAt(0) || 'S'}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {s.itemRequestedId?.name || s.itemOfferedId?.name || 'Item'}
                    </div>
                    <div className="text-xs text-gray-500">
                      With: {s.fromUserId?.name || s.toUserId?.name || 'User'} • {s.status || 'Pending'}
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleDateString()}</div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
