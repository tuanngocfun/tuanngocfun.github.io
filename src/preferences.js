// Run before CSS to avoid flashing the opposite theme.
try {
  const saved = localStorage.getItem('darkMode')
  if (saved === 'true' || saved === 'false') {
    document.documentElement.dataset.theme = saved === 'true' ? 'dark' : 'light'
  }
} catch { /* Storage is optional. */ }
if (!document.documentElement.dataset.theme) {
  document.documentElement.dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}
