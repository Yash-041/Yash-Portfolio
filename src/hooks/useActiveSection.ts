import { useEffect, useState } from 'react'

/** Returns the id of the section currently crossing a line of the viewport: the middle, unless another band is given. */
export function useActiveSection(ids: string[], band = '-45% 0px -50% 0px') {
  const [active, setActive] = useState(ids[0])

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: band },
    )
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [ids, band])

  return active
}
