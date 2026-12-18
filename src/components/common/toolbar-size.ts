import { createContext, useContext } from 'react'

export type ToolbarSize = 'default' | 'sm'

export const ToolbarSizeContext = createContext<ToolbarSize>('default')

/** Returns `'sm'` when rendered inside `<ListToolbar compact>`. */
export function useToolbarSize(): ToolbarSize {
  return useContext(ToolbarSizeContext)
}
