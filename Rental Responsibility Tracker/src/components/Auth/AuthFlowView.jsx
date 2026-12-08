import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Zap,
  ArrowRight,
  KeyRound,
  Building2,
  UserPlus,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Eye,
  EyeOff
} from 'lucide-react';
import { INITIAL_ROOMMATES } from '../../data/mockData';

export default function AuthFlowView() {
  const {
    authSession,
    loginUser,
    signupUser,
    createNewHousehold,
    joinHouseholdByCode,
    logoutUser,
    backendConnected
  } = useApp();

  // Stage 1: Sign In vs Sign Up
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('aditya.12502927@lpu.in');
  const [password, setPassword] = useState('lpu2026');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemoId, setSelectedDemoId] = useState(INITIAL_ROOMMATES[0]?.id || null);
  const [demoNotice, setDemoNotice] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentHandle, setPaymentHandle] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Stage 2: Create Flat vs Join Flat
  const [onboardingTab, setOnboardingTab] = useState('join'); // 'join' | 'create'
  const [inviteCode, setInviteCode] = useState('');
  const [joinRoom, setJoinRoom] = useState('Private Bedroom');

  const [flatName, setFlatName] = useState('');
  const [flatAddress, setFlatAddress] = useState('');
  const [monthlyRent, setMonthlyRent] = useState('25000');
  const [wifiName, setWifiName] = useState('JioFiber_5G');
  const [organiserRoom, setOrganiserRoom] = useState('Master Bedroom (Attached Bath)');

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      if (authMode === 'login') {
        await loginUser(email, password);
      } else {
        await signupUser({ name, email, password, phone, paymentHandle });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickDemoLogin = async (rm) => {
    setErrorMsg('');
    setSelectedDemoId(rm.id);
    setEmail(rm.email);
    setPassword('lpu2026');
    setDemoNotice(`${rm.name.split(' ')[0]} selected`);
    setIsSubmitting(true);
    try {
      await loginUser(rm.email, 'lpu2026');
    } catch (err) {
      setErrorMsg(err.message || 'Demo login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateFlat = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      await createNewHousehold({
        name: flatName,
        address: flatAddress,
        monthlyRent: Number(monthlyRent),
        wifiName,
        room: organiserRoom,
        roomSqFt: 210
      });
    } catch (err) {
      setErrorMsg(err.message || 'Could not create flat.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoinFlat = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      await joinHouseholdByCode({
        inviteCode,
        room: joinRoom,
        roomSqFt: 180
      });
    } catch (err) {
      setErrorMsg(err.message || 'Invalid invite code.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const TopBar = ({ rightContent }) => (
    <header className="w-full bg-canvas-bg/95 backdrop-blur-md">
      <div className="h-16 max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-signal-orange flex items-center justify-center">
            <Zap className="w-4 h-4 text-ink-primary fill-ink-primary" />
          </div>
          <span className="font-display text-[18px] font-semibold tracking-[-0.01em] text-ink-primary">
            RoomMate AI
          </span>
          <span className="font-mono text-[11px] font-bold tracking-[0.04em] bg-surface-muted text-ink-secondary px-2 py-1 rounded">
            v2.0
          </span>
        </div>

        {rightContent}
      </div>
    </header>
  );

  // ============================================================================
  // STAGE 2: LOGGED IN, NEEDS TO CREATE OR JOIN A FLAT (INVITE CODE ONBOARDING)
  // ============================================================================
  if (authSession && !authSession.hasHousehold) {
    return (
      <div className="min-h-screen bg-canvas-bg text-ink-primary flex flex-col justify-between">
        <TopBar
          rightContent={
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-[13px] font-medium text-ink-secondary">
                Signed in as <strong className="text-ink-primary">{authSession.user?.name}</strong>
              </span>
              <button
                onClick={logoutUser}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink-primary bg-surface-card hover:bg-surface-muted text-[13px] font-semibold transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          }
        />

        {/* Spacious Center Onboarding Container */}
        <main className="max-w-3xl w-full mx-auto px-6 py-10 space-y-8">
          <div className="text-center space-y-3">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-orange-tint text-signal-orange font-mono text-[11px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-signal-orange" />
              Step 2 of 2 • Household Setup
            </span>
            <h1 className="font-display text-[30px] sm:text-[40px] font-bold leading-[1.15] tracking-[-0.03em] text-ink-primary">
              Set up your shared flat
            </h1>
            <p className="text-[15px] text-ink-secondary max-w-md mx-auto">
              Join an existing roommate group with an invite code, or create a new flat as the Household Organiser.
            </p>
          </div>

          {/* 2-Card Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
            <button
              type="button"
              onClick={() => {
                setOnboardingTab('join');
                setErrorMsg('');
              }}
              className={`p-4 rounded-xl border-[1.5px] text-left transition-all ${
                onboardingTab === 'join'
                  ? 'bg-ink-primary text-white border-ink-primary shadow-[4px_4px_0px_#FF5500]'
                  : 'bg-surface-card text-ink-primary border-ink-primary/25 hover:border-ink-primary'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <KeyRound className={`w-5 h-5 ${onboardingTab === 'join' ? 'text-signal-orange' : 'text-ink-primary'}`} />
                {onboardingTab === 'join' && (
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-signal-orange text-white">
                    Active
                  </span>
                )}
              </div>
              <div className="font-display text-[15px] font-bold">Join via Invite Code</div>
              <div className={`text-[12px] mt-0.5 ${onboardingTab === 'join' ? 'text-neutral-300' : 'text-ink-secondary'}`}>
                Have a code from your flatmate?
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setOnboardingTab('create');
                setErrorMsg('');
              }}
              className={`p-4 rounded-xl border-[1.5px] text-left transition-all ${
                onboardingTab === 'create'
                  ? 'bg-ink-primary text-white border-ink-primary shadow-[4px_4px_0px_#FF5500]'
                  : 'bg-surface-card text-ink-primary border-ink-primary/25 hover:border-ink-primary'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <Building2 className={`w-5 h-5 ${onboardingTab === 'create' ? 'text-signal-orange' : 'text-ink-primary'}`} />
                {onboardingTab === 'create' && (
                  <span className="font-mono text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-signal-orange text-white">
                    Active
                  </span>
                )}
              </div>
              <div className="font-display text-[15px] font-bold">Create a New Flat</div>
              <div className={`text-[12px] mt-0.5 ${onboardingTab === 'create' ? 'text-neutral-300' : 'text-ink-secondary'}`}>
                Start a new household & invite others
              </div>
            </button>
          </div>

          {/* Active Form Card */}
          <div className="swiss-card-shadow p-8 max-w-lg mx-auto">
            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-lg bg-orange-tint border border-signal-orange text-[13px] font-semibold text-ink-primary flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-signal-orange shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {onboardingTab === 'join' ? (
              <form onSubmit={handleJoinFlat} className="space-y-5">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-[13px] font-semibold text-ink-primary">
                      Flat Invite Code
                    </label>
                    <button
                      type="button"
                      onClick={() => setInviteCode('FLAT-402X')}
                      className="font-mono text-[12px] font-semibold text-signal-orange hover:underline"
                    >
                      Use Demo Code: FLAT-402X
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    placeholder="FLAT-402X"
                    className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg font-mono text-[15px] font-bold tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-signal-orange"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                    Your Assigned Bedroom
                  </label>
                  <input
                    type="text"
                    required
                    value={joinRoom}
                    onChange={(e) => setJoinRoom(e.target.value)}
                    placeholder="Bedroom 2 • Balcony View"
                    className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg text-[14px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="swiss-btn-orange w-full rounded-xl py-3.5 px-5 font-display text-[17px] font-semibold flex items-center justify-center gap-2"
                >
                  <span>{isSubmitting ? 'Joining Flat...' : 'Join Roommate Group'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateFlat} className="space-y-4">
                <div>
                  <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                    Flat / Apartment Name
                  </label>
                  <input
                    type="text"
                    required
                    value={flatName}
                    onChange={(e) => setFlatName(e.target.value)}
                    placeholder="Law Gate Residency • Flat 301"
                    className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg text-[14px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                    City / Address
                  </label>
                  <input
                    type="text"
                    required
                    value={flatAddress}
                    onChange={(e) => setFlatAddress(e.target.value)}
                    placeholder="Phagwara, Jalandhar, Punjab"
                    className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg text-[14px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                      Monthly Rent (₹)
                    </label>
                    <input
                      type="number"
                      min="1000"
                      required
                      value={monthlyRent}
                      onChange={(e) => setMonthlyRent(e.target.value)}
                      className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg font-mono text-[13px] font-bold focus:outline-none focus:ring-2 focus:ring-signal-orange"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                      Shared WiFi Name
                    </label>
                    <input
                      type="text"
                      value={wifiName}
                      onChange={(e) => setWifiName(e.target.value)}
                      placeholder="JioFiber_5G"
                      className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg text-[14px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-ink-primary mb-1.5">
                    Your Bedroom
                  </label>
                  <input
                    type="text"
                    required
                    value={organiserRoom}
                    onChange={(e) => setOrganiserRoom(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-ink-primary bg-canvas-bg text-[14px] focus:outline-none focus:ring-2 focus:ring-signal-orange"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="swiss-btn-orange w-full rounded-xl py-3.5 px-5 font-display text-[17px] font-semibold flex items-center justify-center gap-2 mt-2"
                >
                  <span>{isSubmitting ? 'Creating Flat...' : 'Create Flat & Generate Invite Code'}</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </form>
            )}
          </div>
        </main>

        <footer className="py-5 text-center font-mono text-[12px] text-ink-secondary">
          RoomMate AI v2.0 • Protected Household Isolation
        </footer>
      </div>
    );
  }

  // ============================================================================
  // STAGE 1: SWISS-INDUSTRIAL SIGN IN / CREATE ACCOUNT SCREEN (STITCH EXPORT)
  // ============================================================================
  return (
    <div className="min-h-screen bg-canvas-bg text-ink-primary flex flex-col justify-between">
      <TopBar
        rightContent={
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-signal-orange' : 'bg-ink-secondary'}`} />
            <span className="font-mono text-[13px] font-medium text-ink-secondary">
              {backendConnected ? 'FastAPI Online' : 'Local Demo Mode'}
            </span>
          </div>
        }
      />

      {/* Spacious 2-Column Centered Split */}
      <main className="w-full flex-1 flex items-center">
        <div className="max-w-[1040px] mx-auto w-full px-6 md:px-8 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Open Editorial Pitch */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <div className="inline-flex items-center gap-2 bg-orange-tint text-signal-orange px-3 py-1.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-signal-orange" />
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">
                Explainable AI • Shared Living Tracker
              </span>
            </div>

            <h1 className="font-display text-[32px] sm:text-[40px] font-bold leading-[1.2] tracking-[-0.03em] text-ink-primary mt-6">
              Fair rent, bills &amp; chores. Zero flatmate drama.
            </h1>

            <p className="text-[16px] font-medium leading-[24px] tracking-[-0.01em] text-ink-secondary mt-5 max-w-lg">
              One transparent household record for Indian roommates — UPI settlements, fair chore rotation, and AI bill alerts.
            </p>

            <ul className="mt-8 flex flex-col gap-4">
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-signal-orange shrink-0 mt-0.5" />
                <span className="text-[14px] leading-[20px] text-ink-primary">
                  Create a flat &amp; invite roommates with a 6-digit code
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-signal-orange shrink-0 mt-0.5" />
                <span className="text-[14px] leading-[20px] text-ink-primary">
                  Settle tabs in fewest UPI transfers
                </span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-signal-orange shrink-0 mt-0.5" />
                <span className="text-[14px] leading-[20px] text-ink-primary">
                  Plain-language AI utility forecasts &amp; spike alerts
                </span>
              </li>
            </ul>
          </div>

          {/* Right Column: Crisp Alabaster Auth Card */}
          <div className="lg:col-span-6 w-full">
            <div className="swiss-card-shadow p-8">
              {/* Segmented Toggle */}
              <div
                className="grid grid-cols-2 p-1 bg-canvas-bg border border-ink-primary rounded-xl mb-7"
                role="tablist"
              >
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg('');
                  }}
                  className={`py-2.5 px-4 rounded-lg text-[13px] font-semibold tracking-[0.01em] transition-colors ${
                    authMode === 'login'
                      ? 'bg-ink-primary text-white'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setErrorMsg('');
                    if (email === 'aditya.12502927@lpu.in') setEmail('');
                    if (password === 'lpu2026') setPassword('');
                  }}
                  className={`py-2.5 px-4 rounded-lg text-[13px] font-semibold tracking-[0.01em] transition-colors ${
                    authMode === 'signup'
                      ? 'bg-ink-primary text-white'
                      : 'text-ink-secondary hover:text-ink-primary'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {errorMsg && (
                <div className="mb-5 p-3 rounded-lg bg-orange-tint border border-signal-orange text-[13px] font-semibold text-ink-primary flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-signal-orange shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleAuthSubmit} className="flex flex-col gap-5">
                {authMode === 'signup' && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[13px] font-semibold text-ink-primary" htmlFor="input-name">
                      Full Name
                    </label>
                    <input
                      id="input-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rohan Verma"
                      className="w-full bg-canvas-bg border border-ink-primary rounded-lg px-4 py-3 text-[14px] text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange transition-all"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-[13px] font-semibold text-ink-primary" htmlFor="input-email">
                    Email Address
                  </label>
                  <input
                    id="input-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aditya.12502927@lpu.in"
                    className="w-full bg-canvas-bg border border-ink-primary rounded-lg px-4 py-3 font-mono text-[13px] font-medium text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[13px] font-semibold text-ink-primary" htmlFor="input-password">
                      Password
                    </label>
                    {authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => setDemoNotice('Demo pw: lpu2026')}
                        className="text-[12px] text-ink-secondary hover:text-signal-orange transition-colors"
                      >
                        Forgot?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="input-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-canvas-bg border border-ink-primary rounded-lg px-4 py-3 pr-11 font-mono text-[13px] font-medium text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange transition-all"
                    />
                    <button
                      type="button"
                      aria-label="Toggle password visibility"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink-primary flex items-center justify-center"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {authMode === 'signup' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[13px] font-semibold text-ink-primary" htmlFor="input-upi">
                        UPI ID
                      </label>
                      <input
                        id="input-upi"
                        type="text"
                        value={paymentHandle}
                        onChange={(e) => setPaymentHandle(e.target.value)}
                        placeholder="rohan@okaxis"
                        className="w-full bg-canvas-bg border border-ink-primary rounded-lg px-3.5 py-2.5 font-mono text-[12px] text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange transition-all"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[13px] font-semibold text-ink-primary" htmlFor="input-phone">
                        Phone
                      </label>
                      <input
                        id="input-phone"
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-canvas-bg border border-ink-primary rounded-lg px-3.5 py-2.5 font-mono text-[12px] text-ink-primary placeholder:text-ink-secondary/60 focus:outline-none focus:ring-2 focus:ring-signal-orange transition-all"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="swiss-btn-orange mt-2 w-full rounded-xl py-3.5 px-5 font-display text-[17px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  {authMode === 'login' ? (
                    <>
                      <span>{isSubmitting ? 'Signing In...' : 'Sign In to Household'}</span>
                      <ArrowRight className="w-5 h-5" />
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5" />
                      <span>{isSubmitting ? 'Creating Account...' : 'Create Account & Continue'}</span>
                    </>
                  )}
                </button>
              </form>

              {/* Bottom Divider & 1-Click Demo Sign-In */}
              <div className="mt-7 pt-6 border-t border-border-hairline">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.04em] text-ink-secondary">
                    1-Click Demo Sign-In
                  </span>
                  <span className="font-mono text-[12px] font-medium text-signal-orange">
                    {demoNotice || 'pw: lpu2026'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {INITIAL_ROOMMATES.map((rm) => {
                    const isSelected = selectedDemoId === rm.id;
                    return (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => handleQuickDemoLogin(rm)}
                        className={`px-3 py-1.5 rounded-lg border border-ink-primary font-mono text-[13px] font-medium transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-ink-primary text-white'
                            : 'bg-canvas-bg text-ink-primary hover:bg-orange-tint hover:text-signal-orange hover:border-signal-orange'
                        }`}
                      >
                        {rm.name.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-[1040px] w-full mx-auto px-6 md:px-8 pb-6 text-center sm:text-left font-mono text-[11px] text-ink-secondary flex flex-col sm:flex-row justify-between gap-2">
        <span>Shared-Rental Responsibility Tracker • LPU (CAP-679)</span>
        <span>Supervised by Dr. Girish Kumar</span>
      </footer>
    </div>
  );
}
