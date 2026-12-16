import type { Activity, NewActivity } from '../../domain/activities/models'
import { scheduleOn } from '../../domain/activities/scheduling'
import { activityMetadata, validateSchedule } from '../../domain/activities/validation'
import { localDateKey, nextMonday } from '../../utils/localDate'
import { db } from '../db'
import { write } from './writes'
import { requireActivity, updateActivityMetadata } from './activities'
import { updateSchedule } from './schedules'

const tables = [db.activities, db.categories, db.scheduleVersions]

// Edit the recurring plan, including a queued Monday target, never a date-specific override.
export function readEditableActivity(id: string): Promise<Activity> {
  return db.transaction('r', tables, async () => {
    const activity = await requireActivity(id)
    if (activity.archivedOn) throw new Error('Activity archived')
    if (activity.type === 'abstinence') return activity
    const today = localDateKey(new Date())
    const effective = activity.type === 'weeklyGoal' ? nextMonday(today) : today
    const versions = await db.scheduleVersions.where('activityId').equals(id).toArray()
    const schedule = scheduleOn({ activity, versions, exceptions: [] }, effective)
    if (schedule.type === 'abstinence') throw new Error('Invalid schedule')
    return { ...activity, ...schedule }
  })
}

export function editActivity(id: string, input: NewActivity) {
  return write(tables, async () => {
    const current = await readEditableActivity(id)
    const schedule = validateSchedule(input)
    if (current.type !== schedule.type) throw new Error('Cannot change activity type')
    await updateActivityMetadata(id, { ...activityMetadata(input), trackStreak: input.trackStreak })
    if (
      (current.type === 'scheduled' &&
        schedule.type === 'scheduled' &&
        current.weekdays.join() !== schedule.weekdays.join()) ||
      (current.type === 'weeklyGoal' &&
        schedule.type === 'weeklyGoal' &&
        current.target !== schedule.target)
    ) {
      await updateSchedule(id, schedule)
    }
  })
}
