import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { store } from "./store/store.js";
import { Provider } from "react-redux";
// استيراد CSS
import "bootstrap-icons/font/bootstrap-icons.css";
import "../node_modules/admin-lte/dist/css/adminlte.rtl.min.css";
import "./index.css"; 

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
