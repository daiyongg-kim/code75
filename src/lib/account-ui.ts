import { account, signIn, signOut, startSync } from './sync'

const box = document.getElementById('account')!

function render() {
  const me = account()
  box.replaceChildren()
  if (!me) {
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

startSync()
window.addEventListener('code75:account', render)
render()
