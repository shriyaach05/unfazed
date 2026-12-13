import { Link } from 'react-router-dom';
import Icon from '../common/Icon';

export default function PageHeader({ title, subtitle, back, actions }) {
  return (
    <header className="page-head">
      <div>
        {back && (
          <Link to={back.to} className="back">
            <Icon name="arrow-left" size={16} /> {back.label}
          </Link>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}
