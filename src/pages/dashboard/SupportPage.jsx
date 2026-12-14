import { Headset, Image } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useApp } from "../../context/AppContext.jsx";
import { QUICK_QUESTIONS, getReply } from "../../utils/supportBot.js";

/* ✏️ PALITAN DITO ANG PICTURE SA GILID NG CUSTOMER SERVICE
   Ilagay ang picture sa public/ folder (halimbawa: public/support.jpg). */
const SUPPORT_PHOTO = "/support.jpg";

const timeNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function SupportPage() {
  const { user, orders, chat, setChat, typing, setTyping } = useApp();
  const [text, setText] = useState("");
  const [photoFailed, setPhotoFailed] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [chat, typing]);

  function send(message) {
    const clean = message.trim();
    if (!clean) return;

    setChat((prev) => [...prev, { id: Date.now(), from: "user", text: clean, time: timeNow() }]);
    setText("");
    setTyping(true);

    // The agent "types" for a moment before replying.
    const delay = 800 + Math.random() * 900;
    setTimeout(() => {
      setChat((prev) => [...prev, { id: Date.now() + 1, from: "agent", text: getReply(clean, { orders, user }), time: timeNow() }]);
      setTyping(false);
    }, delay);
  }

  function submit(event) {
    event.preventDefault();
    send(text);
  }

  return (
    <section className="support-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">CUSTOMER SERVICE</span>
          <h2>Chat with us.</h2>
        </div>
      </div>

      <div className="support-layout">
      <div className="chat-card">
        <header className="chat-header">
          <span className="chat-avatar" aria-hidden="true"><Headset size={24} /></span>
          <div>
            <strong>Ate Joy</strong>
            <span><i className="status-dot" /> Online · replies in a few seconds</span>
          </div>
        </header>

        <div className="chat-log" role="log" aria-live="polite">
          {chat.map((m) => (
            <div key={m.id} className={m.from === "user" ? "bubble-row user" : "bubble-row"}>
              <div className={m.from === "user" ? "bubble user" : "bubble agent"}>
                <p>{m.text}</p>
                <time>{m.time}</time>
              </div>
            </div>
          ))}

          {typing && (
            <div className="bubble-row">
              <div className="bubble agent typing" aria-label="Ate Joy is typing"><i /><i /><i /></div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        <div className="chat-quick">
          {QUICK_QUESTIONS.map((q) => (
            <button key={q} type="button" onClick={() => send(q)} disabled={typing}>{q}</button>
          ))}
        </div>

        <form className="chat-form" onSubmit={submit}>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your message..." aria-label="Message" />
          <button className="primary-button" disabled={!text.trim()}>SEND</button>
        </form>
      </div>

      <aside className="support-side">
        <div className="support-photo">
          {photoFailed ? (
            <div className="support-photo-empty">
              <span><Image size={32} /></span>
              <strong>Ilagay ang picture dito</strong>
              <p>Ilagay ang file sa <code>public/support.jpg</code></p>
            </div>
          ) : (
            <img src={SUPPORT_PHOTO} alt="Canteen Grab customer service" onError={() => setPhotoFailed(true)} />
          )}
        </div>

        <div className="support-info">
          <strong>Need help fast?</strong>
          <p>Ask Ate Joy about your order, payment (Cash on Delivery) or delivery time.</p>
        </div>
      </aside>
      </div>
    </section>
  );
}
