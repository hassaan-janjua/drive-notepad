const escapeQuery = (value) => value.replace(/'/g, "\\'")

const driveFetch = async (accessToken, url, options = {}) => {
  if (!accessToken) {
    throw new Error('Not authenticated with Google Drive')
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    ...(options.headers || {})
  }

  const response = await fetch(url, { ...options, headers })
  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Drive API error ${response.status}: ${body}`)
  }
  return response
}

const driveJson = async (accessToken, url, options = {}) => {
  const response = await driveFetch(accessToken, url, options)
  return await response.json()
}

const queryDrive = async (accessToken, query) => {
  const params = new URLSearchParams({
    q: query,
    fields: 'files(id,name,mimeType,parents)',
    pageSize: '200'
  })
  const url = `https://www.googleapis.com/drive/v3/files?${params.toString()}`
  const result = await driveJson(accessToken, url)
  return result.files || []
}

const createDriveFolder = async (accessToken, name, parentId) => {
  const metadata = {
    name,
    mimeType: 'application/vnd.google-apps.folder',
    parents: [parentId]
  }

  const result = await driveJson(accessToken, 'https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata)
  })
  return result.id
}

const findOrCreateFolder = async (accessToken, name, parentId) => {
  const query = `name='${escapeQuery(name)}' and mimeType='application/vnd.google-apps.folder' and trashed=false and '${parentId}' in parents`
  const results = await queryDrive(accessToken, query)
  if (results.length > 0) {
    return results[0].id
  }
  return await createDriveFolder(accessToken, name, parentId)
}

export { driveFetch, driveJson, queryDrive, createDriveFolder, findOrCreateFolder }
