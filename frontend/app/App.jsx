import { Provider } from "react-redux";
import { CssBaseline, ThemeProvider } from "@mui/material";
import AppRouter from "./Router";
import store from "./store/store";
import darkPinkLoveTheme from "./utils/theme";
import PwaInstallPrompt from "./components/PwaInstallPrompt";
import ErrorBoundary from "./components/ErrorBoundary";

const App = () => (
  <Provider store={store}>
    <ThemeProvider theme={darkPinkLoveTheme}>
      <CssBaseline />
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      <PwaInstallPrompt variant="banner" />
    </ThemeProvider>
  </Provider>
);

export default App;
