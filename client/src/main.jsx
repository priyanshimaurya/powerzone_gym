import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import '@fontsource-variable/archivo/wdth.css'
import './styles.css'
import { PREVIEW } from './lib.js'
import { SiteProvider } from './site.jsx'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Gallery from './pages/Gallery.jsx'
import Admin from './pages/Admin.jsx'
import { About, Contact, Membership, NotFound, PersonalTraining, Supplements, Trainers, Training } from './pages/Pages.jsx'

const Router = PREVIEW ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Router>
      <Routes>
        <Route path="/admin" element={<SiteProvider><Admin /></SiteProvider>} />
        <Route element={<SiteProvider><Layout /></SiteProvider>}>
          <Route path="/" element={<Home />} />
          <Route path="/training" element={<Training />} />
          <Route path="/trainers" element={<Trainers />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/personal-training" element={<PersonalTraining />} />
          <Route path="/supplements" element={<Supplements />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Router>
  </StrictMode>,
)
