import { createContext, useContext, useState } from 'react';
import { Link } from 'react-router-dom';

const UpgradeContext = createContext();

export function UpgradeProvider({ children }) {
  const [info, setInfo] = useState(null);

  return (
    <UpgradeContext.Provider value={{ showUpgrade: setInfo }}>
      {children}
      {info && (
        <div className="modal-backdrop" onClick={() => setInfo(null)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h2>Upgrade your plan</h2>
            <p>{info.message}</p>
            {info.currentPlan && <p><small>Current plan: {info.currentPlan}</small></p>}
            {info.upgradeTo ? (
              <p>
                The <strong>{info.upgradeTo.name}</strong> plan includes this
                {info.upgradeTo.monthlyPricePaise ? ` (₹${info.upgradeTo.monthlyPricePaise / 100}/month)` : ''}.
              </p>
            ) : (
              <p>Compare plans to see what's included.</p>
            )}
            <div className="row">
              <Link to="/plans" className="btn" onClick={() => setInfo(null)}>View plans</Link>
              <button type="button" onClick={() => setInfo(null)}>Not now</button>
            </div>
          </div>
        </div>
      )}
    </UpgradeContext.Provider>
  );
}

export const useUpgrade = () => useContext(UpgradeContext);