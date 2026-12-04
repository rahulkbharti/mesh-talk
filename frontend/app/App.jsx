import { Provider } from "react-redux";
import { CssBaseline, ThemeProvider } from "@mui/material";
import AppRouter from "./Router";
import store from "./store/store";
import theme from "./utils/theme";
import PwaInstallPrompt from "./components/PwaInstallPrompt";
import ErrorBoundary from "./components/ErrorBoundary";

const App = () => (
  <Provider store={store}>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ErrorBoundary>
        <AppRouter />
      </ErrorBoundary>
      <PwaInstallPrompt variant="banner" />
    </ThemeProvider>
  </Provider>
);

export default App;
