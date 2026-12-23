import "./styles.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { MotionConfig } from "framer-motion";
import NotFound404 from "./components/NotFound404";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <NotFound404 homeLabel="Back to home" onGoHome={() => window.location.assign("/")} />
    </MotionConfig>
  </React.StrictMode>
);
