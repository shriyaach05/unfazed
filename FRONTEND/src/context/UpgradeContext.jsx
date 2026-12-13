import { createContext, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/common/Icon';

const UpgradeContext = createContext();

export function UpgradeProvider({ children }) {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    if (!info) return;
    const onKey = (e) => e.key === 'Escape' && setInfo(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [info]);

  return (
    <UpgradeContext.Provider value={{ showUpgrade: setInfo }}>
      {children}
      {info && (
        <div className="modal-backdrop" onClick={() => setInfo(null)}>
          <div className="card modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-title" onClick={(e) => e.stopPropagation()}>
            <span className="success-mark" style={{ background: 'var(--brand-wash)', color: 'var(--brand)' }}><Icon name="lock" size={24} /></span>
            <h2 id="upgrade-title">Upgrade your plan</h2>
            <p style={{ margin: 0 }}>{info.message}</p>
            {info.currentPlan && <small>Current plan: {info.currentPlan}</small>}
            {info.upgradeTo ? (
              <p style={{ margin: 0 }}>
                The <strong>{info.upgradeTo.name}</strong> plan includes this
                {info.upgradeTo.monthlyPricePaise ? ` (₹${info.upgradeTo.monthlyPricePaise / 100}/month)` : ''}.
              </p>
            ) : (
              <p style={{ margin: 0 }}>Compare plans to see what's included.</p>
            )}
            <div className="row">
              <Link to="/plans" className="btn" onClick={() => setInfo(null)}>View plans</Link>
              <button type="button" className="btn-ghost" onClick={() => setInfo(null)}>Not now</button>
            </div>
          </div>
        </div>
      )}
    </UpgradeContext.Provider>
  );
}

export const useUpgrade = () => useContext(UpgradeContext);
