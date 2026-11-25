import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';

const SAMPLE_THREADS = [
  {
    id: 1,
    owner: 'Ramesh Kulkarni',
    property: '2 BHK Rental House • BTM Layout',
    time: 'Seeded Preview',
    messages: [
      { id: 1, sender: 'TENANT', text: 'Hello, is this 2 BHK rental house available from next month?', time: '10:01 AM' },
      { id: 2, sender: 'OWNER', text: 'Yes, it is available for family or working professionals.', time: '10:05 AM' }
    ]
  },
  {
    id: 2,
    owner: 'Sunita Deshmukh',
    property: 'Double Sharing PG • Kothrud, Pune',
    time: 'Seeded Preview',
    messages: [
      { id: 3, sender: 'TENANT', text: 'Does the PG rent include breakfast and dinner?', time: '11:31 AM' }
    ]
  }
];

export default function ChatPage({ onBrowseProperties }) {
  const [selectedId, setSelectedId] = useState(1);
  const [draft, setDraft] = useState('');
  const [threads, setThreads] = useState(SAMPLE_THREADS);

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0];

  const handleSendLocalPreview = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: [
                ...t.messages,
                {
                  id: Date.now(),
                  sender: 'TENANT',
                  text: `${draft.trim()} (local preview — not persisted)`,
                  time: 'Just now'
                }
              ]
            }
          : t
      )
    );
    setDraft('');
  };

  return (
    <section className="rf-page-pad">
      <div className="rf-container">
        <PendingIntegrationBanner
          feature="Tenant–Owner Messaging"
          description="PostgreSQL conversation & chat_message tables exist in E1 schema, but E2 messaging API endpoints (/api/conversations, /api/messages) are pending implementation. Preview below reflects seeded schema sample conversations."
        />

        <div className="rf-chat-shell">
          <aside className="rf-chat-list" aria-label="Conversations">
            <div style={{ padding: '1rem', borderBottom: '1px solid #f1f5f9' }}>
              <h1 style={{ margin: 0, fontSize: '20px' }}>Messages</h1>
            </div>
            {threads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                className={`rf-chat-thread-btn${thread.id === activeThread.id ? ' active' : ''}`}
                onClick={() => setSelectedId(thread.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{thread.owner}</strong>
                  <span style={{ fontSize: '11px', color: 'var(--rf-secondary)' }}>{thread.time}</span>
                </div>
                <span style={{ fontSize: '12px', color: 'var(--rf-secondary)', fontWeight: 600 }}>
                  {thread.property}
                </span>
                <span style={{ fontSize: '13px', color: 'var(--rf-on-variant)' }}>
                  {thread.messages[thread.messages.length - 1]?.text}
                </span>
              </button>
            ))}
          </aside>

          <div className="rf-chat-pane">
            <div
              style={{
                padding: '1rem 1.25rem',
                backgroundColor: 'var(--rf-surface-lowest)',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '17px' }}>{activeThread.owner}</h2>
                <p style={{ margin: 0, fontSize: '13px', color: 'var(--rf-on-variant)' }}>
                  {activeThread.property}
                </p>
              </div>
              <button type="button" className="rf-btn rf-btn-outline" onClick={onBrowseProperties}>
                <Icon name="open_in_new" size={16} />
                <span>View Listings</span>
              </button>
            </div>

            <div className="rf-chat-messages">
              {activeThread.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`rf-msg-bubble ${msg.sender === 'TENANT' ? 'outgoing' : 'incoming'}`}
                >
                  <div>{msg.text}</div>
                  <div style={{ fontSize: '11px', opacity: 0.72, marginTop: '0.25rem', textAlign: 'right' }}>
                    {msg.time}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendLocalPreview}
              style={{
                padding: '0.9rem 1.25rem',
                backgroundColor: 'var(--rf-surface-lowest)',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                gap: '0.65rem'
              }}
            >
              <input
                type="text"
                className="rf-input-box"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Type preview message to ${activeThread.owner}...`}
              />
              <button type="submit" className="rf-btn rf-btn-secondary">
                <Icon name="send" size={17} />
                <span>Send</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
