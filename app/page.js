'use client';

import { useState, useEffect } from 'react';
import { PlaneTakeoff, Search, Radar, Plane, Info, AlertTriangle, Calendar, X } from 'lucide-react';

const IATA_CITY_MAP = {
  "YYZ": "Toronto",
  "JFK": "New York",
  "EWR": "Newark",
  "LAX": "Los Angeles",
  "SFO": "San Francisco",
  "ORD": "Chicago",
  "LHR": "London",
  "FRA": "Frankfurt",
  "CDG": "Paris",
  "HND": "Tokyo",
  "SYD": "Sydney",
  "AMS": "Amsterdam",
  "DXB": "Dubai",
  "HNL": "Honolulu",
  "HKG": "Hong Kong",
  "ICN": "Seoul",
  "FCO": "Rome",
  "DFW": "Dallas",
  "DEN": "Denver",
  "IST": "Istanbul",
  "MUC": "Munich",
  "BCN": "Barcelona",
  "MAD": "Madrid",
  "BNE": "Brisbane",
  "AKL": "Auckland",
  "CPH": "Copenhagen",
  "DOH": "Doha",
  "DRO": "Durango",
  "CMH": "Columbus",
  "XNA": "Fayetteville",
  "CLT": "Charlotte",
  "FLL": "Fort Lauderdale",
  "OKJ": "Okayama",
  "ATL": "Atlanta",
  "MEL": "Melbourne",
  "PER": "Perth",
  "PEK": "Beijing",
  "AUS": "Austin",
  "SIN": "Singapore",
  "RDU": "Raleigh-Durham",
  "YYC": "Calgary",
  "YUL": "Montreal",
  "CUN": "Cancun",
  "CHS": "Charleston",
  "ABQ": "Albuquerque",
  "BWI": "Baltimore",
  "AMD": "Ahmedabad",
  "DEL": "Delhi",
  "WLG": "Wellington"
};

const getCityName = (iata, currentCity) => {
  if (currentCity && currentCity !== "Origin" && currentCity !== "Destination" && currentCity !== "Unknown City") {
    return currentCity;
  }
  return IATA_CITY_MAP[iata] || currentCity || iata;
};

export default function Home() {
  const [searchQuery, setSearchQuery] = useState('');
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleClearSearch = () => {
    setSearchQuery('');
    setFlights([]);
    setSearched(false);
    setValidationError('');
    const inputEl = document.getElementById('search-input-field');
    if (inputEl) {
      inputEl.focus();
    }
  };

  const firstRealFlight = flights.find(f => !f.noScheduledService);
  const routeVaries = !!(firstRealFlight && flights.some(f => 
    !f.noScheduledService && (
      f.departure?.iata !== firstRealFlight.departure?.iata || 
      f.arrival?.iata !== firstRealFlight.arrival?.iata
    )
  ));

  // Set default searchDate to today and pull dynamic live suggestions on client mount
  useEffect(() => {
    setSearchDate(new Date().toISOString().split('T')[0]);
    
    const fetchLiveSuggestions = async () => {
      setLoadingSuggestions(true);
      try {
        const res = await fetch('/api/flights?liveOnly=true');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setSuggestions(data);
          }
        }
      } catch (err) {
        console.error("Failed to load live suggestions:", err);
      } finally {
        setLoadingSuggestions(false);
      }
    };
    fetchLiveSuggestions();
  }, []);

  const formatFlightDate = (dateStr, offsetDays = 0) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      if (offsetDays > 0) {
        d.setDate(d.getDate() + offsetDays);
      }
      return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    } catch (e) {
      return dateStr;
    }
  };

  // Clock in the header to mimic a live FIDS terminal board
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options = {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZoneName: 'short'
      };
      const formatter = new Intl.DateTimeFormat('en-US', options);
      setCurrentTime(formatter.format(now));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchFlights = async (query) => {
    const normalizedQuery = query.trim().replace(/\s+/g, '').toUpperCase();
    if (!normalizedQuery) return;
    if (!/^[A-Z]{2,3}\d{1,4}$/.test(normalizedQuery)) return;
    setLoading(true);
    setSearched(true);
    
    try {
      const res = await fetch(`/api/flights?flightNumber=${encodeURIComponent(normalizedQuery)}`);
      if (res.ok) {
        const data = await res.json();
        setFlights(data);
      } else {
        setFlights([]);
      }
    } catch (err) {
      console.error("Error fetching flights:", err);
      setFlights([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const normalized = searchQuery.trim().replace(/\s+/g, '').toUpperCase();
    if (!normalized) {
      setValidationError("Please enter a flight number.");
      setFlights([]);
      setSearched(false);
      return;
    }
    if (!/^[A-Z]{2,3}\d{1,4}$/.test(normalized)) {
      setValidationError("Use format like AA123 or BA456.");
      setFlights([]);
      setSearched(false);
      return;
    }
    setValidationError('');
    setSearchQuery(normalized);
    fetchFlights(normalized);
  };

  const handleSuggestionClick = (num) => {
    setValidationError('');
    const normalized = num.trim().replace(/\s+/g, '').toUpperCase();
    if (!/^[A-Z]{2,3}\d{1,4}$/.test(normalized)) {
      setValidationError("Use format like AA123 or BA456.");
      setFlights([]);
      setSearched(false);
      return;
    }
    setSearchQuery(normalized);
    fetchFlights(normalized);
  };

  return (
    <div className="app-container">
      {/* Header FIDS System */}
      <header className="fids-header">
        <div className="brand-info">
          <h1>FIDS Gate Monitor</h1>
          <p>Terminal Schedule & Route Lookup System</p>
        </div>
        <div className="fids-time">
          <span className="pulse-dot"></span>
          <span>{currentTime || 'LOCAL --:--:--'}</span>
        </div>
      </header>

      {/* Search Input Widget */}
      <section className="search-widget" aria-label="Search Flight Section">
        <form onSubmit={handleSearchSubmit} className="search-form">
          <div className="input-container">
            <i className="search-icon-inside"><PlaneTakeoff size={18} /></i>
            <input 
              type="text" 
              className="search-input" 
              placeholder="Flight number (e.g. AA123, BA456)..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (validationError) setValidationError('');
              }}
              aria-label="Flight Number"
              id="search-input-field"
            />
            {searchQuery && (
              <button 
                type="button" 
                className="clear-search-btn" 
                onClick={handleClearSearch}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <button type="submit" className="btn-search">
            <i><Search size={16} /></i> Search
          </button>
        </form>

        {validationError && (
          <div className="validation-error-msg">
            {validationError}
          </div>
        )}

        {/* Quick presets */}
        {((!loadingSuggestions && suggestions.length > 0) || loadingSuggestions) && (
          <div className="suggestions-bar">
            <span className="suggestions-label">
              {loadingSuggestions ? "Detecting active routes..." : "Live Flights in the Sky Now (Click to track live):"}
            </span>
            {!loadingSuggestions && suggestions.map((num) => (
              <button 
                key={num} 
                onClick={() => handleSuggestionClick(num)} 
                className="suggest-btn"
              >
                {num}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Results Section */}
      <section className="results-section" aria-labelledby="results-title">
        <h2 id="results-title">
          <i><Radar size={16} /></i> Search Results
        </h2>

        {/* Loading Overlay */}
        {loading && (
          <div className="results-grid">
            {[1, 2, 3, 4, 5].map((idx) => (
              <div key={`skeleton-${idx}`} className="boarding-pass skeleton-card">
                <div className="skeleton-line header-skeleton"></div>
                <div className="skeleton-body">
                  <div className="skeleton-block block-left"></div>
                  <div className="skeleton-block block-mid"></div>
                  <div className="skeleton-block block-right"></div>
                </div>
                <div className="skeleton-line footer-skeleton"></div>
              </div>
            ))}
          </div>
        )}

        {/* Flight Stub Rendering */}
        {!loading && flights.length > 0 && (
          <>
            {flights[0]?.historyRateLimited && (
              <div className="rate-limit-warning">
                <i className="warning-icon"><AlertTriangle size={18} /></i>
                <div className="warning-text">
                  <strong>SYSTEM NOTICE:</strong> OpenSky Flight History API is rate-limited (429). Takeoff/landing times are unavailable. Real-time radar coordinates and airline routing remain fully operational.
                </div>
              </div>
            )}
            {routeVaries && (
              <div className="route-varies-notice">
                <i className="info-icon"><Info size={18} /></i>
                <span>Route varies by day for {firstRealFlight ? firstRealFlight.flightNumber : flights[0].flightNumber}.</span>
              </div>
            )}
            <div className="results-grid">
              {flights.map((flight) => {
                const flightDate = new Date();
                const dateStr = flight.departure?.date || flightDate.toISOString().split('T')[0];

                const hasLiveTelemetry = !!flight.liveTelemetry;
                const status = flight.status || "Scheduled";

                const statusLower = status.toLowerCase();
                let statusClass = 'status-scheduled';
                if (flight.noScheduledService) statusClass = 'status-noservice';
                else if (statusLower.includes('ontime') || statusLower.includes('on time')) statusClass = 'status-ontime';
                else if (statusLower.includes('inair') || statusLower.includes('in air')) statusClass = 'status-inair';
                else if (statusLower.includes('landed')) statusClass = 'status-landed';
                else if (statusLower.includes('delayed')) statusClass = 'status-delayed';
                else if (statusLower.includes('estimated') || statusLower.includes('departure') || statusLower.includes('scheduled')) statusClass = 'status-estimated';

                const cardClass = flight.noScheduledService ? "boarding-pass pass-no-service" : "boarding-pass";
                const ticketClassCyan = flight.noScheduledService ? "ticket-class" : "ticket-class ticket-class-cyan";

                return (
                  <div key={`${flight.flightNumber}-${flight.departure.date}`} className={cardClass}>
                    {/* Ticket Header Bar */}
                    <div className="ticket-header">
                      <span className="ticket-date">{formatFlightDate(dateStr, 0)}</span>
                      <span className={ticketClassCyan}>
                        {flight.noScheduledService ? 'NO SERVICE' : 'FLIGHT INFO'}
                      </span>
                    </div>

                    {/* Boarding Stub Main */}
                    <div className="ticket-main">
                      {/* Departure Block */}
                      <div className="flight-endpoint">
                        <span className="airport-code" title={flight.departure.airportName || flight.departure.location}>
                          {flight.departure.iata || '???'}
                        </span>
                        <span className="time-str">
                          {flight.departure.time}
                          <span className="timezone-lbl">{flight.departure.timezone ? flight.departure.timezone.split(' ')[0] : ''}</span>
                        </span>
                        <span className="city-name" title={flight.departure.airportName || flight.departure.location}>
                          {getCityName(flight.departure.iata, flight.departure.city)}
                        </span>
                        <span className="gate-lbl">
                          {flight.noScheduledService ? (
                            <>Terminal: -- • Gate: --</>
                          ) : (
                            <>Terminal: <span>{flight.departure.terminal ? (flight.departure.terminal.split(' ')[1] || '--') : '--'}</span> • {flight.departure.gate || '--'}</>
                          )}
                        </span>
                      </div>

                      {/* Flight Path indicators */}
                      <div className="flight-path-middle">
                        <span className="duration-lbl">{flight.duration}</span>
                        <div className="runway-connector">
                          <div className="runway-dots"></div>
                          <i className="path-plane-icon"><Plane size={18} /></i>
                        </div>
                        <span className="gate-lbl" style={{ marginTop: '8px', color: 'var(--accent-cyan)' }}>Non-stop</span>
                      </div>

                      {/* Arrival Block */}
                      <div className="flight-endpoint" style={{ alignItems: 'flex-end', textAlign: 'right' }}>
                        <span className="airport-code" title={flight.arrival.airportName || flight.arrival.location}>
                          {flight.arrival.iata || '???'}
                        </span>
                        <span className="time-str">
                          {flight.arrival.time}
                          {flight.overnight && <span className="overnight-badge" title="Arrives next day">+1</span>}
                          <span className="timezone-lbl">{flight.arrival.timezone ? flight.arrival.timezone.split(' ')[0] : ''}</span>
                        </span>
                        <span className="city-name" title={flight.arrival.airportName || flight.arrival.location}>
                          {getCityName(flight.arrival.iata, flight.arrival.city)}
                        </span>
                        <span className="gate-lbl">
                          {flight.noScheduledService ? (
                            <>Terminal: -- • Gate: --</>
                          ) : (
                            <>Terminal: <span>{flight.arrival.terminal ? (flight.arrival.terminal.split(' ')[1] || '--') : '--'}</span> • {flight.arrival.gate || '--'}</>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Live Telemetry Panel */}
                    {hasLiveTelemetry && (
                      <div className="live-telemetry-panel">
                        <div className="telemetry-header">
                          <span className="live-pulse"></span>
                          <span>LIVE RADAR TELEMETRY ({flight.liveTelemetry.flightPhase || 'CRUISING'})</span>
                        </div>
                        <div className="telemetry-grid">
                          <div className="telemetry-item">
                            <span className="telemetry-label">ICAO Address</span>
                            <span className="telemetry-value">{(flight.liveTelemetry.icao24 || 'Unknown').toUpperCase()}</span>
                          </div>
                          <div className="telemetry-item">
                            <span className="telemetry-label">Altitude</span>
                            <span className="telemetry-value">
                              {flight.liveTelemetry.altitude !== null 
                                ? `${flight.liveTelemetry.altitude.toLocaleString()} FT` 
                                : 'ON GROUND'}
                            </span>
                          </div>
                          <div className="telemetry-item">
                            <span className="telemetry-label">Ground Speed</span>
                            <span className="telemetry-value">
                              {flight.liveTelemetry.speed !== null 
                                ? `${flight.liveTelemetry.speed} KT` 
                                : '0 KT'}
                            </span>
                          </div>
                          <div className="telemetry-item">
                            <span className="telemetry-label">GPS Position</span>
                            <span className="telemetry-value">
                              {flight.liveTelemetry.latitude !== null && flight.liveTelemetry.longitude !== null
                                ? `${flight.liveTelemetry.latitude.toFixed(4)}°, ${flight.liveTelemetry.longitude.toFixed(4)}°`
                                : 'Unknown'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Boarding ticket dashed dividing stub line */}
                    <div className="ticket-divider"></div>

                    {/* Boarding Stub Footer */}
                    <div className="ticket-footer">
                      <div className="airline-info">
                        <span className="airline-name">{flight.airline}</span>
                        <span className="flight-code">Flight {flight.flightNumber}</span>
                      </div>
                      <span className={`status-chip ${statusClass}`}>
                        {(statusLower.includes('inair') || statusLower.includes('in air')) && (
                          <span className="status-live-pulse-dot"></span>
                        )}
                        {status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Empty States */}
        {!loading && searched && flights.length === 0 && (
          <div className="empty-state">
            <i className="empty-icon"><AlertTriangle size={40} /></i>
            <p>
              No flight data found for <strong>"{searchQuery}"</strong>.
            </p>
          </div>
        )}

        {/* Default initial state */}
        {!loading && !searched && (
          <div className="empty-state">
            <i className="empty-icon" style={{ color: 'var(--accent-cyan)' }}><Info size={40} /></i>
            <p>
              FIDS gate scanner is online. Enter a flight number above or tap one of the suggested flight presets to view schedule details.
            </p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="fids-footer">
        <span>FIDS Gate Monitor v4.1</span>
        <span>Data refreshed every minute</span>
      </footer>
    </div>
  );
}
