
import { useEffect, useState } from "react";
import "./App.css";

// Render backend URL
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://dellivery-ndr-rescue-2a8y.onrender.com";

function App() {
  const [summary, setSummary] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [selectedAwb, setSelectedAwb] = useState("");

  const [recommendation, setRecommendation] = useState(null);
  const [recommendationError, setRecommendationError] = useState("");

  const [customerMessage, setCustomerMessage] = useState("");
  const [customerReply, setCustomerReply] = useState(null);
  const [customerReplyError, setCustomerReplyError] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState([]);
  const [chatError, setChatError] = useState("");
  const [chatAwb, setChatAwb] = useState("");

  const [bookingAwb, setBookingAwb] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingSlot, setBookingSlot] = useState("morning");
  const [bookingResult, setBookingResult] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [bookingHistory, setBookingHistory] = useState([]);
  const [historyError, setHistoryError] = useState("");

  const [search, setSearch] = useState("");
  const [reasonFilter, setReasonFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load dashboard data
  useEffect(() => {
    Promise.all([
      fetch(`${API_BASE_URL}/ndr-summary`),
      fetch(`${API_BASE_URL}/ndr-events`),
    ])
      .then(async ([summaryResponse, eventsResponse]) => {
        if (!summaryResponse.ok || !eventsResponse.ok) {
          throw new Error("Backend request failed");
        }

        return Promise.all([
          summaryResponse.json(),
          eventsResponse.json(),
        ]);
      })
      .then(([summaryData, eventsData]) => {
        setSummary(summaryData);
        setShipments(eventsData.events || []);
        setLoading(false);
      })
      .catch(() => {
        setError("Could not connect to backend.");
        setLoading(false);
      });
  }, []);

  // Load booking history
  useEffect(() => {
    loadBookingHistory();
  }, []);

  async function loadBookingHistory() {
    setHistoryError("");

    try {
      const response = await fetch(`${API_BASE_URL}/retry-bookings`);

      if (!response.ok) {
        throw new Error("Could not load booking history.");
      }

      const data = await response.json();
      setBookingHistory(data.bookings || []);
    } catch (error) {
      setHistoryError(error.message);
    }
  }

  // Get shipment recommendation
  const getRecommendation = async () => {
    if (!selectedAwb) return;

    setRecommendation(null);
    setRecommendationError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/shipments/${selectedAwb}/recommendation`
      );

      if (!response.ok) {
        throw new Error("Could not get recommendation");
      }

      const data = await response.json();
      setRecommendation(data);
    } catch (error) {
      setRecommendationError(error.message);
    }
  };

  // Generate customer reply
  const generateCustomerReply = async () => {
    if (!customerMessage.trim()) return;

    setCustomerReply(null);
    setCustomerReplyError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/customer-reply/response?message=${encodeURIComponent(customerMessage)}`
      );

      if (!response.ok) {
        throw new Error("Could not generate customer response");
      }

      const data = await response.json();
      setCustomerReply(data);
    } catch (error) {
      setCustomerReplyError(error.message);
    }
  };

  // WhatsApp conversation simulator
  const sendChatMessage = async () => {
    if (!chatInput.trim()) {
      setChatError("Please enter a customer message.");
      return;
    }

    if (!chatAwb.trim()) {
      setChatError("Please enter the shipment AWB first.");
      return;
    }

    const message = chatInput.trim();
    setBookingAwb(chatAwb.trim());

    const lowerMessage = message.toLowerCase();
    const today = new Date();
    const requestedDate = new Date(today);

    if (lowerMessage.includes("day after tomorrow")) {
      requestedDate.setDate(today.getDate() + 2);
    } else if (lowerMessage.includes("tomorrow")) {
      requestedDate.setDate(today.getDate() + 1);
    }

    const formattedDate = [
      requestedDate.getFullYear(),
      String(requestedDate.getMonth() + 1).padStart(2, "0"),
      String(requestedDate.getDate()).padStart(2, "0"),
    ].join("-");

    if (
      lowerMessage.includes("today") ||
      lowerMessage.includes("tomorrow") ||
      lowerMessage.includes("day after tomorrow")
    ) {
      setBookingDate(formattedDate);
    }

    if (lowerMessage.includes("morning")) {
      setBookingSlot("morning");
    } else if (lowerMessage.includes("afternoon")) {
      setBookingSlot("afternoon");
    } else if (lowerMessage.includes("evening")) {
      setBookingSlot("evening");
    }

    const isStopMessage = message.toUpperCase() === "STOP";

    setChatInput("");
    setChatError("");

    try {
      // Save STOP opt-out
      if (isStopMessage) {
        const params = new URLSearchParams({
          awb: chatAwb.trim(),
          message: "STOP",
        });

        const optOutResponse = await fetch(
          `${API_BASE_URL}/record-opt-out?${params.toString()}`
        );

        if (!optOutResponse.ok) {
          throw new Error("Could not save customer opt-out.");
        }
      }

      // Generate assistant response
      const response = await fetch(
        `${API_BASE_URL}/customer-reply/response?message=${encodeURIComponent(message)}`
      );

      if (!response.ok) {
        throw new Error("Could not generate a response.");
      }

      const data = await response.json();

      setChatMessages((previous) => [
        ...previous,
        {
          sender: "agent",
          text: data.recommended_response,
          action: data.recommended_action,
        },
      ]);
    } catch (error) {
      setChatError(error.message);
    }
  };

  // Create TMS retry booking
  const createRetryBooking = async () => {
    if (!bookingAwb || !bookingDate || !bookingSlot) {
      setBookingError("Please complete all booking fields.");
      return;
    }

    setBookingResult(null);
    setBookingError("");

    try {
      const params = new URLSearchParams({
        awb: bookingAwb,
        delivery_date: bookingDate,
        slot: bookingSlot,
      });

      const response = await fetch(
        `${API_BASE_URL}/create-retry-booking?${params.toString()}`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Booking failed.");
      }

      setBookingResult(data);
      await loadBookingHistory();
    } catch (error) {
      setBookingError(error.message);
    }
  };

  if (loading) return <h2>Loading dashboard...</h2>;
  if (error) return <h2>{error}</h2>;

  const reasons = summary?.reason_summary || {};

  const filteredShipments = shipments.filter((shipment) => {
    const matchesSearch =
      shipment.awb?.toLowerCase().includes(search.toLowerCase()) ||
      shipment.brand?.toLowerCase().includes(search.toLowerCase());

    const matchesReason =
      reasonFilter === "ALL" ||
      shipment.reason_code === reasonFilter;

    return matchesSearch && matchesReason;
  });

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <div className="logo">Dellivery</div>

        <a href="#dashboard" className="sidebar-link active">
          Dashboard
        </a>

        <a href="#ndr-shipments" className="sidebar-link">
          NDR Shipments
        </a>

        <a href="#rescue-center" className="sidebar-link">
          Rescue Center
        </a>

        <a href="#retry-bookings" className="sidebar-link">
          Retry Bookings
        </a>

        <a href="#booking-history" className="sidebar-link">
          Booking History
        </a>

        <a href="#whatsapp-chat" className="sidebar-link">
          WhatsApp Conversation
        </a>

        <a href="#address-correction" className="sidebar-link">
          Address Correction
        </a>
      </aside>

      <main className="main">
        <header className="header" id="dashboard">
          <div>
            <h1>NDR Rescue Dashboard</h1>
            <p className="subtitle">
              Monitor failed deliveries and rescue shipments.
            </p>
          </div>
          <div className="status">● System Online</div>
        </header>

        {/* Dashboard summary cards */}
        <section className="cards">
          <div className="card">
            <p>Total NDR Events</p>
            <h2>{summary.total_events.toLocaleString("en-IN")}</h2>
          </div>

          <div className="card">
            <p>Customer Not Reachable</p>
            <h2>{reasons.CUSTOMER_NOT_REACHABLE || 0}</h2>
          </div>

          <div className="card">
            <p>COD Not Ready</p>
            <h2>{reasons.COD_NOT_READY || 0}</h2>
          </div>

          <div className="card">
            <p>Customer Refused</p>
            <h2>{reasons.CUSTOMER_REFUSED || 0}</h2>
          </div>
        </section>

        {/* NDR reason breakdown */}
        <section className="content">
          <h2>NDR Reason Breakdown</h2>
          <p className="subtitle">Live data from FastAPI backend</p>

          {Object.entries(reasons).map(([reason, count]) => (
            <div className="reason-row" key={reason}>
              <span>{reason.replaceAll("_", " ")}</span>
              <strong>{count.toLocaleString("en-IN")}</strong>
            </div>
          ))}
        </section>

        {/* Shipment management */}
        <section className="content" id="ndr-shipments">
          <h2>Shipment Management</h2>
          <p className="subtitle">
            Search and filter real NDR shipment records.
          </p>

          <div className="filters">
            <input
              type="text"
              placeholder="Search AWB or brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <select
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value)}
            >
              <option value="ALL">All NDR Reasons</option>
              {Object.keys(reasons).map((reason) => (
                <option key={reason} value={reason}>
                  {reason.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </div>

          <p className="subtitle">
            Showing {filteredShipments.length} shipment records
          </p>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>AWB Number</th>
                  <th>Brand</th>
                  <th>NDR Reason</th>
                  <th>Attempt</th>
                  <th>Payment</th>
                </tr>
              </thead>

              <tbody>
                {filteredShipments.map((shipment) => (
                  <tr key={shipment.ndr_id}>
                    <td>{shipment.awb}</td>
                    <td>{shipment.brand}</td>
                    <td>
                      {shipment.reason_code?.replaceAll("_", " ")}
                    </td>
                    <td>{shipment.attempt_no}</td>
                    <td>{shipment.payment_mode}</td>
                  </tr>
                ))}

                {filteredShipments.length === 0 && (
                  <tr>
                    <td colSpan="5">No matching shipments found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Rescue Center */}
        <section className="content" id="rescue-center">
          <h2>Rescue Center</h2>
          <p className="subtitle">
            Get intelligent rescue recommendations for failed shipments.
          </p>

          <div className="filters">
            <select
              value={selectedAwb}
              onChange={(e) => {
                setSelectedAwb(e.target.value);
                setRecommendation(null);
                setRecommendationError("");
              }}
            >
              <option value="">Select a shipment</option>
              {shipments.map((shipment) => (
                <option key={shipment.ndr_id} value={shipment.awb}>
                  {shipment.awb} - {shipment.brand}
                </option>
              ))}
            </select>

            <button onClick={getRecommendation}>
              Get Recommendation
            </button>
          </div>

          {recommendationError && <p>{recommendationError}</p>}

          {recommendation && (
            <div className="reason-row">
              <div>
                <strong>
                  {recommendation.recommendation.action}
                </strong>
                <p className="subtitle">
                  {recommendation.recommendation.message}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Customer Response Generator */}
        <section className="content">
          <h2>Customer Response Generator</h2>
          <p className="subtitle">
            Understand customer messages and generate suitable WhatsApp replies.
          </p>

          <div className="filters">
            <input
              type="text"
              placeholder="Enter customer message..."
              value={customerMessage}
              onChange={(e) => {
                setCustomerMessage(e.target.value);
                setCustomerReply(null);
                setCustomerReplyError("");
              }}
            />

            <button onClick={generateCustomerReply}>
              Generate Reply
            </button>
          </div>

          {customerReplyError && <p>{customerReplyError}</p>}

          {customerReply && (
            <div className="reason-row">
              <div>
                <p className="subtitle">Detected Customer Intent</p>
                <strong>{customerReply.detected_intent}</strong>

                <p className="subtitle" style={{ marginTop: "15px" }}>
                  Recommended WhatsApp Reply
                </p>
                <p>{customerReply.recommended_response}</p>
              </div>
            </div>
          )}
        </section>

        {/* WhatsApp conversation simulator */}
        <section className="content" id="whatsapp-chat">
          <h2>WhatsApp Customer Conversation</h2>

          {chatAwb.trim() && (
            <p className="subtitle">Active Shipment: {chatAwb}</p>
          )}

          <p className="subtitle">
            Simulate customer conversations and generate automated delivery responses.
          </p>

          <div
            style={{
              background: "#111225",
              borderRadius: "12px",
              padding: "20px",
              minHeight: "220px",
              marginTop: "20px",
            }}
          >
            {chatMessages.length === 0 && (
              <p className="subtitle">
                No messages yet. Start a customer conversation.
              </p>
            )}

            {chatMessages.map((message, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent:
                    message.sender === "customer" ? "flex-start" : "flex-end",
                  marginBottom: "15px",
                }}
              >
                <div
                  style={{
                    background:
                      message.sender === "customer" ? "#292542" : "#245c49",
                    padding: "12px 16px",
                    borderRadius: "12px",
                    maxWidth: "75%",
                  }}
                >
                  <small>
                    {message.sender === "customer"
                      ? "Customer"
                      : "Dellivery Assistant"}
                  </small>

                  <p style={{ marginTop: "6px" }}>{message.text}</p>

                  {message.action && (
                    <p
                      style={{
                        marginTop: "10px",
                        fontSize: "12px",
                        color: "#c4b5fd",
                        fontWeight: "bold",
                      }}
                    >
                      Recommended Action: {message.action.replaceAll("_", " ")}
                    </p>
                  )}

                  {message.action === "PREPARE_RETRY_BOOKING" && (
                    <p
                      style={{
                        marginTop: "8px",
                        fontSize: "12px",
                        color: "#6ee7b7",
                      }}
                    >
                      Booking details prepared. Please review the AWB, date and
                      slot in the Retry Booking section before confirming.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="filters">
            <input
              type="text"
              placeholder="Enter shipment AWB (e.g. DLV508D100001)"
              value={chatAwb}
              onChange={(e) => setChatAwb(e.target.value)}
            />
          </div>

          <div className="filters">
            <input
              type="text"
              placeholder="Type customer message..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendChatMessage();
              }}
            />

            <button onClick={sendChatMessage}>Send Message</button>
          </div>

          {chatError && <p>{chatError}</p>}
        </section>

        {/* TMS Retry Booking */}
        <section className="content" id="retry-bookings">
          <h2>TMS Retry Booking</h2>
          <p className="subtitle">
            Schedule a new delivery attempt directly through the TMS.
          </p>

          <div className="filters">
            <input
              type="text"
              placeholder="Enter TMS AWB number"
              value={bookingAwb}
              onChange={(e) => setBookingAwb(e.target.value)}
            />

            <input
              type="date"
              value={bookingDate}
              onChange={(e) => setBookingDate(e.target.value)}
            />

            <select
              value={bookingSlot}
              onChange={(e) => setBookingSlot(e.target.value)}
            >
              <option value="morning">Morning</option>
              <option value="afternoon">Afternoon</option>
              <option value="evening">Evening</option>
            </select>

            <button onClick={createRetryBooking}>Book Retry</button>
          </div>

          {bookingError && (
            <p
              style={{
                color: "#fca5a5",
                background: "#3b1f2b",
                padding: "12px",
                borderRadius: "8px",
                marginTop: "12px",
              }}
            >
              <strong>Booking Blocked / Error:</strong> {bookingError}
            </p>
          )}

          {bookingResult && (
            <div className="reason-row">
              <div>
                <strong>Booking Successful!</strong>
                <p className="subtitle">AWB: {bookingResult.awb}</p>
                <p>Date: {bookingResult.delivery_date}</p>
                <p>Slot: {bookingResult.slot}</p>
                <p>TMS Status: {bookingResult.tms_status}</p>
              </div>
            </div>
          )}
        </section>

        {/* Booking History */}
        <section className="content" id="booking-history">
          <h2>Booking History</h2>

          {historyError && <p>{historyError}</p>}

          {bookingHistory.length === 0 ? (
            <p className="subtitle">No booking history available.</p>
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>AWB Number</th>
                    <th>Delivery Date</th>
                    <th>Slot</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookingHistory.map((booking, index) => (
                    <tr key={booking.id || booking.awb || index}>
                      <td>{booking.awb}</td>
                      <td>{booking.delivery_date}</td>
                      <td>{booking.slot}</td>
                      <td>{booking.tms_status || booking.status || "Recorded"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Address Correction */}
        <section
          className="content address-section"
          id="address-correction"
        >
          <div className="address-heading">
            <div>
              <span className="address-eyebrow">SHIPMENT MANAGEMENT</span>
              <h2>Address Correction</h2>
              <p className="subtitle">
                Update delivery details and verify courier serviceability instantly.
              </p>
            </div>
            <span className="address-tag">TMS Integration</span>
          </div>

          <div className="address-card">
            <div className="address-card-heading">
              <div>
                <h3>Delivery Address Details</h3>
                <p>Enter the customer's corrected delivery information.</p>
              </div>
              <span className="address-icon">⌖</span>
            </div>

            <form
              className="address-form"
              onSubmit={async (event) => {
                event.preventDefault();

                const form = event.currentTarget;
                const formData = new FormData(form);
                const awb = formData.get("awb");

                const address = {
                  line1: formData.get("line1"),
                  landmark: formData.get("landmark"),
                  city: formData.get("city"),
                  pincode: formData.get("pincode"),
                };

                try {
                  const response = await fetch(
                    `${API_BASE_URL}/update-shipment-address?awb=${encodeURIComponent(awb)}`,
                    {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json",
                      },
                      body: JSON.stringify(address),
                    }
                  );

                  const data = await response.json();

                  alert(data.message || "Address update completed.");

                  if (data.success) form.reset();
                } catch (error) {
                  alert("Could not connect to the backend.");
                }
              }}
            >
              <div className="address-field full-width">
                <label>Shipment AWB</label>
                <input
                  name="awb"
                  placeholder="Enter shipment AWB number"
                  required
                />
              </div>

              <div className="address-field">
                <label>House Number & Street</label>
                <input
                  name="line1"
                  placeholder="e.g. 12 Test Street"
                  required
                />
              </div>

              <div className="address-field">
                <label>Landmark</label>
                <input
                  name="landmark"
                  placeholder="e.g. Near City Park"
                  required
                />
              </div>

              <div className="address-field">
                <label>City</label>
                <input
                  name="city"
                  placeholder="e.g. Hyderabad"
                  required
                />
              </div>

              <div className="address-field">
                <label>PIN Code</label>
                <input
                  name="pincode"
                  placeholder="Enter 6-digit PIN code"
                  pattern="[0-9]{6}"
                  maxLength="6"
                  title="Enter a valid 6-digit pincode"
                  required
                />
              </div>

              <div className="address-submit full-width">
                <button type="submit">
                  Validate & Update Address <span>→</span>
                </button>
                <p>
                  Address is verified with TMS before the update is submitted.
                </p>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
