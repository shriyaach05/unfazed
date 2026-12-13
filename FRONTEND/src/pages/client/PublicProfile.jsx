import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiGet } from '../../api/api';
import PublicLayout from '../../components/layout/PublicLayout';
import Loading from '../../components/common/Loading';
import Icon from '../../components/common/Icon';

function setMeta(property, content) {
  let tag = document.querySelector(`meta[property="${property}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('property', property);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

const initials = (name = '') =>
  name.replace(/^(dr\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export default function PublicProfile() {
  const { slug } = useParams();
  const [profile, setProfile] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    apiGet(`/therapists/${slug}`)
      .then((data) => {
        setProfile(data);
        document.title = `${data.name} | Unfazed`;
        setMeta('og:title', `${data.name} | Unfazed`);
        setMeta('og:description', data.bio || 'Therapist on Unfazed');
      })
      .catch(() => setNotFound(true));
  }, [slug]);

  if (notFound)
    return (
      <PublicLayout minimal>
        <div className="booking narrow">
          <h1>Profile not found</h1>
          <p className="muted">We couldn't find a therapist at this link. Check the address, or ask your therapist to send it again.</p>
          <Link to="/" className="btn btn-quiet">Go to the home page</Link>
        </div>
      </PublicLayout>
    );
  if (!profile)
    return (
      <PublicLayout minimal>
        <div className="booking"><Loading /></div>
      </PublicLayout>
    );

  return (
    <PublicLayout minimal>
      <div className="booking">
        <header className="pro-head">
          <div className="pro-avatar" aria-hidden="true">{initials(profile.name)}</div>
          <div>
            <h1>{profile.name}</h1>
            {profile.languages.length > 0 && (
              <p className="muted" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Icon name="globe" size={18} /> Sessions in {profile.languages.join(', ')}
              </p>
            )}
          </div>
        </header>

        <div className="pro-grid">
          <div>
            <section>
              <h2>About</h2>
              <p className="prose">{profile.bio || 'No bio added yet.'}</p>
            </section>

            {profile.specializations.length > 0 && (
              <section className="section">
                <h2>Specializations</h2>
                <div className="tags">
                  {profile.specializations.map((s) => (
                    <span key={s} className="tag">{s}</span>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="cta-card">
            <h2>Book a session</h2>
            <p>Choose a time that works for you. It's shown in your own timezone.</p>
            <Link to={`/${profile.slug}/book`} className="btn btn-lg">See available times <Icon name="arrow-right" size={18} /></Link>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
