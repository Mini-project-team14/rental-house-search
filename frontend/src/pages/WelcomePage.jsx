const ENGINES = [
  {
    code: 'E1',
    name: 'Persistent Index Management Engine',
    owner: 'Vaishnavi S Achari',
    responsibility: 'Creates, stores, updates and maintains the search index.'
  },
  {
    code: 'E2',
    name: 'Web Communication Engine',
    owner: 'Nivrutti Patil',
    responsibility: 'Handles user requests, routing and responses.'
  },
  {
    code: 'E3',
    name: 'Multiprocess Search Engine',
    owner: 'Kempanna',
    responsibility: 'Performs parallel searches and combines results. (C++)'
  },
  {
    code: 'E4',
    name: 'Search and Ranking Engine',
    owner: 'Bhagyashri Bhagwat',
    responsibility: 'Searches indexed data and ranks results based on relevance. (JavaScript)'
  }
];

function WelcomePage() {
  return (
    <main className="container">
      <header className="hero">
        <p className="subtitle">College Mini Project — Multiprocess Search Engine with Persistent Index</p>
        <h1>Rental House and PG Search Engine</h1>
        <p className="description">
          Welcome to the foundational setup of our four-engine architecture for searching rental houses
          and Paying Guest (PG) accommodations.
        </p>
      </header>

      <section aria-labelledby="architecture-heading">
        <h2 id="architecture-heading">Four-Engine Architecture Overview</h2>
        <div className="engine-grid">
          {ENGINES.map((engine) => (
            <article key={engine.code} className="engine-card">
              <span className="engine-badge">{engine.code}</span>
              <h3>{engine.name}</h3>
              <p className="engine-owner">Owner: {engine.owner}</p>
              <p className="engine-desc">{engine.responsibility}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

export default WelcomePage;
