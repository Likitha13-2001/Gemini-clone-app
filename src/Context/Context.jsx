// Context.jsx
import React, { createContext, useEffect, useState } from "react";
import model from "../Config/gemini"; // your existing model helper

export const Context = createContext({});

const ContextProvider = (props) => {
  const [input, setInput] = useState("");
  const [recentPrompt, setRecentPrompt] = useState("");
  const [prevPrompts, setPrevPrompts] = useState([]);
  const [showResult, setShowResult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resultData, setResultData] = useState(null);
  const [error, setError] = useState(null);
  const [outputCount, setOutputCount] = useState(1);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("prevPrompts");
      if (raw) setPrevPrompts(JSON.parse(raw));
    } catch (e) {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("prevPrompts", JSON.stringify(prevPrompts));
    } catch (e) {}
  }, [prevPrompts]);

  const typeOut = (text = "", interval = 25) =>
    new Promise((resolve) => {
      setResultData("");
      if (!text) {
        resolve();
        return;
      }
      let i = 0;
      const timer = setInterval(() => {
        setResultData((prev) => prev + text.charAt(i));
        i += 1;
        if (i >= text.length) {
          clearInterval(timer);
          resolve();
        }
      }, interval);
    });

  /**
   * runChat
   * prompt: string
   * options: { file?: File, audioBlob?: Blob }
   *
   * NOTE: If your model backend supports file uploads, modify model.generateContent to accept the file/audio.
   * Fallback: include a small textual hint about the attachment in the prompt.
   */
  const runChat = async (prompt, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const effectivePrompt = String(prompt ?? input ?? "").trim();
      if (!effectivePrompt && !options.file && !options.audioBlob) return null;

      // Return cached if exact same prompt (quick optimization)
      const latest = prevPrompts[0];
      if (latest && latest.prompt === effectivePrompt && !options.file && !options.audioBlob) {
        setResultData(latest.result);
        setShowResult(true);
        setRecentPrompt(effectivePrompt);
        return latest.result;
      }

      // If we have a file/audio and model supports multipart upload, pass it
      // We attempt to call model.generateContent with an object { prompt, file, audioBlob }
      let result;
      try {
        // attempt structured call (modify model.generateContent to accept this in your implementation)
        result = await model.generateContent({ prompt: effectivePrompt, file: options.file, audioBlob: options.audioBlob, maxWords: outputCount });
      } catch (err) {
        // fallback: model.generateContent might only accept a string. Append a hint describing the attachment.
        const hintParts = [];
        if (options.file) {
          const name = options.file.name ?? "attached file";
          hintParts.push(`[Image/Document attached: ${name}]`);
        }
        if (options.audioBlob) {
          hintParts.push(`[Audio recorded by user attached]`);
        }
        const fallbackPrompt = `${effectivePrompt}\n\n${hintParts.join(" ")}`;
        result = await model.generateContent(fallbackPrompt);
      }

      // normalize result to text
      const text =
        result?.response?.text != null
          ? await result.response.text()
          : typeof result === "string"
          ? result
          : JSON.stringify(result);

      // store in history, include metadata about the attachment presence (not the raw blob)
      setPrevPrompts((p) => {
        const first = p[0];
        if (first && first.prompt === effectivePrompt) return p;
        const entry = {
          prompt: effectivePrompt,
          result: text,
          time: Date.now(),
          hasFile: !!options.file,
          fileName: options.file?.name ?? null,
          hasAudio: !!options.audioBlob,
        };
        return [entry, ...p];
      });

      setResultData(text);
      setShowResult(true);
      setRecentPrompt(effectivePrompt);
      return text;
    } catch (err) {
      setError(err);
      console.error("runChat error:", err);
      return null;
    } finally {
      setLoading(false);
    }
  };

  /**
   * onSent(prompt?, options?)
   * options: { file?: File, audioBlob?: Blob }
   */
  const onSent = async (prompt, options = {}) => {
    setResultData("");
    setLoading(true);
    setShowResult(true);

    try {
      const raw = await runChat(prompt ?? input, options);
      if (!raw) {
        setLoading(false);
        return null;
      }

      // simple markup parsing: **bold** => <b> and single * => <br>
      const parts = raw.split("**");
      let parsed = "";
      for (let i = 0; i < parts.length; i++) {
        parsed += i % 2 === 1 ? `<b>${parts[i]}</b>` : parts[i];
      }
      parsed = parsed.split("*").join("<br>");

      await typeOut(parsed, 12);
      setResultData(parsed);
      setInput("");
      setLoading(false);
      return parsed;
    } catch (err) {
      console.error("onSent error:", err);
      setError(err);
      setLoading(false);
      return null;
    }
  };

  const newChat = () => {
    setInput("");
    setResultData(null);
    setShowResult(false);
    setRecentPrompt("");
  };

  // delete an item by its time or index
  const deletePrompt = (key) => {
    setPrevPrompts((p) => p.filter((item) => (item.time ?? item.id) !== key));
  };

  // edit prompt—replace prompt text; if you want re-generation on edit, call onSent after edit
  const editPrompt = (key, newPrompt, { regen = true } = {}) => {
    setPrevPrompts((p) =>
      p.map((item) => ((item.time ?? item.id) === key ? { ...item, prompt: newPrompt } : item))
    );
    // optionally re-run the model for this prompt
    if (regen) {
      setRecentPrompt(newPrompt);
      // fire-and-forget: regenerate and update top of history
      onSent(newPrompt).catch((e) => console.error("regen after edit failed:", e));
    }
  };

  const contextValue = {
    input,
    setInput,
    recentPrompt,
    setRecentPrompt,
    prevPrompts,
    setPrevPrompts,
    showResult,
    setShowResult,
    loading,
    resultData,
    error,
    onSent,
    newChat,
    outputCount,
    setOutputCount,
    deletePrompt,
    editPrompt,
  };

  return <Context.Provider value={contextValue}>{props.children}</Context.Provider>;
};

export default ContextProvider;
