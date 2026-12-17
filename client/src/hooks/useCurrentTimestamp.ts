import { useEffect, useState } from 'react'

function useCurrentTimestamp(): number {
  const [timestamp, setTimestamp] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => setTimestamp(Date.now()), 1000)
    return () => window.clearInterval(interval)
  }, [])

  return timestamp
}

export default useCurrentTimestamp
