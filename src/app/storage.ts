export type Persistence = 'granted' | 'notGranted' | 'denied' | 'unsupported' | 'failed'

export async function storageEstimate(storage?: StorageManager) {
  if (!storage?.estimate) return { status: 'unsupported' } as const
  try {
    const { usage, quota } = await storage.estimate()
    return { status: 'available', usage, quota } as const
  } catch {
    return { status: 'failed' } as const
  }
}

export async function persistence(storage?: StorageManager, request = false): Promise<Persistence> {
  if (request ? !storage?.persist : !storage?.persisted) return 'unsupported'
  try {
    const granted = request ? await storage!.persist() : await storage!.persisted()
    return granted ? 'granted' : request ? 'denied' : 'notGranted'
  } catch {
    return 'failed'
  }
}
