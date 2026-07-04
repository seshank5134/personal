// ─── Original ──────────────────────────────────────────────────────────────────
export type Category = {
  id: string; user_id: string; name: string; color: string; icon: string; unit: string | null; created_at: string
}
export type Entry = {
  id: string; user_id: string; category_id: string; entry_date: string; value: number; notes: string | null; created_at: string
}

// ─── Habits ────────────────────────────────────────────────────────────────────
export type Habit = {
  id: string; user_id: string; name: string; color: string; icon: string; created_at: string
}
export type HabitLog = {
  id: string; user_id: string; habit_id: string; log_date: string; done: boolean; created_at: string
}

// ─── Marks ─────────────────────────────────────────────────────────────────────
export type Subject = {
  id: string; user_id: string; name: string; color: string; created_at: string
}
export type Mark = {
  id: string; user_id: string; subject_id: string; label: string; score: number | null;
  max_score: number; mark_date: string; notes: string | null; created_at: string
}

// ─── Gym ───────────────────────────────────────────────────────────────────────
export type GymExercise = {
  id: string; user_id: string; day_of_week: number; exercise: string;
  sets: number | null; reps: string | null; notes: string | null; sort_order: number; created_at: string
}

// ─── Notes ─────────────────────────────────────────────────────────────────────
export type Note = {
  id: string; user_id: string; title: string; body: string; pinned: boolean;
  updated_at: string; created_at: string
}
