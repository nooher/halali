import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LangProvider } from './lib/i18n';
import { SellerAuthProvider } from './hooks/useSellerAuth';
import { InstallPromptProvider } from './hooks/useInstallPrompt';
import Layout from './components/Layout';
import SellerProtectedRoute from './components/SellerProtectedRoute';
import Home from './pages/Home';
import Kuanzia from './pages/Kuanzia';
import Mauzo from './pages/Mauzo';
import Usajili from './pages/Usajili';
import SellerLogin from './pages/SellerLogin';
import Kadirio from './pages/Kadirio';
import Uthibitisho from './pages/Uthibitisho';
import Zana from './pages/Zana';

export default function App() {
  return (
    <LangProvider>
      <SellerAuthProvider>
        <InstallPromptProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="kuanzia" element={<Kuanzia />} />
                <Route
                  path="mauzo"
                  element={
                    <SellerProtectedRoute>
                      <Mauzo />
                    </SellerProtectedRoute>
                  }
                />
                <Route path="usajili" element={<Usajili />} />
                <Route path="ingia" element={<SellerLogin />} />
                <Route path="kadirio" element={<Kadirio />} />
                <Route
                  path="uthibitisho"
                  element={
                    <SellerProtectedRoute>
                      <Uthibitisho />
                    </SellerProtectedRoute>
                  }
                />
                <Route path="zana" element={<Zana />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </InstallPromptProvider>
      </SellerAuthProvider>
    </LangProvider>
  );
}
