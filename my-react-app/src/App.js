import React, { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getDatabase,
  ref,
  onValue,
  set,
  push,
} from 'firebase/database';
import './App.css';

// Firebase Config
const firebaseConfig = {
  apiKey: 'AIzaSyDAXYA04hMlwyPyBe9Occ3GnL9jgUYxHG4',
  authDomain: 'iotdoor-184cb.firebaseapp.com',
  databaseURL: 'https://iotdoor-184cb-default-rtdb.firebaseio.com',
  projectId: 'iotdoor-184cb',
  storageBucket: 'iotdoor-184cb.appspot.com',
  messagingSenderId: '250669031849',
  appId: '1:250669031849:android:a607fb9590267ccf9f64b8',
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function App() {
  const [automatic, setAutomatic] = useState(false);
  const [doorStatus, setDoorStatus] = useState('closed');
  const [imageUrl, setImageUrl] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [movement, setMovement] = useState(false);
  const [person, setPerson] = useState('no');
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    setLoading(true);

    // Connection status
    const connRef = ref(db, '.info/connected');
    const connUnsub = onValue(connRef, (snap) => setConnected(!!snap.val()));

    // Automatic mode
    const autoRef = ref(db, 'automatic');
    const autoUnsub = onValue(autoRef, (snap) => setAutomatic(!!snap.val()));

    // Door status
    const statusRef = ref(db, 'door_status');
    const statusUnsub = onValue(statusRef, (snap) => setDoorStatus(snap.val() || 'closed'));

    // Image URL
    const imgRef = ref(db, 'latest_image_url');
    const imgUnsub = onValue(imgRef, (snap) => setImageUrl(snap.val() || ''));

    // History
    const historyRef = ref(db, 'history');
    const hisUnsub = onValue(historyRef, (snap) => {
      const data = snap.val();
      setHistory(data ? Object.values(data) : []);
      setLoading(false);
    });

    // Movement sensor
    const moveRef = ref(db, 'movement_sensor');
    const moveUnsub = onValue(moveRef, (snap) => setMovement(!!snap.val()));

    // Person detection
    const personRef = ref(db, 'person');
    const personUnsub = onValue(personRef, (snap) => setPerson(snap.val() || 'no'));

    return () => {
      connUnsub();
      autoUnsub();
      statusUnsub();
      imgUnsub();
      hisUnsub();
      moveUnsub();
      personUnsub();
    };
  }, []);

  const handleToggleAuto = async () => {
    setActionLoading(true);
    await set(ref(db, 'automatic'), !automatic);
    setActionLoading(false);
  };

  const handleDoor = async (status) => {
    if (automatic) return;
    setActionLoading(true);
    await set(ref(db, 'door_status'), status);
    const log = { timestamp: Date.now(), action: status, note: 'manual' };
    await push(ref(db, 'history'), log);
    const logForLogs = { name: "user", result: status, time: new Date().toLocaleString() };
    await push(ref(db, 'logs'), logForLogs);
    setActionLoading(false);
  };

  return (
    <div className="App">
      {/* Dark Header */}
      <header className="App-header">
        <div className="header-title">
          <span>🚪</span>
          <span>Hệ thống cửa thông minh IoT</span>
        </div>
        <div className="connection-status">
          <div className={`status-dot ${connected ? 'connected' : 'disconnected'}`}></div>
          <span>{connected ? 'Đã kết nối' : 'Mất kết nối'}</span>
        </div>
      </header>

      {/* Dashboard Container */}
      <div className="dashboard-container">
        <div className="dashboard-grid">

          {/* Left Column - Controls */}
          <div className="dashboard-card">
            <h3 className="card-title">⚙️ Điều khiển</h3>

            {/* Automatic Mode Toggle */}
            <div className="control-section">
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={automatic}
                  onChange={handleToggleAuto}
                  disabled={actionLoading || loading}
                  style={{ width: '20px', height: '20px', cursor: 'pointer' }}
                />
                <span style={{ fontWeight: 600, fontSize: '16px' }}>
                  Chế độ tự động {automatic ? '🟢 ON' : '⚫ OFF'}
                </span>
              </label>
            </div>

            {/* Door Control Buttons */}
            <div className="control-section">
              <div className="button-group">
                <button
                  className="control-button open"
                  onClick={() => handleDoor('open')}
                  disabled={automatic || actionLoading || loading}
                >
                  🔓 Mở cửa
                </button>
                <button
                  className="control-button close"
                  onClick={() => handleDoor('closed')}
                  disabled={automatic || actionLoading || loading}
                >
                  🔒 Đóng cửa
                </button>
              </div>
            </div>

            {/* Camera Image */}
            <div className={`image-container ${doorStatus === 'open' ? 'door-open-border' : 'door-closed-border'}`}>
              {loading ? (
                <div style={{ color: '#6b7280' }}>⏳ Đang tải...</div>
              ) : imageUrl ? (
                <img src={imageUrl} alt="Door Camera" />
              ) : (
                <div style={{ color: '#6b7280' }}>📷 Không có hình ảnh</div>
              )}
            </div>
          </div>

          {/* Center Column - Gauges */}
          <div className="dashboard-card">
            <h3 className="card-title">📊 Trạng thái hệ thống</h3>

            <div className="gauge-container">
              {/* Door Status Gauge */}
              <div className="gauge-item">
                <div className={`gauge-circle ${doorStatus === 'open' ? 'door-open' : 'door-closed'}`}>
                  {doorStatus === 'open' ? '🔓' : '🔒'}
                </div>
                <div className="gauge-label">Trạng thái cửa</div>
                <div className="gauge-value">{doorStatus === 'open' ? 'Đang MỞ' : 'Đang ĐÓNG'}</div>
              </div>

              {/* Movement Sensor Gauge */}
              <div className="gauge-item">
                <div className={`gauge-circle ${movement ? 'movement-active' : 'movement-inactive'}`}>
                  {movement ? '🏃' : '🚶'}
                </div>
                <div className="gauge-label">Cảm biến chuyển động</div>
                <div className="gauge-value">{movement ? 'Phát hiện chuyển động' : 'Không chuyển động'}</div>
              </div>

              {/* Person Detection Gauge */}
              <div className="gauge-item">
                <div className={`gauge-circle ${person === 'owner' || person === '1' ? 'person-detected' : 'person-none'}`}>
                  {person === 'owner' ? '👤✅' : person === '1' ? '👤⚠️' : '❌'}
                </div>
                <div className="gauge-label">Nhận diện người</div>
                <div className="gauge-value">{
                  person === 'owner' ? 'Chủ nhà' :
                    person === '1' ? 'Người lạ' :
                      'Chưa phát hiện'
                }</div>
              </div>
            </div>
          </div>

          {/* Right Column - History */}
          <div className="dashboard-card">
            <h3 className="card-title">📜 Lịch sử thao tác</h3>

            {loading ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                ⏳ Đang tải lịch sử...
              </div>
            ) : (
              <div className="history-list">
                {[...history]
                  .reverse()
                  .filter(h => typeof h.timestamp === 'number' && !isNaN(h.timestamp))
                  .map((h, i) => (
                    <div key={i} className="history-item">
                      <div className={`history-icon ${h.action}`}>
                        {h.action === 'open' ? '🔓' : '🔒'}
                      </div>
                      <div className="history-content">
                        <div className="history-action">
                          {h.action === 'open' ? 'Mở cửa' : 'Đóng cửa'}
                        </div>
                        <div className="history-time">
                          {new Date(h.timestamp).toLocaleString()} • {h.note}
                        </div>
                      </div>
                    </div>
                  ))}
                {history.filter(h => typeof h.timestamp === 'number' && !isNaN(h.timestamp)).length === 0 && (
                  <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
                    📭 Chưa có lịch sử thao tác
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Loading Indicator */}
        {(actionLoading || loading) && (
          <div style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: 'rgba(255, 255, 255, 0.95)',
            padding: '15px 25px',
            borderRadius: '30px',
            boxShadow: '0 4px 20px rgba(0, 0, 0, 0.2)',
            fontWeight: 600,
            color: '#1a1a2e',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <div style={{
              width: '20px',
              height: '20px',
              border: '3px solid #667eea',
              borderTopColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            Đang xử lý...
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default App;
