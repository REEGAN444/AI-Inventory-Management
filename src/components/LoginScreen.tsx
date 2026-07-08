import React, { useState, useEffect } from "react";
import { apiFetch } from "../lib/api";
import { ShieldCheck, User, Lock, Eye, EyeOff, KeyRound, Smartphone, HelpCircle, Sparkles } from "lucide-react";
import { UserRole } from "../types";
import { motion } from "motion/react";

interface LoginScreenProps {
  onLoginSuccess: (user: any, token: string) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Simulated 2FA states
  const [requireMfa, setRequireMfa] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [generatedTotp, setGeneratedTotp] = useState("482 109");
  const [totpTimer, setTotpTimer] = useState(30);

  // Demo user preset profiles
  const presets = [
    { name: "REEGAN", role: UserRole.SUPER_ADMIN, email: "reeganrock81@gmail.com", pass: "12341234" },
    { name: "Sarah Jenkins", role: UserRole.SUPER_ADMIN, email: "sarah.admin@inventoryai.com", pass: "sarah123" },
    { name: "David Miller", role: UserRole.MANAGER, email: "david.mgr@inventoryai.com", pass: "david123" },
    { name: "Alex Wong", role: UserRole.SALES_STAFF, email: "alex.sales@inventoryai.com", pass: "alex123" },
    { name: "Elena Rostova", role: UserRole.WAREHOUSE_STAFF, email: "elena.wh@inventoryai.com", pass: "elena123" },
    { name: "Marcus Thompson", role: UserRole.PURCHASE_STAFF, email: "marcus.pur@inventoryai.com", pass: "marcus123" }
  ];

  // Refresh dynamic TOTP token mimic
  useEffect(() => {
    if (!requireMfa) return;
    const interval = setInterval(() => {
      setTotpTimer((prev) => {
        if (prev <= 1) {
          // Generate a new 6-digit code
          const newCode = Math.floor(100000 + Math.random() * 900000).toString();
          setGeneratedTotp(`${newCode.slice(0, 3)} ${newCode.slice(3)}`);
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [requireMfa]);

  const selectPreset = (preset: typeof presets[0]) => {
    setEmail(preset.email);
    setPassword(preset.pass);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please fill out both email and password parameters.");
      return;
    }

    if (requireMfa) {
      const sanitizedInput = mfaCode.replace(/\s+/g, "");
      const sanitizedGenerated = generatedTotp.replace(/\s+/g, "");
      if (sanitizedInput !== sanitizedGenerated) {
        setError("Multi-Factor Authentication (MFA) token verification failed.");
        return;
      }
    }

    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        // Save to local storage for persistent authentication
        localStorage.setItem("erp_token", data.token);
        localStorage.setItem("erp_user_role", data.user.role);
        onLoginSuccess(data.user, data.token);
      } else {
        setError(data.message || "Invalid credentials or unauthorized user account.");
      }
    } catch (err: any) {
      setError("Authentication gateway error. Please verify network or credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden" id="login-viewport">
      {/* Dynamic Background Mesh Grid */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900/60 via-slate-950 to-slate-950 -z-10" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl -z-10 animate-pulse delay-75" />

      {/* Main Glassmorphic Container Card */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-xl bg-slate-900/80 border border-slate-800/80 rounded-2xl p-8 backdrop-blur-xl shadow-2xl relative"
        id="login-card"
      >
        {/* Core Brand Header */}
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-500/5">
            <ShieldCheck className="w-7 h-7 text-teal-400 stroke-[2]" />
          </div>
          <h2 className="text-2xl font-display font-bold tracking-tight text-white mb-1">InventoryAI Gateway</h2>
          <p className="text-xs text-slate-400 font-mono tracking-wider uppercase">Enterprise Authorization Service</p>
        </div>

        {/* Preset demo triggers */}
        <div className="mb-6 bg-slate-950/50 rounded-xl p-4 border border-slate-800/40">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[10px] font-mono uppercase tracking-wider text-teal-400 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Rapid Profile Presets
            </h4>
            <span className="text-[10px] font-mono text-slate-500">Auto-injects role credentials</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset.email}
                type="button"
                onClick={() => selectPreset(preset)}
                className="text-xs bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white px-2.5 py-1.5 rounded transition-all flex items-center gap-1.5 cursor-pointer font-medium"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-teal-500" />
                {preset.name} ({preset.role})
              </button>
            ))}
          </div>
        </div>

        {/* Primary Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4" id="login-form">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs px-4 py-3 rounded-lg font-mono">
              [CRITICAL] {error}
            </div>
          )}

          {/* Email / Username field */}
          <div className="space-y-1 text-left">
            <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block">Enterprise Mail address</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. sarah.admin@inventoryai.com"
                className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-lg py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500/30 transition-all"
                required
              />
            </div>
          </div>

          {/* Password field */}
          <div className="space-y-1 text-left">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400">Security Passcode</label>
              <span className="text-[9px] font-mono text-slate-500">Preset password matches role (e.g. sarah123)</span>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-slate-950 border border-slate-800 focus:border-teal-500 rounded-lg py-2.5 pl-10 pr-10 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-teal-500/30 transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* MFA Simulated Toggle */}
          <div className="py-2 border-t border-b border-slate-800/60 my-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-teal-400" />
                <div className="text-left">
                  <span className="text-xs font-medium text-slate-200 block">Simulate Enterprise MFA Flow</span>
                  <span className="text-[9px] font-mono text-slate-500 block">Enforce mock TOTP code validator</span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={requireMfa}
                  onChange={(e) => setRequireMfa(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-300 after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-teal-500"></div>
              </label>
            </div>

            {/* Simulated TOTP token tray */}
            {requireMfa && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-3 bg-slate-950/80 rounded-lg p-3.5 border border-teal-500/10 flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <div className="text-left">
                  <div className="flex items-center gap-1">
                    <KeyRound className="w-3.5 h-3.5 text-teal-400" />
                    <span className="text-[10px] font-mono uppercase text-teal-400">Enterprise Token Generator</span>
                  </div>
                  <div className="text-xl font-mono font-bold tracking-wider text-slate-100 select-all mt-1">
                    {generatedTotp}
                  </div>
                  <div className="text-[9px] font-mono text-slate-500 mt-1">
                    Token cycles in <span className="text-teal-400 font-bold">{totpTimer}s</span>
                  </div>
                </div>

                <div className="w-full sm:w-40">
                  <label className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block mb-1 text-left">Verify 6-Digit PIN</label>
                  <input
                    type="text"
                    maxLength={7}
                    value={mfaCode}
                    onChange={(e) => setMfaCode(e.target.value)}
                    placeholder="e.g. 482 109"
                    className="w-full bg-slate-900 border border-teal-500/20 focus:border-teal-500 rounded px-2.5 py-1.5 text-center text-xs font-mono tracking-widest text-teal-300 focus:outline-none"
                    required
                  />
                </div>
              </motion.div>
            )}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-medium py-3 rounded-lg text-sm shadow-lg shadow-teal-500/10 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                Authenticating Credentials...
              </>
            ) : (
              "Sign In to ERP Workspace"
            )}
          </button>
        </form>
      </motion.div>

      {/* Security notice block */}
      <div className="mt-6 text-center text-[10px] text-slate-600 font-mono flex items-center justify-center gap-1.5">
        <ShieldCheck className="w-3.5 h-3.5 text-slate-700" /> Secure Transport Layer Enabled (TLS_1.3)
      </div>
    </div>
  );
}
