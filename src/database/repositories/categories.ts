import type { Category } from '../../domain/activities/models'
import { categoryMetadata } from '../../domain/activities/validation'
import { db } from '../db'

type CategoryInput = Pick<Category, 'name' | 'icon' | 'color'>

export function listCategories() {
  return db.categories.orderBy('sortOrder').toArray()
}

export function createCategory(input: CategoryInput) {
  return db.transaction('rw', db.categories, async () => {
    const last = await db.categories.orderBy('sortOrder').last()
    const category: Category = {
      ...categoryMetadata(input),
      id: crypto.randomUUID(),
      sortOrder: (last?.sortOrder ?? -1) + 1,
    }
    await db.categories.add(category)
    return category
  })
}

export function updateCategory(id: string, patch: Partial<CategoryInput>) {
  return db.transaction('rw', db.categories, async () => {
    const category = await db.categories.get(id)
    if (!category) throw new Error('Category not found')
    const updated = { ...category, ...categoryMetadata({ ...category, ...patch }) }
    await db.categories.put(updated)
    return updated
  })
}

export function updateCategoryOrder(ids: readonly string[]) {
  return db.transaction('rw', db.categories, async () => {
    const categories = await listCategories()
    const order = new Set(ids)
    if (
      order.size !== ids.length ||
      categories.length !== ids.length ||
      categories.some(({ id }) => !order.has(id))
    ) {
      throw new Error('Expected every category ID exactly once')
    }
    await db.categories.bulkUpdate(ids.map((key, sortOrder) => ({ key, changes: { sortOrder } })))
  })
}

export function deleteCategory(id: string) {
  return db.transaction('rw', db.categories, db.activities, async () => {
    await db.activities
      .where('categoryId')
      .equals(id)
      .modify({ categoryId: undefined, updatedAt: Date.now() })
    await db.categories.delete(id)
  })
}
