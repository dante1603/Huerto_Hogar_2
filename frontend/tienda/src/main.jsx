import React from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App.jsx'
import 'bootstrap/dist/css/bootstrap-grid.min.css'
import './styles/tokens.css'
import './styles.css'
import './styles/store.css'

import {applyPreferences,browserPreferences} from './lib/preferences.js'

const systemTheme=window.matchMedia('(prefers-color-scheme: dark)')
const applyTheme=()=>applyPreferences(browserPreferences(),document.documentElement,systemTheme.matches)
applyTheme()
systemTheme.addEventListener('change',applyTheme)

const router = createBrowserRouter([{path:'*', element:<App/>}])

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router}/>
  </React.StrictMode>,
)
