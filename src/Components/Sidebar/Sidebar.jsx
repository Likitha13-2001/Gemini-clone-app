import React, { useState, useEffect, useRef, useContext } from 'react';
import './sidebar.css';
import { assets } from '../../assets/assets';
import { Context } from '../../Context/Context';

const Sidebar = () => {
  const [extended, setExtended] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsAnchor, setSettingsAnchor] = useState('top');
  const settingsRef = useRef(null);

  const {
    onSent,
    prevPrompts,
    setRecentPrompt,
    newChat,
    outputCount,
    setOutputCount,
    deletePrompt,
    editPrompt,
    setInput,
  } = useContext(Context);

  const [outputInput, setOutputInput] = useState(String(outputCount));
  const [editingKey, setEditingKey] = useState(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    setOutputInput(String(outputCount));
  }, [outputCount]);

  const handleNewChat = () => {
    newChat();
    setExtended(false);
  };

  useEffect(() => {
    const onDocClick = (e) => {
      if (!settingsRef.current) return;
      if (!settingsRef.current.contains(e.target)) {
        setShowSettings(false);
        setEditingKey(null);
      }
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') {
        setShowSettings(false);
        setEditingKey(null);
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  const openSettings = (anchor = 'top', e = null) => {
    if (e) e.stopPropagation();
    setSettingsAnchor(anchor);
    setShowSettings((s) => !s);
  };

  const panelStyleFor = (anchor) => {
    return anchor === 'top'
      ? { position: 'absolute', top: 64, left: 12, zIndex: 60, width: 220 }
      : { position: 'absolute', bottom: 72, left: 12, zIndex: 60, width: 220 };
  };

  const commitOutputCount = () => {
    const val = outputInput.trim();
    if (val === "") {
      setOutputCount(1);
      setOutputInput("1");
      return;
    }
    const n = Number(val);
    if (Number.isFinite(n) && n >= 1) {
      setOutputCount(Math.floor(n));
      setOutputInput(String(Math.floor(n)));
    } else {
      setOutputCount(1);
      setOutputInput("1");
    }
  };

  const startEdit = (item) => {
    setEditingKey(item.time ?? item.id);
    setEditText(item.prompt ?? "");
  };

  const saveEdit = async (key) => {
    // Update prompt stored in history
    editPrompt(key, editText);

    // Update chat input
    setInput(editText);
    setRecentPrompt(editText);

    // Generate new response
    await onSent(editText);

    // Close edit box
    setEditingKey(null);
    setEditText("");
  };

  const loadPrompt = async (prompt) => {
    setRecentPrompt(prompt);
    setInput(prompt);
    await onSent(prompt);
  };
  return (
    <div className='sidebar'>
      <div className="top">
        <img
          onClick={() => setExtended((prev) => !prev)}
          className='menu'
          src={assets.menu_icon}
          alt="Menu Icon"
        />

        <div
          className='new-chat'
          onClick={handleNewChat}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && handleNewChat()}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <img src={assets.plus_icon} alt="" />
          {extended ? <p>New Chat</p> : null}

          <button
            type="button"
            aria-label="Output settings (top)"
            title="Output length (words)"
            onClick={(e) => openSettings('top', e)}
            style={{
              marginLeft: 8,
              background: 'transparent',
              border: 'none',
              padding: 6,
              cursor: 'pointer'
            }}
          >
            {/* <img src={assets.setting_icon} alt="settings" style={{ width: 18, height: 18 }} /> */}
          </button>
        </div>

        {showSettings && (
          <div
            ref={settingsRef}
            className="output-settings-panel"
            style={{
              ...panelStyleFor(settingsAnchor),
              background: '#fff',
              padding: 12,
              borderRadius: 8,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <label style={{ display: 'block', fontSize: 15, marginBottom: 8, color: '#333' }}>
              Output length (words)
            </label>

            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={outputInput}
              onChange={(e) => setOutputInput(e.target.value)}
              onBlur={commitOutputCount}
              onKeyDown={(e) => { if (e.key === 'Enter') { commitOutputCount(); } }}
              style={{
                width: '100%',
                padding: '8px 10px',
                fontSize: 14,
                borderRadius: 6,
                border: '1px solid rgba(0,0,0,0.12)',
                outline: 'none'
              }}
            />
            <p style={{ marginTop: 8, marginBottom: 0, fontSize: 12, color: '#666' }}>
              Limit response to this many words. Default: {outputCount}
            </p>
          </div>
        )}

        {extended && (
          <div className="recent">
            <p className='recent-title'>Recent Chats</p>

            {prevPrompts.length === 0 && <p className="empty">No recent chats</p>}

            {prevPrompts.map((item, index) => {
              const title = String(item.prompt ?? item.result ?? 'Untitled');
              const short = title.length > 18 ? title.slice(0, 18) + '...' : title;
              const key = item.time ?? item.id ?? index;

              return (
                <div key={key} className="recent-entry">
                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, cursor: 'pointer' }}
                    onClick={() => loadPrompt(item.prompt)}
                  >
                    <img src={assets.message_icon} alt="Message" />
                    <p style={{ margin: 0 }}>{short}</p>
                  </div>

                  {/* edit button */}
                  <button
                    type="button"
                    title="Edit prompt"
                    onClick={(e) => { e.stopPropagation(); startEdit(item); }}
                    style={{ marginLeft: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
                  >
                    {/* small pencil icon — you can replace with your svg asset */}
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
                    </svg>
                  </button>

                  {/* delete button */}
                  <button
                    type="button"
                    title="Delete prompt"
                    onClick={(e) => { e.stopPropagation(); deletePrompt(key); }}
                    style={{ marginLeft: 6, background: 'transparent', border: 'none', cursor: 'pointer' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="3 6 5 6 21 6"></polyline>
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                      <path d="M10 11v6"></path>
                      <path d="M14 11v6"></path>
                      <path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path>
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bottom">
        <div className="bottom-item recent-entry">
          <img src={assets.question_icon} alt="Question Icon" />
          {extended ? <p>Help</p> : null}
        </div>

        <div className="bottom-item recent-entry">
          <img src={assets.history_icon} alt="History Icon" />
          {extended ? <p>Activity</p> : null}
        </div>

        <div
          className="bottom-item recent-entry"
          role="button"
          tabIndex={0}
          onClick={(e) => openSettings('bottom', e)}
          onKeyDown={(e) => { if (e.key === 'Enter') openSettings('bottom', e); }}
        >
          <img src={assets.setting_icon} alt="Settings Icon" />
          {extended ? <p>Settings</p> : null}
        </div>
      </div>

      {/* Inline edit panel (simple) */}
      {editingKey && (
        // <div
        //   style={{
        //     position: 'absolute',
        //     left: 240,
        //     top: 120,
        //     zIndex: 70,
        //     background: '#fff',
        //     padding: 12,
        //     borderRadius: 8,
        //     boxShadow: '0 6px 18px rgba(0,0,0,0.08)'
        //   }}
        // >
          <div className="edit-container" onClick={(e) => e.stopPropagation()}>
            <label className="edit-label">Edit prompt</label>
            <input
              className="edit-input"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  saveEdit(editingKey);
                }
                if (e.key === "Escape") {
                  setEditingKey(null);
                }
              }}
              autoFocus
            />
            <div className="edit-actions">
              <button className="save-btn" onClick={() => saveEdit(editingKey)}>Save</button>
              <button className="cancel-btn" onClick={() => setEditingKey(null)}>Cancel</button>
            </div>
          </div>
       
      )}
    </div>
  );
};

export default Sidebar;