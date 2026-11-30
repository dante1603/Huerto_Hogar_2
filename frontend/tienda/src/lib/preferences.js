export const PREFERENCES_KEY = 'huertohogar.preferences.v1'
export const defaults = Object.freeze({theme:'light',textSize:100,reducedMotion:false})
export function normalizePreferences(value) {
  return {
    theme: ['light','dark','system'].includes(value?.theme) ? value.theme : defaults.theme,
    textSize: [100,125,150].includes(value?.textSize) ? value.textSize : defaults.textSize,
    reducedMotion: value?.reducedMotion === true,
  }
}
export function readPreferences(storage) {
  try { return normalizePreferences(JSON.parse(storage.getItem(PREFERENCES_KEY))) }
  catch { return {...defaults} }
}
export function savePreferences(storage,value) {
  try { storage.setItem(PREFERENCES_KEY,JSON.stringify(normalizePreferences(value))); return true }
  catch { return false }
}
export function resolveTheme(theme,systemDark) {
  return theme==='system' ? (systemDark?'dark':'light') : theme
}
export function applyPreferences(value,root,systemDark=false) {
  const prefs=normalizePreferences(value)
  root.dataset.theme=resolveTheme(prefs.theme,systemDark)
  root.dataset.motion=prefs.reducedMotion?'reduce':'system'
  root.style.fontSize=prefs.textSize+'%'
}
let currentPreferences
export function browserPreferences() {
  if(currentPreferences)return {...currentPreferences}
  try { return readPreferences(window.localStorage) }
  catch { return {...defaults} }
}

export function updateBrowserPreferences(value) {
  currentPreferences=normalizePreferences(value)
  const dark=window.matchMedia('(prefers-color-scheme: dark)').matches
  applyPreferences(currentPreferences,document.documentElement,dark)
  try { return savePreferences(window.localStorage,currentPreferences) }
  catch { return false }
}
