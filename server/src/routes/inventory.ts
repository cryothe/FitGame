import { Router } from 'express'
import type { AuthedRequest } from '../auth'
import { getInventory, getUnopenedChests, listChests, openChest } from '../db'
import { rollChestItem } from '../data/items'

export const inventoryRouter = Router()

inventoryRouter.get('/', (req: AuthedRequest, res) => {
  res.json({
    items: getInventory(req.user!.id),
    chests: listChests(req.user!.id).map((c: any) => ({
      id: c.id,
      reason: c.reason,
      exerciseName: c.exercise_name,
      createdAt: c.created_at,
      openedAt: c.opened_at,
      rewardItemId: c.reward_item_id,
    })),
    unopenedCount: getUnopenedChests(req.user!.id).length,
  })
})

inventoryRouter.post('/chests/:id/open', (req: AuthedRequest, res) => {
  const chestId = Number(req.params.id)
  const reward = rollChestItem()
  const result = openChest(req.user!.id, chestId, reward.id)
  if ('error' in result) {
    res.status(400).json({ error: result.error })
    return
  }
  res.json({
    item: result.item,
    inventory: getInventory(req.user!.id),
    unopenedCount: getUnopenedChests(req.user!.id).length,
  })
})
