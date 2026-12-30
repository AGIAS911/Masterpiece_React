import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { KidAuthProvider } from './context/KidAuthContext';
import KidRoute from './routes/KidRoute';
import HeroEntryPage from './pages/HeroEntryPage';
import KidsWorldPage from './pages/KidsWorldPage';
import CameraWorkoutPage from './pages/CameraWorkoutPage';
import SchoolAcademyPage from './pages/SchoolAcademyPage';
import ArcadeHubPage from './pages/ArcadeHubPage';

export default function App() {
  return (
    <KidAuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HeroEntryPage />} />

          <Route element={<KidRoute />}>
            <Route path="/world" element={<KidsWorldPage />} />
            <Route path="/school" element={<SchoolAcademyPage />} />
            <Route path="/arcade" element={<ArcadeHubPage />} />
            <Route path="/workout" element={<CameraWorkoutPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </KidAuthProvider>
  );
}