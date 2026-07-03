export type Category = {
  id: string
  user_id: string
  name: string
  color: string
  icon: string
  unit: string | null
  created_at: string
}

export type Entry = {
  id: string
  user_id: string
  category_id: string
  entry_date: string
  value: number
  notes: string | null
  created_at: string
}
