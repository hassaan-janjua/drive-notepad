const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'
let tokenClient = null
let scriptLoadPromise = null
let authPromise = null

const loadGoogleAuthScript = () => {
  if (scriptLoadPromise) {
    return scriptLoadPromise
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve()
      return
    }

    const existingScript = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`)
    if (existingScript) {
      existingScript.addEventListener('load', resolve)
      existingScript.addEventListener('error', () => reject(new Error('Google auth script failed to load')))
      return
    }

    const script = document.createElement('script')
    script.src = GOOGLE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Google auth script failed to load'))
    document.body.appendChild(script)
  })

  return scriptLoadPromise
}

const initTokenClient = ({ clientId, scope, isDebug }) => {
  if (!window.google?.accounts?.oauth2) {
    throw new Error('Google auth library is not available')
  }
  if (tokenClient) return

  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope,
    callback: (tokenResponse) => {
      if (tokenResponse.error) {
        const error = new Error(tokenResponse.error)
        if (isDebug) {
          console.error('Google OAuth callback error', tokenResponse)
        }
        authPromise?.reject(error)
        authPromise = null
        return
      }

      authPromise?.resolve(tokenResponse.access_token)
      authPromise = null
    }
  })
}

const ensureGoogleAuthClient = async ({ clientId, scope, isDebug = false }) => {
  await loadGoogleAuthScript()
  initTokenClient({ clientId, scope, isDebug })
}

const requestGoogleAccess = async ({ prompt = '', accessToken, clientId, scope, isDebug = false }) => {
  if (accessToken) {
    return accessToken
  }

  await ensureGoogleAuthClient({ clientId, scope, isDebug })

  return new Promise((resolve, reject) => {
    authPromise = { resolve, reject }
    try {
      tokenClient.requestAccessToken({ prompt })
    } catch (err) {
      authPromise = null
      if (isDebug) {
        console.error('requestAccessToken failed', err)
      }
      reject(err)
    }
  })
}

export { ensureGoogleAuthClient, requestGoogleAccess }
