import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';

const FAQS = [
  {
    q: '1. How do I search for PG vs Rental House accommodations?',
    a: 'Use the Property Type filter on the Home page or Search Properties page to select Rental House or PG, then combine with city, area, pincode, rent budget, or amenities.'
  },
  {
    q: '2. How does the Wishlist work?',
    a: 'Clicking the heart icon on any property card saves the listing locally in your browser so you can compare rent and amenities before contacting the owner.'
  },
  {
    q: '3. How can I contact a property owner?',
    a: 'Click View Details on any property card to view the owner name, phone number, email address, and availability notes returned from PostgreSQL.'
  },
  {
    q: '4. How does the search engine handle sorting and filtering?',
    a: 'Your search request goes to E2 (Express), which dispatches partitioned lookups across E3 C++ worker processes over Windows Named Pipes and applies E4 HashTable deduplication and Quick Sort.'
  }
];

export default function ContactUs({ onNavigate }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Search & Filters Support');
  const [message, setMessage] = useState('');
  const [submittedNote, setSubmittedNote] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmittedNote(true);
  };

  return (
    <section className="rf-page-pad">
      <div className="rf-container">
        <div className="rf-page-head">
          <div>
            <div className="rf-eyebrow">
              <Icon name="support_agent" size={16} />
              <span>SUPPORT CENTER &amp; INQUIRIES</span>
            </div>
            <h1>We&apos;re Here to Help</h1>
            <p>Have questions about a property listing or search workflow? Reach out to our team.</p>
          </div>
        </div>

        <PendingIntegrationBanner
          feature="Support Ticket Submission API"
          description="Support inquiry submission does not yet have a dedicated E2 backend endpoint (/api/support). Submitting the form below displays a local preview confirmation."
        />

        <div className="rf-two-col" style={{ marginBottom: '2.5rem' }}>
          <div className="rf-surface-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Icon name="mail" size={21} />
              <span>Send a Message</span>
            </h2>

            {submittedNote ? (
              <div className="rf-alert rf-alert-pending" style={{ marginBottom: '1rem' }}>
                <div>
                  <h3>Preview Inquiry Recorded Locally</h3>
                  <p>Backend support ticket API is pending integration. No network request was sent.</p>
                </div>
                <button
                  type="button"
                  className="rf-btn rf-btn-outline"
                  onClick={() => {
                    setSubmittedNote(false);
                    setMessage('');
                  }}
                >
                  Send Another
                </button>
              </div>
            ) : null}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div className="rf-form-grid-2">
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-name">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    className="rf-input-box"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                  />
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-email">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    className="rf-input-box"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </div>
              </div>

              <div className="rf-field">
                <label className="rf-label" htmlFor="contact-subject">
                  Subject
                </label>
                <select
                  id="contact-subject"
                  className="rf-input-box"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                >
                  <option value="Search & Filters Support">Search &amp; Filters Support</option>
                  <option value="Property Listing Question">Property Listing Question</option>
                  <option value="Owner Portal Assistance">Owner Portal Assistance</option>
                </select>
              </div>

              <div className="rf-field">
                <label className="rf-label" htmlFor="contact-msg">
                  Message
                </label>
                <textarea
                  id="contact-msg"
                  className="rf-input-box"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message or inquiry here..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="rf-btn rf-btn-secondary">
                  <Icon name="send" size={17} />
                  <span>Submit Message</span>
                </button>
              </div>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="rf-surface-card">
              <h3>Direct Channels</h3>
              <div className="rf-footer-support-item">
                <Icon name="alternate_email" size={18} />
                <div>
                  <strong>Email Support</strong>
                  <div>support@rentfinder.app</div>
                </div>
              </div>
              <div className="rf-footer-support-item">
                <Icon name="call" size={18} />
                <div>
                  <strong>Phone Assistance</strong>
                  <div>+91 800-456-7890 (Mon–Sat: 9 AM – 7 PM IST)</div>
                </div>
              </div>
              <div className="rf-footer-support-item">
                <Icon name="location_on" size={18} />
                <div>
                  <strong>Headquarters</strong>
                  <div>Bengaluru, Karnataka</div>
                </div>
              </div>
            </div>

            <div className="rf-owner-banner" style={{ gridTemplateColumns: '1fr', padding: '1.5rem' }}>
              <div>
                <h3 style={{ margin: '0 0 0.4rem', color: '#fff' }}>Looking for a home right now?</h3>
                <p style={{ fontSize: '14px', margin: '0 0 1rem' }}>
                  Jump straight into live indexed Rental House and PG listings.
                </p>
                <button type="button" className="rf-btn rf-btn-outline" onClick={() => onNavigate('results')}>
                  <span>Return to Search Properties</span>
                  <Icon name="arrow_forward" size={16} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="rf-eyebrow">COMMON QUESTIONS</div>
          <h2 style={{ margin: '0.2rem 0 1rem' }}>Frequently Asked Questions</h2>
          <div className="rf-faq-list">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="rf-faq-item">
                  <button
                    type="button"
                    className="rf-faq-btn"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <Icon name={isOpen ? 'expand_less' : 'expand_more'} size={20} />
                  </button>
                  {isOpen ? <div className="rf-faq-body">{item.a}</div> : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
