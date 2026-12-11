import { useState } from 'react'
import type { ReactNode } from 'react'
import { NavbarProfileContext } from './NavbarProfileContext'

export function NavbarProfileProvider({ initialName, children }: { initialName: string; children: ReactNode }) {
  const [name, setName] = useState(initialName)
  return <NavbarProfileContext.Provider value={{ name, setName }}>{children}</NavbarProfileContext.Provider>
}
