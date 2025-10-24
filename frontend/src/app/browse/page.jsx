'use client';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Browse() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [myItems, setMyItems] = useState([]);
  const [itemRequested, setItemRequested] = useState(null);
  const [loading, setLoading] = useState(true);

  // UI state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // newest, oldest, name
  const [page, setPage] = useState(1);
  const perPage = 9;

  const router = useRouter();

  useEffect(() => {
    setLoading(true);
    setError('');
    fetch('http://localhost:5000/api/items/')
      .then(async res => {
        if (!res.ok) throw new Error('Failed to load items');
        const data = await res.json();
        setItems(data || []);
      })
      .catch(err => setError(err.message || 'Failed to fetch items'))
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(() => {
    const setCats = new Set(items.map(i => i.category).filter(Boolean));
    return ['all', ...Array.from(setCats)];
  }, [items]);

  // Derived list: search, filter, sort
  const filtered = useMemo(() => {
    let list = items.slice();

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(i =>
        (i.name || '').toLowerCase().includes(q) ||
        (i.description || '').toLowerCase().includes(q) ||
        (i.wantedItem || '').toLowerCase().includes(q)
      );
    }

    if (category !== 'all') {
      list = list.filter(i => i.category === category);
    }

    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sortBy === 'name') {
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    }

    return list;
  }, [items, query, category, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  useEffect(() => { if (page > totalPages) setPage(1); }, [totalPages]); // reset if out of range

  const paginated = useMemo(() => {
    const start = (page - 1) * perPage;
    return filtered.slice(start, start + perPage);
  }, [filtered, page]);

  const handleRequestSwap = async (item) => {
    const token = localStorage.getItem('token');
    if (!token) return router.push('/login');

    setError('');
    // fetch my items if not loaded
    try {
      const res = await fetch('http://localhost:5000/api/items/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch your items');
      const myData = await res.json();
      setMyItems(myData || []);
      setItemRequested(item);
      setShowModal(true);
    } catch (err) {
      setError(err.message || 'Failed to load your items');
    }
  };

  const performSwap = async (itemOfferedId) => {
    const token = localStorage.getItem('token');
    if (!token) return router.push('/login');
    if (!itemRequested) return setError('No item selected for request.');

    setShowModal(false);
    setError('');
    try {
      const res = await fetch('http://localhost:5000/api/swaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          toUserId: itemRequested.userId?._id || itemRequested.userId,
          itemOfferedId,
          itemRequestedId: itemRequested._id
        })
      });

      if (res.ok) {
        alert('Swap request sent!');
      } else {
        const d = await res.json();
        setError(d.error || 'Failed to send swap request');
      }
    } catch (err) {
      setError(err.message || 'Network error. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-10">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Browse Items</h1>
            <p className="text-sm text-gray-600 mt-1">Discover items in your community and propose swaps.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <input
                aria-label="Search items"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                placeholder="Search by name, description or wanted item..."
                className="w-full sm:w-80 px-3 py-2 rounded-md border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={category}
              onChange={e => { setCategory(e.target.value); setPage(1); }}
              className="px-3 py-2 rounded-md border border-gray-300 bg-white focus:outline-none"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat === 'all' ? 'All categories' : cat}</option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-md border border-gray-300 bg-white focus:outline-none"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="name">Name A–Z</option>
            </select>
          </div>
        </header>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 px-4 py-2 rounded">
            {error}
          </div>
        )}

        {/* Grid / Loading / Empty */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {Array.from({length: perPage}).map((_, i) => (
              <div key={i} className="bg-white rounded-lg shadow p-4 animate-pulse h-64" />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No items found</h3>
            <p className="text-gray-500 mb-4">Try different search terms or browse other categories.</p>
            <Link href="/add-item" className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-md">List an item</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {paginated.map(item => (
              <div key={item._id} className="bg-white rounded-lg shadow hover:shadow-lg transition overflow-hidden">
                <div className="relative h-48 bg-gray-100">
                  <img
                    src={item.image ? `http://localhost:5000/uploads/${item.image}` : '/placeholder.png'}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 left-2">
                    <span className="inline-flex items-center px-2 py-1 text-xs font-semibold rounded-full bg-white/90 text-gray-800">{item.category || 'Uncategorized'}</span>
                  </div>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">{item.name}</h3>
                    <span className="text-xs text-gray-500">{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>

                  <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.description}</p>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-xs text-gray-600">
                      Owner: <span className="font-medium text-gray-800">{item.userId?.name || 'Unknown'}</span>
                    </div>
                    <div className="text-xs text-gray-600">Wants: <span className="font-medium">{item.wantedItem || 'Anything'}</span></div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleRequestSwap(item)}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                    >
                      Request Swap
                    </button>

                    <Link
                      href={`/items/${item._id}`}
                      className="inline-flex items-center px-3 py-2 border border-gray-200 rounded-md text-sm text-gray-700 hover:bg-gray-50"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {!loading && filtered.length > perPage && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-600">Showing {Math.min((page-1)*perPage + 1, filtered.length)}–{Math.min(page*perPage, filtered.length)} of {filtered.length}</div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p-1))}
                disabled={page === 1}
                className="px-3 py-1 rounded-md border border-gray-300 bg-white disabled:opacity-50"
              >
                Prev
              </button>
              <div className="flex items-center gap-1">
                {Array.from({length: totalPages}).map((_, i) => {
                  const idx = i + 1;
                  return (
                    <button
                      key={idx}
                      onClick={() => setPage(idx)}
                      className={`px-3 py-1 rounded-md text-sm ${page === idx ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200'}`}
                    >
                      {idx}
                    </button>
                  );
                })}
              </div>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p+1))}
                disabled={page === totalPages}
                className="px-3 py-1 rounded-md border border-gray-300 bg-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && itemRequested && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black opacity-40" onClick={() => setShowModal(false)} />
          <div role="dialog" aria-modal="true" className="relative bg-white rounded-lg shadow-lg w-full max-w-lg z-10">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-lg font-semibold">Offer one of your items</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-500 hover:text-gray-800">Close</button>
            </div>

            <div className="p-4 space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={itemRequested.image ? `http://localhost:5000/uploads/${itemRequested.image}` : '/placeholder.png'}
                  alt={itemRequested.name}
                  className="w-20 h-20 object-cover rounded"
                />
                <div>
                  <div className="font-semibold">{itemRequested.name}</div>
                  <div className="text-xs text-gray-500">{itemRequested.userId?.name || 'Owner'}</div>
                  <div className="text-xs text-gray-600 mt-2">Wants: <span className="font-medium">{itemRequested.wantedItem || 'Anything'}</span></div>
                </div>
              </div>

              {myItems.length === 0 ? (
                <div className="text-center py-6">
                  <p className="text-gray-600 mb-4">You don't have any items to offer yet.</p>
                  <div className="flex justify-center gap-3">
                    <Link href="/add-item" className="px-4 py-2 bg-indigo-600 text-white rounded-md">Add an item</Link>
                    <button onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-md">Cancel</button>
                  </div>
                </div>
              ) : (
                <ul className="grid grid-cols-1 gap-3 max-h-64 overflow-auto">
                  {myItems.map(mi => (
                    <li key={mi._id} className="flex items-center gap-3 border rounded p-2">
                      <img src={mi.image ? `http://localhost:5000/uploads/${mi.image}` : '/placeholder.png'} alt={mi.name} className="w-12 h-12 object-cover rounded" />
                      <div className="flex-1">
                        <div className="font-medium text-sm">{mi.name}</div>
                        <div className="text-xs text-gray-500">{mi.category || '—'}</div>
                      </div>
                      <button
                        onClick={() => performSwap(mi._id)}
                        className="px-3 py-1 bg-green-600 text-white rounded-md"
                      >
                        Offer this
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
