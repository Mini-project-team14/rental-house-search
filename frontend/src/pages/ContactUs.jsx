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
    a: 'Clicking the heart icon on any property card saves the listing in your browser so you can compare rent, photos, and amenities before contacting the owner.'
  },
  {
    q: '3. How can I contact a property owner?',
    a: 'Click View Details on any property card to view the owner name, verified phone number, email address, and visiting availability notes.'
  },
  {
    q: '4. How does sorting and filtering work?',
    a: 'Our search engine matches your budget, locality, and accommodation type with verified listings, allowing you to sort effortlessly by rent and newest listings.'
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
          feature="Direct Support Ticket System"
          description="Online ticket submission is coming soon. In the meantime, you can reach our support team directly via the contact options below."
        />

        <div className="rf-two-col" style={{ marginBottom: '2.5rem' }}>
          <div className="rf-surface-card">
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Icon name="mail" size={21} />
              <span>Send a Message</span>
            </h2>
            {submittedNote ? (
              <div className="rf-alert rf-alert-pending">
                <h3>Message Received!</h3>
                <p>Thank you for reaching out, {name}. Our team will review your inquiry shortly.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-name">Your Full Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    className="rf-input-box"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-email">Email Address</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    className="rf-input-box"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-sub">Inquiry Subject</label>
                  <select
                    id="contact-sub"
                    className="rf-input-box"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  >
                    <option value="Search & Filters Support">Search &amp; Filters Support</option>
                    <option value="Owner Listing Assistance">Owner Listing Assistance</option>
                    <option value="Report Incorrect Information">Report Incorrect Information</option>
                    <option value="Other Inquiries">Other Inquiries</option>
                  </select>
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor="contact-msg">Message / Details</label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    className="rf-input-box"
                    placeholder="Describe how we can assist you..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>
                <button type="submit" className="rf-btn rf-btn-secondary" style={{ width: '100%' }}>
                  Submit Inquiry
                </button>
              </form>
            )}
          </div>

          <div className="rf-surface-card">
            <h2>Frequently Asked Questions</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {FAQS.map((faq, idx) => (
                <div key={faq.q} style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.65rem' }}>
                  <button
                    type="button"
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      background: 'none',
                      border: 'none',
                      padding: '0.5rem 0',
                      cursor: 'pointer',
                      fontWeight: 600,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                    onClick={() => setOpenFaq((prev) => (prev === idx ? -1 : idx))}
                  >
                    <span>{faq.q}</span>
                    <Icon name={openFaq === idx ? 'expand_less' : 'expand_more'} size={18} />
                  </button>
                  {openFaq === idx ? (
                    <p style={{ margin: '0.25rem 0 0.5rem', color: 'var(--rf-on-variant)', fontSize: '14px', lineHeight: 1.5 }}>
                      {faq.a}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
