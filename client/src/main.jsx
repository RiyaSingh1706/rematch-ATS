import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { App } from "./App.jsx";
import { ME } from "./features/auth/queries.js";
import "./index.css";

// If the server says the session is over, forget the person. RequireAuth then shows the login page.
function handleError(error) {
  if (error.status === 401) queryClient.setQueryData(ME, null);
}

const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Try again once if the server had a problem, but not if the request itself was wrong.
      retry: (failures, error) => failures < 1 && !(error.status >= 400 && error.status < 500),
    },
  },
});

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
