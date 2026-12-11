import { createContext } from 'react'

export const NavbarProfileContext = createContext({ name: 'Invitado', setName: (name: string) => { void name } })
