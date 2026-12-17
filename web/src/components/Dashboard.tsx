import { Masthead } from './Masthead';
import './Dashboard.css';

export function Dashboard() {
  return (
    <div className="dash">
      <Masthead />
      <main className="dash__main">
        <section className="dash__section" aria-labelledby="dash-overview">
          <h2 id="dash-overview" className="label">
            Overview
          </h2>
        </section>
      </main>
    </div>
  );
}
