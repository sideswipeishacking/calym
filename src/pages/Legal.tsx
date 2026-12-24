import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PUBLISHER } from '../data/site';
import { isApp } from '../lib/native';
import './Legal.css';

const field = (v: string) => v || <span className="legal__todo">To be added before launch</span>;

export function Legal() {
  useEffect(() => {
    document.title = 'Legal and privacy · Calym';
  }, []);

  return (
    <div className="legal page">
      <h1>Legal and privacy</h1>

      <section aria-labelledby="l-risk">
        <h2 id="l-risk">Train at your own risk</h2>
        <p>
          Calym is general education, not personal coaching or medical advice. Calisthenics and gymnastics put real load on
          wrists, elbows, shoulders, neck and back, and flips can cause serious injury when they go wrong.
        </p>
        <ul>
          <li>Warm up before every session and stop when something hurts.</li>
          <li>Learn new flips and inverted skills on soft surfaces, with a spotter or a qualified coach where the skill says so.</li>
          <li>If you have an injury, a heart condition or are unsure whether training is safe for you, ask a doctor first.</li>
          <li>Under 18? Train with an adult who knows about it.</li>
        </ul>
        <p>You decide what you attempt. We cannot see you train and are not liable for injuries from following the course.</p>
      </section>

      <section aria-labelledby="l-privacy">
        <h2 id="l-privacy">Privacy</h2>
        <p>
          Calym has no cookies, no analytics, no ads and no tracking. Your progress, test answers, attempts and workouts are
          saved{' '}
          {isApp ? (
            "in the app's own storage on this device"
          ) : (
            <>
              in your browser's local storage on this device (keys starting with <code>calym:</code>)
            </>
          )}
          . Without an account they never leave your device unless you save a progress file yourself
          {isApp && ', or your phone includes them in its own backup (iCloud or Google), if you use one'}. You can erase them on the{' '}
          <Link to="/profile">profile page</Link>.
        </p>
        <p>
          Accounts are optional. If you create one, we store your username, a one-way hash of your password (never the
          password itself), your sign-in sessions, and your training progress and saved workouts, so they can follow you
          between devices. No email address or real name is needed. This is stored with Convex (convex.dev), the database
          service Calym uses, which processes it on our behalf. We use it only to run your account. You can delete the
          account and everything in it at any time on the profile page; it is removed straight away. The legal basis is the
          use of the service you asked for (GDPR Art. 6(1)(b)).
        </p>
        <p>
          {isApp ? 'Fonts and all other files are part of the app.' : 'Fonts and all other files are served from this site itself.'} Links
          to Instagram and YouTube open those services, where their own privacy policies apply. Videos are linked, never embedded, so nothing loads from them until you click.
        </p>
        <p>
          {isApp
            ? 'The app works offline. It connects to the internet for an account, when you open a link, and to look for a newer version of itself. For that it asks Expo (expo.dev), the update service Calym uses, and sends the app version, whether it runs on Android or iOS, and a random number made for this installation, never your training data. The legal basis is our interest in keeping the app working and secure (GDPR Art. 6(1)(f)). Both services see your IP address and may keep short-lived technical logs to stay running and secure.'
            : 'The host serving this site may keep short-lived technical logs (such as IP addresses) to keep it running and secure.'}{' '}
          We do not use them to identify you.
        </p>
      </section>

      <section aria-labelledby="l-content">
        <h2 id="l-content">Content and credits</h2>
        <p>
          The progressions, targets and fixes are based on the tutorials of GravityDefiance, FocusedLucas and Yellow Dude,
          rewritten in our own words and linked to the original videos on the <Link to="/sources">sources page</Link>. We are
          not affiliated with or endorsed by them. Their videos, names and images remain theirs. To request a change or
          removal, write to the contact below.
        </p>
      </section>

      <section aria-labelledby="l-imprint">
        <h2 id="l-imprint">Impressum</h2>
        <dl className="legal__imprint">
          <div>
            <dt>Media owner and publisher</dt>
            <dd>{field(PUBLISHER.name)}</dd>
          </div>
          {PUBLISHER.place && (
            <div>
              <dt>Place</dt>
              <dd>{PUBLISHER.place}</dd>
            </div>
          )}
          <div>
            <dt>Contact</dt>
            <dd>{PUBLISHER.email ? <a href={`mailto:${PUBLISHER.email}`}>{PUBLISHER.email}</a> : field('')}</dd>
          </div>
          <div>
            <dt>{isApp ? 'Purpose of the app' : 'Purpose of the site'}</dt>
            <dd>{PUBLISHER.purpose}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
