import { create } from 'zustand'

export const useGuides = create<{ x: number[]; y: number[] }>(() => ({ x: [], y: [] }))
export const clearGuides = () => useGuides.setState({ x: [], y: [] })
