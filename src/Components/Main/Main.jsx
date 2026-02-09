// src/Components/Main/Main.jsx
import React, { useRef, useState, useContext, useEffect } from "react";
import "./Main.css";
import { assets } from "../../assets/assets";
import { Context } from "../../Context/Context";
import LoginModal from "../LoginModal";

const Main = () => {
  // --- context values (expects Context provider to expose onSent, setInput, input, etc.)
  const {
    onSent,
    recentPrompt,
    showResult,
    loading,
    resultData,
    setInput,
    input,
  } = useContext(Context);

  // --- auth/login state (simple localStorage-backed)
  const [showLogin, setShowLogin] = useState(false);
  const [authUser, setAuthUser] = useState(() => {
    try {
      const isAuthed = localStorage.getItem("noki_isAuthenticated") === "true";
      const user = JSON.parse(localStorage.getItem("noki_user") || "null");
      return isAuthed ? user : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    // persist auth info simply
    if (authUser) {
      localStorage.setItem("noki_isAuthenticated", "true");
      localStorage.setItem("noki_user", JSON.stringify(authUser));
    } else {
      localStorage.removeItem("noki_isAuthenticated");
      localStorage.removeItem("noki_user");
    }
  }, [authUser]);

  const handleAuthSuccess = (user) => {
    setAuthUser(user);
    setShowLogin(false);
  };

  // --- file upload + preview state
  const fileInputRef = useRef(null);
  const [attachedFile, setAttachedFile] = useState(null); // File object
  const [attachedPreview, setAttachedPreview] = useState(null); // objectURL for preview

  const handleFileSelect = (files) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setAttachedFile(file);

    // image preview
    if (file.type && file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      // revoke previous if any
      if (attachedPreview) URL.revokeObjectURL(attachedPreview);
      setAttachedPreview(url);
    } else {
      // no preview for non-image
      if (attachedPreview) {
        URL.revokeObjectURL(attachedPreview);
        setAttachedPreview(null);
      }
    }
  };

  const removeAttachment = () => {
    if (attachedPreview) {
      URL.revokeObjectURL(attachedPreview);
    }
    setAttachedFile(null);
    setAttachedPreview(null);
  };

  // --- sending (text + file)
  const handleSend = async () => {
    const trimmed = (input ?? "").trim();
    // if nothing typed and no file, do nothing
    if (!trimmed && !attachedFile) return;

    try {
      // call context onSent, pass file as option (your Context.onSent should accept second arg)
      await onSent(trimmed, { file: attachedFile });
    } catch (err) {
      console.error("onSent error:", err);
    } finally {
      // clear attachment after sending (but keep auth and input clearing handled in Context)
      removeAttachment();
    }
  };

  const onKeyDown = (e) => {
    // Enter sends, Shift+Enter inserts newline
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const openFileChooser = () => fileInputRef.current?.click();

  // --- speech recognition (mic)
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    // cleanup on unmount: stop recognition and revoke preview
    return () => {
      try {
        if (recognitionRef.current && recognitionRef.current.stop) {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.stop();
        }
      } catch {}
      if (attachedPreview) {
        URL.revokeObjectURL(attachedPreview);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleRecording = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      // not supported
      alert("Speech Recognition is not supported in this browser. Use Chrome or a Chromium-based browser.");
      return;
    }

    if (!recording) {
      try {
        const rec = new SpeechRecognition();
        recognitionRef.current = rec;

        rec.lang = "en-US";
        rec.interimResults = false; // we want final transcript only
        rec.continuous = false; // single result per start

        rec.onstart = () => setRecording(true);
        rec.onend = () => setRecording(false);

        rec.onerror = (ev) => {
          console.error("SpeechRecognition error:", ev);
          setRecording(false);
        };

        rec.onresult = (ev) => {
          // get first result
          try {
            const transcript = ev.results[0][0].transcript.trim();
            // set into input box — does not auto-send here; user can edit then send
            setInput(transcript);
            // Optionally auto-send recognized text:
            // handleSend();
          } catch (err) {
            console.error("onresult parsing error", err);
          }
        };

        rec.start();
      } catch (err) {
        console.error("start recognition failed:", err);
        setRecording(false);
      }
    } else {
      // stop recognition
      try {
        recognitionRef.current?.stop();
      } catch (err) {
        // ignore
      }
      setRecording(false);
    }
  };

  // helper to safely render HTML from resultData (same as you used)
  const createMarkup = (html) => ({ __html: String(html ?? "") });

  return (
    <div className="main">
      {/* Top nav */}
      <div className="nav">
        <img src={assets.Noki_logo} alt="Noki Logo" style={{ height: 28 }} />
        <img
          src={assets.noki_logo_small}
          alt="noki small"
          style={{ height: 28, marginLeft: 8, cursor: "pointer" }}
          onClick={() => setShowLogin(true)}
          title={authUser ? `Signed in as ${authUser?.email || "user"}` : "Sign in / Create account"}
        />
      </div>

      {/* LoginModal - mount only when open */}
      <LoginModal
        open={showLogin}
        onClose={() => setShowLogin(false)}
        onAuthSuccess={(user) => handleAuthSuccess(user)}
      />

      {/* Page body */}
      <div className="main-container">
        {/* Greeting or result pane */}
        {!showResult ? (
          <>
            <div className="greet">
              <p><span>Hello, Dev.</span></p>
              <p>How can I help you today</p>
            </div>

            <div className="cards">
              <div className="card"><p>suggest places to visit in hyd</p><img src={assets.compass_icon} alt="" /></div>
              <div className="card"><p>urban planning concepts</p><img src={assets.bulb_icon} alt="" /></div>
              <div className="card"><p>React js concepts</p><img src={assets.message_icon} alt="" /></div>
              <div className="card"><p>Improve the skillsets</p><img src={assets.code_icon} alt="" /></div>
            </div>
          </>
        ) : (
          <div className="result">
            <div className="result-title">
              <img src={assets.noki_logo_small} alt="" />
              <p>{recentPrompt}</p>
            </div>

            <div className="result-data">
              <img src={assets.gemini_icon} alt="" />
              {loading ? (
                <div className="loader"><hr /><hr /><hr /></div>
              ) : (
                <p dangerouslySetInnerHTML={createMarkup(resultData)} />
              )}
            </div>
          </div>
        )}

        {/* Bottom input area */}
        <div className="main-bottom">
          <div className="search-box">
            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*,application/pdf,.txt,.doc,.docx"
              style={{ display: "none" }}
              onChange={(e) => {
                handleFileSelect(e.target.files);
                // reset so same file can be chosen again
                e.target.value = "";
              }}
            />

            {/* Textarea for input (supports Shift+Enter for newline) */}
            <textarea
              className="chat-input"
              onChange={(e) => setInput(e.target.value)}
              value={input}
              placeholder="Enter a prompt here..."
              onKeyDown={onKeyDown}
              rows={2}
            />

            <div className="icons" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {/* Upload */}
              <button
                type="button"
                onClick={openFileChooser}
                aria-label="Upload file"
                title="Upload image or document"
                style={{ background: "transparent", border: "none", cursor: "pointer", padding: 6 }}
              >
                <img src={assets.gallery_icon} alt="upload" />
              </button>

              {/* Mic */}
              <button
                type="button"
                onClick={toggleRecording}
                aria-pressed={recording}
                title="Record speech (start/stop)"
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  padding: 6,
                  opacity: recording ? 0.6 : 1
                }}
              >
                <img src={assets.mic_icon} alt="mic" />
              </button>

              {/* Send */}
              <button
                type="button"
                onClick={handleSend}
                title="Send"
                style={{ background: "transparent", border: "none", cursor: "pointer", padding: 6 }}
              >
                <img src={assets.send_icon} alt="send" />
              </button>
            </div>
          </div>

          {/* Preview for attached file (image preview or filename) */}
          {attachedFile && (
            <div className="preview-box" style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 12 }}>
              {attachedPreview ? (
                <img src={attachedPreview} alt="preview" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 8 }} />
              ) : (
                <div style={{ padding: 8, border: "1px solid rgba(0,0,0,0.08)", borderRadius: 8 }}>
                  <small>{attachedFile.name}</small>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <small style={{ maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{attachedFile.name}</small>
                <button onClick={removeAttachment} style={{ marginTop: 6, border: "none", background: "transparent", color: "#d9534f", cursor: "pointer" }}>
                  Remove
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Main;
