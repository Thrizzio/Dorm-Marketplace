import { useEffect, useState } from 'react';

const STORAGE_KEY = 'dorm-marketplace-state-v1';

function now() {
  return Date.now();
}

function formatDate(timestamp) {
  if (!timestamp) return '-';
  return new Date(timestamp).toLocaleString();
}

function createRandomId(prefix) {
  return `${prefix}-${now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createItem({ title, seller, price, location }) {
  return {
    id: createRandomId('item'),
    title: title.trim(),
    seller: seller.trim(),
    price: price.trim() || 'Free',
    location: location.trim(),
    status: 'available',
    claimant: '',
    claimTimestamp: null,
    expiryAt: null,
    recentStatus: '',
    createdAt: now()
  };
}

function createLog(message) {
  return {
    id: createRandomId('log'),
    time: now(),
    message
  };
}

export default function App() {
  const [items, setItems] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ title: '', seller: '', price: '', location: '' });
  const [claimName, setClaimName] = useState('');
  const [tick, setTick] = useState(0);
  const [demoNote, setDemoNote] = useState('Add a listing or run a demo scenario.');

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setItems(parsed.items || []);
        setLogs(parsed.logs || []);
        setDemoNote('Restored saved marketplace state.');
      } catch {
        resetDemoData();
      }
    } else {
      resetDemoData();
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, logs }));
  }, [items, logs]);

  useEffect(() => {
    const interval = setInterval(() => setTick((current) => current + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    items.forEach((item) => {
      if (item.status === 'claimed' && item.expiryAt && item.expiryAt <= now()) {
        expireClaim(item.id);
      }
    });
  }, [items, tick]);

  function addEventLog(message) {
    const entry = createLog(message);
    setLogs((current) => [entry, ...current].slice(0, 80));
  }

  function resetDemoData() {
    const sample = createItem({
      title: 'Campus Bike',
      seller: 'Alex',
      price: 'Free',
      location: 'Maple Hall'
    });
    setItems([sample]);
    setLogs([createLog('Marketplace reset with a sample listing.')]);
    setDemoNote('Marketplace ready. Add items and practice claims.');
  }

  function handleInputChange(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function createNewItem(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.seller.trim() || !form.location.trim()) {
      addEventLog('Please provide item title, seller, and location.');
      return;
    }
    const item = createItem(form);
    setItems((current) => [item, ...current]);
    addEventLog(`New listing created: "${item.title}" by ${item.seller}.`);
    setForm({ title: '', seller: '', price: '', location: '' });
  }

  function claimItem(itemId, buyerName) {
    if (!buyerName.trim()) {
      addEventLog('Claim failed: buyer name is required.');
      return;
    }

    setItems((current) => {
      const item = current.find((entry) => entry.id === itemId);
      if (!item) {
        addEventLog(`Claim attempt failed: item not found.`);
        return current;
      }

      if (item.status !== 'available') {
        addEventLog(`Claim blocked for ${buyerName}: item is ${item.status}.`);
        return current;
      }

      const updated = current.map((entry) =>
        entry.id !== itemId
          ? entry
          : {
              ...entry,
              status: 'claimed',
              claimant: buyerName.trim(),
              claimTimestamp: now(),
              expiryAt: now() + 60_000,
              recentStatus: ''
            }
      );
      addEventLog(`${buyerName} claimed "${item.title}" for ${item.price}.`);
      return updated;
    });
  }

  function confirmHandoff(itemId) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === itemId);
      if (!item) {
        addEventLog('Handoff confirm failed: item not found.');
        return current;
      }
      if (item.status !== 'claimed') {
        addEventLog(`Handoff confirm failed: item is ${item.status}.`);
        return current;
      }
      addEventLog(`Handoff confirmed for "${item.title}" by ${item.claimant}. Marked sold.`);
      return current.map((entry) =>
        entry.id !== itemId
          ? entry
          : {
              ...entry,
              status: 'sold',
              expiryAt: null,
              recentStatus: ''
            }
      );
    });
  }

  function expireClaim(itemId) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === itemId);
      if (!item || item.status !== 'claimed') {
        return current;
      }
      addEventLog(`Claim expired for "${item.title}" and returned to available.`);
      return current.map((entry) =>
        entry.id !== itemId
          ? entry
          : {
              ...entry,
              status: 'available',
              claimant: '',
              claimTimestamp: null,
              expiryAt: null,
              recentStatus: 'expired'
            }
      );
    });
  }

  function markSoldOutsideApp(itemId) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === itemId);
      if (!item) {
        addEventLog('Seller override failed: item not found.');
        return current;
      }
      if (item.status === 'sold') {
        addEventLog(`Item "${item.title}" is already sold.`);
        return current;
      }
      addEventLog(`Seller marked "${item.title}" sold outside the app. Claim cancelled.`);
      return current.map((entry) =>
        entry.id !== itemId
          ? entry
          : {
              ...entry,
              status: 'sold',
              claimant: '',
              claimTimestamp: null,
              expiryAt: null,
              recentStatus: ''
            }
      );
    });
  }

  function forceRemove(itemId) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === itemId);
      if (!item) {
        addEventLog('Force remove failed: item not found.');
        return current;
      }
      addEventLog(`Seller removed "${item.title}" from the marketplace.`);
      return current.map((entry) =>
        entry.id !== itemId
          ? entry
          : {
              ...entry,
              status: 'removed',
              claimant: '',
              claimTimestamp: null,
              expiryAt: null,
              recentStatus: ''
            }
      );
    });
  }

  function resetMarketplace() {
    resetDemoData();
  }

  function runTwoStudentDemo() {
    const item = createItem({
      title: 'Intro to Psychology Textbook',
      seller: 'Jordan',
      price: '$25',
      location: 'North Quad'
    });
    setItems([item]);
    setLogs([createLog('Demo: Two Students Claim Same Book seeded.')]);
    setDemoNote('Demo seeded. First student will claim the book, second will fail.');
    setTimeout(() => claimItem(item.id, 'Taylor'), 80);
    setTimeout(() => claimItem(item.id, 'Morgan'), 220);
  }

  function runGhostBuyerDemo() {
    const item = createItem({
      title: 'Mini Fridge',
      seller: 'Casey',
      price: '$30',
      location: 'Maple Hall'
    });
    setItems([item]);
    setLogs([createLog('Demo: Ghost Buyer seeded.')]);
    setDemoNote('Demo seeded. Ghost Buyer claim is active; expire it manually or wait.');
    setTimeout(() => claimItem(item.id, 'Sam'), 80);
  }

  function runHallwaySaleDemo() {
    const item = createItem({
      title: 'Study Desk Lamp',
      seller: 'Mia',
      price: '$10',
      location: 'Elm Hall'
    });
    setItems([item]);
    setLogs([createLog('Demo: Hallway Sale seeded.')]);
    setDemoNote('Demo seeded. Seller can mark the listing sold outside the app.');
    setTimeout(() => claimItem(item.id, 'Riley'), 80);
  }

  const activeItems = items.sort((a, b) => b.createdAt - a.createdAt);

  return (
    <div className="page-shell">
      <header className="hero-panel">
        <div>
          <h1>Dorm Marketplace</h1>
          <p>Campus buy/sell listings for students with claim flow, ghost buyer handling, and seller overrides.</p>
        </div>
        <div className="hero-actions">
          <button onClick={resetMarketplace}>Reset Marketplace</button>
          <button onClick={runTwoStudentDemo}>Demo: Two Students Claim Same Book</button>
          <button onClick={runGhostBuyerDemo}>Demo: Ghost Buyer</button>
          <button onClick={runHallwaySaleDemo}>Demo: Hallway Sale</button>
        </div>
      </header>

      <section className="layout-grid">
        <div className="panel card">
          <h2>List a Dorm Item</h2>
          <form onSubmit={createNewItem} className="form-grid">
            <label>
              Item title
              <input value={form.title} onChange={(e) => handleInputChange('title', e.target.value)} placeholder="Textbook, bike, lamp" />
            </label>
            <label>
              Seller name
              <input value={form.seller} onChange={(e) => handleInputChange('seller', e.target.value)} placeholder="Your name" />
            </label>
            <label>
              Price or Free
              <input value={form.price} onChange={(e) => handleInputChange('price', e.target.value)} placeholder="20, Free, $15" />
            </label>
            <label>
              Dorm / Location
              <input value={form.location} onChange={(e) => handleInputChange('location', e.target.value)} placeholder="Maple Hall, North Quad" />
            </label>
            <button type="submit">Add Listing</button>
          </form>
        </div>

        <div className="panel card">
          <h2>Claim Buyer</h2>
          <div className="claim-box">
            <label>
              Buyer name
              <input value={claimName} onChange={(e) => setClaimName(e.target.value)} placeholder="Enter your name" />
            </label>
            <p className="small-text">Select an available listing and use the claim button on that card.</p>
          </div>
          <div className="status-note">{demoNote}</div>
        </div>

        <div className="panel card full-width">
          <h2>Event Log</h2>
          <div className="log-feed">
            {logs.length === 0 ? (
              <p>No events yet.</p>
            ) : (
              logs.map((entry) => (
                <div key={entry.id} className="log-entry">
                  <span className="log-time">{formatDate(entry.time)}</span>
                  <span>{entry.message}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="item-list">
        <h2>Marketplace Listings</h2>
        {activeItems.length === 0 ? (
          <p className="empty-state">No listings yet. Add one above or run a demo.</p>
        ) : (
          <div className="item-grid">
            {activeItems.map((item) => {
              const countdown = item.expiryAt ? Math.max(0, Math.ceil((item.expiryAt - now()) / 1000)) : null;
              const canClaim = item.status === 'available';
              return (
                <div key={item.id} className={`item-card status-${item.status}`}>
                  <div className="item-card-header">
                    <h3>{item.title}</h3>
                    <span className={`status-pill status-${item.status}`}>{item.status}</span>
                  </div>
                  <div className="item-row">
                    <div>
                      <strong>Seller</strong>
                      <p>{item.seller}</p>
                    </div>
                    <div>
                      <strong>Price</strong>
                      <p>{item.price || 'Free'}</p>
                    </div>
                  </div>
                  <div className="item-row">
                    <div>
                      <strong>Dorm / Location</strong>
                      <p>{item.location}</p>
                    </div>
                    <div>
                      <strong>Listed</strong>
                      <p>{formatDate(item.createdAt)}</p>
                    </div>
                  </div>
                  <div className="item-row">
                    <div>
                      <strong>Claimant</strong>
                      <p>{item.claimant || '-'}</p>
                    </div>
                    <div>
                      <strong>Claimed at</strong>
                      <p>{item.claimTimestamp ? formatDate(item.claimTimestamp) : '-'}</p>
                    </div>
                  </div>
                  {item.status === 'claimed' && (
                    <div className="item-row countdown-row">
                      <strong>Expires in</strong>
                      <p>{countdown}s</p>
                    </div>
                  )}
                  {item.recentStatus === 'expired' && <p className="expired-note">Expired claim returned to available.</p>}
                  <div className="card-actions">
                    {canClaim ? (
                      <button onClick={() => claimItem(item.id, claimName)}>Claim this item</button>
                    ) : item.status === 'claimed' ? (
                      <>
                        <button onClick={() => confirmHandoff(item.id)}>Confirm Handoff</button>
                        <button className="button-secondary" onClick={() => expireClaim(item.id)}>
                          Expire Claim
                        </button>
                      </>
                    ) : null}
                    {item.status !== 'sold' && item.status !== 'removed' ? (
                      <>
                        <button className="button-secondary" onClick={() => markSoldOutsideApp(item.id)}>
                          Mark Sold Outside App
                        </button>
                        <button className="button-danger" onClick={() => forceRemove(item.id)}>
                          Force Remove
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
