import { useState } from 'react';
import Icon from '../components/Icon.jsx';
import PendingIntegrationBanner from '../components/PendingIntegrationBanner.jsx';

const SAMPLE_THREADS = [
  {
    id: 1,
    owner: 'Ramesh Kulkarni',
    property: '2 BHK Rental House • BTM Layout',
    time: 'Recent',
    messages: [
      { id: 1, sender: 'TENANT', text: 'Hello, is this 2 BHK rental house available from next month?', time: '10:01 AM' },
      { id: 2, sender: 'OWNER', text: 'Yes, it is available for family or working professionals.', time: '10:05 AM' }
    ]
  },
  {
    id: 2,
    owner: 'Sunita Deshmukh',
    property: 'Double Sharing PG • Kothrud, Pune',
    time: 'Yesterday',
    messages: [
      { id: 3, sender: 'TENANT', text: 'Does the PG rent include breakfast and dinner?', time: '11:31 AM' },
      { id: 4, sender: 'OWNER', text: 'Yes, breakfast and dinner are included on all weekdays.', time: '11:45 AM' }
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
                  text: draft.trim(),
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
          feature="Tenant–Owner Direct Messaging"
          description="In-app messaging between tenants and landlords is currently in preview mode. Real-time notifications and chat history sync will be active in the next release."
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
                <div className="rf-avatar-circle" style={{ width: '38px', height: '38px' }}>
                  <Icon name="person" size={20} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '14px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {thread.owner}
                    </strong>
                    <span style={{ fontSize: '11px', color: 'var(--rf-on-variant)' }}>{thread.time}</span>
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {thread.property}
                  </div>
                </div>
              </button>
            ))}
          </aside>

          <main className="rf-chat-main">
            <header className="rf-chat-header">
              <div className="rf-avatar-circle" style={{ width: '40px', height: '40px' }}>
                <Icon name="real_estate_agent" size={20} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '16px' }}>{activeThread.owner}</h2>
                <div style={{ fontSize: '12px', color: 'var(--rf-on-variant)' }}>
                  Inquiry regarding: {activeThread.property}
                </div>
              </div>
            </header>

            <div className="rf-chat-messages">
              {activeThread.messages.map((msg) => {
                const isMe = msg.sender === 'TENANT';
                return (
                  <div key={msg.id} className={`rf-chat-bubble-wrap${isMe ? ' me' : ''}`}>
                    <div className={`rf-chat-bubble${isMe ? ' me' : ''}`}>
                      <p style={{ margin: 0 }}>{msg.text}</p>
                      <span className="rf-chat-time">{msg.time}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={handleSendLocalPreview} className="rf-chat-composer">
              <input
                type="text"
                className="rf-input-box"
                placeholder="Type your message to the property owner..."
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="submit" className="rf-btn rf-btn-secondary">
                <Icon name="send" size={17} />
                <span>Send</span>
              </button>
            </form>
          </main>
        </div>
      </div>
    </section>
  );
}
