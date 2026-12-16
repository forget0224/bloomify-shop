// OccContext.js
import { createContext, useContext, useEffect, useState } from 'react'
import { BACKEND_URL } from '@/configs'

const OccContext = createContext()

export const OccProvider = ({ children }) => {
  const [occs, setOccs] = useState([])

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/share-occs`)
      .then((response) => response.json())
      .then((data) => {
        if (data.status === 'success' && Array.isArray(data.data.occs)) {
          setOccs(data.data.occs)
        }
      })
      .catch((error) => console.error('Error fetching occasions:', error))
  }, [])

  return <OccContext.Provider value={occs}>{children}</OccContext.Provider>
}

export const useOccs = () => useContext(OccContext)
