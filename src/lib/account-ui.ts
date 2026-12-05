import { API, account, signIn, signOut, startSync } from './sync'

const box = document.getElementById('account')!

function render() {
  const me = account()
  box.replaceChildren()
  if (!me) {
    if (!apiUp) return
    const b = document.createElement('button')
    b.className = 'btn ghost small'
    b.textContent = 'Sign in'
    b.title = 'Sign in with GitHub to keep your progress on every device'
    b.onclick = signIn
    box.append(b)
    return
  }
  const menu = document.createElement('details')
  menu.className = 'acct'
  const summary = document.createElement('summary')
  summary.title = `Signed in as ${me.login}`
  if (me.avatar) {
    const img = document.createElement('img')
    img.src = `${me.avatar}${me.avatar.includes('?') ? '&' : '?'}s=48`
    img.alt = ''
    img.width = img.height = 24
    summary.append(img)
  } else summary.textContent = me.login[0].toUpperCase()
  const panel = document.createElement('div')
  panel.className = 'acct-panel'
  const who = document.createElement('p')
  who.textContent = `Signed in as ${me.login}. Progress syncs across devices.`
  const out = document.createElement('button')
  out.className = 'btn ghost small'
  out.textContent = 'Sign out'
  out.onclick = () => signOut()
  panel.append(who, out)
  menu.append(summary, panel)
  box.append(menu)
}

// Only offer sign-in when the API answers (keeps the button hidden if the API is down).
let apiUp = false
try { apiUp = sessionStorage.getItem('code75:api-up') === '1' } catch {}

startSync()
window.addEventListener('code75:account', render)
render()
if (!apiUp) {
  fetch(`${API}/`, { signal: AbortSignal.timeout(4000) })
    .then((r) => {
      if (!r.ok) return
      apiUp = true
      try { sessionStorage.setItem('code75:api-up', '1') } catch {}
      render()
    })
    .catch(() => {})
}
