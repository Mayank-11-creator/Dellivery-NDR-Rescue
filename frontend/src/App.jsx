import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://localhost:8000/ndr-summary")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch dashboard data");
        }
        return response.json();
      })
      .then((data) => {
        setSummary(data);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not connect to backend.");
        setLoading(false);
      });
  }, []);

  if (loading) return <h2>Loading dashboard...</h2>;
  if (error) return <h2>{error}</h2>;

  const reasons = summary.reason_summary;

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="logo">Dellivery</div>
        <p className="active">Dashboard</p>
        <p>NDR Shipments</p>
        <p>Rescue Center</p>
        <p>Retry Bookings</p>
        <p>Operations</p>
      </aside>

      <main className="main">
        <header className="header">
          <div>
            <h1>NDR Rescue Dashboard</h1>
            <p className="subtitle">
              Monitor failed deliveries and rescue shipments.
            </p>
          </div>
          <div className="status">● System Online</div>
        </header>

        <section className="cards">
          <div className="card">
            <p>Total NDR Events</p>
            <h2>{summary.total_events.toLocaleString("en-IN")}</h2>
          </div>

          <div className="card">
            <p>Customer Not Reachable</p>
            <h2>{reasons.CUSTOMER_NOT_REACHABLE}</h2>
          </div>

          <div className="card">
            <p>COD Not Ready</p>
            <h2>{reasons.COD_NOT_READY}</h2>
          </div>

          <div className="card">
            <p>Customer Refused</p>
            <h2>{reasons.CUSTOMER_REFUSED}</h2>
          </div>
        </section>

        <section className="content">
          <h2>NDR Reason Breakdown</h2>
          <p className="subtitle">
            Live data from your FastAPI backend
          </p>

          {Object.entries(reasons).map(([reason, count]) => (
            <div key={reason} style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "15px 0",
              borderBottom: "1px solid #30314b"
            }}>
              <span>{reason.replaceAll("_", " ")}</span>
              <strong>{count.toLocaleString("en-IN")}</strong>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}

export default App;