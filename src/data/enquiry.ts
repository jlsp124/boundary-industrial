import { area, statusLabels, type Unit } from './units.ts'

export const topics = [
  { id: 'plans', label: 'Plans and measurements', request: 'Please provide dimensioned plans, the net usable floor area and clear heights above and below any mezzanine.' },
  { id: 'terms', label: 'Pricing and strata fees', request: 'Which units are available? Please include current pricing, deposits, estimated strata fees and what the base price covers.' },
  { id: 'fit', label: 'Power and fit-out', request: 'Please confirm electrical service, slab capacity, ventilation and the process for approving tenant improvements.' },
  { id: 'access', label: 'Loading and parking', request: 'Please include door clearances, a vehicle turning plan, parking assignments and rules for outdoor storage.' },
  { id: 'use', label: 'Use and leasing rules', request: 'Please include the proposed strata bylaws, any limits on leasing and the steps to confirm a specific use.' },
  { id: 'timing', label: 'Construction schedule', request: 'What approvals remain, and when could an owner begin improvements and occupy the space?' },
] as const
export const roles = ['Exploring my options', 'Space for my business', 'Property to lease out', 'Research for a client'] as const

/** Only listed choices can enter the printable brief. There is no contact or free-text field. */
export function makeBrief(selected: Unit[], choices: string[], role: number) {
  return {
    purpose: roles[role] ?? roles[0],
    units: selected.map(u => ({
      id: u.id,
      description: area(u.total)+' total, '+area(u.ground)+' on the ground floor. '+statusLabels[u.status]+' in the example.',
    })),
    questions: topics.filter(t=>choices.includes(t.id)).map(t=>t.request),
  }
}
export type EnquiryBrief = ReturnType<typeof makeBrief>
