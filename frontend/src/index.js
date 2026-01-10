import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import { ChakraProvider } from "@chakra-ui/react";
import ChatProvider from "./context/chatProvider.js";
import { BrowserRouter } from "react-router-dom";

// Speech Recognition Polyfill for browsers that don't support it
if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
  // Provide a fallback or show a message
  console.warn("Speech recognition is not supported in this browser");
}

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <BrowserRouter>
    <ChatProvider>
      <ChakraProvider>
        <App />
      </ChakraProvider>
    </ChatProvider>
  </BrowserRouter>
);
