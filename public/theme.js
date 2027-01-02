(function () {
  var theme = 'system'
  try {
    theme = JSON.parse(localStorage.getItem('macau-exam-settings')).theme || 'system'
  } catch (e) {}
  if (theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark')
  }
})()
