import React, { Suspense, lazy, useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig, motion, AnimatePresence } from "framer-motion";
import Landing, { isPublicLandingPath } from "./components/Landing";
import Orb from "./components/Orb";
import { API } from "./config";
import { getToken, installAuthFetch, setToken } from "./auth";
import { trackSiteVisit } from "./siteMetrics";
import "./styles.css";

const App = lazy(() => import("./App"));
const AuthScreen = lazy(() => import("./components/AuthScreen"));
const NotFound404 = lazy(() => import("./components/NotFound404"));

function OrbSplashFallback() {
  return (
    <div className="zenoxi-intro-overlay" aria-hidden="true">
      <div className="zenoxi-intro-orb-wrap">
        <div className="zenoxi-intro-orb-glow" />
        <img src="/zenoxi-orb.svg" alt="" className="zenoxi-intro-orb" />
      </div>
    </div>
  );
}

installAuthFetch(API);

const CURRENT_BUILD_ID = __ZENOXI_BUILD_ID__;

function useDeploymentRefresh() {
  useEffect(() => {
    let active = true;
    const checkForNewBuild = async () => {
      try {
        const response = await fetch(`/version.json?current=${encodeURIComponent(CURRENT_BUILD_ID)}`, { cache: "no-store" });
        if (!active || !response.ok) return;
        const { buildId } = await response.json();
        if (active && buildId && buildId !== CURRENT_BUILD_ID && !/^\/resume\/?$/.test(location.pathname)) window.location.reload();
      } catch { /* Stay on the current page when offline. */ }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") checkForNewBuild();
    };
    const interval = window.setInterval(checkForNewBuild, 60_000);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);
}

function requestsApp() {
  return new URLSearchParams(window.location.search).get("app") === "true";
}

function requestsDashboardPreview() {
  return new URLSearchParams(window.location.search).get("dashboard") === "true";
}

const PREVIEW_USER = { name: "Zenoxi Preview", email: "preview@zenoxi.ai", is_admin: false };

function Root() {
  useDeploymentRefresh();
  const [user, setUser] = useState(() => (typeof window !== "undefined" && requestsDashboardPreview() ? PREVIEW_USER : null));
  const [checking, setChecking] = useState(() => !(typeof window !== "undefined" && requestsDashboardPreview()));
  const [view, setView] = useState(() => {
    if (typeof window === "undefined") return "checking";
    if (requestsDashboardPreview()) return "app";
    const params = new URLSearchParams(window.location.search);
    if (requestsApp() || params.get("signin") === "true" || params.get("signup") === "true") return "auth";
    return "landing";
  });

  useEffect(() => {
    trackSiteVisit();
    if (requestsDashboardPreview()) {
      setChecking(false);
      return;
    }
    const token = getToken();
    const publicFeatureRoute = isPublicLandingPath(window.location.pathname);
    const appRequested = requestsApp();
    if (!token) {
      setChecking(false);
      return;
    }
    fetch(`${API}/api/auth/me`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((u) => {
        setUser(u);
        setView(publicFeatureRoute && !appRequested ? "landing" : "app");
      })
      .catch((status) => {
        if (status === 401) setToken(null);
        setView(appRequested ? "auth" : "landing");
      })
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    const out = () => { setUser(null); setView("landing"); };
    window.addEventListener("zenoxi:signed-out", out);
    return () => window.removeEventListener("zenoxi:signed-out", out);
  }, []);

  const signOut = async () => {
    try { await fetch(`${API}/api/auth/logout`, { method: "POST" }); } catch { /* offline */ }
    setToken(null);
    setUser(null);
    setView("landing");
  };

  const handleSignIn = () => setView(user ? "app" : "auth");

  // If checking auth, show matching orb splash so it flows seamlessly into Landing's orb-to-logo dock
  if (checking) {
    return (
      <MotionConfig reducedMotion="user">
        <OrbSplashFallback />
      </MotionConfig>
    );
  }

  // If user is signed in, show app
  if (user && view === "app") {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<OrbSplashFallback />}>
          <motion.div key="app" className="root-fill" initial={{ opacity: 0, scale: 0.99 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.35 }}>
            <App key={user.id || user.email} user={user} onSignOut={signOut} />
          </motion.div>
        </Suspense>
      </MotionConfig>
    );
  }

  // Show auth screen
  if (view === "auth") {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<OrbSplashFallback />}>
          <motion.div key="auth" className="root-fill" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
            <AuthScreen api={API} onSignedIn={(u) => { setUser(u); setView("app"); }} />
          </motion.div>
        </Suspense>
      </MotionConfig>
    );
  }

  const pathname = typeof window !== "undefined" ? window.location.pathname : "/";
  const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/$/, "");
  const isKnownRoute =
    cleanPath === "/" ||
    isPublicLandingPath(cleanPath) ||
    ["/admin", "/agents", "/resume", "/jobs", "/whatsnew", "/docs", "/support", "/settings"].includes(cleanPath);

  if (!isKnownRoute) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<OrbSplashFallback />}>
          <NotFound404
            homeLabel="Back to home"
            onGoHome={() => {
              window.history.pushState(null, "", "/");
              window.location.assign("/");
            }}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  // Default: show landing page
  return (
    <MotionConfig reducedMotion="user">
      <motion.div key="landing" className="root-fill" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
        <Landing onSignIn={handleSignIn} />
      </motion.div>
    </MotionConfig>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode><Root /></React.StrictMode>
);
