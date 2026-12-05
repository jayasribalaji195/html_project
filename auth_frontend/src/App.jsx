import { useState } from "react";
import "./App.css";

const API_URL = "http://localhost:3000/api/auth";
const AI_URL = "http://localhost:3000/api/ai";

function App() {
    const [mode, setMode] = useState("register");
    const [form, setForm] = useState({ name: "", email: "", password: "", otp: "" });
    const [otpSent, setOtpSent] = useState(false);
    const [otpVerified, setOtpVerified] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState(null);
    const [question, setQuestion] = useState("");
    const [chat, setChat] = useState([]);

    const update = (event) => {
        setForm({ ...form, [event.target.name]: event.target.value });
    };

    const request = async (path, body) => {
        setLoading(true);
        setMessage("");
        try {
            const response = await fetch(`${API_URL}${path}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify(body)
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Request failed");
            }
            return data;
        } finally {
            setLoading(false);
        }
    };

    const sendOtp = async () => {
        try {
            const data = await request("/send-registration-otp", { email: form.email });
            setOtpSent(true);
            setOtpVerified(false);
            setMessage(data.developmentOtp
                ? `Development OTP: ${data.developmentOtp}`
                : data.message);
        } catch (error) {
            setMessage(error.message);
        }
    };

    const verifyOtp = async () => {
        try {
            await request("/verify-registration-otp", { email: form.email, otp: form.otp });
            setOtpVerified(true);
            setMessage("Email verified. You can now complete registration.");
        } catch (error) {
            setMessage(error.message);
        }
    };

    const submit = async (event) => {
        event.preventDefault();
        try {
            if (mode === "register") {
                const data = await request("/register", form);
                setMessage(data.message);
                setOtpSent(false);
                setOtpVerified(false);
            } else {
                const data = await request("/login", {
                    email: form.email,
                    password: form.password
                });
                setMessage(data.message);
                setUser(data.user);
            }
        } catch (error) {
            setMessage(error.message);
        }
    };

    const askAgent = async (event) => {
        event.preventDefault();
        const text = question.trim();
        if (!text) return;

        setLoading(true);
        setQuestion("");
        setChat((current) => [...current, { role: "user", text }]);

        try {
            const response = await fetch(`${AI_URL}/ask`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({ question: text })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.message || "Agent request failed");
            setChat((current) => [...current, { role: "agent", text: data.answer }]);
        } catch (error) {
            setChat((current) => [...current, { role: "agent", text: error.message }]);
        } finally {
            setLoading(false);
        }
    };

    if (user) {
        return (
            <main className="agent-page">
                <header className="agent-header">
                    <div>
                        <span className="agent-status">AI Agent</span>
                        <h1>Good to see you, {user.name}</h1>
                    </div>
                    <button type="button" onClick={() => { setUser(null); setChat([]); }}>Sign out</button>
                </header>

                <section className="agent-chat" aria-live="polite">
                    {chat.length === 0 && (
                        <div className="agent-welcome">
                            <h2>How can I help?</h2>
                            <p>Ask me a question, explain a concept, or help plan your next task.</p>
                        </div>
                    )}
                    {chat.map((item, index) => (
                        <div key={index} className={`chat-message ${item.role}`}>
                            <span>{item.role === "user" ? "You" : "Agent"}</span>
                            <p>{item.text}</p>
                        </div>
                    ))}
                    {loading && <div className="chat-message agent"><span>Agent</span><p>Thinking...</p></div>}
                </section>

                <form className="agent-input" onSubmit={askAgent}>
                    <input
                        value={question}
                        onChange={(event) => setQuestion(event.target.value)}
                        placeholder="Ask the AI agent..."
                        aria-label="Ask the AI agent"
                        disabled={loading}
                    />
                    <button type="submit" disabled={loading || !question.trim()}>
                        Send
                    </button>
                </form>
            </main>
        );
    }

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={submit}>
                <h1>{mode === "register" ? "Create account" : "Welcome back"}</h1>
                <div className="mode-switch">
                    <button type="button" onClick={() => setMode("register")} className={mode === "register" ? "active" : ""}>Register</button>
                    <button type="button" onClick={() => setMode("login")} className={mode === "login" ? "active" : ""}>Login</button>
                </div>

                {mode === "register" && (
                    <label>
                        Name
                        <input name="name" value={form.name} onChange={update} required />
                    </label>
                )}

                <label>
                    Email
                    <input type="email" name="email" value={form.email} onChange={update} required />
                </label>

                {mode === "register" && (
                    <>
                        {otpSent && !otpVerified && (
                            <label>
                                6-digit OTP
                                <div className="otp-row">
                                    <input name="otp" value={form.otp} onChange={update} maxLength="6" pattern="[0-9]{6}" required />
                                    <button type="button" onClick={verifyOtp} disabled={loading}>Verify</button>
                                </div>
                            </label>
                        )}
                        {!otpSent && (
                            <button type="button" onClick={sendOtp} disabled={loading || !form.email}>Send OTP</button>
                        )}
                    </>
                )}

                <label>
                    Password
                    <input type="password" name="password" value={form.password} onChange={update} required minLength="6" />
                </label>

                {mode === "register" ? (
                    <button type="submit" disabled={loading || !otpVerified}>Register</button>
                ) : (
                    <button type="submit" disabled={loading}>Login</button>
                )}

                {message && <p className="auth-message">{message}</p>}
            </form>
        </main>
    );
}

export default App;
