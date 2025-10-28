import { BrowserRouter } from "react-router-dom";
import { ThemeProvider } from "@emotion/react";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers";
import { SnackbarProvider } from "./features/snackBar";
import { Provider } from "react-redux";
import { store } from "./app/store";
import AppRouter from "./router";
import theme from "./utils/theme";
import "./App.css";
import "./sass/global.scss";

function App() {
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Provider store={store}>
        <ThemeProvider theme={theme}>
          <BrowserRouter>
            <SnackbarProvider>
              <AppRouter />
            </SnackbarProvider>
          </BrowserRouter>
        </ThemeProvider>
      </Provider>
    </LocalizationProvider>
  );
}

export default App;
