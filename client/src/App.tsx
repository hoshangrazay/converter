import React, { useState } from 'react';
import './App.css';

interface ProjectDetails {
  originalName: string;
  downloadUrl: string;
  pageCount?: number;
  pages?: string[];
  startPage?: string;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [fromLang, setFromLang] = useState('html');
  const [toLang, setToLang] = useState('android');
  const [status, setStatus] = useState('');
  const [details, setDetails] = useState<ProjectDetails | null>(null);
  const [isConverting, setIsConverting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0]);
    }
  };

  const handleConvert = async () => {
    if (!file) {
      alert('Please upload a file first');
      return;
    }

    setIsConverting(true);
    setStatus('Analyzing project structure...');
    setDetails(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('from', fromLang);
    formData.append('to', toLang);

    try {
      // UX Phase updates
      const phases = [
        { msg: 'Extracting full folder hierarchy...', delay: 2000 },
        { msg: 'Generating Room Database layer...', delay: 5000 },
        { msg: 'Mapping layouts to mobile-native...', delay: 10000 },
        { msg: 'Compiling Android APK (this takes 3-5 mins)...', delay: 15000 }
      ];

      phases.forEach(p => setTimeout(() => {
        if (isConverting) setStatus(p.msg);
      }, p.delay));

      const response = await fetch('http://localhost:5000/api/convert', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${response.status}`);
      }

      const data = await response.json();
      setStatus(`Victory! Conversion successful.`);
      setDetails(data.details);
    } catch (error: any) {
      console.error('Conversion error:', error);
      setStatus(`Error: ${error.message || 'Conversion failed'}. Check console.`);
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>AI Web-to-App Converter</h1>
        <p>Convert full web projects into professional Android APKs</p>
      </header>
      
      <main className="App-container">
        <div className="card upload-card">
          <div className="input-group">
            <label>Upload ZIP or HTML Project</label>
            <input 
              type="file" 
              onChange={handleFileChange} 
              accept=".zip,.html"
              disabled={isConverting}
            />
          </div>

          <div className="options">
            <div className="input-group">
              <label>Source</label>
              <select value={fromLang} onChange={(e) => setFromLang(e.target.value)}>
                <option value="html">HTML/CSS/JS</option>
              </select>
            </div>
            <div className="arrow">➜</div>
            <div className="input-group">
              <label>Target</label>
              <select value={toLang} onChange={(e) => setToLang(e.target.value)}>
                <option value="android">Android (APK)</option>
              </select>
            </div>
          </div>

          <button 
            className={`convert-btn ${isConverting ? 'loading' : ''}`}
            onClick={handleConvert}
            disabled={isConverting || !file}
          >
            {isConverting ? 'Deep Processing...' : 'Start Conversion'}
          </button>
        </div>

        {status && (
          <div className={`status-box ${status.includes('Error') ? 'error' : ''}`}>
            <div className="spinner-container">
              {isConverting && <div className="spinner"></div>}
              <p>{status}</p>
            </div>
          </div>
        )}

        {details && (
          <div className="card details-card">
            <h3>Project Insights</h3>
            <div className="meta">
              <p><strong>Pages Detected:</strong> {details.pageCount}</p>
              <p><strong>Home Screen:</strong> <span className="highlight">{details.startPage}.kt</span></p>
            </div>
            
            <div className="pages-list">
              {details.pages?.map((page, index) => (
                <span key={`${page}-${index}`} className="page-chip">{page}</span>
              ))}
            </div>

            <a 
              href={details.downloadUrl} 
              className="download-link apk" 
              download
              target="_blank" 
              rel="noopener noreferrer"
            >
              Download {details.downloadUrl.endsWith('.apk') ? 'Ready APK 📱' : 'Source Code 📦'}
            </a>
            {details.downloadUrl.endsWith('.zip') && (
              <p className="fallback-note">Note: APK build hit a snag. Providing full source code ZIP instead.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
