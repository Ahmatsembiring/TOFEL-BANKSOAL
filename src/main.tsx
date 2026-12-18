import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import { Gate } from "./access";
import { online } from "./online";
import { init } from "./store";

const App = lazy(() => import("./app"));
const app = (
  <Suspense fallback={<p role="status">Membuka ruang belajar...</p>}>
    <App />
  </Suspense>
);
const root = createRoot(document.getElementById("root")!);
if (online) root.render(<Gate>{app}</Gate>);
else
  init()
    .then(() => root.render(app))
    .catch(() =>
      root.render(
        <div className="card">
          Database lokal belum terhubung. Jalankan Mulai.cmd lalu{" "}
          <button type="button" onClick={() => location.reload()}>
            coba lagi
          </button>
        </div>,
      ),
    );
