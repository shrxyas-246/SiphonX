import { Select } from '@/components/ui/controls'
import { SIM_USERS } from '@/data/mockAdmin'
import type { TasteInput } from '@/services/recommendation'
import { useTaste } from '@/store/useTaste'
import { useUser } from '@/store/userStore'

/** "You" uses this browser's real activity. Everyone else is simulated. */
export function usePerson(id: string): { id: string; name: string; taste: TasteInput } {
  const mine = useTaste()
  const user = useUser((s) => s.user)
  const sim = SIM_USERS.find((u) => u.id === id)
  return id !== 'you' && sim ? sim : { id: user?.id ?? 'guest', name: `${user?.name ?? 'Guest'} (you)`, taste: mine }
}

export function UserPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  return (
    <Select label="User" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="you">You (live activity)</option>
      {SIM_USERS.map((u) => <option key={u.id} value={u.id}>{u.id} {u.name}</option>)}
    </Select>
  )
}
